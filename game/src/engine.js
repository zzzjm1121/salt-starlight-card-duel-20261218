// Pure duel engine: state, rules and the AI's judgement. No DOM here, so the
// same module runs in the browser and in headless balance simulations.

import { CARDS, PLAYER_DECK, AI_DECKS, DIFFICULTIES, SUITS } from './cards.js';

export const HAND_LIMIT = 8;
export const OPENING_HAND = 5;

function nextRandom(state) {
  // mulberry32, with the counter kept in state so a seed replays exactly.
  state.rng = (state.rng + 0x6d2b79f5) >>> 0;
  let t = state.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function shuffled(state, ids) {
  const pile = ids.map((id) => ({ uid: state.nextUid++, id }));
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom(state) * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
  return pile;
}

function makeDuelist(name, hp) {
  return {
    name, hp, maxHp: hp, shield: 0, energy: 0, maxEnergy: 3,
    hand: [], deck: [], discard: [], burn: 0, weaken: 0, bonusDmg: 0,
    suitsThisTurn: {}, combosClaimed: {},
  };
}

export function energyForRound(round) {
  if (round <= 2) return 3;
  if (round <= 4) return 4;
  return 5;
}

export function createGame({ seed = 1, difficulty = 'brisk' } = {}) {
  const diff = DIFFICULTIES[difficulty] ? difficulty : 'brisk';
  const state = {
    seed, difficulty: diff, rng: (seed * 2654435761) >>> 0, nextUid: 1,
    round: 1, turn: 'player', phase: 'duel', winner: null,
    player: makeDuelist('You', 30),
    ai: makeDuelist('The Star-Warden', DIFFICULTIES[diff].aiHp),
    log: [], lastPlayed: null,
    stats: { damageDealt: 0, shieldGained: 0, cardsPlayed: 0, combos: 0, healing: 0 },
  };
  state.ai.shield = diff === 'tempest' ? 4 : diff === 'brisk' ? 2 : 2;
  state.player.deck = shuffled(state, PLAYER_DECK);
  state.ai.deck = shuffled(state, AI_DECKS[diff]);
  for (let i = 0; i < OPENING_HAND; i++) {
    drawCards(state, 'player', 1, []);
    drawCards(state, 'ai', 1, []);
  }
  beginTurn(state, 'player', [], { opening: true });
  pushLog(state, `The duel begins — ${DIFFICULTIES[diff].label} seas.`);
  return state;
}

export function foeOf(side) { return side === 'player' ? 'ai' : 'player'; }

function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

export function drawCards(state, side, count, events) {
  const d = state[side];
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (d.hand.length >= HAND_LIMIT) break;
    if (d.deck.length === 0) {
      if (d.discard.length === 0) break;
      d.deck = shuffled(state, d.discard.map((c) => c.id));
      d.discard = [];
      events.push({ type: 'reshuffle', side });
      pushLog(state, `${d.name} reshuffles the discard pile.`);
    }
    d.hand.push(d.deck.pop());
    drawn++;
  }
  if (drawn > 0) events.push({ type: 'draw', side, count: drawn });
  return drawn;
}

function dealDamage(state, fromSide, raw, { pierce = false, burnTick = false } = {}, events) {
  const targetSide = foeOf(fromSide);
  const target = state[targetSide];
  let amount = raw;
  if (!burnTick && fromSide && state[fromSide].bonusDmg > 0 && raw > 0) {
    amount += state[fromSide].bonusDmg;
    events.push({ type: 'bonus', side: fromSide, amount: state[fromSide].bonusDmg });
    state[fromSide].bonusDmg = 0;
  }
  if (!burnTick && fromSide && state[fromSide].weaken > 0 && raw > 0) {
    const cut = Math.min(state[fromSide].weaken, amount);
    amount -= cut;
    state[fromSide].weaken = 0;
    if (cut > 0) events.push({ type: 'weakened', side: fromSide, amount: cut });
  }
  let blocked = 0;
  if (!pierce && !burnTick && target.shield > 0) {
    blocked = Math.min(target.shield, amount);
    target.shield -= blocked;
    amount -= blocked;
  }
  target.hp = Math.max(0, target.hp - amount);
  if (fromSide === 'player') state.stats.damageDealt += amount + blocked;
  events.push({ type: burnTick ? 'burnTick' : 'damage', side: targetSide, amount, blocked, pierce });
  if (target.hp <= 0 && state.phase === 'duel') {
    state.phase = fromSide === 'player' ? 'win' : 'loss';
    state.winner = fromSide;
    state.turn = 'over';
    events.push({ type: 'gameOver', winner: fromSide });
    pushLog(state, fromSide === 'player' ? 'The Star-Warden dims and yields.' : 'Your light gutters out.');
  }
  return amount;
}

function gainShield(state, side, amount, events) {
  state[side].shield = Math.min(30, state[side].shield + amount);
  if (side === 'player') state.stats.shieldGained += amount;
  events.push({ type: 'shield', side, amount });
}

function applyCombo(state, side, suit, events) {
  const d = state[side];
  const foe = state[foeOf(side)];
  if (side === 'player') state.stats.combos++;
  events.push({ type: 'combo', side, suit });
  pushLog(state, `${d.name} — ${SUITS[suit].name} combo! ${SUITS[suit].combo}.`);
  if (suit === 'salt') gainShield(state, side, 3, events);
  else if (suit === 'star') { d.bonusDmg += 2; }
  else if (suit === 'tide') drawCards(state, side, 1, events);
  else if (suit === 'ember') { foe.burn += 1; events.push({ type: 'burn', side: foeOf(side), amount: 1 }); }
}

export function canPlay(state, side, handIndex) {
  if (state.phase !== 'duel' || state.turn !== side) return false;
  const inst = state[side].hand[handIndex];
  if (!inst) return false;
  return CARDS[inst.id].cost <= state[side].energy;
}

export function playCard(state, side, handIndex) {
  const events = [];
  if (!canPlay(state, side, handIndex)) return events;
  const d = state[side];
  const foe = state[foeOf(side)];
  const [inst] = d.hand.splice(handIndex, 1);
  const card = CARDS[inst.id];
  d.energy -= card.cost;
  d.discard.push(inst);
  state.lastPlayed = { side, id: inst.id, uid: inst.uid };
  if (side === 'player') state.stats.cardsPlayed++;
  events.push({ type: 'play', side, id: inst.id });
  pushLog(state, `${d.name} plays ${card.name}.`);
  const fx = card.fx;
  if (fx.shield) gainShield(state, side, fx.shield, events);
  if (fx.heal) {
    const healed = Math.min(fx.heal, d.maxHp - d.hp);
    d.hp += healed;
    if (side === 'player') state.stats.healing += healed;
    events.push({ type: 'heal', side, amount: healed });
  }
  if (fx.energy) { d.energy += fx.energy; events.push({ type: 'energy', side, amount: fx.energy }); }
  if (fx.burn) { foe.burn += fx.burn; events.push({ type: 'burn', side: foeOf(side), amount: fx.burn }); }
  if (fx.weaken) { foe.weaken += fx.weaken; events.push({ type: 'weaken', side: foeOf(side), amount: fx.weaken }); }
  if (fx.dmg) dealDamage(state, side, fx.dmg, { pierce: !!fx.pierce }, events);
  if (state.phase === 'duel' && fx.draw) drawCards(state, side, fx.draw, events);
  // Suit combo: the second card of a suit in one turn triggers its bonus, once per suit.
  d.suitsThisTurn[card.suit] = (d.suitsThisTurn[card.suit] || 0) + 1;
  if (state.phase === 'duel' && d.suitsThisTurn[card.suit] === 2 && !d.combosClaimed[card.suit]) {
    d.combosClaimed[card.suit] = true;
    applyCombo(state, side, card.suit, events);
  }
  return events;
}

function beginTurn(state, side, events, { opening = false } = {}) {
  const d = state[side];
  state.turn = side;
  d.suitsThisTurn = {};
  d.combosClaimed = {};
  d.maxEnergy = energyForRound(state.round);
  d.energy = d.maxEnergy;
  if (d.burn > 0 && state.phase === 'duel') {
    const stacks = d.burn;
    pushLog(state, `${d.name} burns for ${stacks}.`);
    dealDamage(state, foeOf(side), stacks, { burnTick: true }, events);
    d.burn = Math.max(0, d.burn - 1);
  }
  if (!opening && state.phase === 'duel') drawCards(state, side, 1, events);
}

export function endTurn(state) {
  const events = [];
  if (state.phase !== 'duel') return events;
  if (state.turn === 'player') {
    beginTurn(state, 'ai', events);
  } else if (state.turn === 'ai') {
    state.round++;
    beginTurn(state, 'player', events);
    if (state.phase === 'duel') pushLog(state, `Round ${state.round} — your move.`);
  }
  return events;
}

// What the Warden is likely to do next, telegraphed to the player.
export function aiIntent(state) {
  if (state.phase !== 'duel') return null;
  const ai = state.ai;
  const energy = energyForRound(state.turn === 'ai' ? state.round : state.round);
  let best = null;
  for (const inst of ai.hand) {
    const card = CARDS[inst.id];
    if (card.cost > energy) continue;
    const score = cardScore(state, 'ai', card);
    if (!best || score > best.score) best = { card, score };
  }
  if (!best) return { label: 'Intent: gathering strength', kind: 'wait' };
  const fx = best.card.fx;
  if (fx.dmg && fx.dmg >= state.player.hp + (fx.pierce ? 0 : state.player.shield))
    return { label: 'Intent: LETHAL strike!', kind: 'lethal' };
  if (fx.dmg) return { label: `Intent: strike for ~${fx.dmg}${fx.pierce ? ' (piercing)' : ''}`, kind: 'strike' };
  if (fx.burn) return { label: `Intent: set you ablaze (${fx.burn} Burn)`, kind: 'burn' };
  if (fx.shield) return { label: `Intent: raise ${fx.shield} Shield`, kind: 'shield' };
  if (fx.heal) return { label: `Intent: mend ${fx.heal} HP`, kind: 'heal' };
  return { label: 'Intent: ride the tide (draw / energy)', kind: 'tide' };
}

// Heuristic value of a card for `side` right now. Shared by the AI and by the
// greedy bot used in balance simulations.
export function cardScore(state, side, card) {
  const me = state[side];
  const foe = state[foeOf(side)];
  const fx = card.fx;
  let score = -card.cost * 0.6;
  if (fx.dmg) {
    const through = fx.pierce ? fx.dmg : Math.max(0, fx.dmg - foe.shield);
    score += fx.dmg * 1.15 + through * 0.5;
    if (through >= foe.hp) score += 100;
    if (me.bonusDmg > 0) score += me.bonusDmg * 1.2;
    if (me.weaken > 0) score -= Math.min(me.weaken, fx.dmg) * 0.9;
  }
  if (fx.burn) score += fx.burn * 2.1;
  if (fx.shield) score += fx.shield * (me.hp <= 10 ? 0.95 : 0.62);
  if (fx.heal) score += Math.min(fx.heal, me.maxHp - me.hp) * 1.05;
  if (fx.draw) score += fx.draw * (me.hand.length >= 7 ? 0.4 : 1.7);
  if (fx.energy) score += fx.energy * 1.5;
  if (fx.weaken) score += fx.weaken * 0.8;
  // Chasing a suit combo is worth a nudge.
  if ((me.suitsThisTurn[card.suit] || 0) === 1 && !me.combosClaimed[card.suit]) score += 2.4;
  return score;
}

export function chooseAiCard(state) {
  const ai = state.ai;
  const options = [];
  ai.hand.forEach((inst, index) => {
    const card = CARDS[inst.id];
    if (card.cost <= ai.energy) options.push({ index, score: cardScore(state, 'ai', card) });
  });
  if (options.length === 0) return -1;
  options.sort((a, b) => b.score - a.score);
  if (state.difficulty === 'calm') {
    // A gentle Warden: sometimes daydreams, sometimes picks the second-best card.
    if (nextRandom(state) < 0.08) return -1;
    if (options.length > 1 && nextRandom(state) < 0.22) return options[1].index;
  }
  if (options[0].score < 0.4) return -1;
  return options[0].index;
}

export function scoreOf(state) {
  const s = state.stats;
  return s.damageDealt * 10 + s.shieldGained * 3 + s.healing * 5 + s.combos * 25 + s.cardsPlayed * 2;
}

export function ratingStars(state) {
  if (state.phase !== 'win') return 0;
  let stars = 1;
  if (state.player.hp >= 10) stars++;
  if (state.round <= 8) stars++;
  return stars;
}

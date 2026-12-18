// Wiring: input, turn flow, effects, and the deterministic screenshot scenes.

import { createGame, playCard, endTurn, chooseAiCard } from './engine.js';
import { renderApp } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
const baseSeed = Number(params.get('seed')) || 20261218;
let seedCounter = 0;

const ui = { screen: 'title', difficulty: 'brisk', help: false, muted: false, busy: false };
let state = createGame({ seed: baseSeed, difficulty: ui.difficulty });

function render() { renderApp(root, state, ui); }

function floater(text, side, color, big = false) {
  const layer = document.getElementById('floaters');
  if (!layer) return;
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  el.style.color = color;
  el.style.fontSize = big ? '42px' : '30px';
  const spots = { ai: [13, 12], player: [13, 74], center: [50, 42] };
  const [x, y] = spots[side] || spots.center;
  el.style.left = `${x + (Math.random() * 4 - 2)}%`;
  el.style.top = `${y}%`;
  layer.appendChild(el);
  if (!params.get('shot')) setTimeout(() => el.remove(), 1300);
}

function presentEvents(events) {
  for (const ev of events) {
    if (ev.type === 'damage' && (ev.amount > 0 || ev.blocked > 0)) {
      floater(ev.amount > 0 ? `-${ev.amount}` : `⛨ ${ev.blocked}`, ev.side, ev.side === 'ai' ? '#ffd97a' : '#ff9a8a', ev.amount >= 8);
      sfx.hit(ev.amount >= 8);
      if (ev.amount >= 8) { root.classList.remove('shake'); void root.offsetWidth; root.classList.add('shake'); }
    } else if (ev.type === 'burnTick' && ev.amount > 0) {
      floater(`♨ -${ev.amount}`, ev.side, '#ff9a6b'); sfx.burn();
    } else if (ev.type === 'shield') {
      floater(`⛨ +${ev.amount}`, ev.side, '#9fd8ff'); sfx.shield();
    } else if (ev.type === 'heal' && ev.amount > 0) {
      floater(`♥ +${ev.amount}`, ev.side, '#8fe388'); sfx.heal();
    } else if (ev.type === 'burn') {
      floater(`♨ Burn ${ev.amount}`, ev.side, '#ff9a6b'); sfx.burn();
    } else if (ev.type === 'weaken') {
      floater(`↓ Weakened ${ev.amount}`, ev.side, '#d3b8ff');
    } else if (ev.type === 'energy') {
      floater(`⚡ +${ev.amount}`, ev.side, '#ffe9a8'); sfx.energy();
    } else if (ev.type === 'draw' && ev.side === 'player') {
      sfx.draw();
    } else if (ev.type === 'combo') {
      floater('✦ COMBO ✦', 'center', '#ffe9a8', true); sfx.combo();
    } else if (ev.type === 'play') {
      sfx.play();
    } else if (ev.type === 'gameOver') {
      if (ev.winner === 'player') sfx.win(); else sfx.lose();
    }
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function newDuel() {
  seedCounter++;
  state = createGame({ seed: baseSeed + seedCounter * 7919, difficulty: ui.difficulty });
  ui.screen = 'duel';
  ui.help = false;
  ui.busy = false;
  render();
}

async function runAiTurn() {
  ui.busy = true;
  render();
  await sleep(650);
  for (let guard = 0; guard < 24 && state.phase === 'duel'; guard++) {
    const index = chooseAiCard(state);
    if (index < 0) break;
    const events = playCard(state, 'ai', index);
    render();
    presentEvents(events);
    await sleep(780);
  }
  if (state.phase === 'duel') {
    const events = endTurn(state);
    ui.busy = false;
    render();
    presentEvents(events);
    sfx.turn();
  } else {
    ui.busy = false;
    render();
  }
}

async function playerEndTurn() {
  if (ui.screen !== 'duel' || ui.busy || state.phase !== 'duel' || state.turn !== 'player') return;
  const events = endTurn(state);
  render();
  presentEvents(events);
  if (state.phase === 'duel') await runAiTurn();
}

function playerPlay(index) {
  if (ui.screen !== 'duel' || ui.busy || ui.help || state.phase !== 'duel' || state.turn !== 'player') return;
  const events = playCard(state, 'player', index);
  if (events.length === 0) { sfx.denied(); return; }
  render();
  presentEvents(events);
}

root.addEventListener('click', (event) => {
  const cardEl = event.target.closest('[data-play]');
  if (cardEl) { playerPlay(Number(cardEl.dataset.play)); return; }
  const btn = event.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === 'difficulty') { ui.difficulty = btn.dataset.diff; render(); }
  else if (action === 'start' || action === 'again') newDuel();
  else if (action === 'end-turn') playerEndTurn();
  else if (action === 'restart') { if (ui.screen === 'duel') newDuel(); }
  else if (action === 'help') { ui.help = !ui.help; render(); }
  else if (action === 'mute') { ui.muted = !isMuted(); setMuted(ui.muted); render(); }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { ui.muted = !isMuted(); setMuted(ui.muted); render(); return; }
  if (key === 'h') { ui.help = !ui.help; render(); return; }
  if (ui.help) return;
  if (key === 'r' && ui.screen === 'duel') { newDuel(); return; }
  if (key === 't' && state.phase !== 'duel') { ui.screen = 'title'; render(); return; }
  if (ui.screen === 'title' && (key === 'enter' || key === ' ')) { event.preventDefault(); newDuel(); return; }
  if (key === 'enter') { playerEndTurn(); return; }
  const n = Number(key);
  if (Number.isInteger(n) && n >= 1 && n <= 8) playerPlay(n - 1);
});

// ---- deterministic screenshot scenes (?shot=title|duel|combo|win|loss) ----
function stagedHand(ids, startUid) {
  return ids.map((id, i) => ({ uid: startUid + i, id }));
}

function stageScene(kind) {
  state = createGame({ seed: baseSeed, difficulty: 'brisk' });
  ui.screen = 'duel';
  const p = state.player;
  const a = state.ai;
  state.round = 4;
  p.hp = 23; p.shield = 6; p.energy = 4; p.maxEnergy = 4;
  a.hp = 19; a.shield = 3; a.burn = 2;
  p.hand = stagedHand(['falling_star', 'brine_wall', 'ember_brand', 'deep_current', 'starlance', 'salt_ward'], 900);
  a.hand = stagedHand(['star_shard', 'brine_wall', 'cinder_toss', 'undertow', 'guiding_star'], 950);
  p.deck = p.deck.slice(0, 11); p.discard = stagedHand(['star_shard', 'undertow', 'salt_ward'], 970);
  a.deck = a.deck.slice(0, 12); a.discard = stagedHand(['cinder_toss', 'salt_ward'], 980);
  state.stats = { damageDealt: 21, shieldGained: 12, cardsPlayed: 9, combos: 2, healing: 4 };
  state.log = [
    'Round 4 — your move.',
    'The Star-Warden plays Ember Brand.',
    'You burn for 2.',
    'You play Guiding Star.',
    'You — Tide combo! Draw 1 card.',
  ];
  state.lastPlayed = { side: 'player', id: 'guiding_star', uid: 899 };
  p.suitsThisTurn = { tide: 2, star: 1 };
  p.combosClaimed = { tide: true };

  if (kind === 'combo') {
    p.shield = 12; p.energy = 2;
    p.suitsThisTurn = { salt: 2, star: 1 };
    p.combosClaimed = { salt: true };
    p.hand = stagedHand(['falling_star', 'ember_brand', 'deep_current', 'starlance', 'moon_tide'], 900);
    state.lastPlayed = { side: 'player', id: 'crystal_bulwark', uid: 898 };
    state.log = [
      'You play Salt Ward.',
      'You play Crystal Bulwark.',
      'You — Salt combo! +3 Shield.',
      'The Warden studies your wall of crystal…',
    ];
  } else if (kind === 'win' || kind === 'loss') {
    state.round = 7;
    state.phase = kind;
    state.turn = 'over';
    state.winner = kind === 'win' ? 'player' : 'ai';
    p.hp = kind === 'win' ? 14 : 0;
    a.hp = kind === 'win' ? 0 : 9;
    state.stats = { damageDealt: 38, shieldGained: 21, cardsPlayed: 17, combos: 5, healing: 6 };
    state.lastPlayed = { side: 'player', id: 'nova_bloom', uid: 897 };
  } else if (kind === 'title') {
    ui.screen = 'title';
  }
  render();
  if (kind === 'combo') {
    floater('✦ COMBO ✦', 'center', '#ffe9a8', true);
    const el = document.querySelector('.floater');
    if (el) { el.style.animation = 'none'; el.style.opacity = '1'; el.style.top = '28%'; }
  }
}

const shot = params.get('shot');
if (shot) stageScene(shot);
else render();

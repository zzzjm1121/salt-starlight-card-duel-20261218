// DOM rendering: turns engine state into the table, overlays and cards.

import { CARDS, SUITS, DIFFICULTIES } from './cards.js';
import { aiIntent, scoreOf, ratingStars, canPlay } from './engine.js';

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

export function cardHtml(inst, { mini = false, keyHint = null, playable = false, affordable = true, tilt = 0, lift = 0 } = {}) {
  const card = CARDS[inst.id];
  const suit = SUITS[card.suit];
  const classes = ['card', mini ? 'mini' : '', playable ? 'playable' : '', affordable ? '' : 'unaffordable'].join(' ');
  return `<div class="${classes}" ${playable ? `data-play="${keyHint - 1}" tabindex="0" role="button" aria-label="Play ${esc(card.name)}"` : ''}
    style="--c:${suit.color};--deep:${suit.deep};--tilt:${tilt}deg;--lift:${lift}px">
    <div class="cost">${card.cost}</div>
    <div class="suit-tag">${suit.icon} ${suit.name.toUpperCase()}</div>
    <div class="art">${suit.icon}</div>
    <div class="cname">${esc(card.name)}</div>
    <div class="ctext">${esc(card.text)}</div>
    <div class="cflavor">${esc(card.flavor)}</div>
    ${keyHint ? `<div class="key">${keyHint}</div>` : ''}
  </div>`;
}

function badgesHtml(d) {
  const parts = [];
  if (d.shield > 0) parts.push(`<span class="badge shield">⛨ Shield ${d.shield}</span>`);
  if (d.burn > 0) parts.push(`<span class="badge burn">♨ Burn ${d.burn}</span>`);
  if (d.weaken > 0) parts.push(`<span class="badge weaken">↓ Weakened ${d.weaken}</span>`);
  if (d.bonusDmg > 0) parts.push(`<span class="badge bonus">★ +${d.bonusDmg} next hit</span>`);
  return `<div class="badges">${parts.join('')}</div>`;
}

function duelistHtml(d, { portrait, portraitClass, tag }) {
  const pct = Math.max(0, Math.round((d.hp / d.maxHp) * 100));
  return `<div class="portrait ${portraitClass}">${portrait}</div>
    <div class="who">
      <div class="name">${esc(d.name)}<small>${tag}</small></div>
      <div class="hpbar"><div class="fill ${pct > 45 ? 'healthy' : ''}" style="width:${pct}%"></div>
        <div class="num">♥ ${d.hp} / ${d.maxHp} HP</div></div>
      ${badgesHtml(d)}
    </div>`;
}

function comboHtml(state) {
  const rows = Object.entries(SUITS).map(([key, suit]) => {
    const count = state.player.suitsThisTurn[key] || 0;
    const done = !!state.player.combosClaimed[key];
    return `<div class="combo-row ${done ? 'done' : ''}" style="--c:${suit.color}">
      <span class="dot ${count >= 1 ? 'on' : ''}"></span><span class="dot ${count >= 2 ? 'on' : ''}"></span>
      <span>${suit.icon} ${suit.name}${done ? ' ✓' : ''}</span>
      <span class="bonus-txt">${suit.combo}</span></div>`;
  }).join('');
  return `<h3>Suit combos — play 2 of a suit</h3>${rows}
    <div id="score-line"><span>Round <b>${state.round}</b></span><span>Score <b>${scoreOf(state)}</b></span></div>`;
}

function tableHtml(state, ui) {
  const ai = state.ai;
  const player = state.player;
  const intent = aiIntent(state);
  const backs = ai.hand.map((_, i) => {
    const mid = (ai.hand.length - 1) / 2;
    return `<div class="cardback" style="--tilt:${(i - mid) * 4}deg;--lift:${Math.abs(i - mid) * 3}px">★</div>`;
  }).join('');
  const last = state.lastPlayed;
  const playZone = last
    ? `<div class="played-card">${cardHtml({ id: last.id }, { mini: true })}</div>`
    : `<div class="hint">Play cards from your hand. Two of the same suit in one turn trigger its combo.<br>Watch the Warden's intent — then end your turn.</div>`;
  const yourTurn = state.phase === 'duel' && state.turn === 'player' && !ui.busy;
  const hand = player.hand.map((inst, i) => {
    const mid = (player.hand.length - 1) / 2;
    return cardHtml(inst, {
      keyHint: i + 1,
      playable: yourTurn && canPlay(state, 'player', i),
      affordable: CARDS[inst.id].cost <= player.energy,
      tilt: (i - mid) * 3.2,
      lift: Math.abs(i - mid) * 5,
    });
  }).join('');
  const pips = Array.from({ length: Math.max(player.maxEnergy, player.energy) }, (_, i) =>
    `<span class="pip ${i < player.energy ? 'full' : ''}"></span>`).join('');
  const logLines = state.log.slice(-7).map((line) => `<div>${esc(line)}</div>`).join('');
  const banner = state.phase !== 'duel' ? 'The duel is decided'
    : state.turn === 'player' ? '✦ Your turn ✦' : 'The Warden moves…';

  return `<div id="table">
    <div class="duelist" id="opp-bar">
      ${duelistHtml(ai, { portrait: '☾', portraitClass: '', tag: DIFFICULTIES[state.difficulty].label })}
      <div id="opp-hand">${backs}</div>
      <div class="piles">Warden deck <b>${ai.deck.length}</b><br>Discard <b>${ai.discard.length}</b><br>Hand <b>${ai.hand.length}</b></div>
    </div>
    <div id="middle">
      <div class="panel">
        <h3>The Warden telegraphs</h3>
        <div id="intent" class="${intent && intent.kind === 'lethal' ? 'lethal' : ''}">${intent ? esc(intent.label) : '—'}</div>
        ${comboHtml(state)}
      </div>
      <div id="arena">
        <div class="ring"></div>
        <div id="turn-banner" class="${state.turn === 'player' && state.phase === 'duel' ? 'yours' : ''}">${banner}</div>
        <div id="play-zone">${playZone}</div>
      </div>
      <div class="panel" id="log"><h3>Chronicle</h3><div id="log-lines">${logLines}</div></div>
    </div>
    <div id="player-bar">
      ${duelistHtml(player, { portrait: '≋', portraitClass: 'you', tag: 'Salt & Starlight' })}
      <div id="energy"><span class="lbl">ENERGY</span>${pips}</div>
      <div class="piles" style="text-align:left">Your deck <b>${player.deck.length}</b> · Discard <b>${player.discard.length}</b></div>
      <div class="spacer"></div>
      <button class="small-btn" data-action="help">? Help (H)</button>
      <button class="small-btn" data-action="mute">${ui.muted ? '🔇 Sound off (M)' : '🔊 Sound on (M)'}</button>
      <button class="small-btn" data-action="restart">↻ Restart (R)</button>
      <button id="end-turn" data-action="end-turn" ${yourTurn ? '' : 'disabled'}>End Turn ⏎</button>
    </div>
    <div id="hand">${hand}</div>
  </div>`;
}

function titleHtml(ui) {
  const diffs = Object.entries(DIFFICULTIES).map(([key, d]) => `
    <button class="diff-btn ${ui.difficulty === key ? 'selected' : ''}" data-action="difficulty" data-diff="${key}">
      <b>${d.label}</b><span>Warden ${d.aiHp} HP<br>${d.blurb}</span></button>`).join('');
  const guide = Object.values(SUITS).map((suit) => `
    <div class="sg" style="--c:${suit.color}"><b>${suit.icon} ${suit.name}</b>
      <p>${{ Salt: 'Shield and mending brine. Combo: +3 Shield.', Star: 'Bright direct damage, some piercing. Combo: +2 on your next hit.', Tide: 'Draw cards and bend Energy. Combo: draw 1.', Ember: 'Burn that ticks each turn. Combo: +1 Burn.' }[suit.name]}</p></div>`).join('');
  return `<div class="overlay" id="title">
    <h1>Salt <span class="amp">&amp;</span> Starlight</h1>
    <div class="sub">— a card duel with the Star-Warden —</div>
    <p class="lede">You hold 30 HP and a 24-card deck of salt, stars, tide and ember.
      Spend Energy each turn, chain two cards of a suit for its combo, read the Warden's
      telegraphed intent — and dim its light before it dims yours.</p>
    <div class="suit-guide">${guide}</div>
    <div class="diff-row">${diffs}</div>
    <button class="big-btn" data-action="start">Begin the Duel</button>
    <div class="keys-line"><b>1–8</b> play card &nbsp;<b>Enter</b> end turn &nbsp;<b>H</b> help &nbsp;<b>M</b> mute &nbsp;<b>R</b> restart</div>
  </div>`;
}

function endHtml(state) {
  const won = state.phase === 'win';
  const stars = ratingStars(state);
  const starRow = won
    ? `<div class="stars">${'★'.repeat(stars)}<span class="dim">${'★'.repeat(3 - stars)}</span></div>` : '';
  return `<div class="overlay" id="end">
    <h1>${won ? 'Victory' : 'Defeat'}</h1>
    <div class="sub">${won ? 'The Warden bows beneath a salt-bright sky' : 'The tide takes your light — this time'}</div>
    ${starRow}
    <div class="end-stats">
      <div class="es"><b>${state.round}</b><span>Rounds ${won ? 'taken' : 'survived'}</span></div>
      <div class="es"><b>${state.player.hp}</b><span>Your HP left</span></div>
      <div class="es"><b>${state.stats.damageDealt}</b><span>Damage dealt</span></div>
      <div class="es"><b>${state.stats.combos}</b><span>Combos</span></div>
      <div class="es"><b>${scoreOf(state)}</b><span>Final score</span></div>
    </div>
    <button class="big-btn" data-action="again">${won ? 'Duel Again' : 'Try Again'}</button>
    <div class="keys-line">Press <b>R</b> to restart &nbsp;·&nbsp; <b>T</b> for the title screen</div>
  </div>`;
}

function helpHtml() {
  return `<div class="overlay" id="help">
    <h1 style="font-size:48px">How to Duel</h1>
    <ul class="lede">
      <li><b>Energy</b> refills each turn: 3, then 4 from round 3, then 5 from round 5. Cards cost 0–3.</li>
      <li><b>Shield</b> absorbs damage before HP — except <b>piercing</b> hits and <b>Burn</b>, which slip past it.</li>
      <li><b>Burn</b> ticks at the start of the burning duelist's turn, then fades by 1.</li>
      <li><b>Combos:</b> the second card of a suit in one turn grants its bonus (once per suit per turn).</li>
      <li><b>Intent:</b> the panel telegraphs the Warden's likely next move. Shield up before a big strike!</li>
      <li>You draw 1 card at each turn's start (hand limit 8); an empty deck reshuffles your discard.</li>
      <li>Reduce the Warden to 0 HP. If you fall to 0, the sea keeps your cards.</li>
    </ul>
    <button class="big-btn" data-action="help">Back to the Duel</button>
    <div class="keys-line"><b>1–8</b> play &nbsp;<b>Enter</b> end turn &nbsp;<b>H</b> help &nbsp;<b>M</b> mute &nbsp;<b>R</b> restart</div>
  </div>`;
}

export function renderApp(root, state, ui) {
  let html = '';
  if (state) html += tableHtml(state, ui);
  if (ui.screen === 'title') html += titleHtml(ui);
  else if (state && state.phase !== 'duel') html += endHtml(state);
  if (ui.help) html += helpHtml();
  html += '<div id="floaters"></div>';
  root.innerHTML = html;
}

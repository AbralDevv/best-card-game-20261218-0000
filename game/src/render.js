// DOM rendering: big readable cards, lantern life totals, charge meters, stance tell.
import { suitOf } from './cards.js';
import { chargeOf, flareDamage, wardValue, FLARE_AT, SURGE_AT, LANTERN_MAX } from './engine.js';
import { STANCES } from './ai.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function cardHtml(card, opts = {}) {
  const suit = suitOf(card);
  if (card.faceDown || opts.hidden) {
    return `<div class="card back" style="--suit:${suit.color}" title="Hidden ward — suit tint shows">
      <div class="back-shape">${suit.shape}</div><div class="back-label">${opts.hidden ? 'WARDEN' : 'WARD'}</div></div>`;
  }
  const cls = ['card', opts.playable ? 'playable' : '', opts.selected ? 'selected' : ''].join(' ');
  const data = opts.index !== undefined ? `data-hand="${opts.index}" tabindex="0" role="button" aria-label="Play ${suit.name} ${card.rank}, cost ${card.cost}"` : '';
  return `<div class="${cls}" style="--suit:${suit.color}" ${data}>
    <div class="cost" title="Heat cost">${card.cost}</div>
    <div class="rank">${card.rank}</div>
    <div class="shape">${suit.shape}</div>
    <div class="suit-name">${suit.name}</div>
    <div class="verb">${esc(suit.verb)}</div>
  </div>`;
}
function lanternHtml(side, foe) {
  const pct = Math.round((side.lantern / LANTERN_MAX) * 100);
  return `<div class="lantern ${foe ? 'foe' : 'you'} ${side.lantern <= 4 ? 'dim' : ''}">
    <div class="lantern-icon">🏮</div>
    <div><div class="lantern-num">${side.lantern}</div><div class="lantern-label">${side.name} LANTERN</div>
    <div class="life-bar"><i style="width:${pct}%"></i></div></div></div>`;
}
function meterHtml(side, foe) {
  const { charge, fuses, echoes } = chargeOf(side);
  const pct = Math.min(100, Math.round((charge / SURGE_AT) * 100));
  const tags = [fuses ? `FUSED +${fuses}` : '', echoes ? `ECHO ×${echoes}` : ''].filter(Boolean).join(' · ');
  return `<div class="meter ${foe ? 'foe' : 'you'}">
    <span class="meter-label">${side.name} CHARGE</span>
    <span class="meter-num ${charge >= SURGE_AT ? 'surge' : charge >= FLARE_AT ? 'lit' : ''}">${charge}</span>
    <span class="meter-bar"><i style="width:${pct}%"></i><b class="tick" style="left:50%"></b></span>
    <span class="meter-tags">${tags || `flare at ${FLARE_AT} · surge at ${SURGE_AT}`}</span></div>`;
}
function rigHtml(side, foe) {
  const cards = side.rig.map((c) => cardHtml(c)).join('');
  const ward = side.ward ? `<div class="ward-slot">${cardHtml(side.ward)}<span>BLOCKS ${wardValue(side)}</span></div>` : '';
  const empty = !side.rig.length && !side.ward ? '<div class="rig-empty">rig empty — play cards to build charge</div>' : '';
  return `<div class="rig ${foe ? 'foe' : 'you'}">${cards}${ward}${empty}</div>`;
}
export function tableHtml(game, wardMode) {
  const stance = STANCES[game.stance];
  const dmg = flareDamage(game.you);
  const foeHand = game.foe.hand.map((c) => cardHtml(c, { hidden: true })).join('');
  const yourHand = game.you.hand.map((c, i) => cardHtml(c, { index: i, playable: c.cost <= game.you.heat && game.phase === 'play' })).join('');
  const banner = game.phase === 'win'
    ? `<div class="banner win"><h1>VICTORY</h1><p>${esc(game.log)}</p>
       <p class="stats">Turns ${game.turn} · Flares ${game.stats.flares} · Best charge ${game.stats.bestCharge} · Fuses ${game.stats.fuses}</p>
       <button data-action="restart">REMATCH</button></div>`
    : game.phase === 'loss'
    ? `<div class="banner loss"><h1>LANTERN OUT</h1><p>${esc(game.log)}</p>
       <p class="stats">You 0 · Warden ${game.foe.lantern} · Turns ${game.turn}</p>
       <button data-action="restart">REMATCH</button></div>` : '';
  const float = game.lastDamage && game.phase !== 'play'
    ? `<div class="float-dmg">-${game.lastDamage.amount}</div>` : '';
  return `<section class="table">
    <header class="topbar">
      ${lanternHtml(game.foe, true)}
      <div class="stance" style="--stance:${stance.color}"><span>WARDEN NEXT</span><strong>${stance.label}</strong><em>${stance.hint}</em></div>
      <div class="turn">TURN ${game.turn}</div>
    </header>
    <div class="hand foe-hand">${foeHand}</div>
    ${rigHtml(game.foe, true)}
    <div class="meters">${meterHtml(game.foe, true)}${meterHtml(game.you, false)}</div>
    ${rigHtml(game.you, false)}
    <div class="controls">
      <div class="heat">HEAT <strong>${game.you.heat}</strong><span>${'●'.repeat(game.you.heat)}${'○'.repeat(Math.max(0, 6 - game.you.heat))}</span></div>
      <button data-action="flare" class="flare ${dmg ? 'lit' : ''}" ${dmg && game.phase === 'play' ? '' : 'disabled'}>🔥 FLARE${dmg ? ` ${dmg}` : ''}</button>
      <button data-action="ward" class="${wardMode ? 'active' : ''}">🛡 WARD ${wardMode ? 'ON' : 'OFF'}</button>
      <button data-action="end">END TURN ⏎</button>
      <div class="log">${esc(game.log)}</div>
    </div>
    <div class="hand your-hand">${yourHand}</div>
    <footer class="bottombar">${lanternHtml(game.you, false)}
      <div class="help">Click card = play · WARD ON + click = hide · keys 1–7 play · F flare · E end turn</div></footer>
    ${float}${banner}
  </section>`;
}
export function titleHtml() {
  const fan = [
    { suit: 'ember', rank: 9, cost: 3, faceDown: false },
    { suit: 'tide', rank: 5, cost: 2, faceDown: false },
    { suit: 'glass', rank: 7, cost: 3, faceDown: false },
  ].map((c) => cardHtml(c)).join('');
  return `<section class="title-screen">
    <div class="title-fan">${fan}</div>
    <h1>WICK <span>&amp;</span> WARD</h1>
    <p class="tagline">Sulut atau lindungi. Build charge, read the Warden, flare the lantern out.</p>
    <div class="title-rules">
      <div><strong>▲ ● ✦ ◆</strong><span>4 suits, each a verb</span></div>
      <div><strong>FUSE + ECHO</strong><span>neighbours combine two ways</span></div>
      <div><strong>FLARE 6 · SURGE 12</strong><span>first lantern to 0 loses</span></div>
    </div>
    <button data-action="start" class="big">🏮 DUEL</button>
    <button data-action="how" class="ghost">HOW TO PLAY</button>
    <p class="seed">seeded run #20261218 · keyboard + mouse · offline</p>
  </section>`;
}
export function howHtml() {
  return `<section class="title-screen how">
    <h1>HOW TO PLAY</h1>
    <ol>
      <li><strong>Heat</strong> pays card costs (top-left pip). You gain +2 each turn, bank up to 6.</li>
      <li>Played cards build <strong>CHARGE</strong> on your rig. Same-suit neighbours <strong>FUSE</strong> (+1 seam); same-rank neighbours <strong>ECHO</strong> (+rank).</li>
      <li>At charge <strong>6</strong> FLARE for 3 (Ember +1). At <strong>12</strong> SURGE for 6 — if the Warden lets you.</li>
      <li>Hide one card as a <strong>WARD</strong>: blocks 3 (Thorn 4), but its suit tint shows.</li>
      <li>The Warden telegraphs <strong>PRESS / GUARD / GAMBIT</strong> a turn early. Read it. Counter it.</li>
      <li>Suits: ▲ Ember burns · ● Tide draws · ✦ Thorn guards · ◆ Glass cuts foe charge.</li>
    </ol>
    <button data-action="start" class="big">🏮 DUEL</button>
    <button data-action="title" class="ghost">BACK</button>
  </section>`;
}

// DOM rendering: a bright daylight sorting room. Cream walls, a mint table,
// navy ink, and big readable parcels — both racks face-up, scores huge.
import { suitOf, costOf } from './cards.js';
import { trayValue, canShip, TARGET, STAMP_MAX } from './engine.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function cardHtml(card, opts = {}) {
  const suit = suitOf(card);
  const cost = costOf(card);
  const cls = ['card', opts.playable ? 'playable' : '', opts.dim ? 'dim' : '', opts.tray ? 'in-tray' : ''].join(' ');
  const data = opts.index !== undefined
    ? `data-rack="${opts.index}" tabindex="0" role="button" aria-label="Sort ${suit.name} ${card.rank}, costs ${cost} stamp${cost > 1 ? 's' : ''}"`
    : opts.trayIndex !== undefined
      ? `data-tray="${opts.trayIndex}" tabindex="0" role="button" aria-label="Take back ${suit.name} ${card.rank}"`
      : '';
  const key = opts.index !== undefined ? `<span class="key">${opts.index + 1}</span>` : '';
  return `<div class="${cls}" style="--suit:${suit.color};--soft:${suit.soft}" ${data}>
    <div class="band"><span class="band-shape">${suit.shape}</span><span class="band-name">${suit.name}</span></div>
    <div class="rank">${card.rank}</div>
    <div class="big-shape">${suit.shape}</div>
    <div class="stamp-badge" title="Costs ${cost} stamp${cost > 1 ? 's' : ''}"><b>${cost}</b><small>STAMP${cost > 1 ? 'S' : ''}</small></div>
    ${key}
  </div>`;
}

function stampsHtml(side) {
  const pips = Array.from({ length: STAMP_MAX }, (_, i) =>
    `<span class="stamp-pip ${i < side.stamps ? 'on' : ''}"></span>`).join('');
  return `<span class="stamps" title="${side.stamps} stamps">${pips}<b>${side.stamps}</b></span>`;
}

function trayHtml(game, side, who) {
  const value = trayValue(side.tray);
  const cards = side.tray.map((c, i) => cardHtml(c, who === 'you' && game.phase === 'play' ? { tray: true, trayIndex: i } : { tray: true })).join('');
  const slots = Array.from({ length: 3 - side.tray.length }, () => '<div class="tray-slot"></div>').join('');
  const tags = [
    value.sameRoute ? '<span class="tag route">SAME ROUTE +2</span>' : '',
    value.zipRun ? '<span class="tag zip">ZIP RUN +3</span>' : '',
  ].join('');
  const worth = side.tray.length
    ? `<div class="tray-worth">ships for <b>+${value.total}</b>${tags}</div>`
    : '<div class="tray-worth empty">tray empty — sort 2+ parcels, then ship</div>';
  return `<div class="tray-row ${who}">
    <div class="tray-label">${who === 'you' ? 'YOUR TRAY' : 'RIVAL TRAY'}</div>
    <div class="tray">${cards}${slots}</div>
    ${worth}
  </div>`;
}

function scoreHtml(game) {
  const pips = (n, cls) => `<span class="score-pips">${Array.from({ length: TARGET }, (_, i) =>
    `<i class="${i < Math.min(n, TARGET) ? cls : ''}"></i>`).join('')}</span>`;
  return `<div class="scoreboard">
    <div class="score you"><span class="score-name">YOU</span><span class="score-num">${game.you.score}</span>${pips(game.you.score, 'on-you')}</div>
    <div class="score-mid">first to <b>${TARGET}</b><span>deliveries</span></div>
    <div class="score rival"><span class="score-num">${game.rival.score}</span><span class="score-name">RIVAL</span>${pips(game.rival.score, 'on-rival')}</div>
  </div>`;
}

export function tableHtml(game, busy) {
  const shipValue = trayValue(game.you.tray).total;
  const yourTurn = game.phase === 'play' && game.active === 'you' && !busy;
  const rivalRack = game.rival.rack.map((c) => cardHtml(c)).join('');
  const yourRack = game.you.rack.map((c, i) => cardHtml(c, {
    index: i,
    playable: yourTurn && costOf(c) <= game.you.stamps && game.you.tray.length < 3,
    dim: yourTurn && (costOf(c) > game.you.stamps || game.you.tray.length >= 3),
  })).join('');
  const banner = game.phase === 'win' || game.phase === 'loss'
    ? `<div class="banner ${game.phase}">
         <h1>${game.phase === 'win' ? 'DELIVERED!' : 'OUT-SORTED'}</h1>
         <p class="banner-score">YOU ${game.you.score} — ${game.rival.score} RIVAL</p>
         <p>${esc(game.log)}</p>
         <p class="banner-stats">${game.you.shipped} shipments · best tray +${game.you.bestShip} · ${game.turn} rounds</p>
         <button data-action="restart" class="big">SORT AGAIN</button>
       </div>` : '';
  return `<section class="table">
    <header class="topbar">
      <div class="logo">POST<span>HASTE</span></div>
      ${scoreHtml(game)}
      <div class="deck-info">DECK <b>${game.deck.length}</b><span>round ${game.turn}</span></div>
    </header>
    <div class="rack-row rival">
      <div class="rack-label">RIVAL CLERK ${stampsHtml(game.rival)}</div>
      <div class="rack">${rivalRack}</div>
      <div class="rack-note">open rack —<br>read every parcel</div>
    </div>
    <div class="sorting-table">
      ${trayHtml(game, game.rival, 'rival')}
      <div class="route-line"><span>●</span><span>▲</span><span>★</span><span>◆</span></div>
      ${trayHtml(game, game.you, 'you')}
    </div>
    <div class="controls">
      <div class="your-stamps">YOUR STAMPS ${stampsHtml(game.you)}</div>
      <button data-action="ship" class="ship ${canShip(game.you) && yourTurn ? 'lit' : ''}" ${canShip(game.you) && yourTurn ? '' : 'disabled'}>SHIP TRAY${shipValue ? ` +${shipValue}` : ''}</button>
      <button data-action="end" class="end" ${yourTurn ? '' : 'disabled'}>END TURN</button>
      <div class="log">${esc(game.log)}</div>
    </div>
    <div class="rack-row you">
      <div class="rack-label">YOUR RACK</div>
      <div class="rack">${yourRack}</div>
      <div class="rack-note">click / keys 1–4 sort<br>S ship · E end turn</div>
    </div>
    ${banner}
  </section>`;
}

export function titleHtml() {
  const fan = [
    { suit: 0, rank: 2 }, { suit: 0, rank: 3 }, { suit: 1, rank: 4 }, { suit: 2, rank: 6 },
  ].map((c) => cardHtml(c)).join('');
  return `<section class="title-screen">
    <div class="title-stamp">FIRST CLASS · SORTING ROOM No. 12</div>
    <h1>POST <span>HASTE</span></h1>
    <p class="tagline">A card-sorting race to 12 deliveries.</p>
    <div class="title-fan">${fan}</div>
    <div class="title-rules">
      <div><strong>SORT</strong><span>spend stamps, fill your tray (max 3). Both racks are face-up.</span></div>
      <div><strong>SHIP 2+</strong><span>1 per parcel · <b>SAME ROUTE +2</b> · <b>ZIP RUN +3</b> — bonuses stack to +8.</span></div>
      <div><strong>RACE TO 12</strong><span>ship now, or hold one turn for the perfect tray?</span></div>
    </div>
    <button data-action="start" class="big">START SORTING</button>
    <p class="seed">mouse + keyboard · fully offline · seeded table #20261218</p>
  </section>`;
}

// Bootstrap + input: mouse clicks, keyboard 1-7/F/E/W, screenshot staging.
import { createGame, stagedGame, playCard, flare, startTurn, chargeOf } from './engine.js';
import { foeTurn } from './ai.js';
import { tableHtml, titleHtml, howHtml } from './render.js';
import { seedFromUrl } from './rng.js';
import { sfx } from './audio.js';

const app = document.getElementById('app');
const status = document.getElementById('status');
const { shot, seed } = seedFromUrl();
let game = shot ? stagedGame(shot) : createGame(seed);
let wardMode = false;
let screen = shot === 'title' ? 'title' : shot ? 'table' : 'title';

function render() {
  app.innerHTML = screen === 'title' ? titleHtml() : screen === 'how' ? howHtml() : tableHtml(game, wardMode);
  status.textContent = game.log;
}
function start() {
  game = createGame(seed + Math.floor(Math.random() * 100000));
  game.phase = 'play'; screen = 'table'; wardMode = false;
  game.log = 'Your move — build charge to 6, or hide a ward.';
  render();
}
function endTurn() {
  if (game.phase !== 'play') return;
  foeTurn(game);
  if (game.phase === 'play') {
    game.turn++; startTurn(game, game.you);
    game.log = `Turn ${game.turn}. Warden will ${game.stance}.`;
  } else if (game.phase === 'loss') sfx.loss();
  render();
}
function playIndex(i) {
  if (game.phase !== 'play' || screen !== 'table') return;
  const card = game.you.hand[i];
  if (!card) return;
  const before = chargeOf(game.you).fuses;
  if (playCard(game, game.you, game.foe, card, wardMode)) {
    if (wardMode) { sfx.ward(); wardMode = false; }
    else if (chargeOf(game.you).fuses > before) sfx.fuse();
    else sfx.play();
  } else game.log = wardMode ? 'Ward slot full or not enough heat.' : 'Not enough heat — end turn to bank more.';
  render();
}
app.addEventListener('click', (e) => {
  const cardEl = e.target.closest('[data-hand]');
  if (cardEl) { playIndex(Number(cardEl.dataset.hand)); return; }
  const btn = e.target.closest('[data-action]');
  if (!btn || btn.disabled) return;
  const action = btn.dataset.action;
  if (action === 'start' || action === 'restart') start();
  else if (action === 'how') { screen = 'how'; render(); }
  else if (action === 'title') { screen = 'title'; render(); }
  else if (action === 'ward') { wardMode = !wardMode; render(); }
  else if (action === 'end') endTurn();
  else if (action === 'flare') {
    if (flare(game, game.you, game.foe)) { sfx.flare(); if (game.phase === 'win') sfx.win(); }
    render();
  }
});
window.addEventListener('keydown', (e) => {
  if (screen !== 'table') { if (e.key === 'Enter') start(); return; }
  if (/^[1-7]$/.test(e.key)) playIndex(Number(e.key) - 1);
  else if (e.key === 'f' || e.key === 'F') app.querySelector('[data-action="flare"]')?.click();
  else if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') endTurn();
  else if (e.key === 'w' || e.key === 'W') { wardMode = !wardMode; render(); }
});
render();

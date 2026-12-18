// Bootstrap + input: click a rack card to sort it, click a tray card to take
// it back, SHIP / END TURN buttons, keys 1-4 / S / E. The rival clerk sorts
// one parcel at a time so its open-rack plan stays readable.
import { createGame, stagedGame, playCard, returnCard, ship, endTurn, beginTurn } from './engine.js';
import { nextAction } from './ai.js';
import { tableHtml, titleHtml } from './render.js';
import { seedFromUrl } from './rng.js';
import { sfx } from './audio.js';

const app = document.getElementById('app');
const status = document.getElementById('status');
const { shot, seed } = seedFromUrl();
let game = shot ? stagedGame(shot, seed) : createGame(seed);
let screen = shot === 'title' || !shot ? 'title' : 'table';
let busy = false;
let runId = 0;

function render() {
  app.innerHTML = screen === 'title' ? titleHtml() : tableHtml(game, busy);
  status.textContent = game.log;
}

function start() {
  runId++;
  game = createGame(seed + Math.floor(Math.random() * 100000));
  game.phase = 'play';
  game.active = 'you';
  beginTurn(game, game.you); // opening stamp: 3 + 1
  game.log = 'Your move — sort parcels onto your tray, ship 2+ for deliveries.';
  screen = 'table';
  busy = false;
  render();
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function rivalTurn(myRun) {
  busy = true;
  render();
  await wait(650);
  let guard = 0;
  while (myRun === runId && game.phase === 'play' && game.active === 'rival' && guard++ < 24) {
    const action = nextAction(game, game.rival);
    if (action.type === 'play') {
      playCard(game, game.rival, action.card);
      sfx.play();
    } else if (action.type === 'ship') {
      ship(game, game.rival);
      sfx.rivalShip();
    } else break;
    render();
    await wait(620);
  }
  if (myRun !== runId) return;
  if (game.phase === 'play') {
    endTurn(game); // back to you, +1 stamp
    game.log = `Round ${game.turn}. Your move — the rival tray ships for ${game.rival.tray.length ? 'more soon' : 'nothing yet'}.`;
  } else if (game.phase === 'loss') sfx.loss();
  busy = false;
  render();
}

function endYourTurn() {
  if (game.phase !== 'play' || game.active !== 'you' || busy) return;
  endTurn(game); // rival gains a stamp
  if (game.phase !== 'play') { render(); return; }
  game.log = 'Rival clerk is sorting…';
  rivalTurn(runId);
}

function sortIndex(i) {
  if (screen !== 'table' || game.phase !== 'play' || game.active !== 'you' || busy) return;
  const card = game.you.rack[i];
  if (!card) return;
  if (playCard(game, game.you, card)) sfx.play();
  else { game.log = game.you.tray.length >= 3 ? 'Tray is full — ship it or take a parcel back.' : 'Not enough stamps for that parcel.'; sfx.denied(); }
  render();
}

function takeBack(i) {
  if (screen !== 'table' || game.phase !== 'play' || game.active !== 'you' || busy) return;
  const card = game.you.tray[i];
  if (card && returnCard(game, game.you, card)) sfx.back();
  render();
}

function shipTray() {
  if (screen !== 'table' || game.phase !== 'play' || game.active !== 'you' || busy) return;
  if (ship(game, game.you)) {
    sfx.ship();
    if (game.phase === 'win') sfx.win();
  }
  render();
}

app.addEventListener('click', (e) => {
  const rackEl = e.target.closest('[data-rack]');
  if (rackEl) { sortIndex(Number(rackEl.dataset.rack)); return; }
  const trayEl = e.target.closest('[data-tray]');
  if (trayEl) { takeBack(Number(trayEl.dataset.tray)); return; }
  const btn = e.target.closest('[data-action]');
  if (!btn || btn.disabled) return;
  if (btn.dataset.action === 'start' || btn.dataset.action === 'restart') start();
  else if (btn.dataset.action === 'ship') shipTray();
  else if (btn.dataset.action === 'end') endYourTurn();
});

window.addEventListener('keydown', (e) => {
  if (screen === 'title') { if (e.key === 'Enter') start(); return; }
  if (/^[1-4]$/.test(e.key)) sortIndex(Number(e.key) - 1);
  else if (e.key === 's' || e.key === 'S') shipTray();
  else if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
    if (game.phase === 'win' || game.phase === 'loss') start();
    else endYourTurn();
  }
});

render();

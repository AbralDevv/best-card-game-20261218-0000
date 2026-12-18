// POST HASTE rules — a bright postal sorting race.
//
// Both clerks keep an OPEN rack of 4 cards: everything is readable, so every
// decision is about timing, not luck of the draw. On your turn you gain a
// stamp (bank up to 5), spend stamps to move cards from your rack onto your
// tray (max 3), and may SHIP the tray once it holds 2+ cards:
//   1 delivery per card
//   +2 SAME ROUTE  — two cards share a suit
//   +3 ZIP RUN     — every rank in the tray is consecutive
// Bonuses stack, so a perfect tray ships for 8. First to 12 deliveries wins.
// If the deck runs out, leftover trays ship automatically and the higher
// total wins; a tie goes to the rival clerk.
import { buildDeck, costOf, cardLabel } from './cards.js';
import { makeRng, shuffle } from './rng.js';

export const TARGET = 12;
export const RACK_SIZE = 4;
export const TRAY_MAX = 3;
export const STAMP_MAX = 5;

function createSide(name) {
  return { name, rack: [], tray: [], score: 0, stamps: 3, trayAge: 0, shipped: 0, bestShip: 0 };
}

export function createGame(seed) {
  const rng = makeRng(seed);
  const game = {
    seed, rng, deck: shuffle(buildDeck(), rng),
    you: createSide('YOU'), rival: createSide('RIVAL'),
    turn: 1, active: 'you', phase: 'title', winner: null,
    log: 'Sort fast. First to 12 deliveries wins.',
    lastShip: null,
  };
  refill(game, game.you);
  refill(game, game.rival);
  return game;
}

export function refill(game, side) {
  while (side.rack.length < RACK_SIZE && game.deck.length) side.rack.push(game.deck.pop());
}

// What a tray is worth if shipped right now, with the bonus breakdown named.
export function trayValue(cards) {
  if (!cards.length) return { total: 0, base: 0, sameRoute: false, zipRun: false };
  const base = cards.length;
  const suits = cards.map((c) => c.suit);
  const sameRoute = new Set(suits).size < suits.length;
  const ranks = [...new Set(cards.map((c) => c.rank))].sort((a, b) => a - b);
  const zipRun = cards.length >= 2 && ranks.length === cards.length
    && ranks[ranks.length - 1] - ranks[0] === cards.length - 1;
  return {
    base, sameRoute, zipRun,
    total: base + (sameRoute ? 2 : 0) + (zipRun ? 3 : 0),
  };
}
export const canShip = (side) => side.tray.length >= 2;

export function playCard(game, side, card) {
  const i = side.rack.indexOf(card);
  if (i < 0 || side.tray.length >= TRAY_MAX || side.stamps < costOf(card)) return false;
  side.rack.splice(i, 1);
  side.stamps -= costOf(card);
  side.tray.push(card);
  game.log = `${side.name} sorts ${cardLabel(card)} onto the tray.`;
  return true;
}

// Changed your mind before shipping? Take a tray card back, stamps refunded.
export function returnCard(game, side, card) {
  const i = side.tray.indexOf(card);
  if (i < 0 || side.rack.length >= RACK_SIZE) return false;
  side.tray.splice(i, 1);
  side.stamps = Math.min(STAMP_MAX, side.stamps + costOf(card));
  side.rack.push(card);
  game.log = `${side.name} takes ${cardLabel(card)} back.`;
  return true;
}

export function ship(game, side) {
  if (!canShip(side) || game.phase !== 'play') return 0;
  const value = trayValue(side.tray);
  side.score += value.total;
  side.shipped += 1;
  side.bestShip = Math.max(side.bestShip, value.total);
  game.lastShip = { who: side === game.you ? 'you' : 'rival', points: value.total, ...value };
  const tags = [value.sameRoute ? 'SAME ROUTE +2' : '', value.zipRun ? 'ZIP RUN +3' : ''].filter(Boolean).join(' · ');
  game.log = `${side.name} ships ${value.base} parcels for +${value.total}${tags ? ` (${tags})` : ''}!`;
  side.tray = [];
  side.trayAge = 0;
  refill(game, side);
  checkEnd(game);
  return value.total;
}

export function beginTurn(game, side) {
  side.stamps = Math.min(STAMP_MAX, side.stamps + 1);
  if (side.tray.length) side.trayAge += 1;
  refill(game, side);
}

// Hand over: refill the outgoing clerk, then the next clerk gains a stamp.
export function endTurn(game) {
  if (game.phase !== 'play') return;
  const outgoing = game.active === 'you' ? game.you : game.rival;
  refill(game, outgoing);
  if (checkEnd(game)) return;
  game.active = game.active === 'you' ? 'rival' : 'you';
  if (game.active === 'you') game.turn += 1;
  beginTurn(game, game.active === 'you' ? game.you : game.rival);
}

// The race ends at 12, or when the deck and both racks are empty: leftover
// trays auto-ship (even a single parcel counts), higher total wins, tie = rival.
export function checkEnd(game) {
  if (game.phase !== 'play') return game.winner;
  if (game.you.score >= TARGET || game.rival.score >= TARGET) {
    game.winner = game.you.score >= TARGET ? 'you' : 'rival';
  } else if (!game.deck.length && !game.you.rack.length && !game.rival.rack.length) {
    for (const side of [game.you, game.rival]) {
      if (side.tray.length) { side.score += trayValue(side.tray).total; side.tray = []; }
    }
    game.winner = game.you.score > game.rival.score ? 'you' : 'rival';
    game.log = 'The last parcel is sorted.';
  } else return null;
  game.phase = game.winner === 'you' ? 'win' : 'loss';
  return game.winner;
}

// Deterministic staged states for the four screenshots: real engine objects,
// arranged so the cover is a tense mid-game table with no overlay at all.
export function stagedGame(kind, seed = 20261218) {
  const game = createGame(seed);
  const card = (suit, rank) => ({ id: 900 + suit * 10 + rank, suit, rank });
  game.phase = 'play';
  game.turn = 6;
  game.deck = game.deck.slice(0, 17);
  game.you.score = 7; game.rival.score = 6;
  game.you.stamps = 2; game.rival.stamps = 3;
  // Your tray: CIRCLE 2 + CIRCLE 3 + TRIANGLE 4 = 3 + SAME ROUTE 2 + ZIP RUN 3 = +8.
  game.you.tray = [card(0, 2), card(0, 3), card(1, 4)];
  game.rival.tray = [card(2, 5), card(2, 6)]; // STAR 5+6: same route + zip = +7 threat
  game.you.rack = [card(3, 1), card(1, 6), card(2, 3), card(0, 5)];
  game.rival.rack = [card(3, 4), card(0, 6), card(1, 2), card(2, 1)];
  game.log = 'Ship now for +8 and win — or is the rival about to ship +7?';
  if (kind === 'win') {
    game.you.score = 13; game.rival.score = 9; game.phase = 'win'; game.winner = 'you';
    game.you.tray = []; game.rival.tray = [card(2, 5), card(2, 6)];
    game.lastShip = { who: 'you', points: 8, base: 3, sameRoute: true, zipRun: true };
    game.you.shipped = 3; game.you.bestShip = 8;
    game.log = 'A perfect tray: same route and a zip run, +8.';
  } else if (kind === 'loss') {
    game.you.score = 9; game.rival.score = 12; game.phase = 'loss'; game.winner = 'rival';
    game.rival.tray = []; game.you.tray = [card(0, 2), card(1, 4)];
    game.lastShip = { who: 'rival', points: 7, base: 2, sameRoute: true, zipRun: true };
    game.you.shipped = 3; game.you.bestShip = 5;
    game.log = 'The rival clerk shipped first — 12 deliveries.';
  }
  return game;
}

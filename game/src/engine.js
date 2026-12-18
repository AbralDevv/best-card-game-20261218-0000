// Wick & Ward rules: build CHARGE on your rig, FLARE it into the foe's lantern,
// or hide a card face-down as a WARD. First lantern to 0 loses.
import { makeDeck, makeCard } from './cards.js';
import { makeRng, shuffle } from './rng.js';

export const LANTERN_MAX = 12;
export const FLARE_AT = 6;
export const SURGE_AT = 12;

export function createSide(name) {
  return { name, lantern: LANTERN_MAX, heat: 2, hand: [], rig: [], ward: null, discard: [] };
}
export function createGame(seed) {
  const rng = makeRng(seed);
  const game = {
    rng, deck: shuffle(makeDeck(), rng), turn: 1, phase: 'title',
    you: createSide('YOU'), foe: createSide('WARDEN'),
    stance: 'PRESS', log: 'Light your lantern.', stats: { flares: 0, fuses: 0, bestCharge: 0 },
    lastDamage: null, winner: null,
  };
  drawTo(game, game.you, 5); drawTo(game, game.foe, 5);
  return game;
}
export function drawTo(game, side, n) {
  while (side.hand.length < Math.min(n, 7)) {
    if (!game.deck.length) { game.deck = shuffle([...side.discard], game.rng); side.discard = []; }
    if (!game.deck.length) break;
    side.hand.push(game.deck.pop());
  }
}
// Charge = rig ranks + FUSE bonus (same suit neighbours +1 each seam)
// + ECHO bonus (same rank, different suit: +rank once per pair).
export function chargeOf(side) {
  const up = side.rig.filter((c) => !c.faceDown);
  let charge = up.reduce((sum, c) => sum + c.rank, 0);
  let fuses = 0, echoes = 0;
  for (let i = 0; i + 1 < up.length; i++) {
    if (up[i].suit === up[i + 1].suit) { charge += 1; fuses++; }
    else if (up[i].rank === up[i + 1].rank) { charge += up[i].rank; echoes++; }
  }
  return { charge, fuses, echoes };
}
export function wardValue(side) {
  if (!side.ward) return 0;
  return 3 + (side.ward.suit === 'thorn' ? 1 : 0);
}
export function playCard(game, side, foe, card, faceDown) {
  const i = side.hand.indexOf(card);
  if (i < 0 || side.heat < card.cost) return false;
  if (faceDown && side.ward) return false;
  if (!faceDown && side.rig.length >= 4) return false;
  side.hand.splice(i, 1); side.heat -= card.cost; card.faceDown = !!faceDown;
  if (faceDown) { side.ward = card; game.log = `${side.name} hides a ${card.suit.toUpperCase()} ward.`; }
  else {
    side.rig.push(card);
    if (card.suit === 'tide') drawTo(game, side, side.hand.length + 1);
    if (card.suit === 'glass' && foe.rig.length) {
      const cut = foe.rig.splice(Math.floor(foe.rig.length / 2));
      foe.discard.push(...cut);
      game.log = `${side.name} plays GLASS ${card.rank} — foe charge cut!`;
    } else game.log = `${side.name} plays ${card.suit.toUpperCase()} ${card.rank}.`;
  }
  const { charge, fuses } = chargeOf(side);
  if (side === game.you) { game.stats.bestCharge = Math.max(game.stats.bestCharge, charge); game.stats.fuses = Math.max(game.stats.fuses, fuses); }
  return true;
}
export function flareDamage(side) {
  const { charge } = chargeOf(side);
  if (charge < FLARE_AT) return 0;
  const ember = side.rig.some((c) => !c.faceDown && c.suit === 'ember') ? 1 : 0;
  return (charge >= SURGE_AT ? 6 : 3) + ember;
}
export function flare(game, side, foe) {
  const dmg = flareDamage(side);
  if (!dmg) return 0;
  const blocked = Math.min(wardValue(foe), dmg);
  if (foe.ward) { foe.discard.push(foe.ward); foe.ward = null; }
  foe.lantern = Math.max(0, foe.lantern - (dmg - blocked));
  side.discard.push(...side.rig); side.rig = [];
  game.lastDamage = { amount: dmg - blocked, blocked, onFoe: foe === game.foe };
  game.log = blocked ? `FLARE ${dmg} — ward eats ${blocked}!` : `FLARE hits for ${dmg}!`;
  if (side === game.you) game.stats.flares++;
  checkWin(game);
  return dmg;
}
export function checkWin(game) {
  if (game.foe.lantern <= 0) { game.winner = 'you'; game.phase = 'win'; }
  else if (game.you.lantern <= 0) { game.winner = 'foe'; game.phase = 'loss'; }
  return game.winner;
}
export function startTurn(game, side) {
  side.heat = Math.min(6, side.heat + 2);
  drawTo(game, side, 5);
}
// Deterministic staged states for screenshots: real engine objects, real render.
export function stagedGame(kind) {
  const game = createGame(20261218);
  const card = (suit, rank, down = false) => { const c = makeCard(suit, rank); c.faceDown = down; return c; };
  game.you.hand = [card('ember', 6), card('glass', 4), card('tide', 2), card('thorn', 8), card('ember', 3)];
  game.foe.hand = [card('tide', 5), card('thorn', 4), card('glass', 7), card('ember', 2)];
  game.you.rig = [card('tide', 3), card('tide', 5), card('ember', 4)];
  game.foe.rig = [card('glass', 4)];
  game.foe.ward = card('thorn', 6, true);
  game.you.heat = 4; game.foe.heat = 2; game.turn = 7; game.stance = 'GAMBIT';
  game.stats = { flares: 3, fuses: 2, bestCharge: 13 };
  if (kind === 'cover') {
    game.phase = 'win'; game.winner = 'you';
    game.you.lantern = 7; game.foe.lantern = 0;
    game.lastDamage = { amount: 6, blocked: 0, onFoe: true };
    game.log = 'SURGE denied — the Gambit was read.';
  } else if (kind === 'win') {
    game.phase = 'win'; game.winner = 'you'; game.you.lantern = 7; game.foe.lantern = 0; game.turn = 14;
    game.log = 'The Warden lantern gutters out.';
  } else if (kind === 'loss') {
    game.phase = 'loss'; game.winner = 'foe'; game.you.lantern = 0; game.foe.lantern = 4; game.turn = 13;
    game.log = 'Gambit read you — banked to SURGE.';
  } else if (kind === 'play') {
    game.phase = 'play'; game.you.lantern = 9; game.foe.lantern = 8;
    game.log = 'FUSED 9 — FLARE is lit. Ward or strike?';
  } else game.phase = 'title';
  return game;
}

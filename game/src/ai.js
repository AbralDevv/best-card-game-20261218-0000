// The rival clerk. Its rack is open, so its thinking is legible: it hunts for
// a tray worth 5+ (or a winning ship), otherwise it sorts one combo-forming
// parcel and banks stamps. Fully deterministic — ties break by rack order.
import { costOf } from './cards.js';
import { canShip, trayValue, TARGET, TRAY_MAX } from './engine.js';

// Every affordable subset of the rack that still fits on the tray.
function subsets(side) {
  const room = TRAY_MAX - side.tray.length;
  const out = [];
  const rack = side.rack;
  for (let mask = 1; mask < (1 << rack.length); mask++) {
    const cards = rack.filter((_, i) => mask & (1 << i));
    if (cards.length > room) continue;
    const cost = cards.reduce((s, c) => s + costOf(c), 0);
    if (cost <= side.stamps) out.push({ cards, cost });
  }
  return out;
}

// Best tray reachable this turn: highest ship value, then cheapest, then earliest.
function bestPlan(side) {
  let best = null;
  for (const plan of subsets(side)) {
    const value = trayValue([...side.tray, ...plan.cards]).total;
    if (!best || value > best.value || (value === best.value && plan.cost < best.cost)) {
      best = { ...plan, value };
    }
  }
  return best;
}

const cheapest = (cards) => cards.slice().sort((a, b) => costOf(a) - costOf(b) || a.rank - b.rank)[0];
const affordable = (side) => side.rack.filter((c) => costOf(c) <= side.stamps);

// One decision at a time so the UI can animate the rival sorting parcel by parcel.
// Returns { type: 'play', card } | { type: 'ship' } | { type: 'end' }.
export function nextAction(game, side) {
  const value = trayValue(side.tray).total;
  const plan = bestPlan(side);

  // Ship a winning tray, a fat tray, a full tray, or a tray held too long.
  if (canShip(side) && (
    side.score + value >= TARGET
    || value >= 5
    || side.tray.length >= TRAY_MAX
    || (side.trayAge >= 2 && value >= 3)
    || (!side.rack.length && !game.deck.length)
  )) return { type: 'ship' };

  // A plan that reaches a fat or winning tray: start sorting it.
  if (plan && plan.cards.length && (plan.value >= 5 || side.score + plan.value >= TARGET)
      && side.tray.length + plan.cards.length >= 2) {
    return { type: 'play', card: plan.cards[0] };
  }

  const options = affordable(side);
  if (!options.length || side.tray.length >= TRAY_MAX) {
    return canShip(side) && value >= 3 ? { type: 'ship' } : { type: 'end' };
  }

  if (!side.tray.length) {
    // Open with a parcel that has a partner waiting in the rack:
    // same route, or a neighbouring rank for a zip run.
    const partnered = options.filter((c) => side.rack.some((o) => o !== c
      && (o.suit === c.suit || Math.abs(o.rank - c.rank) === 1)));
    return { type: 'play', card: cheapest(partnered.length ? partnered : options) };
  }

  // Tray has one parcel: complete a bonus pair if one is affordable.
  const completing = options.filter((c) => trayValue([...side.tray, c]).total >= 4);
  if (completing.length) return { type: 'play', card: cheapest(completing) };

  // Nothing lines up: sort cheap filler only when stamps are plentiful or the
  // tray has already waited a turn; otherwise bank stamps and draw fresh cards.
  if (side.stamps >= 4 || side.trayAge >= 1) return { type: 'play', card: cheapest(options) };
  return { type: 'end' };
}

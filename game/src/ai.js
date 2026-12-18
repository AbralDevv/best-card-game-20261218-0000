// The Warden telegraphs one stance a turn early: read it, counter it.
import { chargeOf, flare, flareDamage, playCard, startTurn, FLARE_AT, SURGE_AT } from './engine.js';

export const STANCES = {
  PRESS: { label: 'PRESS', color: '#ff3b52', hint: 'flares fast — hide a ward' },
  GUARD: { label: 'GUARD', color: '#38d6e0', hint: 'hides a ward — fuse big' },
  GAMBIT: { label: 'GAMBIT', color: '#c48bff', hint: 'banks to SURGE — flare now' },
};
export function chooseStance(game) {
  const { charge } = chargeOf(game.foe);
  if (charge >= FLARE_AT && charge < SURGE_AT && game.rng() < 0.55) return 'GAMBIT';
  if (game.you.lantern <= 6 || flareDamage(game.you) > 0) return game.rng() < 0.6 ? 'PRESS' : 'GUARD';
  return ['PRESS', 'GUARD', 'GAMBIT'][Math.floor(game.rng() * 3)];
}
export function foeTurn(game) {
  const foe = game.foe, you = game.you;
  startTurn(game, foe);
  const byRank = [...foe.hand].sort((a, b) => b.rank - a.rank);
  if (game.stance === 'GUARD' && !foe.ward && byRank.length) {
    playCard(game, foe, you, byRank[byRank.length - 1], true);
  }
  for (const card of [...foe.hand].sort((a, b) => b.rank - a.rank)) {
    const { charge } = chargeOf(foe);
    if (game.stance === 'GAMBIT' && charge >= SURGE_AT) break;
    if (card.cost <= foe.heat && foe.rig.length < 4) playCard(game, foe, you, card, false);
  }
  const { charge } = chargeOf(foe);
  const shouldFlare = charge >= SURGE_AT
    || (game.stance === 'PRESS' && charge >= FLARE_AT)
    || (charge >= FLARE_AT && you.lantern <= flareDamage(foe));
  if (shouldFlare) flare(game, foe, you);
  game.stance = chooseStance(game);
}

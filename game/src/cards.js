// POST HASTE cards: four postal routes, each a shape AND a colour, ranks 1-6,
// two copies of every card = a 48-card deck. No hidden information anywhere:
// both racks sit face-up on the sorting table.
export const SUITS = [
  { id: 'circle', name: 'CIRCLE', shape: '●', color: '#FF6B5E', soft: '#FFE7E2' },
  { id: 'triangle', name: 'TRIANGLE', shape: '▲', color: '#0E8F84', soft: '#D9F2EE' },
  { id: 'star', name: 'STAR', shape: '★', color: '#E79A12', soft: '#FCECCB' },
  { id: 'diamond', name: 'DIAMOND', shape: '◆', color: '#2E6FDB', soft: '#E0EBFC' },
];
export const suitOf = (card) => SUITS[card.suit];
// Stamps are the only currency: light parcels (rank 1-3) cost 1, heavy ones 2.
export const costOf = (card) => (card.rank <= 3 ? 1 : 2);
export function buildDeck() {
  const deck = [];
  let id = 0;
  for (let copy = 0; copy < 2; copy++)
    for (let suit = 0; suit < 4; suit++)
      for (let rank = 1; rank <= 6; rank++) deck.push({ id: id++, suit, rank });
  return deck;
}
export const cardLabel = (card) => `${suitOf(card).name} ${card.rank}`;

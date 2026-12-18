// The four suits: colour AND shape AND a verb each, never text alone.
export const SUITS = [
  { id: 'ember', name: 'EMBER', shape: '▲', color: '#ff6b3d', verb: '+1 flare dmg' },
  { id: 'tide', name: 'TIDE', shape: '●', color: '#38d6e0', verb: 'draw 1' },
  { id: 'thorn', name: 'THORN', shape: '✦', color: '#9be86b', verb: '+1 ward' },
  { id: 'glass', name: 'GLASS', shape: '◆', color: '#c48bff', verb: 'cuts foe charge' },
];
export const suitOf = (card) => SUITS.find((s) => s.id === card.suit);
export const costOf = (rank) => (rank <= 3 ? 1 : rank <= 6 ? 2 : 3);
let uid = 0;
export function makeCard(suit, rank) {
  return { uid: ++uid, suit, rank, cost: costOf(rank), faceDown: false };
}
export function makeDeck() {
  const deck = [];
  for (const suit of SUITS) for (let rank = 1; rank <= 10; rank++) deck.push(makeCard(suit.id, rank));
  return deck;
}
export const cardLabel = (card) => `${suitOf(card).name} ${card.rank}`;

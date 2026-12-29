export function pickDigit(previousNumber, mode = 'mixed', random = Math.random) {
  const isDouble = mode === 'double' || (mode === 'mixed' && random() < 0.5);
  const [lowest, count] = isDouble ? [10, 90] : [0, 10];
  let number;
  do number = lowest + Math.floor(random() * count);
  while (number === previousNumber);
  return number;
}

const shuffle = (items) => items
  .map((item) => [Math.random(), item])
  .sort(([first], [second]) => first - second)
  .map(([, item]) => item);

// Every color pair appears once before any pair repeats.
export function createDeck(pairs, length) {
  const deck = [];
  while (deck.length < length) deck.push(...shuffle(pairs));
  return deck.slice(0, length);
}

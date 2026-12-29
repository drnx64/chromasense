export function pickDigit(previousNumber, mode = 'mixed', random = Math.random) {
  const isDouble = mode === 'double' || (mode === 'mixed' && random() < 0.5);
  const [lowest, count] = isDouble ? [10, 90] : [0, 10];
  let number;
  do number = lowest + Math.floor(random() * count);
  while (number === previousNumber);
  return number;
}

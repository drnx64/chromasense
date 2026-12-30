import { BACKGROUND, MAXIMUM_NOISE, digitColor } from './color.js';
import { seeded } from './random.js';
import { packCircle } from './packing.js';

export const PLATE_SIZE = 444;
const MASK_SIZE = 260;
const PLATE_RADIUS = PLATE_SIZE * 0.48;
const NOISE_LEVELS = [0.7, 0.82, 0.94, 1.06, 1.18, MAXIMUM_NOISE];
const CONTROL_COLOR = [0.02, 0.02, 0.02];

function createDigitMask(digit) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = MASK_SIZE;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const fontScale = String(digit).length > 1 ? 0.62 : 0.82;
  context.font = `600 ${Math.round(MASK_SIZE * fontScale)}px "Google Sans Rounded", system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(String(digit), MASK_SIZE / 2, MASK_SIZE / 2 + 4);
  const { data } = context.getImageData(0, 0, MASK_SIZE, MASK_SIZE);
  return (column, row) => data[(row * MASK_SIZE + column) * 4 + 3] > 128;
}

const toMask = (position) =>
  Math.floor(((position - (PLATE_SIZE / 2 - PLATE_RADIUS)) / (PLATE_RADIUS * 2)) * MASK_SIZE);

const pickNoise = (random) => NOISE_LEVELS[Math.floor(random() * NOISE_LEVELS.length)];

// Random brightness per dot hides the digit from anyone who cannot see its color.
export function generatePlate({ digit, family, level, dotDensity, seed }) {
  const random = seed === undefined ? Math.random : seeded(seed);
  const isControl = family === 'control';
  const foreground = isControl ? CONTROL_COLOR : digitColor(family, level);
  const isDigit = createDigitMask(digit);
  const paint = (dot) => {
    const color = isDigit(toMask(dot.x), toMask(dot.y)) ? foreground : BACKGROUND;
    const noise = pickNoise(random);
    return { ...dot, rgb: color.map((value) => value * noise) };
  };
  return packCircle({ center: PLATE_SIZE / 2, radius: PLATE_RADIUS, density: dotDensity, random }).map(paint);
}

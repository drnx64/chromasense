import { blend, hexToRgb, jitterColor } from './color.js';
import { packCircle } from './packing.js';

export const PLATE_SIZE = 444;
const MASK_SIZE = 260;
const PLATE_RADIUS = PLATE_SIZE * 0.48;

function createDigitMask(digit) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = MASK_SIZE;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const fontScale = String(digit).length > 1 ? 0.62 : 0.82;
  context.font = `700 ${Math.round(MASK_SIZE * fontScale)}px Outfit, system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(String(digit), MASK_SIZE / 2, MASK_SIZE / 2 + 4);
  const { data } = context.getImageData(0, 0, MASK_SIZE, MASK_SIZE);
  return (column, row) => data[(row * MASK_SIZE + column) * 4 + 3] > 128;
}

const toMask = (position) =>
  Math.floor(((position - (PLATE_SIZE / 2 - PLATE_RADIUS)) / (PLATE_RADIUS * 2)) * MASK_SIZE);

export function generatePlate({ digit, axis, difficulty, dotDensity, jitter }) {
  const background = hexToRgb(axis.bgColor);
  const foreground = blend(hexToRgb(axis.fgColor), background, Math.min(0.28, difficulty * 0.06));
  const isDigit = createDigitMask(digit);
  const paint = (dot) => ({
    ...dot,
    rgb: isDigit(toMask(dot.x), toMask(dot.y))
      ? jitterColor(foreground, jitter, difficulty)
      : jitterColor(background, jitter),
  });
  return packCircle({ center: PLATE_SIZE / 2, radius: PLATE_RADIUS, density: dotDensity }).map(paint);
}

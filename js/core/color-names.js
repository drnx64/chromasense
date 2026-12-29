import { hexToRgb, rgbToHsl } from './color.js';

const HUE_NAMES = [[15, 'red'], [45, 'orange'], [65, 'yellow'], [100, 'lime'], [160, 'green'], [200, 'teal'], [255, 'blue'], [295, 'purple'], [325, 'magenta'], [350, 'pink'], [360, 'red']];

function nameMuted(hue, saturation) {
  if (saturation < 0.05) return 'gray';
  if (hue >= 60 && hue < 180) return 'sage';
  if (hue >= 270) return 'mauve';
  return 'gray';
}

export function nameColor(hex) {
  const [hue, saturation, lightness] = rgbToHsl(hexToRgb(hex));
  if (saturation < 0.21) return nameMuted(hue, saturation);
  if (hue >= 45 && hue < 100 && lightness < 0.45) return 'olive';
  if (hue >= 5 && hue < 20 && lightness > 0.55) return 'coral';
  return HUE_NAMES.find(([limit]) => hue < limit)[1];
}

export function namePair(foreground, background) {
  const front = nameColor(foreground);
  const back = nameColor(background);
  const label = front === back ? `Light ${front} on ${back}` : `${front} on ${back}`;
  return label.charAt(0).toUpperCase() + label.slice(1);
}

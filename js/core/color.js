const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));
const spread = (amount) => (Math.random() - 0.5) * 2 * amount;

export const hexToRgb = (hex) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);

export function rgbToHsl([red, green, blue]) {
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const lightness = (maximum + minimum) / 2;
  const delta = maximum - minimum;
  if (!delta) return [0, 0, lightness];
  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  const sector = maximum === red ? ((green - blue) / delta + 6) % 6
    : maximum === green ? (blue - red) / delta + 2
      : (red - green) / delta + 4;
  return [sector * 60, saturation, lightness];
}

function hslToRgb([hue, saturation, lightness]) {
  const chroma = saturation * Math.min(lightness, 1 - lightness);
  const channel = (offset) => {
    const position = (offset + hue / 30) % 12;
    return lightness - chroma * Math.max(-1, Math.min(position - 3, 9 - position, 1));
  };
  return [channel(0), channel(8), channel(4)];
}

export function jitterColor(rgb, amount, tighten = 0) {
  const [hue, saturation, lightness] = rgbToHsl(rgb);
  return hslToRgb([
    (hue + spread(amount * 0.9) + 360) % 360,
    clamp(saturation + (spread(amount * 0.9) - tighten * 2) / 100, 0.12, 0.92),
    clamp(lightness + spread(amount * 1.15) / 100, 0.24, 0.78),
  ]);
}

export const blend = (from, to, ratio) =>
  from.map((channel, index) => channel * (1 - ratio) + to[index] * ratio);

export function toCssColor(rgb, isWideGamut) {
  if (isWideGamut) return `color(display-p3 ${rgb.join(' ')})`;
  return `rgb(${rgb.map((channel) => Math.round(channel * 255)).join(' ')})`;
}

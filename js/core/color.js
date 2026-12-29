// Linear sRGB to cone response (Viénot, Brettel and Mollon, 1999).
const RGB_TO_LMS = [[17.8824, 43.5161, 4.11935], [3.45565, 27.1554, 3.86714], [0.0299566, 0.184309, 1.46709]];
const GRAY = 0.22;
export const MAXIMUM_NOISE = 1.3;

function invert([[a, b, c], [d, e, f], [g, h, i]]) {
  const determinant = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  return [
    [e * i - f * h, c * h - b * i, b * f - c * e],
    [f * g - d * i, a * i - c * g, c * d - a * f],
    [d * h - e * g, b * g - a * h, a * e - b * d],
  ].map((row) => row.map((value) => value / determinant));
}

const LMS_TO_RGB = invert(RGB_TO_LMS);
export const CONE_INDEX = { protan: 0, deutan: 1, tritan: 2 };
export const BACKGROUND = [GRAY, GRAY, GRAY];

// RGB change that excites only one cone type, scaled to the strongest the screen can show.
function coneDirection(cone) {
  const direction = LMS_TO_RGB.map((row) => row[cone]);
  const headroom = direction.map((value) => (value > 0 ? (1 / MAXIMUM_NOISE - GRAY) : GRAY) / Math.abs(value));
  const scale = Math.min(...headroom);
  return direction.map((value) => value * scale);
}

// level runs from 0 (invisible) to 1 (the screen's limit).
export function digitColor(family, level) {
  return coneDirection(CONE_INDEX[family]).map((value) => GRAY + value * level);
}

const encode = (value) => (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055);

export const toCssColor = (linear) =>
  `rgb(${linear.map((value) => Math.round(Math.min(1, Math.max(0, encode(value))) * 255)).join(' ')})`;

const GAP = 1.4;
const MINIMUM_RADIUS = 3.2;
const MAXIMUM_RADIUS = 10.5;
const ATTEMPTS = 40000;
const CELL_SIZE = MAXIMUM_RADIUS * 2 + GAP * 2;
const REFERENCE_DENSITY = 650;

const cellKey = (column, row) => `${column}:${row}`;

function createSpatialGrid(sizeScale) {
  const cellSize = CELL_SIZE * Math.max(1, sizeScale);
  const cells = new Map();
  const locate = (dot) => [Math.floor(dot.x / cellSize), Math.floor(dot.y / cellSize)];
  const touches = (first, second) =>
    Math.hypot(first.x - second.x, first.y - second.y) < first.radius + second.radius + GAP;
  const collides = (candidate) => {
    const [column, row] = locate(candidate);
    return [-1, 0, 1].some((columnStep) => [-1, 0, 1].some((rowStep) =>
      cells.get(cellKey(column + columnStep, row + rowStep))?.some((dot) => touches(dot, candidate))));
  };
  const add = (dot) => {
    const key = cellKey(...locate(dot));
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(dot);
  };
  return { collides, add };
}

// Placement must never depend on the hidden digit, or gaps and dot sizes reveal its outline.
export function packCircle({ center, radius, density, random = Math.random }) {
  const sizeScale = Math.sqrt(REFERENCE_DENSITY / density);
  const grid = createSpatialGrid(sizeScale);
  const dots = [];
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const shrink = (1 - attempt / ATTEMPTS) ** 3;
    const dotRadius = (MINIMUM_RADIUS + (MAXIMUM_RADIUS - MINIMUM_RADIUS) * shrink * (0.6 + random() * 0.4)) * sizeScale;
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * (radius - dotRadius);
    const dot = { x: center + Math.cos(angle) * distance, y: center + Math.sin(angle) * distance, radius: dotRadius };
    if (grid.collides(dot)) continue;
    grid.add(dot);
    dots.push(dot);
  }
  return dots;
}

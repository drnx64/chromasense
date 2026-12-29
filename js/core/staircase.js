// QUEST: a Bayesian estimate of the faintest color difference each cone type can read.
export const FAMILIES = ['protan', 'deutan', 'tritan'];
const UNREADABLE = 9;
const GRID = [...Array.from({ length: 30 }, (_, index) => 0.03 * (1 / 0.03) ** (index / 29)), UNREADABLE];

// Most players have typical vision, so the starting belief leans that way.
const PRIOR = GRID.map((level) => (level === UNREADABLE
  ? 0.06
  : 0.0875 * Math.exp(-(Math.log(level / 0.08) ** 2) / (2 * 0.45 ** 2)) + 0.008));

// Chance of reading a digit; the margins cover lucky guesses and slips.
const chance = (level, limit) => 0.01 + 0.95 / (1 + (limit / level) ** 4);

export function threshold({ belief }) {
  const half = belief.reduce((sum, value) => sum + value, 0) / 2;
  let total = 0;
  return GRID[belief.findIndex((value) => (total += value) >= half)];
}

export const createSession = (plates) => ({
  plates,
  count: 0,
  tracks: FAMILIES.map((family) => ({ family, seen: 0, belief: [...PRIOR] })),
});

export function nextStep(session, random = Math.random) {
  if (session.count >= session.plates) return null;
  if (session.count === 0 || session.count === Math.floor(session.plates / 2)) return { family: 'control', level: 1 };
  const fewest = Math.min(...session.tracks.map((track) => track.seen));
  const candidates = session.tracks.filter((track) => track.seen === fewest);
  const track = candidates[Math.floor(random() * candidates.length)];
  return { family: track.family, level: Math.min(1, threshold(track) * 1.25) };
}

export function record(session, step, isCorrect) {
  session.count += 1;
  const track = session.tracks.find((item) => item.family === step.family);
  if (!track) return;
  track.seen += 1;
  track.belief = track.belief.map((value, index) => {
    const read = chance(step.level, GRID[index]);
    return value * (isCorrect ? read : 1 - read);
  });
}


export const FAMILIES = ['protan', 'deutan', 'tritan'];
export const MODES = {
  quick: { perFamily: 10, reversals: Infinity },
  full: { perFamily: 30, reversals: 8 },
};
const CONTROL_AT = [0, 16];
const MINIMUM_LEVEL = 0.02;
const COARSE_STEP = 0.6;
const FINE_STEP = 1.35;
const CEILING_LIMIT = 4;

const createTrack = (family) => ({
  family, level: 1, seen: 0, streak: 0, direction: 0, reversals: [], best: null, ceilingMisses: 0,
});

export const createSession = (mode) => ({
  ...MODES[mode], count: 0, tracks: FAMILIES.map(createTrack), last: null,
});

export const isTrackDone = (session, track) => track.seen >= session.perFamily
  || track.reversals.length >= session.reversals
  || track.ceilingMisses >= CEILING_LIMIT;

export function nextStep(session, random = Math.random) {
  const open = session.tracks.filter((track) => !isTrackDone(session, track));
  if (!open.length) return null;
  if (CONTROL_AT.includes(session.count)) return { family: 'control', level: 1 };
  const fewest = Math.min(...open.map((track) => track.seen));
  const candidates = open.filter((track) => track.seen === fewest);
  const track = candidates[Math.floor(random() * candidates.length)];
  return { family: track.family, level: track.level };
}

function move(track, direction) {
  if (track.direction && track.direction !== direction) track.reversals.push(track.level);
  track.direction = direction;
}

// Two correct in a row makes the digit fainter; one miss makes it stronger.
export function record(session, step, isCorrect) {
  session.count += 1;
  const track = session.tracks.find((item) => item.family === step.family);
  if (!track) return;
  track.seen += 1;
  if (!isCorrect) {
    if (track.level === 1) track.ceilingMisses += 1;
    track.streak = 0;
    move(track, 1);
    track.level = Math.min(1, track.level * FINE_STEP);
    return;
  }
  track.best = Math.min(track.best ?? 1, track.level);
  track.streak += 1;
  const isCoarse = track.direction !== 1 && !track.reversals.length;
  if (!isCoarse && track.streak < 2) return;
  track.streak = 0;
  move(track, -1);
  track.level = Math.max(MINIMUM_LEVEL, track.level * (isCoarse ? COARSE_STEP : 1 / FINE_STEP));
}

// Geometric mean of the turning points. null means the digit was never read.
export function threshold(track) {
  if (track.best === null) return null;
  const points = track.reversals.length > 2 ? track.reversals.slice(1) : track.reversals;
  if (!points.length) return track.best;
  return Math.exp(points.reduce((sum, value) => sum + Math.log(value), 0) / points.length);
}

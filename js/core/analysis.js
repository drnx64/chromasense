import { CVD_TYPES } from '../config/cvd-types.js';
import { FAMILIES, createSession, record, probabilityRaised, threshold } from './staircase.js';

const MINIMUM_SEEN = 6;
const WEAK = 0.25;
const MODERATE = 0.4;
const STRONG = 0.6;
const BLIND = 0.9;
const CLEAR_MARGIN = 1.25;
const STEMS = { protan: 'protan', deutan: 'deuteran', tritan: 'tritan' };

const findType = (id) => CVD_TYPES.find((type) => type.id === id);

function rate(track) {
  const value = threshold(track);
  const isBlind = value >= BLIND;
  const grade = isBlind ? 'Not readable' : value >= STRONG ? 'Strong' : value >= MODERATE ? 'Moderate' : value >= WEAK ? 'Mild' : 'Typical';
  return { family: track.family, seen: track.seen, value, grade, isBlind, isRaised: value >= WEAK,
    probability: probabilityRaised(track) };
}

function toType({ family, isBlind, grade }) {
  const type = findType(`${STEMS[family]}${isBlind ? 'opia' : 'omaly'}`);
  const subtype = type.subtypes?.find(({ id }) => id.endsWith(grade.toLowerCase()));
  return { ...type, subtype };
}

const nameOf = (type) => type.subtype?.name ?? type.name;

function judge(scores) {
  const [protan, deutan, tritan] = scores;
  if (scores.every((score) => score.isBlind)) {
    return { title: 'Possible total color blindness', types: [findType('rod_monochromacy')] };
  }
  const redGreen = [protan, deutan].filter((score) => score.isRaised).sort((first, second) => second.value - first.value);
  const isUnclear = redGreen.length === 2 && redGreen[0].value / redGreen[1].value < CLEAR_MARGIN;
  const types = (isUnclear ? redGreen : redGreen.slice(0, 1)).map(toType);
  const names = isUnclear ? ['red-green color blindness'] : types.map(nameOf);
  if (tritan.isRaised) {
    types.push(toType(tritan));
    names.push(nameOf(types.at(-1)));
  }
  if (!types.length) return { title: 'No color blindness detected', types: [findType('normal_trichromacy')] };
  return { title: `Possible ${names.join(' + ')}`, types };
}

// Rebuilds the probability curves from saved answers, so old runs use current cutoffs.
export function rescore(trials) {
  const session = createSession(0);
  for (const trial of trials) record(session, trial, trial.correct);
  return session;
}

export function carelessFlags(trials) {
  const flags = [];
  if (trials.filter((trial) => !trial.correct && trial.reactionMs < 500).length >= 3) flags.push('Several very fast misses');
  let run = 0;
  if (trials.some((trial) => (run = trial.answer === 'unsure' ? run + 1 : 0) >= 6)) flags.push('A long run of Unsure');
  return flags;
}

export function summarize(trials, session) {
  const scores = session.tracks.map(rate);
  const controls = trials.filter((trial) => trial.family === 'control');
  const isUnreliable = controls.some((trial) => !trial.correct);
  const isShort = session.tracks.some((track) => track.seen < MINIMUM_SEEN);
  const verdict = isUnreliable
    ? { title: 'No result: a check plate was missed', types: [] }
    : isShort ? { title: 'Not enough plates for a result', types: [] } : judge(scores);
  return {
    ...verdict,
    scores,
    flags: carelessFlags(trials),
    families: FAMILIES,
    total: trials.length,
    totalMs: trials.reduce((sum, trial) => sum + trial.reactionMs, 0),
    accuracy: Math.round((trials.filter((trial) => trial.correct).length / trials.length) * 100),
  };
}

export const faintness = (summary) => summary.scores.reduce((sum, score) => sum + Math.min(1, score.value), 0) / 3;

export function misreads(trials) {
  const counts = new Map();
  for (const { digit, answer, correct } of trials) {
    if (correct || !/^\d+$/.test(answer)) continue;
    const key = `${digit} read as ${answer}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 8);
}

export function speedByFaintness(trials) {
  return [['Faint', 0, 0.15], ['Medium', 0.15, 0.4], ['Strong', 0.4, 2]].map(([name, low, high]) => {
    const times = trials.filter((t) => t.family !== 'control' && t.correct && t.level >= low && t.level < high)
      .map((t) => t.reactionMs).sort((a, b) => a - b);
    return [name, times.length ? `${(times[Math.floor(times.length / 2)] / 1000).toFixed(2)} s` : 'none read', times.length];
  });
}

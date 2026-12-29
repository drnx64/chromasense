import { CVD_TYPES } from '../config/cvd-types.js';
import { FAMILIES, threshold } from './staircase.js';

const MINIMUM_SEEN = 8;
const WEAK = 0.25;
const MODERATE = 0.4;
const STRONG = 0.6;
const BLIND = 0.9;
const CLEAR_MARGIN = 1.25;
const STEMS = { protan: 'protan', deutan: 'deuteran', tritan: 'tritan' };

const findType = (id) => CVD_TYPES.find((type) => type.id === id);

function rate(track) {
  const value = threshold(track) ?? 1;
  const isBlind = value >= BLIND;
  const grade = isBlind ? 'Not readable' : value >= STRONG ? 'Strong' : value >= MODERATE ? 'Moderate' : value >= WEAK ? 'Mild' : 'Typical';
  return { family: track.family, seen: track.seen, value, grade, isBlind, isRaised: value >= WEAK };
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

export function summarize(trials, session) {
  const scores = session.tracks.map(rate);
  const controls = trials.filter((trial) => trial.family === 'control');
  const isUnreliable = controls.some((trial) => !trial.correct);
  const isShort = session.tracks.some((track) => track.seen < MINIMUM_SEEN && track.ceilingMisses < 4);
  const verdict = isUnreliable
    ? { title: 'No result: a check plate was missed', types: [] }
    : isShort ? { title: 'Not enough plates for a result', types: [] } : judge(scores);
  return {
    ...verdict,
    scores,
    families: FAMILIES,
    isQuick: session.perFamily === 10,
    total: trials.length,
    totalMs: trials.reduce((sum, trial) => sum + trial.reactionMs, 0),
    accuracy: Math.round((trials.filter((trial) => trial.correct).length / trials.length) * 100),
  };
}

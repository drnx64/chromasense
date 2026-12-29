import { namePair } from './color-names.js';

const sumTime = (trials) => trials.reduce((sum, trial) => sum + trial.reactionMs, 0);

function groupByColor(trials) {
  const groups = new Map();
  for (const trial of trials) {
    const name = namePair(trial.fgColor, trial.bgColor);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(trial);
  }
  return groups;
}

function describeColor([name, trials]) {
  const [{ fgColor, bgColor }] = trials;
  const totalMs = sumTime(trials);
  const missed = trials.filter((trial) => !trial.correct).length;
  return { name, fgColor, bgColor, seen: trials.length, missed, totalMs, averageMs: totalMs / trials.length };
}

const byDifficulty = (first, second) =>
  second.missed / (second.seen + 1) - first.missed / (first.seen + 1) || second.averageMs - first.averageMs;

export function summarize(trials, slowThresholdMs) {
  const colors = [...groupByColor(trials)].map(describeColor).sort(byDifficulty);
  const [hardest] = colors;
  return {
    colors,
    hasWeakColor: hardest.missed > 0 || hardest.averageMs >= slowThresholdMs,
    total: trials.length,
    totalMs: sumTime(trials),
    accuracy: Math.round((trials.filter((trial) => trial.correct).length / trials.length) * 100),
  };
}

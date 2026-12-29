const UNANSWERED = ['unsure', 'nothing', 'timeout'];

export const createStats = (axes) => new Map(axes.map((axis) => [axis.id, {
  axis, seen: 0, correct: 0, unanswered: 0, slowCount: 0, totalMs: 0,
  weight: 1, suspicion: 0, difficulty: 0,
}]));

export function pickAxis(stats, random = Math.random) {
  const entries = [...stats.values()];
  const weightOf = (entry) => Math.max(0.25, entry.weight);
  let remaining = random() * entries.reduce((sum, entry) => sum + weightOf(entry), 0);
  return (entries.find((entry) => (remaining -= weightOf(entry)) <= 0) ?? entries.at(-1)).axis;
}

export function pickDigit(previousNumber, mode = 'mixed', random = Math.random) {
  const isDouble = mode === 'double' || (mode === 'mixed' && random() < 0.5);
  const [lowest, count] = isDouble ? [10, 90] : [0, 10];
  let number;
  do number = lowest + Math.floor(random() * count);
  while (number === previousNumber);
  return number;
}

function reward(entry, isSlow) {
  if (isSlow) {
    entry.weight = Math.min(5, entry.weight + 0.65);
    entry.suspicion += 0.9;
    return;
  }
  entry.weight = Math.max(0.35, entry.weight * 0.78);
  entry.suspicion = Math.max(0, entry.suspicion - 0.35);
  entry.difficulty = Math.min(4, entry.difficulty + 0.5);
}

function penalize(entry, isSlow) {
  const penalty = isSlow ? 1.45 : 1;
  entry.weight = Math.min(6, entry.weight + 1.25 * penalty);
  entry.suspicion += 1.6 * penalty;
  entry.difficulty = Math.max(0, entry.difficulty - 1);
}

export function recordTrial(entry, trial) {
  entry.seen += 1;
  entry.totalMs += trial.reactionMs;
  entry.slowCount += trial.slow ? 1 : 0;
  entry.correct += trial.correct ? 1 : 0;
  entry.unanswered += UNANSWERED.includes(trial.answer) ? 1 : 0;
  if (trial.correct) return reward(entry, trial.slow);
  return penalize(entry, trial.slow);
}

export const shouldStopEarly = (entry, config) =>
  config.earlyStop && entry.seen >= 4 && entry.suspicion >= config.earlyStopThreshold;

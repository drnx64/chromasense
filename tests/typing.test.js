import test from 'node:test';
import assert from 'node:assert';
import { carelessFlags, typingStats, weaknessPercent } from '../js/core/analysis.js';

const trial = (overrides) => ({
  trialNumber: 1, family: 'protan', level: 0.5, digit: '1', answer: '1', correct: true,
  reactionMs: 700, firstKeyMs: 700, lastKeyMs: 1700, typingMs: 1200, keyCount: 1,
  inputMethod: 'keyboard', clearCount: 0, ...overrides,
});

test('weakness percentages clamp to a 0-100 scale', () => {
  assert.equal(weaknessPercent({ value: 0.894 }), 89);
  assert.equal(weaknessPercent({ value: 0.08 }), 8);
  assert.equal(weaknessPercent({ value: 9 }), 100);
});

test('typing stats separate fast slips from slow misses', () => {
  const trials = [
    trial({ trialNumber: 1 }),
    trial({ trialNumber: 2, digit: '2', answer: '5', correct: false, firstKeyMs: 300, lastKeyMs: 300, typingMs: 500, reactionMs: 300 }),
    trial({ trialNumber: 3, digit: '3', answer: '8', correct: false, firstKeyMs: 800, lastKeyMs: 800, typingMs: 4000, reactionMs: 800 }),
    trial({ trialNumber: 4, digit: '4', correct: true, typingMs: 3800, clearCount: 1, inputMethod: 'pointer' }),
  ];
  const stats = typingStats(trials);
  assert.equal(stats.digitAnswers, 4);
  assert.equal(stats.quickMisses, 1);
  assert.equal(stats.slowMisses, 1);
  assert.equal(stats.slowCorrect, 1);
  assert.equal(stats.corrected, 1);
  assert.equal(stats.keyboardAnswers, 3);
  assert.equal(stats.pointerAnswers, 1);
  assert.ok(stats.keysPerSecondMedian > 0);
  assert.deepEqual(carelessFlags(trials), []);
  assert.deepEqual(carelessFlags([
    trial({ correct: false, answer: '5', firstKeyMs: 250 }),
    trial({ correct: false, answer: '6', firstKeyMs: 300 }),
  ]), ['Several fast incorrect answers']);
});

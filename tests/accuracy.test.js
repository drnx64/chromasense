import test from 'node:test';
import assert from 'node:assert';
import { createSession, nextStep, record } from '../js/core/staircase.js';
import { summarize } from '../js/core/analysis.js';
import { seeded } from '../js/core/random.js';

// Simulated player: reads a digit when the color difference beats their limit.
function play(limits, plates, seed) {
  const random = seeded(seed);
  const session = createSession(plates);
  const trials = [];
  for (let step; (step = nextStep(session, random));) {
    const limit = limits[step.family] ?? 0.08;
    const correct = step.family === 'control' || random() < 0.01 + 0.95 / (1 + (limit / step.level) ** 4);
    record(session, step, correct);
    trials.push({ ...step, correct, answer: '1', reactionMs: 1500 });
  }
  return { title: summarize(trials, session).title, count: trials.length };
}

const PLAYERS = [['typical', {}, /No color/], ['protan', { protan: 0.7 }, /[Pp]rot/], ['deutan', { deutan: 0.7 }, /[Dd]eut/], ['tritan', { tritan: 0.7 }, /[Tt]rit/]];

test('mild cases, auto vs 44 plates', (t) => {
  for (const family of ['protan', 'deutan', 'tritan']) {
    for (const plates of [0, 44]) {
      const runs = Array.from({ length: 200 }, (_, seed) => play({ [family]: 0.35 }, plates, seed + 1));
      const hits = runs.filter((run) => !/No color/.test(run.title)).length / runs.length;
      t.diagnostic(`mild ${family} ${plates || 'auto'}: flagged ${hits}, plates ${runs.reduce((s, r) => s + r.count, 0) / runs.length}`);
    }
  }
});

for (const plates of [0, 32]) {
  for (const [name, limits, expected] of PLAYERS) {
    test(`${name}, ${plates || 'auto'} plates`, (t) => {
      const runs = Array.from({ length: 200 }, (_, seed) => play(limits, plates, seed + 1));
      const hits = runs.filter((run) => expected.test(run.title)).length / runs.length;
      t.diagnostic(`accuracy ${hits}, mean plates ${runs.reduce((sum, run) => sum + run.count, 0) / runs.length}`);
      assert.ok(hits >= 0.85, `accuracy ${hits}`);
    });
  }
}

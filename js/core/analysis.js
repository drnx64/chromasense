import { CVD_TYPES } from '../config/cvd-types.js';

const MINIMUM_PLATES = 12;
const FLAG_RATE = 0.3;
const SEVERE_RATE = 0.7;

const findType = (id) => CVD_TYPES.find((type) => type.id === id);

function score(trials, families) {
  const matching = trials.filter((trial) => families.includes(trial.family));
  const missed = matching.filter((trial) => !trial.correct).length;
  return { seen: matching.length, missed, rate: matching.length ? missed / matching.length : 0 };
}

const isFlagged = ({ missed, rate }) => missed >= 2 && rate >= FLAG_RATE;

function redGreenType(protan, deutan) {
  if (protan.rate === deutan.rate) return null;
  const [worst, stem] = protan.rate > deutan.rate ? [protan, 'protan'] : [deutan, 'deuteran'];
  return findType(`${stem}${worst.rate >= SEVERE_RATE ? 'opia' : 'omaly'}`);
}

function judge(trials, scores) {
  if (trials.length < MINIMUM_PLATES) return { title: 'Not enough plates for a result', types: [] };
  const { redGreen, blueYellow, protan, deutan } = scores;
  if (redGreen.rate >= SEVERE_RATE && blueYellow.rate >= SEVERE_RATE) {
    return { title: 'Possible total color blindness', types: [findType('rod_monochromacy')] };
  }
  const types = [];
  if (isFlagged(redGreen)) {
    const type = redGreenType(protan, deutan);
    types.push(...(type ? [type] : [findType('protanomaly'), findType('deuteranomaly')]));
  }
  if (isFlagged(blueYellow)) types.push(findType(blueYellow.rate >= SEVERE_RATE ? 'tritanopia' : 'tritanomaly'));
  if (!types.length) return { title: 'No color blindness detected', types: [findType('normal_trichromacy')] };
  const isUnclear = isFlagged(redGreen) && !redGreenType(protan, deutan);
  const names = types.map((type) => type.name);
  const title = isUnclear
    ? ['Red-green color blindness', ...names.slice(2)].join(' + ')
    : names.join(' + ');
  return { title: `Possible ${title}`, types };
}

export function summarize(trials) {
  const scores = {
    protan: score(trials, ['protan']),
    deutan: score(trials, ['deutan']),
    redGreen: score(trials, ['protan', 'deutan']),
    blueYellow: score(trials, ['tritan']),
  };
  return {
    ...judge(trials, scores),
    scores,
    total: trials.length,
    totalMs: trials.reduce((sum, trial) => sum + trial.reactionMs, 0),
    accuracy: Math.round((trials.filter((trial) => trial.correct).length / trials.length) * 100),
  };
}

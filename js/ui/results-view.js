import { misreads, speedByFaintness, typingStats, weaknessPercent } from '../core/analysis.js';
import { createFingerprint } from './fingerprint.js';
import { exportCsv, exportJson } from '../core/export.js';
import { burstDots } from './celebration.js';
import { createButton, createElement, createIcon, reveal } from './dom.js';

const toSeconds = (milliseconds) => `${(milliseconds / 1000).toFixed(2)} s`;
const toOptionalSeconds = (milliseconds) => Number.isFinite(milliseconds) ? toSeconds(milliseconds) : '—';
const RING_CIRCUMFERENCE = 2 * Math.PI * 48;

const CONES = [
  { family: 'protan', label: 'Red weakness', colorVar: '--cone-red' },
  { family: 'deutan', label: 'Green weakness', colorVar: '--cone-green' },
  { family: 'tritan', label: 'Blue weakness', colorVar: '--cone-blue' },
];

function createSwatches(pairs) {
  const list = createElement('ul', '', 'swatches');
  list.append(...pairs.map(({ figure, background, label }) => {
    const swatch = createElement('i');
    swatch.style.background = `radial-gradient(circle, ${figure} 0 45%, ${background} 47%)`;
    swatch.setAttribute('aria-hidden', 'true');
    const item = createElement('li');
    item.append(swatch, createElement('span', label));
    return item;
  }));
  return list;
}

function createTypeResult(type) {
  const block = createElement('article', '', 'type-result');
  block.append(createElement('h3', type.subtype?.name ?? type.name), createElement('p', type.subtype?.description ?? type.description));
  if (type.example_plate_pairs.length) {
    block.append(createElement('h4', 'Colors for this type'), createSwatches(type.example_plate_pairs));
  }
  return block;
}

function createTrichromacyStatus({ types }) {
  const isNormal = types.some((type) => type.id === 'normal_trichromacy');
  const hasResult = types.length > 0;
  const line = createElement('div', '', `trichromacy-status ${isNormal ? 'is-normal' : 'is-atypical'}`);
  line.append(createIcon(isNormal ? 'check' : 'alert', 22));
  const copy = createElement('div');
  const title = !hasResult ? 'No trichromacy result yet'
    : isNormal ? 'Normal trichromacy — no color blindness detected' : 'Normal trichromacy not indicated';
  const detail = !hasResult ? 'A check plate was missed, so this run cannot classify your color vision. Retake the test to get a result.'
    : isNormal ? 'All three cone types are responding within the typical range.' : 'Review the likely type below, or retake the test if anything feels off.';
  copy.append(createElement('strong', title), createElement('span', detail));
  line.append(copy);
  return line;
}

function createConeVisual(scores) {
  const section = createElement('section', '', 'cone-panel');
  section.setAttribute('aria-label', 'Red, green, and blue weakness percentages');
  const visual = createElement('div', '', 'cone-visual');
  const byFamily = new Map(scores.map((score) => [score.family, score]));
  section.append(visual);
  for (const cone of CONES) {
    const score = byFamily.get(cone.family);
    const percent = score ? weaknessPercent(score) : 0;
    const card = createElement('div', '', 'cone-card');
    card.style.setProperty('--cone', `var(${cone.colorVar})`);
    card.setAttribute('role', 'group');
    card.setAttribute('aria-label', `${cone.label}: ${percent} percent, ${score?.grade ?? 'unavailable'}`);
    const ring = createElement('div', '', 'cone-ring');
    const offset = RING_CIRCUMFERENCE * (1 - percent / 100);
    ring.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="cone-track" cx="60" cy="60" r="48"/><circle class="cone-fill" cx="60" cy="60" r="48" stroke-dasharray="${RING_CIRCUMFERENCE.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"/></svg>`;
    ring.append(createElement('strong', `${percent}%`));
    card.append(ring, createElement('span', cone.label, 'cone-name'), createElement('span', score?.grade ?? 'No data', 'cone-grade'));
    visual.append(card);
  }
  section.append(createElement('p', 'Weakness on a 0–100 scale from the faintest color difference you could read. Lower is better.', 'cone-note'));
  return section;
}

function createVerdict(summary, onReplay) {
  const { title, types, scores, flags } = summary;
  const verdict = createElement('section', '', 'verdict');
  const eyebrow = createElement('p', '', 'result-eyebrow');
  eyebrow.append(createIcon('sparkles', 15), createElement('span', 'Your color result'));
  const heading = createElement('h2', title);
  heading.id = 'results-title';
  heading.tabIndex = -1;
  verdict.append(eyebrow, heading, createConeVisual(scores), createTrichromacyStatus({ types }));
  if (flags.length) {
    const warnings = createElement('div', '', 'verdict-flags');
    warnings.append(...flags.map((flag) => {
      const warning = createElement('p', '', 'warning');
      warning.append(createIcon('alert', 18), createElement('span', `${flag}. Consider retaking the test.`));
      return warning;
    }));
    verdict.append(warnings);
  }
  verdict.append(...types.map(createTypeResult));
  verdict.append(createElement('p', 'Screening only, not a diagnosis. Confirm with an eye doctor.', 'disclaimer'));
  verdict.append(createButton('Retake test', onReplay, 'button button-primary button-large retake', 'refresh'));
  return verdict;
}

const GROUPS = { protan: 'Red (protan)', deutan: 'Green (deutan)', tritan: 'Blue (tritan)', control: 'Check plate' };

// Lower is better: it is the faintest color difference the player could still read.
function createScores(scores) {
  return createTable('Your thresholds (lower is better)', ['Group', 'Threshold', 'Reading'],
    scores.map(({ family, value, grade, isBlind }) => [GROUPS[family], isBlind ? '-' : `${Math.round(value * 100)}%`, grade]));
}

function createStatistics({ accuracy, total, totalMs }) {
  const grid = createElement('div', '', 'stat-grid');
  const values = [['Accuracy', `${accuracy}%`], ['Plates', total], ['Total time', `${(totalMs / 1000).toFixed(1)} s`]];
  grid.append(...values.map(([label, value], index) => {
    const stat = createElement('div', '', 'stat');
    stat.append(createElement('span', label), createElement('strong', String(value)));
    return reveal(stat, index + 5);
  }));
  return grid;
}

function createTypingPanel(summary, trials) {
  const typing = summary.typing ?? typingStats(trials);
  const panel = createElement('div', '', 'typing-panel');
  const heading = createElement('h3');
  heading.append(createIcon('clock', 18), createElement('span', 'Typing and response tracking'));
  panel.append(heading);
  const grid = createElement('div', '', 'typing-grid');
  const speed = Number.isFinite(typing.keysPerSecondMedian) ? `${typing.keysPerSecondMedian.toFixed(1)} keys/s` : '—';
  const values = [
    ['First digit (median)', toOptionalSeconds(typing.firstKeyMedianMs)],
    ['Typing time (median)', toOptionalSeconds(typing.typingMedianMs)],
    ['Typing speed', speed],
    ['Answer edits', String(typing.corrected)],
    ['Fast misses', String(typing.quickMisses)],
    ['Slow misses', String(typing.slowMisses)],
  ];
  grid.append(...values.map(([label, value]) => {
    const stat = createElement('div', '', 'stat');
    stat.append(createElement('span', label), createElement('strong', value));
    return stat;
  }));
  const notes = [`${typing.digitAnswers} numeric answer${typing.digitAnswers === 1 ? '' : 's'} tracked locally on this device.`];
  if (typing.keyboardAnswers || typing.pointerAnswers) notes.push(`Keyboard: ${typing.keyboardAnswers}, on-screen keypad: ${typing.pointerAnswers}.`);
  if (typing.corrected) notes.push(`You edited ${typing.corrected} answer${typing.corrected === 1 ? '' : 's'} while typing.`);
  if (typing.quickMisses) notes.push(`${typing.quickMisses} fast incorrect answer${typing.quickMisses === 1 ? '' : 's'} — quick misses can be slips, so check the number before submitting.`);
  if (typing.slowMisses) notes.push(`${typing.slowMisses} slow incorrect answer${typing.slowMisses === 1 ? '' : 's'} — took 2.5 s or more to type, often a genuinely hard plate rather than a slip.`);
  if (typing.slowCorrect) notes.push(`${typing.slowCorrect} correct answer${typing.slowCorrect === 1 ? '' : 's'} took 3 s or more to type.`);
  notes.push('Only timing numbers are saved with this run, in this browser. Nothing is sent to a server.');
  panel.append(grid, createElement('p', notes.join(' '), 'muted typing-note'));
  return panel;
}

function createRow(values, tag) {
  const row = createElement('tr');
  row.append(...values.map((value) => createElement(tag, String(value))));
  return row;
}

function createTable(title, headings, rows) {
  const section = createElement('div', '', 'detail-block');
  const wrapper = createElement('div', '', 'table-scroll');
  const table = createElement('table');
  wrapper.tabIndex = 0;
  table.append(createRow(headings, 'th'), ...rows.map((row) => createRow(row, 'td')));
  wrapper.append(table);
  section.append(createElement('h3', title), wrapper);
  return reveal(section, 8);
}

const createTrialTable = (trials) => createTable('Every answer',
  ['#', 'Group', 'Number', 'You said', 'Result', 'Time', 'Typing', 'Keys/s', 'Edits'],
  trials.map((trial) => {
    const speed = Number.isFinite(trial.typingMs) && trial.typingMs >= 150 && trial.keyCount
      ? `${(trial.keyCount / (trial.typingMs / 1000)).toFixed(1)}`
      : '—';
    return [trial.trialNumber, GROUPS[trial.family], trial.digit, trial.answer,
      trial.correct ? 'Correct' : 'Missed', toSeconds(trial.reactionMs), toOptionalSeconds(trial.typingMs), speed, trial.clearCount ?? 0];
  }));

function createActions(session) {
  const actions = createElement('div', '', 'button-row');
  actions.append(
    createButton('Export JSON', () => exportJson(session), 'button', 'file'),
    createButton('Export CSV', () => exportCsv(session), 'button', 'file'),
    createButton('Print report', () => { document.querySelector('.more').open = true; print(); }, 'button', 'print'),
  );
  return actions;
}

function createDetails(session, summary) {
  const details = createElement('details', '', 'more');
  const confusions = summary.types.filter((type) => type.common_confusions.length)
    .map((type) => createElement('p', `${type.name} often confuses: ${type.common_confusions.join(', ')}.`, 'muted'));
  details.append(createElement('summary', 'Scores, typing and every answer'),
    createTypingPanel(summary, session.trials),
    ...confusions,
    createScores(summary.scores),
    createTable('Speed on correct answers', ['Plates', 'Typical time', 'Count'], speedByFaintness(session.trials)),
    createTable('Misread numbers', ['Mix-up', 'Times'], misreads(session.trials)),
    createStatistics(summary),
    createTrialTable(session.trials),
    createActions(session));
  return details;
}

export function renderResults(container, { session, summary, onReplay }) {
  const top = createElement('div', '', 'results-top');
  const verdict = createVerdict(summary, onReplay);
  top.append(verdict, createFingerprint(session, summary));
  container.replaceChildren(top, createDetails(session, summary));
  scrollTo(0, 0);
  burstDots(verdict, ['#fb7185', '#34d399', '#fbbf24']);
  container.querySelector('#results-title')?.focus({ preventScroll: true });
}

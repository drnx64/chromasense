import { exportCsv, exportJson } from '../core/export.js';
import { burstDots } from './celebration.js';
import { createButton, createElement, reveal } from './dom.js';

const toSeconds = (milliseconds) => `${(milliseconds / 1000).toFixed(2)} s`;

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
  if (type.subtype) block.append(createElement('p', type.description, 'muted'));
  if (type.example_plate_pairs.length) {
    block.append(createElement('h4', 'Colors for this type'), createSwatches(type.example_plate_pairs));
  }
  if (type.common_confusions.length) {
    block.append(createElement('h4', 'Often confused'), createElement('p', type.common_confusions.join(', ')));
  }
  return block;
}

function createVerdict({ title, types, isQuick }) {
  const verdict = createElement('div', '', 'verdict');
  const heading = createElement('h2', title);
  heading.id = 'results-title';
  heading.tabIndex = -1;
  const disclaimer = createElement('p',
    'This is a screening game, not a diagnosis. Screens show color differently and this test can be wrong. Please see an eye doctor for a proper color vision test.',
    'warning');
  verdict.append(createElement('p', isQuick ? 'Your result (quick test, less reliable)' : 'Your result', 'muted'), heading, disclaimer, ...types.map(createTypeResult));
  return verdict;
}

const GROUPS = { protan: 'Red (protan)', deutan: 'Green (deutan)', tritan: 'Blue (tritan)', control: 'Check plate' };

// Lower is better: it is the faintest color difference the player could still read.
function createScores(scores) {
  return createTable('Your thresholds (lower is better)', ['Group', 'Threshold', 'Reading'],
    scores.map(({ family, value, grade, isBlind }) => [GROUPS[family], isBlind ? '—' : `${Math.round(value * 100)}%`, grade]));
}

function createStatistics({ accuracy, total, totalMs }) {
  const grid = createElement('div', '', 'stat-grid');
  const values = [['Accuracy', `${accuracy}%`], ['Plates', total], ['Total time', `${(totalMs / 1000).toFixed(1)} s`]];
  grid.append(...values.map(([label, value], index) => {
    const stat = createElement('div', label, 'stat');
    stat.append(createElement('strong', String(value)));
    return reveal(stat, index + 5);
  }));
  return grid;
}

function createRow(values, tag) {
  const row = createElement('tr');
  row.append(...values.map((value) => createElement(tag, String(value))));
  return row;
}

function createTable(title, headings, rows) {
  const section = createElement('div', '', 'details');
  const wrapper = createElement('div', '', 'table-scroll');
  const table = createElement('table');
  wrapper.tabIndex = 0;
  table.append(createRow(headings, 'th'), ...rows.map((row) => createRow(row, 'td')));
  wrapper.append(table);
  section.append(createElement('h3', title), wrapper);
  return reveal(section, 8);
}

const createTrialTable = (trials) => createTable('Every answer',
  ['#', 'Group', 'Number', 'You said', 'Result', 'Time'],
  trials.map((trial) => [trial.trialNumber, GROUPS[trial.family], trial.digit, trial.answer,
    trial.correct ? 'Correct' : 'Missed', toSeconds(trial.reactionMs)]));

function createActions(session, onReplay) {
  const actions = createElement('div', '', 'button-row');
  actions.append(
    createButton('Retake test', onReplay, 'button button-primary'),
    createButton('Export JSON', () => exportJson(session)),
    createButton('Export CSV', () => exportCsv(session)),
  );
  return actions;
}

export function renderResults(container, { session, summary, onReplay }) {
  container.replaceChildren(
    createVerdict(summary), createScores(summary.scores), createStatistics(summary),
    createActions(session, onReplay), createTrialTable(session.trials),
  );
  scrollTo(0, 0);
  burstDots(container.querySelector('.verdict'), ['#fb7185', '#34d399', '#fbbf24']);
  container.querySelector('#results-title').focus({ preventScroll: true });
}

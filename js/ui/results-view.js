import { misreads, speedByFaintness } from '../core/analysis.js';
import { createFingerprint } from './fingerprint.js';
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
  if (type.example_plate_pairs.length) {
    block.append(createElement('h4', 'Colors for this type'), createSwatches(type.example_plate_pairs));
  }
  return block;
}

const WEAKNESS = { protan: 'Red-weak', deutan: 'Green-weak', tritan: 'Blue-weak' };

function createVerdict({ title, types, scores, flags }) {
  const confidence = types.length ? scores.map(({ family, probability }) =>
    createElement('p', `${WEAKNESS[family]}: ${Math.round(probability * 100)}% likely`)) : [];
  if (confidence.length) confidence.push(createElement('p', 'Model confidence, not a medical probability.', 'muted'));
  confidence.push(...flags.map((flag) => createElement('p', `${flag}. Consider retaking the test.`, 'warning')));
  const verdict = createElement('div', '', 'verdict');
  const heading = createElement('h2', title);
  heading.id = 'results-title';
  heading.tabIndex = -1;
  const disclaimer = createElement('p', 'Screening only, not a diagnosis. Confirm with an eye doctor.', 'disclaimer');
  verdict.append(createElement('p', 'Your result', 'muted'), heading, ...confidence, disclaimer, ...types.map(createTypeResult));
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

function createActions(session) {
  const actions = createElement('div', '', 'button-row');
  actions.append(
    createButton('Export JSON', () => exportJson(session)),
    createButton('Export CSV', () => exportCsv(session)),
    createButton('Print report', () => { document.querySelector('.more').open = true; print(); }),
  );
  return actions;
}

function createDetails(session, summary) {
  const details = createElement('details', '', 'more');
  const confusions = summary.types.filter((type) => type.common_confusions.length)
    .map((type) => createElement('p', `${type.name} often confuses: ${type.common_confusions.join(', ')}`));
  details.append(createElement('summary', 'Scores and answers'), ...confusions,
    createScores(summary.scores),
    createTable('Speed on correct answers', ['Plates', 'Typical time', 'Count'], speedByFaintness(session.trials)),
    createTable('Misread numbers', ['Mix-up', 'Times'], misreads(session.trials)), createStatistics(summary), createTrialTable(session.trials),
    createActions(session));
  return details;
}

export function renderResults(container, { session, summary, onReplay }) {
  const retake = createButton('Retake test', onReplay, 'button button-primary button-large retake');
  container.replaceChildren(createVerdict(summary), ...(summary.types.length ? [createFingerprint(session, summary)] : []), retake, createDetails(session, summary));
  scrollTo(0, 0);
  burstDots(container.querySelector('.verdict'), ['#fb7185', '#34d399', '#fbbf24']);
  container.querySelector('#results-title').focus({ preventScroll: true });
}

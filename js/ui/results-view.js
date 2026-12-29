import { exportCsv, exportJson } from '../core/export.js';
import { namePair } from '../core/color-names.js';
import { burstDots, countUp } from './celebration.js';
import { createTypeGuide } from './types-view.js';
import { createButton, createElement, reveal } from './dom.js';

const toSeconds = (milliseconds) => `${(milliseconds / 1000).toFixed(2)} s`;
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function createPairPreview({ fgColor, bgColor }) {
  const preview = createElement('div', '', 'pair-preview');
  preview.setAttribute('aria-hidden', 'true');
  for (const color of [bgColor, fgColor]) {
    const dot = createElement('i');
    dot.style.background = color;
    preview.append(dot);
  }
  return preview;
}

function describeVerdict({ hasWeakColor, colors: [hardest] }) {
  if (!hasWeakColor) return ['No clear weak color', 'You read every color pair quickly and correctly. The three slowest are below.'];
  const evidence = `You missed ${hardest.missed} of ${plural(hardest.seen, 'plate')} and averaged ${toSeconds(hardest.averageMs)}.`;
  const caution = hardest.seen < 3 ? ' That is very few plates, so retake to confirm.' : '';
  return [hardest.name, evidence + caution];
}

function createVerdict(summary) {
  const [title, description] = describeVerdict(summary);
  const verdict = createElement('div', '', 'verdict');
  const heading = createElement('h2', title);
  heading.id = 'results-title';
  heading.tabIndex = -1;
  if (summary.hasWeakColor) {
    verdict.append(createPairPreview(summary.colors[0]), createElement('p', 'Your hardest colors were', 'muted'));
  }
  verdict.append(heading, createElement('p', description),
    createElement('p', 'A game result, not a color blindness diagnosis. See an eye care professional to check.', 'muted'));
  return verdict;
}

function createCountedTime(milliseconds) {
  const time = createElement('span', toSeconds(milliseconds), 'rank-time');
  countUp(time, milliseconds, toSeconds);
  return time;
}

function createRankCard(color, rank, slowestMs) {
  const card = createElement('li', '', 'rank-card');
  const bar = createElement('div', '', 'bar');
  bar.style.width = `${(color.averageMs / slowestMs) * 100}%`;
  card.append(
    createPairPreview(color),
    createElement('h3', `${rank}. ${color.name}`),
    createCountedTime(color.averageMs),
    createElement('p', `average per plate · ${toSeconds(color.totalMs)} total`),
    createElement('p', `${color.seen - color.missed} of ${color.seen} correct`),
    bar,
  );
  return reveal(card, rank + 1);
}

function createPodium(colors) {
  const top = colors.slice(0, 3);
  const slowest = Math.max(...top.map((color) => color.averageMs));
  const list = createElement('ol', '', 'podium');
  list.append(...top.map((color, index) => createRankCard(color, index + 1, slowest)));
  return list;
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

const createColorTable = (colors) => createTable('All colors, hardest first',
  ['Colors', 'Correct', 'Average', 'Total'],
  colors.map((color) => [color.name, `${color.seen - color.missed}/${color.seen}`, toSeconds(color.averageMs), toSeconds(color.totalMs)]));

const createTrialTable = (trials) => createTable('Every answer',
  ['#', 'Colors', 'Number', 'You said', 'Result', 'Time'],
  trials.map((trial) => [trial.trialNumber, namePair(trial.fgColor, trial.bgColor), trial.digit, trial.answer,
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
    createVerdict(summary), createPodium(summary.colors), createStatistics(summary),
    createActions(session, onReplay),
    createTypeGuide(),
    createColorTable(summary.colors), createTrialTable(session.trials),
  );
  scrollTo(0, 0);
  const podiumColors = summary.colors.slice(0, 3).flatMap((color) => [color.fgColor, color.bgColor]);
  burstDots(container.querySelector('.verdict'), podiumColors);
  container.querySelector('#results-title').focus({ preventScroll: true });
}

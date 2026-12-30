import { faintness, rescore, summarize } from '../core/analysis.js';
import { loadRuns } from '../core/storage.js';
import { createButton, createElement, createIcon } from './dom.js';

const COLORS = ['var(--cone-red)', 'var(--cone-green)', 'var(--cone-blue)'];
const NAMES = ['Red', 'Green', 'Blue'];

function inlineLoader(label) {
  const wrapper = createElement('span', '', 'history-loading');
  const spinner = createElement('span', '', 'loader-inline');
  spinner.setAttribute('aria-hidden', 'true');
  wrapper.append(spinner, createElement('span', label));
  return wrapper;
}

function chart(summaries) {
  const x = (index) => 10 + (index * 300) / Math.max(1, summaries.length - 1);
  const y = (value) => 8 + Math.min(1, value) * 80;
  const lines = COLORS.map((color, family) => {
    const points = summaries.map((summary, index) => [x(index), y(summary.scores[family].value)]);
    return `<polyline fill="none" stroke="${color}" stroke-width="2" points="${points.join(' ')}"/>`
      + points.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="3" fill="${color}"/>`).join('');
  }).join('');
  const figure = createElement('figure', '', 'history-chart');
  figure.innerHTML = `<svg viewBox="0 0 320 96" role="img" aria-label="Thresholds over time">${lines}</svg>
    <figcaption>${NAMES.map((name, i) => `<span style="color:${COLORS[i]}">${name}</span>`).join('')}<span>Higher on the chart is better.</span></figcaption>`;
  return figure;
}

export async function renderHistory(container, onOpen) {
  // Show a small loader in the summary while local history is read.
  const loadingSummary = createElement('summary');
  loadingSummary.append(createElement('span', 'Past results'), inlineLoader('Loading local history…'));
  container.replaceChildren(loadingSummary);
  container.open = false;
  container.hidden = false;
  container.setAttribute('aria-busy', 'true');

  const file = createElement('input');
  file.type = 'file';
  file.accept = '.json,application/json';
  const label = createElement('label', '', 'field');
  label.append(createIcon('upload', 18), createElement('span', 'Import a JSON result'), file);
  const message = createElement('p', '', 'muted');
  file.addEventListener('change', async () => {
    try {
      const run = JSON.parse(await file.files[0].text());
      if (!run.trials?.length || !run.trials.every((t) => typeof t.family === 'string' && Number.isFinite(t.level))) throw new Error();
      onOpen(run);
    } catch {
      message.textContent = 'That file is not a ChromaSense result.';
    }
  });

  let runs = [];
  try { runs = await loadRuns(); } catch { message.textContent = 'History is unavailable in this browser.'; }
  const summaries = runs.map((run) => summarize(run.trials, rescore(run.trials)));
  const valid = runs.map((run, i) => ({ run, summary: summaries[i] })).filter(({ summary }) => summary.types.length);
  container.removeAttribute('aria-busy');
  container.hidden = !runs.length;
  const best = valid.length
    ? createElement('p', `Best so far: ${Math.round(Math.min(...valid.map((v) => faintness(v.summary))) * 100)}% faintness (lower is better)`, 'history-best')
    : null;
  const recent = valid.slice(-5).flatMap((v) => v.run.trials);
  if (valid.length > 1) {
    const pooled = summarize(recent, rescore(recent));
    message.textContent ||= `Last ${Math.min(5, valid.length)} runs together: ${pooled.title}`;
  }
  const list = runs.map((run, index) => createButton(
    `${new Date(run.finishedAt).toLocaleDateString()}: ${summaries[index].title}`, () => onOpen(run), 'button history-run', 'clock')).reverse();
  const summary = createElement('summary');
  summary.append(createElement('span', `Past results (${runs.length})`));
  const side = createElement('div', '', 'history-side');
  side.append(...(best ? [best] : []), ...list, label, message);
  if (runs.length) {
    const body = createElement('div', '', 'history-body');
    body.append(chart(summaries), side);
    container.replaceChildren(summary, body);
  } else {
    container.replaceChildren(summary, label, message);
  }
}

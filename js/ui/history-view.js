import { faintness, rescore, summarize } from '../core/analysis.js';
import { loadRuns } from '../core/storage.js';
import { createButton, createElement } from './dom.js';

const COLORS = ['#be123c', '#047857', '#1d4ed8'];
const NAMES = ['Red', 'Green', 'Blue'];

function chart(summaries) {
  const x = (index) => 10 + (index * 300) / Math.max(1, summaries.length - 1);
  const lines = COLORS.map((color, family) => {
    const points = summaries.map((summary, index) => [x(index), 10 + Math.min(1, summary.scores[family].value) * 100]);
    return `<polyline fill="none" stroke="${color}" stroke-width="2" points="${points.join(' ')}"/>`
      + points.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="3" fill="${color}"/>`).join('');
  }).join('');
  const figure = createElement('figure', '', 'history-chart');
  figure.innerHTML = `<svg viewBox="0 0 320 120" role="img" aria-label="Thresholds over time">${lines}</svg>
    <figcaption>${NAMES.map((name, i) => `<span style="color:${COLORS[i]}">${name}</span>`).join(' ')}. Higher on the chart is better.</figcaption>`;
  return figure;
}

export async function renderHistory(container, best, onOpen) {
  const file = createElement('input');
  file.type = 'file';
  file.accept = '.json,application/json';
  const label = createElement('label', 'Import a JSON result ', 'field');
  const message = createElement('p', '', 'muted');
  label.append(file);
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
  container.hidden = !runs.length;
  best.hidden = !valid.length;
  if (valid.length) best.textContent = `Beat your faintest score: ${Math.round(Math.min(...valid.map((v) => faintness(v.summary))) * 100)}% (lower is better)`;
  const recent = valid.slice(-5).flatMap((v) => v.run.trials);
  if (valid.length > 1) {
    const pooled = summarize(recent, rescore(recent));
    message.textContent ||= `Last ${Math.min(5, valid.length)} runs together: ${pooled.title}`;
  }
  const list = runs.map((run, index) => createButton(
    `${new Date(run.finishedAt).toLocaleDateString()}: ${summaries[index].title}`, () => onOpen(run))).reverse();
  container.replaceChildren(createElement('summary', `Past results (${runs.length})`),
    ...(runs.length ? [chart(summaries)] : []), ...list, label, message);
}

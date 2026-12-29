import { digitColor, toCssColor, BACKGROUND } from '../core/color.js';
import { weaknessPercent } from '../core/analysis.js';
import { packCircle } from '../core/packing.js';
import { seeded } from '../core/random.js';
import { createButton, createElement } from './dom.js';

const W = 600;
const H = 784;
const FONT = '"Google Sans Rounded", system-ui, sans-serif';
const INK = '#18181b';
const MUTED = '#5b5a63';
const FAINT = '#8a8892';
const RULE = '#e5e3dd';
const LINK = '#047857';
const BG = '#ffffff';
const CONES = [
  { family: 'protan', label: 'Red weakness', color: '#be123c' },
  { family: 'deutan', label: 'Green weakness', color: '#047857' },
  { family: 'tritan', label: 'Blue weakness', color: '#1d4ed8' },
];
const BRAND_DOTS = ['#fb7185', '#047857', '#f59e0b'];
const SITE = 'drnx64.github.io/chromasense';
const CIRCLE = { x: 300, y: 402, radius: 208 };

function wrapTitle(context, title, maxWidth, size) {
  context.font = `700 ${size}px ${FONT}`;
  const words = title.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width <= maxWidth || !line) line = next;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  return lines;
}

function textWidth(text, weight, size) {
  const context = document.createElement('canvas').getContext('2d');
  context.font = `${weight} ${size}px ${FONT}`;
  return context.measureText(text).width;
}

// Pick the largest title size that fits in two centered lines.
function fitTitle(title) {
  const context = document.createElement('canvas').getContext('2d');
  for (let size = 42; size >= 22; size -= 2) {
    const lines = wrapTitle(context, title, W - 88, size);
    if (lines.length <= 2) return { size, lines };
  }
  return { size: 22, lines: wrapTitle(context, title, W - 88, 22).slice(0, 2) };
}

function fingerprintDots(scores, seed) {
  // packCircle lays out around (center, center); shift the seeded layout down to the circle's slot.
  return packCircle({ center: CIRCLE.x, radius: CIRCLE.radius, density: 500, random: seeded(seed) }).map((dot) => {
    const y = dot.y + (CIRCLE.y - CIRCLE.x);
    const turn = (Math.atan2(y - CIRCLE.y, dot.x - CIRCLE.x) / (Math.PI * 2) + 1.25) % 1;
    const { family, value } = scores[Math.floor(turn * 3)];
    const reach = Math.hypot(dot.x - CIRCLE.x, y - CIRCLE.y) / CIRCLE.radius;
    // The gray core is what you could not read: smaller is sharper.
    const color = reach < Math.min(0.9, value) ? BACKGROUND : digitColor(family, Math.max(0.25, reach));
    return { x: dot.x, y, radius: dot.radius, fill: toCssColor(color) };
  });
}

function compose(summary, seed) {
  const marks = [];
  const { x, y, radius } = CIRCLE;
  marks.push({ type: 'circle', cx: x, cy: y, r: radius + 5, fill: 'none', stroke: RULE, width: 1.5 });
  for (const dot of fingerprintDots(summary.scores, seed)) {
    marks.push({ type: 'circle', cx: dot.x, cy: dot.y, r: dot.radius, fill: dot.fill });
  }

  // Header: medium label upper left, bold ChromaSense wordmark with dot logo upper right.
  marks.push({ type: 'text', text: 'My colorfingerprint', x: 40, y: 52, size: 21, weight: 500, fill: MUTED, anchor: 'start' });
  marks.push({ type: 'text', text: 'ChromaSense', x: 560, y: 52, size: 24, weight: 700, fill: INK, anchor: 'end' });
  const brandStart = 560 - textWidth('ChromaSense', 700, 24);
  BRAND_DOTS.forEach((fill, index) => {
    marks.push({ type: 'circle', cx: brandStart - 35 + index * 12, cy: 44, r: 5, fill });
  });

  // Always show the likely type, large and centered at the top.
  marks.push({ type: 'text', text: summary.types?.length ? 'LIKELY TYPE' : 'TEST RESULT', x: 300, y: 88, size: 11, weight: 700, fill: FAINT, anchor: 'middle' });
  const title = fitTitle(summary.title || 'Color fingerprint');
  const lineHeight = title.size * 1.08;
  const firstBaseline = title.lines.length === 1 ? 138 : 122;
  title.lines.forEach((line, index) => {
    marks.push({ type: 'text', text: line, x: 300, y: firstBaseline + index * lineHeight, size: title.size, weight: 700, fill: INK, anchor: 'middle' });
  });

  // Red, green and blue weakness percentages sit in an even three-column row below the circle.
  marks.push({ type: 'line', x1: 40, y1: 720, x2: 560, y2: 720, stroke: RULE, width: 1.5 });
  CONES.forEach((cone, index) => {
    const score = summary.scores[index];
    const percent = score ? weaknessPercent(score) : 0;
    const center = 112 + index * 188;
    marks.push({ type: 'circle', cx: center, cy: 638, r: 6.5, fill: cone.color });
    marks.push({ type: 'text', text: cone.label, x: center, y: 665, size: 13, weight: 500, fill: MUTED, anchor: 'middle' });
    marks.push({ type: 'text', text: `${percent}%`, x: center, y: 699, size: 27, weight: 700, fill: INK, anchor: 'middle' });
  });

  marks.push({ type: 'text', text: `Test yours at ${SITE}`, x: 300, y: 746, size: 15, weight: 700, fill: LINK, anchor: 'middle' });
  marks.push({ type: 'text', text: 'Screening only — not a diagnosis.', x: 300, y: 765, size: 11.5, weight: 400, fill: FAINT, anchor: 'middle' });
  return marks;
}

const escape = (text) => String(text).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const n = (value) => Number(value.toFixed(2));

function toSvg(marks) {
  const body = marks.map((mark) => {
    if (mark.type === 'circle') {
      return `<circle cx="${n(mark.cx)}" cy="${n(mark.cy)}" r="${n(mark.r)}" fill="${mark.fill}"${mark.stroke ? ` stroke="${mark.stroke}" stroke-width="${mark.width}"` : ''}/>`;
    }
    if (mark.type === 'line') {
      return `<line x1="${n(mark.x1)}" y1="${n(mark.y1)}" x2="${n(mark.x2)}" y2="${n(mark.y2)}" stroke="${mark.stroke}" stroke-width="${mark.width}"/>`;
    }
    return `<text x="${n(mark.x)}" y="${n(mark.y)}" font-family="${FONT}" font-size="${mark.size}" font-weight="${mark.weight}" fill="${mark.fill}" text-anchor="${mark.anchor}">${escape(mark.text)}</text>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 2}" height="${H * 2}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${BG}"/>${body}</svg>`;
}

function paint(canvas, marks) {
  canvas.width = W * 2;
  canvas.height = H * 2;
  const context = canvas.getContext('2d');
  context.scale(2, 2);
  context.fillStyle = BG;
  context.fillRect(0, 0, W, H);
  for (const mark of marks) {
    if (mark.type === 'circle') {
      context.beginPath();
      context.arc(mark.cx, mark.cy, mark.r, 0, Math.PI * 2);
      if (mark.fill && mark.fill !== 'none') { context.fillStyle = mark.fill; context.fill(); }
      if (mark.stroke) { context.strokeStyle = mark.stroke; context.lineWidth = mark.width; context.stroke(); }
    } else if (mark.type === 'line') {
      context.beginPath();
      context.moveTo(mark.x1, mark.y1);
      context.lineTo(mark.x2, mark.y2);
      context.strokeStyle = mark.stroke;
      context.lineWidth = mark.width;
      context.stroke();
    } else {
      context.font = `${mark.weight} ${mark.size}px ${FONT}`;
      context.fillStyle = mark.fill;
      context.textAlign = mark.anchor === 'middle' ? 'center' : mark.anchor === 'end' ? 'right' : 'left';
      context.textBaseline = 'alphabetic';
      context.fillText(mark.text, mark.x, mark.y);
    }
  }
}

function save(blob, name) {
  if (!blob) return;
  const link = createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}

export function createFingerprint(session, summary) {
  const seed = session.meta?.seed ?? 1;
  const marks = compose(summary, seed);
  const section = createElement('section', '', 'fingerprint');
  section.setAttribute('aria-label', 'Shareable color fingerprint');

  const head = createElement('div', '', 'fingerprint-head');
  head.append(createElement('h3', 'Your color fingerprint'), createElement('span', `PNG · ${W * 2} × ${H * 2}`));

  const preview = createElement('div', '', 'fingerprint-preview');
  const canvas = createElement('canvas');
  canvas.setAttribute('role', 'img');
  const scoreText = summary.scores.map((score, index) => `${CONES[index].label} ${weaknessPercent(score)}%`).join(', ');
  const typeLabel = summary.types?.length ? 'Likely type' : 'Result';
  canvas.setAttribute('aria-label', `Color fingerprint. ${typeLabel}: ${summary.title}. ${scoreText}. Test yours at ${SITE}.`);
  paint(canvas, marks);
  preview.append(canvas);

  const copy = createElement('p', 'Includes your likely type, red/green/blue weakness, and a link to test. Saved as a crisp PNG or scalable SVG.', 'fingerprint-copy');
  const row = createElement('div', '', 'button-row');
  const png = createButton('Save PNG', () => {
    canvas.toBlob((blob) => save(blob, 'chromasense-color-fingerprint.png'), 'image/png');
  }, 'button button-primary', 'image');
  const svg = createButton('Save SVG', () => save(new Blob([toSvg(marks)], { type: 'image/svg+xml' }), 'chromasense-color-fingerprint.svg'), 'button', 'download');
  row.append(png, svg);

  if (location.protocol.startsWith('http')) {
    const link = `${location.origin}${location.pathname}#beat=${summary.scores.map((score) => weaknessPercent(score)).join('-')}`;
    const share = createButton('Copy challenge link', () => {
      const done = () => { share.textContent = 'Link copied'; };
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(link).then(done, () => prompt('Copy this link', link));
      else prompt('Copy this link', link);
    }, 'button', 'link');
    share.dataset.share = '';
    row.append(share);
  }

  section.append(head, preview, copy, row);
  return section;
}

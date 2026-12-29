import { digitColor, toCssColor, BACKGROUND } from '../core/color.js';
import { packCircle } from '../core/packing.js';
import { seeded } from '../core/random.js';
import { createButton, createElement } from './dom.js';

const FONT = '"Google Sans Rounded", system-ui, sans-serif';

function compose({ scores, title }, seed, showType) {
  const dots = packCircle({ center: 300, radius: 270, density: 500, random: seeded(seed) }).map((dot) => {
    const turn = (Math.atan2(dot.y - 300, dot.x - 300) / (Math.PI * 2) + 1.25) % 1;
    const { family, value } = scores[Math.floor(turn * 3)];
    const reach = Math.hypot(dot.x - 300, dot.y - 300) / 270;
    // The gray core is what you could not read: smaller is sharper.
    const color = reach < Math.min(0.9, value) ? BACKGROUND : digitColor(family, Math.max(0.25, reach));
    return { ...dot, fill: toCssColor(color) };
  });
  const values = scores.map(({ value }, i) => `${['Red', 'Green', 'Blue'][i]} ${value > 1 ? 'n/a' : `${Math.round(value * 100)}%`}`);
  const texts = [['My color fingerprint', 620, 34], [values.join('    '), 662, 24],
    ...(showType ? [[title, 700, 20]] : []), ['ChromaSense. Screening only, not a diagnosis.', 736, 16]];
  return { dots, texts };
}

const escape = (text) => text.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);

const toSvg = ({ dots, texts }) => `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="760" viewBox="0 0 600 760"><rect width="600" height="760" fill="#fff"/>${
  dots.map((d) => `<circle cx="${d.x.toFixed(1)}" cy="${d.y.toFixed(1)}" r="${d.radius.toFixed(1)}" fill="${d.fill}"/>`).join('')}${
  texts.map(([text, y, size]) => `<text x="300" y="${y}" font-size="${size}" font-family='${FONT}' text-anchor="middle" fill="#18181b">${escape(text)}</text>`).join('')}</svg>`;

function paint(canvas, { dots, texts }) {
  canvas.width = 1200;
  canvas.height = 1520;
  const context = canvas.getContext('2d');
  context.scale(2, 2);
  context.fillStyle = '#fff';
  context.fillRect(0, 0, 600, 760);
  for (const dot of dots) {
    context.fillStyle = dot.fill;
    context.beginPath();
    context.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
    context.fill();
  }
  context.fillStyle = '#18181b';
  context.textAlign = 'center';
  for (const [text, y, size] of texts) {
    context.font = `${size}px ${FONT}`;
    context.fillText(text, 300, y, 560);
  }
}

function save(blob, name) {
  const link = createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function createFingerprint(session, summary) {
  const seed = session.meta?.seed ?? 1;
  const section = createElement('section', '', 'fingerprint');
  const canvas = createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Your color fingerprint');
  const toggle = createElement('input');
  toggle.type = 'checkbox';
  const label = createElement('label', 'Show my likely type on the image', 'field');
  label.append(toggle);
  const draw = () => paint(canvas, compose(summary, seed, toggle.checked));
  toggle.addEventListener('change', draw);
  draw();
  const row = createElement('div', '', 'button-row');
  row.append(
    createButton('Save PNG', () => canvas.toBlob((blob) => save(blob, 'color-fingerprint.png')), 'button button-primary'),
    createButton('Save SVG', () => save(new Blob([toSvg(compose(summary, seed, toggle.checked))], { type: 'image/svg+xml' }), 'color-fingerprint.svg')),
  );
  if (location.protocol.startsWith('http')) {
    const link = `${location.origin}${location.pathname}#beat=${summary.scores.map((s) => Math.round(s.value * 100)).join('-')}`;
    const share = createButton('Copy challenge link', () => navigator.clipboard?.writeText(link)
      .then(() => { share.textContent = 'Link copied'; }, () => prompt('Copy this link', link)));
    row.append(share);
  }
  section.append(canvas, label, row);
  return section;
}

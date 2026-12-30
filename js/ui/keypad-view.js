import { icon } from './icons.js';
import { prefersReducedMotion } from './motion.js';

const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'clear', 0, 'enter', 'unsure', 'nothing'];
const LABELS = { unsure: 'Unsure', nothing: 'Nothing', clear: 'Clear', enter: 'Enter' };
const KEY_ICONS = { unsure: 'help', nothing: 'minus', clear: 'x', enter: 'check' };
const SHORTCUTS = { u: 'unsure', n: 'nothing', Backspace: 'clear', Enter: 'enter' };
const MAX_LENGTH = 2;

function createKey(value) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button';
  button.dataset.answer = value;
  if (KEY_ICONS[value]) {
    const label = document.createElement('span');
    label.textContent = LABELS[value];
    button.append(document.createRange().createContextualFragment(icon(KEY_ICONS[value], 17)), label);
  } else {
    button.textContent = value;
  }
  return button;
}

function readShortcut(event) {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return null;
  if (document.querySelector('dialog[open]')) return null;
  return /^\d$/.test(event.key) ? event.key : SHORTCUTS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
}

export function createKeypadView(container, { onAnswer, canType, getElapsed, getLength }) {
  const readout = document.createElement('output');
  readout.className = 'readout';
  let typed = '';
  let typedAtMs;
  let lastKeyMs;
  let keyCount = 0;
  let inputMethod = '';
  let clears = 0;

  const show = () => {
    readout.textContent = typed || 'Type the number';
    readout.classList.toggle('is-empty', !typed);
    for (const value of ['clear', 'enter']) {
      container.querySelector(`[data-answer="${value}"]`).disabled = !typed;
    }
  };

  const resetInput = () => {
    typed = '';
    typedAtMs = undefined;
    lastKeyMs = undefined;
    keyCount = 0;
    inputMethod = '';
    show();
  };

  const snapshot = (now, source) => ({
    firstKeyMs: typedAtMs ?? null,
    lastKeyMs: typedAtMs === undefined ? null : Math.max(typedAtMs, lastKeyMs ?? typedAtMs),
    typingMs: typedAtMs === undefined ? null : Math.max(0, now - typedAtMs),
    keyCount,
    inputMethod: inputMethod || source || null,
  });

  const submit = (now, source) => {
    const answer = typed;
    const stats = snapshot(now, source);
    resetInput();
    onAnswer(answer, stats);
  };

  const press = (value, source = 'pointer') => {
    if (!canType()) return;
    const now = getElapsed();
    if (value === 'unsure' || value === 'nothing') {
      const stats = snapshot(now, source);
      resetInput();
      return onAnswer(value, stats);
    }
    if (value === 'clear') {
      if (!typed) return;
      clears += 1;
      return resetInput();
    }
    if (value === 'enter') return typed ? submit(now, source) : undefined;
    if (typed.length >= MAX_LENGTH) return;
    // Time from the first key, while keeping the typing duration separate.
    if (typedAtMs === undefined) {
      typedAtMs = now;
      inputMethod = source;
    }
    lastKeyMs = now;
    keyCount += 1;
    typed += value;
    show();
    if (typed.length === getLength()) submit(now, source);
  };

  container.replaceChildren(readout, ...KEYS.map(createKey));
  resetInput();
  container.addEventListener('click', (event) => {
    const key = event.target.closest('[data-answer]');
    if (key) press(key.dataset.answer, 'pointer');
  });
  document.addEventListener('keydown', (event) => {
    const value = readShortcut(event);
    if (!value || !canType()) return;
    if (value === 'enter' && !typed) return;
    event.preventDefault();
    press(value, 'keyboard');
  });

  return {
    reset: resetInput,
    takeClears: () => { const count = clears; clears = 0; return count; },
    flash: (answer) => {
      if (prefersReducedMotion()) return;
      const key = container.querySelector(`[data-answer="${answer}"]`);
      key?.animate([{ background: 'var(--color-accent)', transform: 'scale(0.97)' }, {}], { duration: 220, easing: 'ease-out' });
    },
  };
}

const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'clear', 0, 'enter', 'unsure', 'nothing'];
const LABELS = { unsure: '? Unsure', nothing: 'Nothing', clear: 'Clear', enter: 'Enter' };
const SHORTCUTS = { u: 'unsure', n: 'nothing', Backspace: 'clear', Enter: 'enter' };
const MAX_LENGTH = 2;

function createKey(value) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button';
  button.textContent = LABELS[value] ?? value;
  button.dataset.answer = value;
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
  let clears = 0;

  const show = () => {
    readout.textContent = typed || 'Type the number';
    readout.classList.toggle('is-empty', !typed);
    for (const value of ['clear', 'enter']) {
      container.querySelector(`[data-answer="${value}"]`).disabled = !typed;
    }
  };

  const reset = () => {
    typed = '';
    typedAtMs = undefined;
    show();
  };

  const submit = () => {
    const answer = typed;
    const time = typedAtMs;
    reset();
    onAnswer(answer, time);
  };

  const press = (value) => {
    if (!canType()) return;
    if (value === 'unsure' || value === 'nothing') return onAnswer(value);
    if (value === 'clear') { clears += 1; return reset(); }
    if (value === 'enter') return typed ? submit() : undefined;
    if (typed.length >= MAX_LENGTH) return;
    // Time the first digit, so two-digit answers aren't penalized for the extra tap.
    typedAtMs ??= getElapsed();
    typed += value;
    show();
    if (typed.length === getLength()) submit();
  };

  container.replaceChildren(readout, ...KEYS.map(createKey));
  reset();
  container.addEventListener('click', (event) => {
    const key = event.target.closest('[data-answer]');
    if (key) press(key.dataset.answer);
  });
  document.addEventListener('keydown', (event) => {
    const value = readShortcut(event);
    if (!value || !canType()) return;
    if (value === 'enter' && !typed) return;
    event.preventDefault();
    press(value);
  });

  return {
    reset,
    takeClears: () => { const count = clears; clears = 0; return count; },
    flash: (answer) => {
      const key = container.querySelector(`[data-answer="${answer}"]`);
      key?.animate([{ background: 'var(--color-accent)', transform: 'scale(0.92)' }, {}], { duration: 250, easing: 'ease-out' });
    },
  };
}

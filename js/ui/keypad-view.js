const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 'unsure', 'nothing'];
const LABELS = { unsure: '? Unsure', nothing: 'Nothing' };
const SHORTCUTS = { u: 'unsure', n: 'nothing' };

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
  return /^\d$/.test(event.key) ? event.key : SHORTCUTS[event.key.toLowerCase()];
}

export function createKeypadView(container, onAnswer) {
  container.replaceChildren(...KEYS.map(createKey));
  container.addEventListener('click', (event) => {
    const key = event.target.closest('[data-answer]');
    if (key) onAnswer(key.dataset.answer);
  });
  document.addEventListener('keydown', (event) => {
    const answer = readShortcut(event);
    if (answer) onAnswer(answer);
  });

  return {
    flash: (answer) => {
      const key = container.querySelector(`[data-answer="${answer}"]`);
      key?.animate([{ background: 'var(--color-accent)', transform: 'scale(0.92)' }, {}], { duration: 250, easing: 'ease-out' });
    },
  };
}

import { PRESETS } from '../config/axes.js';
import { DEFAULT_CONFIG } from '../config/defaults.js';

const NUMBER_FIELDS = [
  ['totalTrials', 'Number of trials', 5, 50, 1],
  ['slowThresholdMs', 'Slow answer threshold (ms)', 800, 8000, 100],
  ['countdownSec', 'Time limit in seconds (0 = none)', 0, 20, 1],
  ['earlyStopThreshold', 'Early-stop threshold', 3, 15, 0.5],
  ['dotDensity', 'Dot density', 350, 1000, 50],
  ['jitter', 'Hue and brightness jitter', 4, 30, 1],
];

const TOGGLE_FIELDS = [
  ['earlyStop', 'Stop early when one pair keeps failing'],
  ['showTimer', 'Show live timer'],
  ['wideGamut', 'Wide color (P3 screens)'],
];

const numberField = ([key, label, minimum, maximum, step], config) => `
  <label class="field">${label}
    <input type="number" name="${key}" min="${minimum}" max="${maximum}" step="${step}" value="${Number(config[key])}" required>
  </label>`;

const NUMBER_MODES = [['mixed', 'One and two digits'], ['single', 'One digit only'], ['double', 'Two digits only']];

const modeField = (config) => `
  <label class="field">Numbers on plates
    <select name="numberMode">${NUMBER_MODES.map(([value, label]) =>
      `<option value="${value}" ${config.numberMode === value ? 'selected' : ''}>${label}</option>`).join('')}</select>
  </label>`;

const toggleField = ([key, label], config) => `
  <label class="field">${label}<input type="checkbox" name="${key}" ${config[key] ? 'checked' : ''}></label>`;

function createAxisCard(axis) {
  const card = document.createElement('div');
  card.className = 'axis-card';
  card.innerHTML = `
    <div class="axis-row">
      <input type="checkbox" data-field="enabled" aria-label="Use this pair">
      <input type="text" data-field="name" aria-label="Pair name" maxlength="48" required>
    </div>
    <p class="muted"></p>
    <div class="axis-row">
      <label class="axis-row">Digit <input type="color" data-field="fgColor"></label>
      <label class="axis-row">Background <input type="color" data-field="bgColor"></label>
      ${axis.custom ? '<button type="button" class="button" data-action="remove">Remove</button>' : ''}
    </div>`;
  card.querySelector('p').textContent = `${axis.category}: ${axis.description}`;
  for (const input of card.querySelectorAll('[data-field]')) {
    if (input.type === 'checkbox') input.checked = axis.enabled;
    else input.value = axis[input.dataset.field];
  }
  card.axis = axis;
  return card;
}

const shorten = (name) => name.split('(')[0].trim().slice(0, 18) || name;

function readAxis(card) {
  const read = (field) => card.querySelector(`[data-field="${field}"]`);
  const name = read('name').value;
  return {
    ...card.axis,
    name,
    shortName: name === card.axis.name ? card.axis.shortName : shorten(name),
    enabled: read('enabled').checked,
    fgColor: read('fgColor').value,
    bgColor: read('bgColor').value,
  };
}

function readForm(form) {
  const numbers = NUMBER_FIELDS.map(([key]) => [key, Number(form.elements[key].value)]);
  const toggles = TOGGLE_FIELDS.map(([key]) => [key, form.elements[key].checked]);
  const axes = [...form.querySelectorAll('.axis-card')].map(readAxis);
  if (!axes.some((axis) => axis.enabled)) axes[0].enabled = true;
  return { ...Object.fromEntries([...numbers, ...toggles]), numberMode: form.elements.numberMode.value, axes };
}

const createCustomAxis = () => ({
  id: `custom_${Date.now()}`, category: 'Custom', name: 'Custom pair', shortName: 'Custom pair',
  description: 'Your own color pair.', fgColor: '#f59e0b', bgColor: '#3b82f6', enabled: true, custom: true,
});

export function createSettingsView(dialog, { getConfig, onSave }) {
  const render = (config) => {
    const presets = Object.keys(PRESETS)
      .map((name) => `<button type="button" class="button" data-preset="${name}">${name}</button>`).join('');
    dialog.innerHTML = `
      <form method="dialog">
        <h2 id="settings-title">Test configuration</h2>
        ${modeField(config)}
        ${NUMBER_FIELDS.map((field) => numberField(field, config)).join('')}
        ${TOGGLE_FIELDS.map((field) => toggleField(field, config)).join('')}
        <h3>Color pairs</h3>
        <div class="button-row">${presets}<button type="button" class="button" data-action="add">+ Custom pair</button></div>
        <div data-axes></div>
        <p class="muted">Saving returns you to the start page.</p>
        <div class="button-row">
          <button type="submit" class="button button-primary">Save</button>
          <button type="button" class="button" data-action="cancel">Cancel</button>
          <button type="button" class="button" data-action="reset">Reset defaults</button>
        </div>
      </form>`;
    dialog.querySelector('[data-axes]').append(...config.axes.map(createAxisCard));
  };

  const actions = {
    add: () => dialog.querySelector('[data-axes]').append(createAxisCard(createCustomAxis())),
    remove: (button) => button.closest('.axis-card').remove(),
    reset: () => render(DEFAULT_CONFIG),
    cancel: () => dialog.close(),
  };

  const applyPreset = (name) => {
    for (const card of dialog.querySelectorAll('.axis-card')) {
      card.querySelector('[data-field="enabled"]').checked = PRESETS[name](card.axis);
    }
  };

  dialog.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action], button[data-preset]');
    if (!button) return;
    if (button.dataset.preset) return applyPreset(button.dataset.preset);
    actions[button.dataset.action](button);
  });
  dialog.addEventListener('submit', (event) => onSave(readForm(event.target)));

  return { open: () => { render(getConfig()); dialog.showModal(); } };
}

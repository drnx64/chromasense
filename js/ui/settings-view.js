import { DEFAULT_CONFIG } from '../config/defaults.js';

const NUMBER_FIELDS = [
  ['countdownSec', 'Time limit in seconds (0 = none)', 0, 20, 1],
  ['dotDensity', 'Dot density', 350, 1000, 50],
];

const TOGGLE_FIELDS = [['showTimer', 'Show live timer']];

const numberField = ([key, label, minimum, maximum, step], config) => `
  <label class="field">${label}
    <input type="number" name="${key}" min="${minimum}" max="${maximum}" step="${step}" value="${Number(config[key])}" required>
  </label>`;

const NUMBER_MODES = [['mixed', 'One and two digits'], ['single', 'One digit only'], ['double', 'Two digits only']];

const PLATE_COUNTS = [[20, '20 (faster, misses mild cases)'], [32, '32 (recommended)'], [44, '44 (most careful)']];

const testField = (config) => `
  <label class="field">Plates
    <select name="plates">${PLATE_COUNTS.map(([value, label]) =>
      `<option value="${value}" ${config.plates === value ? 'selected' : ''}>${label}</option>`).join('')}</select>
  </label>`;

const modeField = (config) => `
  <label class="field">Numbers on plates
    <select name="numberMode">${NUMBER_MODES.map(([value, label]) =>
      `<option value="${value}" ${config.numberMode === value ? 'selected' : ''}>${label}</option>`).join('')}</select>
  </label>`;

const toggleField = ([key, label], config) => `
  <label class="field">${label}<input type="checkbox" name="${key}" ${config[key] ? 'checked' : ''}></label>`;

function readForm(form) {
  const numbers = NUMBER_FIELDS.map(([key]) => [key, Number(form.elements[key].value)]);
  const toggles = TOGGLE_FIELDS.map(([key]) => [key, form.elements[key].checked]);
  return { ...Object.fromEntries([...numbers, ...toggles]), numberMode: form.elements.numberMode.value, plates: Number(form.elements.plates.value) };
}

export function createSettingsView(dialog, { getConfig, onSave }) {
  const render = (config) => {
    dialog.innerHTML = `
      <form method="dialog">
        <h2 id="settings-title">Test configuration</h2>
        ${testField(config)}
        ${modeField(config)}
        ${NUMBER_FIELDS.map((field) => numberField(field, config)).join('')}
        ${TOGGLE_FIELDS.map((field) => toggleField(field, config)).join('')}
        <p class="muted">Saving returns you to the start page.</p>
        <div class="button-row">
          <button type="submit" class="button button-primary">Save</button>
          <button type="button" class="button" data-action="cancel">Cancel</button>
          <button type="button" class="button" data-action="reset">Reset defaults</button>
        </div>
      </form>`;
  };

  const actions = { reset: () => render(DEFAULT_CONFIG), cancel: () => dialog.close() };

  dialog.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (button) actions[button.dataset.action]();
  });
  dialog.addEventListener('submit', (event) => onSave({ ...getConfig(), ...readForm(event.target) }));

  return { open: () => { render(getConfig()); dialog.showModal(); } };
}

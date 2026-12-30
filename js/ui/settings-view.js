import { DEFAULT_CONFIG } from '../config/defaults.js';
import { icon } from './icons.js';

const NUMBER_KEYS = ['countdownSec', 'dotDensity'];
const TOGGLE_FIELDS = [['showTimer', 'Show live timer']];

const segment = (name, legend, options, current) => `
  <fieldset><legend>${legend}</legend><div class="segments">${options.map(([value, label]) =>
    `<label><input type="radio" name="${name}" value="${value}" ${current === value ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div></fieldset>`;

const toggleField = ([key, label], config) => `
  <label class="field"><span>${label}</span><input type="checkbox" name="${key}" ${config[key] ? 'checked' : ''}></label>`;

function readForm(form) {
  const numbers = NUMBER_KEYS.map((key) => [key, Number(form.elements[key].value)]);
  const toggles = TOGGLE_FIELDS.map(([key]) => [key, form.elements[key].checked]);
  return {
    ...Object.fromEntries([...numbers, ...toggles]),
    numberMode: form.elements.numberMode.value,
    plates: Number(form.elements.plates.value),
  };
}

export function createSettingsView(dialog, { getConfig, onSave }) {
  const render = (config) => {
    dialog.innerHTML = `
      <form method="dialog" class="settings">
        <header>
          <h2 id="settings-title">${icon('settings', 22)}<span>Settings</span></h2>
          <button type="button" class="button button-quiet" data-action="cancel" aria-label="Close settings">${icon('x', 20)}</button>
        </header>
        <p class="muted settings-lead">Tune the test for your screen and pace. Changes apply to your next run.</p>
        ${segment('plates', 'Plates (adaptive stops at 20 to 44)', [[0, 'Auto'], [20, '20'], [32, '32'], [44, '44']], config.plates)}
        ${segment('numberMode', 'Digits', [['mixed', 'Mixed'], ['single', 'One'], ['double', 'Two']], config.numberMode)}
        ${segment('countdownSec', 'Time limit', [[0, 'None'], [5, '5 s'], [10, '10 s'], [20, '20 s']], config.countdownSec)}
        <fieldset><legend>Dot density</legend><input type="range" name="dotDensity" min="350" max="1000" step="50" value="${Number(config.dotDensity)}" aria-label="Dot density"><p class="range-ends"><span>Larger dots</span><span>Smaller dots</span></p></fieldset>
        ${TOGGLE_FIELDS.map((field) => toggleField(field, config)).join('')}
        <p class="muted settings-disclaimer">This is a game, not a medical test. Only an eye care professional can diagnose color blindness.</p>
        <footer>
          <button type="button" class="button" data-action="reset">${icon('refresh', 18)}<span>Reset defaults</span></button>
          <button type="submit" class="button button-primary">${icon('check', 18)}<span>Save settings</span></button>
        </footer>
      </form>`;
  };

  const actions = { reset: () => render(DEFAULT_CONFIG), cancel: () => dialog.close() };

  dialog.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (button) actions[button.dataset.action]();
  });
  dialog.addEventListener('submit', (event) => {
    event.preventDefault();
    const next = { ...getConfig(), ...readForm(event.target) };
    dialog.close();
    onSave(next);
  });

  return { open: () => { render(getConfig()); dialog.showModal(); } };
}

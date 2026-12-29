import { FAMILIES, createSession, nextStep, record } from './core/staircase.js';
import { pickDigit } from './core/adaptive.js';
import { faintness, rescore, summarize } from './core/analysis.js';
import { generatePlate } from './core/generator.js';
import { newSeed, seeded } from './core/random.js';
import { loadConfig, saveConfig, saveRun } from './core/storage.js';
import { createTimer } from './core/timer.js';
import { createKeypadView } from './ui/keypad-view.js';
import { createPlateView } from './ui/plate-view.js';
import { renderHistory } from './ui/history-view.js';
import { createTeaser } from './ui/teaser.js';
import { renderResults } from './ui/results-view.js';
import { createSettingsView } from './ui/settings-view.js';

const ANALYZING_MS = 1600;
const SCREENS = ['home', 'test', 'analyzing', 'results'];
const byId = (id) => document.getElementById(id);

let config = loadConfig();
let session;
let trials = [];
let current = null;
let activeScreen = 'home';
let analyzingTimeout = 0;
let meta;
let random;
const ALGORITHM = '2.0';
const RUN_KEY = 'chromasense_run';
let previous = null;
const store = (value) => {
  try { value ? localStorage.setItem(RUN_KEY, JSON.stringify(value)) : localStorage.removeItem(RUN_KEY); } catch { /* storage off */ }
};

const plateView = createPlateView(byId('plate-frame'), byId('plate-canvas'));
const heroView = createPlateView(byId('hero-frame'), byId('hero-canvas'));
const playTeaser = createTeaser(heroView, byId('choices'), byId('home-title'), byId('teaser-text'), () => config.dotDensity);
const settingsView = createSettingsView(byId('settings-dialog'), {
  getConfig: () => config,
  onSave: applyConfig,
});
const timer = createTimer({ onTick: showTime, onExpire: () => submitAnswer('timeout') });
const keypad = createKeypadView(byId('keypad'), {
  onAnswer: submitAnswer,
  canType: () => Boolean(current?.isReady) && activeScreen === 'test',
  getElapsed: () => timer.elapsed(),
  getLength: () => ({ single: 1, double: 2 })[config.numberMode] ?? null,
});

function showTime(elapsedMs, limitMs) {
  byId('elapsed-label').textContent = `${(elapsedMs / 1000).toFixed(1)} s`;
  byId('countdown-label').textContent = `${Math.max(0, Math.ceil((limitMs - elapsedMs) / 1000))} s left`;
}

function showScreen(name) {
  activeScreen = name;
  for (const screen of SCREENS) byId(`${screen}-screen`).hidden = screen !== name;
  const isTesting = name === 'test';
  document.body.classList.toggle('test-active', isTesting);
  byId('trial-badge').hidden = !isTesting;
  byId('trial-progress').hidden = !isTesting;
}

function goHome() {
  byId('undo').disabled = true;
  timer.stop();
  clearTimeout(analyzingTimeout);
  current = null;
  byId('test-length').textContent = `${config.plates || '20 to 44'} plates, about ${config.plates ? Math.ceil(config.plates / 15) : '2 to 3'} min. No sign-up.`;
  renderHistory(byId('history'), byId('best'), openRun);
  showScreen('home');
}

function startTest() {
  const seed = newSeed();
  random = seeded(seed);
  meta = { algorithm: ALGORITHM, seed, pauses: 0, tabSwitches: 0, screenCheck: byId('screen-check').checked,
    screen: { width: screen.width, height: screen.height, pixelRatio: devicePixelRatio }, browser: navigator.userAgent };
  keypad.takeClears();
  session = createSession(config.plates);
  trials = [];
  previous = null;
  current = null;
  showScreen('test');
  startTrial();
}

function showProgress() {
  byId('trial-badge').textContent = `Plate ${trials.length + 1}${session.adaptive ? ', up to' : ' of'} ${Math.max(session.plates, trials.length + 1)}`;
  byId('trial-progress').value = trials.length / session.plates;
}

function startTrial() {
  byId('undo').disabled = !previous;
  const step = nextStep(session, random);
  if (!step) return finishTest('Completed');
  const digit = pickDigit(current?.digit ?? null, config.numberMode, random);
  keypad.reset();
  const seed = Math.floor(random() * 4294967296);
  current = { step, digit, seed };
  showProgress();
  byId('elapsed-label').hidden = !config.showTimer;
  byId('countdown-label').hidden = !config.countdownSec;
  const dots = generatePlate({ digit, ...step, dotDensity: config.dotDensity, seed });
  showTime(0, config.countdownSec * 1000);
  const trial = current;
  plateView.show({ dots }, () => startClock(trial));
}

// The clock starts only once the plate is fully drawn, so animation never counts against the player.
function startClock(trial) {
  if (current !== trial || document.hidden) return;
  trial.isReady = true;
  timer.start(config.countdownSec * 1000);
}

function createTrial(answer, typedAtMs) {
  const { step, digit } = current;
  return {
    trialNumber: trials.length + 1,
    family: step.family,
    level: Number(step.level.toFixed(3)),
    digit,
    answer,
    correct: answer === String(digit),
    reactionMs: Math.max(80, Math.round(typedAtMs ?? timer.elapsed())),
    clearCount: keypad.takeClears(),
    plateSeed: current.seed,
    timestamp: new Date().toISOString(),
  };
}

function submitAnswer(answer, typedAtMs) {
  if (!current?.isReady || activeScreen !== 'test') return;
  current.isReady = false;
  current.isAnswered = true;
  timer.stop();
  keypad.flash(answer);
  const trial = createTrial(answer, typedAtMs);
  trials.push(trial);
  previous = structuredClone(session);
  navigator.vibrate?.(10);
  record(session, current.step, trial.correct);
  store({ config, meta, trials, session });
  byId('feedback').textContent = `Plate ${trial.trialNumber} recorded`;
  const answered = current;
  plateView.leave(() => advance(answered));
}

function advance(answered) {
  if (current === answered) startTrial();
}

function openRun(run) {
  timer.stop();
  current = null;
  showResults({ ...run, staircase: rescore(run.trials) });
}

function showResults(report) {
  showScreen('results');
  const summary = summarize(report.trials, report.staircase);
  renderResults(byId('results-screen'), { session: report, summary, onReplay: openStart });
  const target = location.hash.match(/^#beat=(\d+)-(\d+)-(\d+)$/);
  if (target && summary.types.length) {
    const theirs = target.slice(1).reduce((sum, v) => sum + Math.min(100, Number(v)), 0) / 300;
    const line = document.createElement('p');
    line.textContent = faintness(summary) < theirs ? 'You beat the challenge.' : 'The challenger read fainter colors this time.';
    byId('results-screen').prepend(line);
  }
}

function finishTest(stopReason) {
  if (!trials.length) return;
  store(null);
  timer.stop();
  current = null;
  const report = { finishedAt: new Date().toISOString(), stopReason, config, trials, staircase: session, meta };
  saveRun(report).catch(() => console.warn('History could not be saved.'));
  showScreen('analyzing');
  const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ANALYZING_MS;
  analyzingTimeout = setTimeout(showResults, delay, report);
}

function openStart() {
  byId('start-dialog').returnValue = '';
  byId('start-dialog').showModal();
}

function undo() {
  if (!previous || !current?.isReady) return;
  timer.stop();
  session = previous;
  previous = null;
  trials.pop();
  meta.undos = (meta.undos ?? 0) + 1;
  store({ config, meta, trials, session });
  startTrial();
}

function resumeSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(RUN_KEY));
    if (!saved?.trials.length) return false;
    ({ config, meta, trials, session } = saved);
    random = seeded(meta.seed + trials.length);
    showScreen('test');
    startTrial();
    return true;
  } catch {
    return false;
  }
}

function applyConfig(nextConfig) {
  config = nextConfig;
  saveConfig(config);
  goHome();
  playTeaser();
}

function resumeTest() {
  if (current && !current.isAnswered && !document.hidden && !byId('settings-dialog').open) startTrial();
}

byId('start-test').addEventListener('click', openStart);
byId('start-dialog').addEventListener('close', (event) => { if (event.target.returnValue === 'go') startTest(); });
byId('undo').addEventListener('click', undo);
byId('go-home').addEventListener('click', () => { store(null); goHome(); });
byId('open-settings').addEventListener('click', () => { timer.stop(); if (activeScreen === 'test') meta.pauses += 1; settingsView.open(); });
byId('finish-early').addEventListener('click', () => finishTest('Finished manually'));
byId('settings-dialog').addEventListener('close', resumeTest);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return resumeTest();
  timer.stop();
  if (activeScreen === 'test') meta.tabSwitches += 1;
});
await document.fonts.load('700 100px "Google Sans Rounded"').catch(() => {});
if (!resumeSaved()) {
  goHome();
  playTeaser();
}
if (location.hash.startsWith('#beat=')) byId('test-length').textContent = 'A friend challenged you. Read fainter colors than they did.';
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.SINGLE_FILE) navigator.serviceWorker.register('sw.js');

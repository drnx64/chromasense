import { FAMILIES, createSession, isTrackDone, nextStep, record } from './core/staircase.js';
import { pickDigit } from './core/adaptive.js';
import { summarize } from './core/analysis.js';
import { generatePlate } from './core/generator.js';
import { loadConfig, saveConfig } from './core/storage.js';
import { createTimer } from './core/timer.js';
import { createKeypadView } from './ui/keypad-view.js';
import { createPlateView } from './ui/plate-view.js';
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

const plateView = createPlateView(byId('plate-frame'), byId('plate-canvas'));
const heroView = createPlateView(byId('hero-frame'), byId('hero-canvas'));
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
  timer.stop();
  clearTimeout(analyzingTimeout);
  current = null;
  byId('test-length').textContent = config.testMode === 'quick'
    ? 'Quick test: about 32 plates, less reliable. Change in Settings.'
    : 'Full test: up to 92 plates, about 6 min.';
  showScreen('home');
}

function showSamplePlate(family = 'protan') {
  const dots = generatePlate({ digit: '?', family, level: 1, dotDensity: config.dotDensity });
  heroView.show({ dots });
}

function shuffleSamplePlate() {
  const family = FAMILIES[Math.floor(Math.random() * FAMILIES.length)];
  heroView.leave(() => showSamplePlate(family));
}

function startTest() {
  session = createSession(config.testMode);
  trials = [];
  current = null;
  showScreen('test');
  startTrial();
}

function showProgress() {
  const done = session.tracks.reduce((sum, track) => sum + (isTrackDone(session, track) ? session.perFamily : track.seen), 0);
  byId('trial-badge').textContent = `Plate ${trials.length + 1}`;
  byId('trial-progress').value = done / (session.perFamily * session.tracks.length);
}

function startTrial() {
  const step = nextStep(session);
  if (!step) return finishTest('Completed');
  const digit = pickDigit(current?.digit ?? null, config.numberMode);
  keypad.reset();
  current = { step, digit };
  showProgress();
  byId('elapsed-label').hidden = !config.showTimer;
  byId('countdown-label').hidden = !config.countdownSec;
  const dots = generatePlate({ digit, ...step, dotDensity: config.dotDensity });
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
  record(session, current.step, trial.correct);
  byId('feedback').textContent = `Plate ${trial.trialNumber} recorded`;
  const answered = current;
  plateView.leave(() => advance(answered));
}

function advance(answered) {
  if (current === answered) startTrial();
}

function showResults(report) {
  showScreen('results');
  renderResults(byId('results-screen'), {
    session: report, summary: summarize(report.trials, report.staircase), onReplay: startTest,
  });
}

function finishTest(stopReason) {
  if (!trials.length) return;
  timer.stop();
  current = null;
  const report = { finishedAt: new Date().toISOString(), stopReason, config, trials, staircase: session };
  showScreen('analyzing');
  const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ANALYZING_MS;
  analyzingTimeout = setTimeout(showResults, delay, report);
}

function applyConfig(nextConfig) {
  config = nextConfig;
  saveConfig(config);
  showSamplePlate();
  goHome();
}

function resumeTest() {
  if (current && !current.isAnswered && !document.hidden && !byId('settings-dialog').open) startTrial();
}

byId('hero-frame').addEventListener('click', shuffleSamplePlate);
byId('start-test').addEventListener('click', startTest);
byId('go-home').addEventListener('click', goHome);
byId('open-settings').addEventListener('click', () => { timer.stop(); settingsView.open(); });
byId('finish-early').addEventListener('click', () => finishTest('Finished manually'));
byId('settings-dialog').addEventListener('close', resumeTest);
document.addEventListener('visibilitychange', () => (document.hidden ? timer.stop() : resumeTest()));
showSamplePlate();
goHome();

import { createStats, pickAxis, pickDigit, recordTrial, shouldStopEarly } from './core/adaptive.js';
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
let stats;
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
  byId('test-length').textContent = `${config.totalTrials} plates, about ${Math.ceil(config.totalTrials / 15)} min. No sign-up.`;
  showScreen('home');
}

function showSamplePlate(axis = config.axes[0]) {
  const dots = generatePlate({ digit: '?', axis, difficulty: 0, dotDensity: config.dotDensity, jitter: config.jitter });
  heroView.show({ dots, wideGamut: config.wideGamut });
}

function shuffleSamplePlate() {
  const axis = config.axes[Math.floor(Math.random() * config.axes.length)];
  heroView.leave(() => showSamplePlate(axis));
}

function startTest() {
  stats = createStats(config.axes.filter((axis) => axis.enabled));
  trials = [];
  current = null;
  showScreen('test');
  startTrial();
}

function showProgress() {
  byId('trial-badge').textContent = `Plate ${trials.length + 1} of ${config.totalTrials}`;
  byId('trial-progress').value = trials.length / config.totalTrials;
}

function startTrial() {
  const axis = pickAxis(stats);
  const digit = pickDigit(current?.digit ?? null, config.numberMode);
  keypad.reset();
  const { difficulty } = stats.get(axis.id);
  current = { axis, digit };
  showProgress();
  byId('elapsed-label').hidden = !config.showTimer;
  byId('countdown-label').hidden = !config.countdownSec;
  const dots = generatePlate({ digit, axis, difficulty, dotDensity: config.dotDensity, jitter: config.jitter });
  showTime(0, config.countdownSec * 1000);
  const trial = current;
  plateView.show({ dots, wideGamut: config.wideGamut }, () => startClock(trial));
}

// The clock starts only once the plate is fully drawn, so animation never counts against the player.
function startClock(trial) {
  if (current !== trial || document.hidden) return;
  trial.isReady = true;
  timer.start(config.countdownSec * 1000);
}

function createTrial(answer, typedAtMs) {
  const { axis, digit } = current;
  const reactionMs = Math.max(80, Math.round(typedAtMs ?? timer.elapsed()));
  return {
    trialNumber: trials.length + 1,
    axisId: axis.id,
    axisName: axis.name,
    fgColor: axis.fgColor,
    bgColor: axis.bgColor,
    digit,
    answer,
    correct: answer === String(digit),
    reactionMs,
    slow: reactionMs >= config.slowThresholdMs || answer === 'timeout',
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
  const entry = stats.get(trial.axisId);
  trials.push(trial);
  recordTrial(entry, trial);
  byId('feedback').textContent = `Plate ${trial.trialNumber} recorded`;
  const answered = current;
  plateView.leave(() => advance(answered, entry));
}

function advance(answered, entry) {
  if (current !== answered) return;
  if (shouldStopEarly(entry, config)) return finishTest('Stopped early');
  if (trials.length >= config.totalTrials) return finishTest('Completed');
  startTrial();
}

function showResults(session) {
  showScreen('results');
  renderResults(byId('results-screen'), {
    session, summary: summarize(session.trials, config.slowThresholdMs), onReplay: startTest,
  });
}

function finishTest(stopReason) {
  if (!trials.length) return;
  timer.stop();
  current = null;
  const session = { finishedAt: new Date().toISOString(), stopReason, config, trials };
  showScreen('analyzing');
  const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ANALYZING_MS;
  analyzingTimeout = setTimeout(showResults, delay, session);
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

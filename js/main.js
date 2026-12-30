import { FAMILIES, createSession, nextStep, record } from './core/staircase.js';
import { pickDigit } from './core/adaptive.js';
import { faintness, rescore, summarize } from './core/analysis.js';
import { generatePlate } from './core/generator.js';
import { newSeed, seeded } from './core/random.js';
import { getProfileId, loadConfig, saveConfig, saveRun } from './core/storage.js';
import { createTimer } from './core/timer.js';
import { createKeypadView } from './ui/keypad-view.js';
import { createPlateView } from './ui/plate-view.js';
import { renderHistory } from './ui/history-view.js';
import { createTeaser } from './ui/teaser.js';
import { renderResults } from './ui/results-view.js';
import { createSettingsView } from './ui/settings-view.js';

const ANALYZING_MS = 1400;
const PREPARING_MS = 600;
const MIN_LOADING_MS = 420;
const SCREENS = ['home', 'test', 'loading', 'analyzing', 'results'];
const ALGORITHM = '2.0';
const RUN_KEY = 'chromasense_run';
const byId = (id) => document.getElementById(id);
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const afterPaint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let config = loadConfig();
let session;
let trials = [];
let current = null;
let activeScreen = 'home';
let analyzingTimeout = 0;
let startToken = 0;
let meta;
let random;
let previous = null;
let savedRun = null;

const store = (value) => {
  try { value ? localStorage.setItem(RUN_KEY, JSON.stringify(value)) : localStorage.removeItem(RUN_KEY); } catch { /* storage off */ }
};

const plateView = createPlateView(byId('plate-frame'), byId('plate-canvas'));
const heroView = createPlateView(byId('hero-frame'), byId('hero-canvas'));
const playTeaser = createTeaser(heroView, byId('choices'), byId('teaser-title'), byId('teaser-text'), () => config.dotDensity);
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
  const isBusy = isTesting || name === 'loading' || name === 'analyzing';
  document.body.classList.toggle('test-active', isBusy);
  document.body.classList.toggle('test-only', isTesting);
  byId('trial-badge').hidden = !isTesting;
  byId('trial-progress').hidden = !isTesting;
}

function showLoader(title, text) {
  byId('loading-title').textContent = title;
  byId('loading-text').textContent = text;
  showScreen('loading');
}

async function waitForTestFonts() {
  if (!document.fonts?.load) return;
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('600 100px "Google Sans Rounded"'),
        document.fonts.load('400 16px "Google Sans Rounded"'),
      ]),
      wait(1600),
    ]);
  } catch { /* fall back to system fonts if a font fails */ }
}

function updateResumeButton() {
  const button = byId('resume-test');
  const hasSaved = Boolean(savedRun?.trials?.length);
  button.hidden = !hasSaved;
  if (hasSaved) button.querySelector('span:last-child').textContent = `Resume test · plate ${savedRun.trials.length + 1}`;
}

function goHome() {
  startToken += 1;
  byId('undo').disabled = true;
  timer.stop();
  clearTimeout(analyzingTimeout);
  current = null;
  const plates = config.plates || '20\u201344';
  const minutes = config.plates ? Math.max(1, Math.ceil(config.plates / 15)) : 2;
  byId('test-length').textContent = `${plates} plates \u00b7 ~${minutes} min \u00b7 No sign-up`;
  updateResumeButton();
  renderHistory(byId('history'), openRun);
  showScreen('home');
}

function firstTrialData(nextSession, randomSource) {
  const step = nextStep(nextSession, randomSource);
  if (!step) return null;
  const digit = pickDigit(null, config.numberMode, randomSource);
  const seed = Math.floor(randomSource() * 4294967296);
  const dots = generatePlate({ digit, ...step, dotDensity: config.dotDensity, seed });
  return { step, digit, seed, dots };
}

async function prepareStart() {
  const token = ++startToken;
  store(null);
  savedRun = null;
  updateResumeButton();
  showLoader('Preparing your test', 'Loading fonts and building your first plate on this device.');
  try {
    await afterPaint();
    const delay = prefersReducedMotion() ? 0 : PREPARING_MS;
    await Promise.all([waitForTestFonts(), wait(delay)]);
    if (token !== startToken || activeScreen !== 'loading') return;
    const seed = newSeed();
    const randomSource = seeded(seed);
    const nextSession = createSession(config.plates);
    const firstTrial = firstTrialData(nextSession, randomSource);
    if (!firstTrial) throw new Error('The test could not create its first plate.');
    await afterPaint();
    if (token !== startToken || activeScreen !== 'loading') return;
    startTest({ seed, random: randomSource, session: nextSession, firstTrial });
  } catch (error) {
    console.error('Could not prepare the test.', error);
    if (token === startToken) {
      goHome();
      byId('test-length').textContent = 'The first plate could not load. Reload the page and try again.';
    }
  }
}

function startTest(prepared) {
  timer.stop();
  clearTimeout(analyzingTimeout);
  const seed = prepared?.seed ?? newSeed();
  random = prepared?.random ?? seeded(seed);
  meta = {
    algorithm: ALGORITHM,
    seed,
    pauses: 0,
    tabSwitches: 0,
    screenCheck: byId('screen-check').checked,
    screen: { width: screen.width, height: screen.height, pixelRatio: devicePixelRatio },
    browser: navigator.userAgent,
    profileId: getProfileId(),
    typingTracked: true,
  };
  keypad.takeClears();
  session = prepared?.session ?? createSession(config.plates);
  trials = [];
  previous = null;
  current = null;
  showScreen('test');
  startTrial(prepared?.firstTrial);
}

function showProgress() {
  byId('trial-badge').textContent = `Plate ${trials.length + 1}${session.adaptive ? ', up to' : ' of'} ${Math.max(session.plates, trials.length + 1)}`;
  byId('trial-progress').value = trials.length / session.plates;
}

function nextTrialData() {
  const step = nextStep(session, random);
  if (!step) return null;
  const digit = pickDigit(current?.digit ?? null, config.numberMode, random);
  const seed = Math.floor(random() * 4294967296);
  const dots = generatePlate({ digit, ...step, dotDensity: config.dotDensity, seed });
  return { step, digit, seed, dots };
}

function startTrial(prepared) {
  byId('undo').disabled = !previous;
  const next = prepared ?? nextTrialData();
  if (!next) return finishTest('Completed');
  current = next;
  keypad.reset();
  showProgress();
  byId('elapsed-label').hidden = !config.showTimer;
  byId('countdown-label').hidden = !config.countdownSec;
  showTime(0, config.countdownSec * 1000);
  const trial = current;
  plateView.show({ dots: current.dots }, () => startClock(trial));
}

// The clock starts only once the plate is fully drawn, so animation never counts against the player.
function startClock(trial) {
  if (current !== trial || document.hidden) return;
  trial.isReady = true;
  timer.start(config.countdownSec * 1000);
}

function createTrial(answer, stats = {}) {
  const { step, digit } = current;
  const firstKeyMs = Number.isFinite(stats.firstKeyMs) ? Math.max(0, Math.round(stats.firstKeyMs)) : null;
  return {
    trialNumber: trials.length + 1,
    family: step.family,
    level: Number(step.level.toFixed(3)),
    digit,
    answer,
    correct: answer === String(digit),
    reactionMs: Math.max(80, Math.round(firstKeyMs ?? timer.elapsed())),
    firstKeyMs,
    lastKeyMs: Number.isFinite(stats.lastKeyMs) ? Math.max(0, Math.round(stats.lastKeyMs)) : null,
    typingMs: Number.isFinite(stats.typingMs) ? Math.max(0, Math.round(stats.typingMs)) : null,
    keyCount: Math.max(0, stats.keyCount ?? 0),
    inputMethod: stats.inputMethod ?? null,
    clearCount: keypad.takeClears(),
    plateSeed: current.seed,
    timestamp: new Date().toISOString(),
  };
}

function submitAnswer(answer, stats = {}) {
  if (!current?.isReady || activeScreen !== 'test') return;
  current.isReady = false;
  current.isAnswered = true;
  timer.stop();
  keypad.flash(answer);
  keypad.reset();
  const trial = createTrial(answer, stats);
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

async function openRun(run) {
  const token = ++startToken;
  timer.stop();
  clearTimeout(analyzingTimeout);
  current = null;
  showLoader('Loading your result', 'Recomputing thresholds from your saved answers on this device.');
  await afterPaint();
  await wait(prefersReducedMotion() ? 0 : MIN_LOADING_MS);
  if (token !== startToken || activeScreen !== 'loading') return;
  showResults({ ...run, staircase: rescore(run.trials) });
}

function showResults(report) {
  showScreen('results');
  const summary = summarize(report.trials, report.staircase);
  renderResults(byId('results-screen'), { session: report, summary, onReplay: openStart });
  const target = location.hash.match(/^#beat=(\d+)-(\d+)-(\d+)$/);
  if (target && summary.types.length) {
    const theirs = target.slice(1).reduce((sum, value) => sum + Math.min(100, Number(value)), 0) / 300;
    const didWin = faintness(summary) < theirs;
    const line = document.createElement('p');
    line.className = `challenge-result${didWin ? '' : ' is-loss'}`;
    line.textContent = didWin ? 'You beat the challenge.' : 'The challenger read fainter colors this time.';
    byId('results-screen').prepend(line);
  }
}

function finishTest(stopReason) {
  if (!trials.length) return;
  store(null);
  savedRun = null;
  timer.stop();
  current = null;
  const report = { finishedAt: new Date().toISOString(), stopReason, config, trials, staircase: session, meta };
  saveRun(report).catch(() => console.warn('History could not be saved.'));
  showScreen('analyzing');
  const delay = prefersReducedMotion() ? 0 : ANALYZING_MS;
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

function readSavedRun() {
  try {
    const saved = JSON.parse(localStorage.getItem(RUN_KEY));
    if (!saved?.trials?.length || !saved.session || !saved.meta) return false;
    savedRun = saved;
    return true;
  } catch {
    return false;
  }
}

async function resumeSaved() {
  if (!savedRun) return;
  const run = savedRun;
  const token = ++startToken;
  showLoader('Resuming your test', `Rebuilding plate ${run.trials.length + 1} from your saved answers.`);
  await afterPaint();
  const delay = prefersReducedMotion() ? 0 : MIN_LOADING_MS;
  await Promise.all([waitForTestFonts(), wait(delay)]);
  if (token !== startToken || activeScreen !== 'loading') return;
  ({ config, meta, trials, session } = run);
  meta.profileId ||= getProfileId();
  random = seeded(meta.seed + trials.length);
  savedRun = null;
  current = null;
  previous = null;
  keypad.takeClears();
  showScreen('test');
  startTrial();
}

function applyConfig(nextConfig) {
  config = nextConfig;
  saveConfig(config);
  goHome();
  scheduleTeaser();
}

function resumeTest() {
  if (current && !current.isAnswered && !document.hidden && !byId('settings-dialog').open) startTrial();
}

function scheduleTeaser() {
  const start = () => {
    if (activeScreen !== 'home') return;
    const fontReady = document.fonts?.load ? document.fonts.load('600 100px "Google Sans Rounded"') : Promise.resolve();
    Promise.race([fontReady, wait(900)]).catch(() => {}).then(() => {
      requestAnimationFrame(() => { if (activeScreen === 'home') playTeaser(); });
    });
  };
  // Let the base page paint and respond first; the demo plate is a nice-to-have.
  if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 1200 });
  else setTimeout(start, 220);
}

byId('start-test').addEventListener('click', openStart);
byId('resume-test').addEventListener('click', resumeSaved);
byId('start-dialog').addEventListener('close', (event) => { if (event.target.returnValue === 'go') prepareStart(); });
byId('undo').addEventListener('click', undo);
byId('go-home').addEventListener('click', () => { store(null); savedRun = null; goHome(); });
byId('open-settings').addEventListener('click', () => { timer.stop(); if (activeScreen === 'test' && meta) meta.pauses += 1; settingsView.open(); });
byId('dismiss-disclaimer').addEventListener('click', () => {
  document.documentElement.classList.add('notice-dismissed');
  try { localStorage.setItem('chromasense_medical_notice', 'dismissed'); } catch { /* storage off */ }
});
byId('finish-early').addEventListener('click', () => finishTest('Finished manually'));
byId('settings-dialog').addEventListener('close', resumeTest);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return resumeTest();
  timer.stop();
  if (activeScreen === 'test' && meta) meta.tabSwitches += 1;
});

readSavedRun();
goHome();
scheduleTeaser();
if (location.hash.startsWith('#beat=')) byId('test-length').textContent = 'A friend challenged you. Read fainter colors than they did.';
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.SINGLE_FILE) {
  const register = () => navigator.serviceWorker.register('sw.js').then((registration) => registration.update?.()).catch(() => {});
  if ('requestIdleCallback' in window) requestIdleCallback(register, { timeout: 3000 });
  else setTimeout(register, 1500);
}

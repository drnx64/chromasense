import { toCssColor } from '../core/color.js';
import { PLATE_SIZE } from '../core/generator.js';
import { animate } from './motion.js';

const ENTER_MS = 420;
const LEAVE_MS = 180;
const WAVE_SHARE = 0.45;
const OVERSHOOT = 1.7;
const CENTER = PLATE_SIZE / 2;

const supportsWideGamut = () => matchMedia('(color-gamut: p3)').matches;
const easeOutBack = (time) => 1 + (OVERSHOOT + 1) * (time - 1) ** 3 + OVERSHOOT * (time - 1) ** 2;

function waveProgress(dot, progress) {
  const delay = (Math.hypot(dot.x - CENTER, dot.y - CENTER) / CENTER) * WAVE_SHARE;
  return Math.min(1, Math.max(0, (progress - delay) / (1 - WAVE_SHARE)));
}

const popIn = (dot, progress) => ({ scale: Math.max(0, easeOutBack(waveProgress(dot, progress))), spread: 1 });
const burstOut = (dot, progress) => ({ scale: 1 - progress ** 2, spread: 1 + progress * 0.12 });

export function createPlateView(frame, canvas) {
  const context = canvas.getContext('2d', supportsWideGamut() ? { colorSpace: 'display-p3' } : {});
  let plate = null;
  let cancel = () => {};
  let shape = popIn;
  let shapeProgress = 1;

  const resize = () => {
    const size = Math.min(frame.clientWidth, frame.clientHeight, 600);
    const pixels = Math.round(size * devicePixelRatio);
    if (canvas.width === pixels) return size > 0;
    canvas.style.width = canvas.style.height = `${size}px`;
    canvas.width = canvas.height = pixels;
    return size > 0;
  };

  const draw = () => {
    if (!plate || !resize()) return;
    const scale = canvas.width / PLATE_SIZE;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, PLATE_SIZE, PLATE_SIZE);
    const isWide = plate.wideGamut && supportsWideGamut();
    for (const dot of plate.dots) {
      const form = shape(dot, shapeProgress);
      context.fillStyle = toCssColor(dot.rgb, isWide);
      context.beginPath();
      context.arc(CENTER + (dot.x - CENTER) * form.spread, CENTER + (dot.y - CENTER) * form.spread, dot.radius * form.scale, 0, Math.PI * 2);
      context.fill();
    }
  };

  const play = (nextShape, durationMs, onDone) => {
    cancel();
    shape = nextShape;
    cancel = animate(durationMs, (progress) => {
      shapeProgress = progress;
      draw();
    }, onDone);
  };

  new ResizeObserver(draw).observe(frame);
  return {
    show: (nextPlate, onReady) => {
      plate = nextPlate;
      play(popIn, ENTER_MS, onReady);
    },
    leave: (onGone) => play(burstOut, LEAVE_MS, onGone),
  };
}

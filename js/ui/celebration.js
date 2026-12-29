import { animate, prefersReducedMotion } from './motion.js';
import { createElement } from './dom.js';

const PARTICLE_COUNT = 36;
const COUNT_UP_MS = 900;

export function burstDots(container, colors) {
  if (prefersReducedMotion()) return;
  const layer = createElement('div', '', 'burst');
  layer.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < PARTICLE_COUNT; index += 1) {
    const particle = createElement('i');
    const angle = (index / PARTICLE_COUNT) * Math.PI * 2;
    const distance = 96 + Math.random() * 160;
    particle.style.setProperty('--x', `${Math.cos(angle) * distance}px`);
    particle.style.setProperty('--y', `${Math.sin(angle) * distance}px`);
    particle.style.background = colors[index % colors.length];
    layer.append(particle);
  }
  container.append(layer);
  setTimeout(() => layer.remove(), 1400);
}

export function countUp(element, target, format) {
  animate(COUNT_UP_MS, (progress) => {
    element.textContent = format(target * (1 - (1 - progress) ** 3));
  });
}

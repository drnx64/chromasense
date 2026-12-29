export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function animate(durationMs, render, onDone = () => {}) {
  if (prefersReducedMotion()) {
    render(1);
    onDone();
    return () => {};
  }
  const startedAt = performance.now();
  let frame = requestAnimationFrame(function step(now) {
    const progress = Math.min(1, Math.max(0, (now - startedAt) / durationMs));
    render(progress);
    if (progress === 1) return onDone();
    frame = requestAnimationFrame(step);
  });
  return () => cancelAnimationFrame(frame);
}

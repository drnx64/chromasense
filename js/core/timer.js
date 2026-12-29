export function createTimer({ onTick, onExpire }) {
  let startedAt = 0;
  let frame = 0;
  let limitMs = 0;

  const elapsed = () => performance.now() - startedAt;
  const stop = () => cancelAnimationFrame(frame);
  const tick = () => {
    onTick(elapsed(), limitMs);
    if (limitMs && elapsed() >= limitMs) return onExpire();
    frame = requestAnimationFrame(tick);
  };
  const start = (nextLimitMs) => {
    stop();
    limitMs = nextLimitMs;
    startedAt = performance.now();
    tick();
  };
  return { start, stop, elapsed };
}

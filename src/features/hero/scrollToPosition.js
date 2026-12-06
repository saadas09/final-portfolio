let cancelCurrent = () => {};

// Only explicit buttons animate scroll. Wheel/touch/keyboard input takes over immediately.
export function scrollToPosition(top, duration = 280) {
  cancelCurrent();
  if (!duration) {
    scrollTo({ top, behavior: 'instant' });
    return;
  }
  const from = scrollY;
  const started = performance.now();
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('wheel', stop);
    window.removeEventListener('touchstart', stop);
    window.removeEventListener('pointerdown', stop);
    window.removeEventListener('keydown', key);
    cancelCurrent = () => {};
  };
  const key = (event) => {
    if (
      ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Escape'].includes(
        event.key,
      )
    )
      stop();
  };
  const step = (now) => {
    const p = Math.min(1, (now - started) / duration);
    scrollTo({ top: from + (top - from) * (1 - (1 - p) ** 3), behavior: 'instant' });
    if (p < 1) frame = requestAnimationFrame(step);
    else stop();
  };
  cancelCurrent = stop;
  window.addEventListener('wheel', stop, { passive: true });
  window.addEventListener('touchstart', stop, { passive: true });
  window.addEventListener('pointerdown', stop, { passive: true });
  window.addEventListener('keydown', key);
  frame = requestAnimationFrame(step);
}

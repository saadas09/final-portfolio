import { useEffect } from 'react';
import { scrollToPosition } from './scrollToPosition';
import { createTunnelExit } from './createTunnelExit';

const clamp = (value) => Math.max(0, Math.min(1, value));
const smooth = (a, b, value) => {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export default function useTunnelJourney(viewportRef, staticMode) {
  useEffect(() => {
    const viewport = viewportRef.current;
    const section = viewport.closest('.skyfold-digital-intro');
    const slot = document.querySelector('.skyfold-world-slot');
    const hero = document.getElementById('hero');
    const panels = [...viewport.querySelectorAll('.tunnel-panel')];
    const buttons = [...viewport.querySelectorAll('.tunnel-chapters button')];
    const exit = createTunnelExit(viewport, staticMode);
    let frame = 0,
      start = 0,
      length = 1,
      enhanced = false,
      active = -1;
    let pendingAboutHash = !staticMode && location.hash === '#about';
    let lastDepth = -1,
      lastProgress = -1,
      lastExit = -1,
      lastInside;
    const update = () => {
      frame = 0;
      const y = scrollY;
      const p = staticMode ? 0 : clamp((y - start) / length);
      const entry = enhanced ? smooth(0.25, 1, clamp(y / Math.max(start, 1))) : 1;
      const depth = y < start ? entry * 0.18 : 0.18 + p * 0.82;
      const exitProgress = exit.progress(y, start, length);
      const inside = y >= start - 80;
      if (
        p === lastProgress &&
        exitProgress === lastExit &&
        Math.abs(depth - lastDepth) <= 0.0005 &&
        inside === lastInside
      )
        return;
      lastProgress = p;
      lastExit = exitProgress;
      lastInside = inside;
      exit.render(exitProgress);
      viewport.dataset.depth = depth.toFixed(4);
      viewport.dataset.progress = p.toFixed(4);
      viewport.style.setProperty('--journey-progress', p.toFixed(4));
      document.documentElement.dataset.portfolio = inside ? 'inside' : 'outside';
      const next = p < 0.3 ? 0 : p < 0.65 ? 1 : 2;
      panels.forEach((panel, i) => {
        const enter = i === 0 ? 1 : smooth(i === 1 ? 0.3 : 0.65, i === 1 ? 0.38 : 0.73, p);
        const leave = i === 2 ? 0 : smooth(i === 0 ? 0.22 : 0.57, i === 0 ? 0.3 : 0.65, p);
        const exitFade = 1 - smooth(0, 0.28, exitProgress);
        panel.style.setProperty(
          '--panel-opacity',
          staticMode ? '1' : (enter * (1 - leave) * exitFade).toFixed(4),
        );
        panel.style.setProperty(
          '--panel-z',
          staticMode
            ? '0px'
            : `${(-180 * (1 - enter) + 160 * leave + 400 * exitProgress).toFixed(2)}px`,
        );
        panel.inert = !staticMode && (next !== i || exitProgress > 0.28);
        panel.setAttribute(
          'aria-hidden',
          String(!staticMode && (next !== i || exitProgress > 0.28)),
        );
      });
      if (next !== active) {
        buttons.forEach((button, i) => {
          if (i === next) button.setAttribute('aria-current', 'step');
          else button.removeAttribute('aria-current');
        });
        viewport.dataset.chapter = String(next);
        active = next;
      }
      if (Math.abs(depth - lastDepth) > 0.0005) {
        window.dispatchEvent(new CustomEvent('portfolio:tunnel-depth', { detail: depth }));
        lastDepth = depth;
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const scrollUpdate = () => {
      cancelAnimationFrame(frame);
      update();
    };
    const measure = () => {
      exit.measure();
      start = slot.getBoundingClientRect().top + scrollY;
      const screens =
        Number.parseFloat(getComputedStyle(section).getPropertyValue('--journey-screens')) || 1;
      length = Math.max(
        1,
        section.parentElement.id === 'portfolio-world'
          ? Number.parseFloat(getComputedStyle(section).height) -
              Number.parseFloat(getComputedStyle(viewport).height) -
              exit.distance
          : (screens - 1) * hero.querySelector('.skyfold-viewport').clientHeight,
      );
      enhanced = hero.classList.contains('is-enhanced');
      lastProgress = -1;
      if (pendingAboutHash) scrollToPosition(start + length + exit.distance, 0);
      schedule();
    };
    const navigate = (event) => {
      const button = event.target.closest('[data-journey-stop]');
      if (!button) return;
      scrollToPosition(start + Number(button.dataset.journeyStop) * length, staticMode ? 0 : 220);
    };
    const openAbout = (event) => {
      if (staticMode || event.detail.id !== 'about') return;
      event.preventDefault();
      pendingAboutHash = false;
      scrollToPosition(start + length + exit.distance, event.detail.duration);
    };
    const clearPendingHash = () => {
      pendingAboutHash = false;
    };
    const resize = new ResizeObserver(measure);
    resize.observe(hero);
    resize.observe(document.getElementById('about'));
    window.addEventListener('scroll', scrollUpdate, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    window.addEventListener('skyfold:projection', measure);
    viewport.addEventListener('click', navigate);
    window.addEventListener('portfolio:navigate', openAbout);
    window.addEventListener('wheel', clearPendingHash, { passive: true });
    window.addEventListener('pointerdown', clearPendingHash, { passive: true });
    window.addEventListener('keydown', clearPendingHash);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      exit.dispose();
      window.removeEventListener('scroll', scrollUpdate);
      window.removeEventListener('resize', measure);
      window.removeEventListener('skyfold:projection', measure);
      viewport.removeEventListener('click', navigate);
      window.removeEventListener('portfolio:navigate', openAbout);
      window.removeEventListener('wheel', clearPendingHash);
      window.removeEventListener('pointerdown', clearPendingHash);
      window.removeEventListener('keydown', clearPendingHash);
      delete document.documentElement.dataset.portfolio;
    };
  }, [viewportRef, staticMode]);
}

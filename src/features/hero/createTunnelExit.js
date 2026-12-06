const clamp = (value) => Math.max(0, Math.min(1, value));
const smooth = (a, b, value) => {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Reveal the actual About section in place, then leave it in ordinary document flow.
export function createTunnelExit(viewport, staticMode) {
  const about = document.getElementById('about');
  const world = document.getElementById('portfolio-world');
  const probe = viewport.querySelector('.tunnel-exit-distance');
  const chrome = [...viewport.querySelectorAll('.tunnel-masthead, .tunnel-footer')];
  let distance = 0,
    width = 0,
    height = 0,
    aboutHeight = 0;
  let halfWidth = 0,
    halfHeight = 0,
    centerY = 0,
    maxScale = 1;
  let last = -1;
  world.dataset.tunnelExit = staticMode ? 'off' : 'on';

  const measure = () => {
    distance = staticMode ? 0 : Number.parseFloat(getComputedStyle(probe).height);
    width = viewport.clientWidth;
    height = viewport.closest('.skyfold-screen-window')
      ? document.querySelector('.skyfold-viewport').clientHeight
      : Number.parseFloat(getComputedStyle(viewport).height);
    aboutHeight = Number.parseFloat(getComputedStyle(about).height);
    // Match the final outer rectangle in the supplied 1280 x 720 film,
    // including the crop introduced by object-fit: cover.
    const fit = Math.max(width / 1280, height / 720);
    halfWidth = 130 * fit;
    halfHeight = 110 * fit;
    centerY = height / 2 + 10 * fit;
    maxScale =
      Math.max(width / (2 * halfWidth), Math.max(centerY, height - centerY) / halfHeight) * 1.07;
    viewport.style.setProperty('--exit-origin-y', `${centerY}px`);
    if (!staticMode) {
      const padding =
        Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      about.style.scrollMarginTop = `${-padding}px`;
    }
    last = -1;
  };
  const progress = (y, start, length) => {
    if (staticMode) return 0;
    const travel = y - start - length;
    if (travel <= 0.5) return 0;
    return distance - travel <= 0.5 ? 1 : clamp(travel / Math.max(1, distance));
  };
  const render = (p) => {
    if (p === last) return;
    last = p;
    const grow = smooth(0, 1, p);
    const scale = 1 + (maxScale - 1) * grow;
    const side = Math.max(0, width / 2 - halfWidth * scale);
    const top = Math.max(0, centerY - halfHeight * scale);
    const bottom = Math.max(0, height - centerY - halfHeight * scale);
    const arrivalScale = Math.min((width - 2 * side) / width, (height - top - bottom) / height);
    const arrivalTop = (top + height - bottom) / 2 - (height * arrivalScale) / 2;
    const arrivalOpacity = smooth(0.24, 0.42, p);
    viewport.dataset.exitProgress = p.toFixed(4);
    viewport.style.setProperty('--exit-scale', scale.toFixed(5));
    viewport.style.setProperty('--exit-chrome-opacity', (1 - smooth(0, 0.24, p)).toFixed(4));
    viewport.style.setProperty('--exit-film-opacity', (1 - smooth(0.72, 1, p)).toFixed(4));
    viewport.style.setProperty(
      '--exit-frame-opacity',
      (smooth(0, 0.1, p) * (1 - smooth(0.8, 1, p))).toFixed(4),
    );
    viewport.style.setProperty('--exit-frame-inset', `${top}px ${side}px ${bottom}px`);
    viewport.style.setProperty('--exit-surface-opacity', arrivalOpacity.toFixed(4));
    chrome.forEach((element) => {
      element.inert = !staticMode && p > 0.24;
    });
    about.dataset.portalState = staticMode || p >= 1 ? 'arrived' : p > 0 ? 'opening' : 'waiting';
    const ready = staticMode || (arrivalScale >= 0.999 && arrivalOpacity >= 0.999);
    about.dataset.portalReady = String(ready);
    about.inert = !ready;
    about.setAttribute('aria-hidden', String(!ready));
    about.style.setProperty('--arrival-y', `${-distance * (1 - p) + arrivalTop}px`);
    about.style.setProperty('--arrival-scale', arrivalScale.toFixed(5));
    about.style.setProperty('--arrival-opacity', arrivalOpacity.toFixed(4));
    about.style.setProperty('--arrival-grid-opacity', ((1 - grow) * 0.24).toFixed(4));
    about.style.setProperty(
      '--arrival-clip',
      `inset(0px 0px ${Math.max(0, aboutHeight - height)}px)`,
    );
  };
  return {
    get distance() {
      return distance;
    },
    measure,
    progress,
    render,
    dispose() {
      delete world.dataset.tunnelExit;
      delete about.dataset.portalState;
      delete about.dataset.portalReady;
      about.inert = false;
      about.removeAttribute('aria-hidden');
      about.style.removeProperty('scroll-margin-top');
      for (const name of [
        '--arrival-y',
        '--arrival-scale',
        '--arrival-opacity',
        '--arrival-grid-opacity',
        '--arrival-clip',
      ])
        about.style.removeProperty(name);
      chrome.forEach((element) => {
        element.inert = false;
      });
    },
  };
}

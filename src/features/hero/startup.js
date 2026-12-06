const completed = new Set();
let started = false;
let revealing = false;
let revealVersion = 0;
const landscapes = new Map();

function report(part) {
  if (part) completed.add(part);
  const loader = document.getElementById('portfolio-loader');
  if (!loader || revealing) return;
  const percent = Math.round((completed.size / 6) * 100);
  loader.querySelector('[role="progressbar"]').setAttribute('aria-valuenow', percent);
  loader.querySelector('.startup-track span').style.transform = `scaleX(${percent / 100})`;
  document.getElementById('startup-percentage').textContent = `${percent}%`;
  document.getElementById('startup-status').textContent =
    percent === 100
      ? 'Ready to explore'
      : completed.has('scene')
        ? 'Loading the essentials'
        : 'Preparing your world';
  if (completed.size !== 6) return;
  revealing = true;
  const version = ++revealVersion;
  // Let React commit the enhanced layout and the browser paint its first frame.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (version !== revealVersion || !completed.has('scene')) return;
      document.documentElement.dataset.startup = 'ready';
      document.getElementById('root').inert = false;
      loader.classList.add('is-leaving');
      window.dispatchEvent(new Event('portfolio:ready'));
      setTimeout(() => loader.remove(), 220);
    }),
  );
}

function imageReady(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () =>
      image
        .decode()
        .catch(() => {})
        .then(() => resolve(image));
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function bounded(promise) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, 5000);
    Promise.resolve(promise)
      .catch(() => null)
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      });
  });
}

export function prepareLandscape(
  src = matchMedia('(max-width:650px)').matches
    ? '/studio/rocky-mountain-mobile.webp'
    : '/studio/rocky-mountain.webp',
) {
  if (!landscapes.has(src)) landscapes.set(src, bounded(imageReady(src)));
  return landscapes.get(src);
}

export function startStartup() {
  if (started) return;
  started = true;
  const tasks = [
    ['landscape', prepareLandscape()],
    ['poster', imageReady('/videos/architectural-tunnel-poster.webp')],
    ['body-font', document.fonts.load('400 16px "DM Sans"')],
    [
      'display-font',
      Promise.all([
        document.fonts.load('400 48px "Fraunces"'),
        document.fonts.load('italic 400 48px "Fraunces"'),
      ]),
    ],
    [
      'mono-font',
      Promise.all([
        document.fonts.load('400 11px "IBM Plex Mono"'),
        document.fonts.load('500 11px "IBM Plex Mono"'),
      ]),
    ],
  ];
  tasks.forEach(([name, task]) => bounded(task).then(() => report(name)));
}

export function sceneReady(mode) {
  document.documentElement.dataset.scene = mode;
  report('scene');
}

export function scenePending() {
  if (document.documentElement.dataset.startup !== 'loading') return;
  completed.delete('scene');
  revealing = false;
  revealVersion++;
  document.documentElement.dataset.scene = 'pending';
  report();
}

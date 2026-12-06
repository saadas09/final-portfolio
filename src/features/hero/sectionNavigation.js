import { scrollToPosition } from './scrollToPosition';

export function navigateToSection(id, duration = 280) {
  const target = document.getElementById(id);
  if (!target) return;
  const request = new CustomEvent('portfolio:navigate', {
    cancelable: true,
    detail: { id, duration },
  });
  if (!window.dispatchEvent(request)) return;
  const top =
    id === 'hero' || id === 'main-content' ? 0 : target.getBoundingClientRect().top + scrollY - 24;
  scrollToPosition(Math.max(0, top), duration);
}

// A single, interruptible scroll replaces native distance-dependent scrolling
// and the old detour through the laptop's screen before section navigation.
export function installSectionNavigation(enabled) {
  const previousRestoration = history.scrollRestoration;
  history.scrollRestoration = 'manual';
  const click = (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const link = event.target.closest?.('a[href^="#"]');
    if (!link || link.hasAttribute('download') || link.target === '_blank') return;
    const id = link.getAttribute('href').slice(1);
    if (!id || id === 'main-content' || !document.getElementById(id)) return;
    event.preventDefault();
    if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
    navigateToSection(id, enabled ? 280 : 0);
  };
  const restore = () => navigateToSection(location.hash.slice(1) || 'hero', enabled ? 280 : 0);
  const ready = () => {
    if (location.hash) navigateToSection(location.hash.slice(1), 0);
  };
  document.addEventListener('click', click);
  window.addEventListener('popstate', restore);
  window.addEventListener('portfolio:ready', ready);
  return () => {
    document.removeEventListener('click', click);
    window.removeEventListener('popstate', restore);
    window.removeEventListener('portfolio:ready', ready);
    history.scrollRestoration = previousRestoration;
  };
}

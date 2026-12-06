import { useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function useExpertiseChapters(rail, enabled, setActive) {
  useLayoutEffect(() => {
    const element = rail.current;
    const stops = [...element.querySelectorAll('.expertise-stop')];
    const panels = [...element.querySelectorAll('.expertise-panel')];
    const media = gsap.matchMedia();

    media.add(
      { cover: '(min-width: 340px) and (min-height: 650px)', base: 'all' },
      ({ conditions }) => {
        const layered = enabled && conditions.cover;
        const measure = () => {
          // Measure their natural size, then use the same frame for every page.
          element.style.removeProperty('--expertise-page-height');
          const height = Math.max(...panels.map((panel) => panel.offsetHeight));
          element.style.setProperty('--expertise-page-height', `${height}px`);
          element.style.setProperty(
            '--expertise-pin-top',
            `${Math.min(matchMedia('(max-width: 760px)').matches ? 116 : 84, innerHeight - height - 24)}px`,
          );
        };
        if (layered) {
          element.dataset.layered = 'true';
          measure();
          ScrollTrigger.addEventListener('refreshInit', measure);
        }
        const pinTop = () => parseFloat(element.style.getPropertyValue('--expertise-pin-top')) || 0;
        let current = -1;
        const sync = () => {
          const threshold = layered ? Math.max(145, pinTop() + 90) : innerHeight * 0.38;
          const index = stops.findLastIndex(
            (stop) => stop.getBoundingClientRect().top <= threshold,
          );
          const next = Math.max(0, index);
          if (current === next) return;
          current = next;
          setActive(next);
        };
        ScrollTrigger.create({
          trigger: element,
          start: 'top bottom',
          end: 'bottom top',
          onUpdate: sync,
          onRefresh: sync,
        });
        stops.slice(1).forEach((stop, index) => {
          if (layered) {
            const outgoing = panels[index];
            gsap
              .timeline({
                defaults: { ease: 'none' },
                scrollTrigger: {
                  trigger: stop,
                  start: 'top bottom',
                  end: () => `top ${pinTop()}px`,
                  scrub: true,
                  invalidateOnRefresh: true,
                },
              })
              .to(outgoing, { scale: 0.95 }, 0)
              .to(outgoing.querySelector('.expertise-page-shade'), { opacity: 0.23 }, 0)
              .from(
                panels[index + 1].querySelector('h3 > span'),
                {
                  yPercent: 105,
                  duration: 0.28,
                  ease: 'power2.out',
                },
                0.22,
              );
          } else if (enabled) {
            gsap.from(panels[index + 1].querySelector('h3'), {
              y: 15,
              opacity: 0.4,
              ease: 'none',
              scrollTrigger: { trigger: stop, start: 'top 94%', end: 'top 62%', scrub: true },
            });
          }
        });
        return () => {
          ScrollTrigger.removeEventListener('refreshInit', measure);
          delete element.dataset.layered;
          element.style.removeProperty('--expertise-page-height');
          element.style.removeProperty('--expertise-pin-top');
        };
      },
      element,
    );
    return () => media.revert();
  }, [rail, enabled, setActive]);
}

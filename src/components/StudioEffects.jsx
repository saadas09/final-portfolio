import { useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useMotion } from './MotionProvider';
gsap.registerPlugin(ScrollTrigger);
export default function StudioEffects() {
  const { enabled } = useMotion();
  useLayoutEffect(() => {
    const hero = document.querySelector('.studio-hero');
    const visible = new IntersectionObserver(([entry]) =>
      hero.classList.toggle('is-offscreen', !entry.isIntersecting),
    );
    visible.observe(hero);
    if (!enabled) return () => visible.disconnect();
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.studio-hero-copy > *',
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, stagger: 0.08, duration: 0.85, ease: 'power3.out' },
      );
      gsap.utils.toArray('[data-reveal]').forEach((element) =>
        gsap.fromTo(
          element,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: { trigger: element, start: 'top 94%', once: true },
          },
        ),
      );
      gsap.to('.sky-landscape', {
        yPercent: 9,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
      });
    });
    let live = true,
      frame;
    const refresh = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (live) ScrollTrigger.refresh();
      });
    };
    const observer = new ResizeObserver(refresh);
    observer.observe(document.querySelector('main'));
    document.fonts.ready.then(refresh);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      visible.disconnect();
      observer.disconnect();
      ctx.revert();
    };
  }, [enabled]);
  return null;
}

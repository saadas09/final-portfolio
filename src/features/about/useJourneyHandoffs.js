import { useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scrollToPosition } from '../hero/scrollToPosition';

gsap.registerPlugin(ScrollTrigger);

export default function useJourneyHandoffs(section, enabled) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const experience = section.current;
    const skills = document.getElementById('skills');
    const media = gsap.matchMedia();

    media.add(
      { desktop: '(min-width: 901px) and (min-height: 660px)', any: 'all' },
      ({ conditions }) => {
        const desktop = conditions.desktop;
        const intro = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: experience.querySelector('.experience-heading'),
            start: 'top 96%',
            end: 'top 43%',
            scrub: true,
          },
        });
        intro
          .from(
            experience.querySelectorAll('h2 .journey-mask > *'),
            { yPercent: 105, duration: 0.38, stagger: 0.1 },
            0,
          )
          .from(
            experience.querySelector('.experience-heading p'),
            { opacity: 0.2, y: 14, duration: 0.37 },
            0.15,
          )
          .from(
            experience.querySelector('.chapter-list'),
            { opacity: 0.55, y: 15, duration: 0.38 },
            0.27,
          )
          .from(
            experience.querySelectorAll('.chapter-list strong'),
            { opacity: 0.4, x: -12, duration: 0.25, stagger: 0.065 },
            0.28,
          )
          .from(
            experience.querySelector('.chapter-paper-slot'),
            { opacity: 0.4, y: 24, duration: 0.41 },
            0.41,
          );

        if (desktop) {
          // The incoming page moves in normal flow while the outgoing page stays
          // behind it. Zero pin spacing keeps the cover continuous at both ends.
          gsap.to(experience.querySelector('.journey-page'), {
            scale: 0.95,
            opacity: 0.76,
            ease: 'none',
            scrollTrigger: {
              trigger: experience,
              start: 'bottom bottom',
              end: () => '+=' + document.documentElement.clientHeight,
              pin: true,
              pinSpacing: false,
              scrub: true,
              invalidateOnRefresh: true,
            },
          });
        }

        const takeover = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: skills,
            start: desktop ? 'top 64%' : 'top 93%',
            end: desktop ? 'top top' : 'top 38%',
            scrub: true,
          },
        });
        takeover
          .from(
            skills.querySelectorAll('h2 .journey-mask > *'),
            { yPercent: 105, duration: 0.42, stagger: 0.09 },
            0,
          )
          .from(
            skills.querySelector('.skills-heading p'),
            { opacity: 0.2, y: 15, duration: 0.39 },
            0.15,
          )
          .from(
            skills.querySelectorAll('.expertise-options > button'),
            { opacity: 0.4, y: 14, duration: 0.29, stagger: 0.07 },
            0.36,
          )
          .fromTo(
            skills.querySelector('#expertise-panel'),
            { clipPath: 'inset(0 0 100% 0)' },
            { clipPath: 'inset(0 0 0% 0)', duration: 0.34 },
            0.44,
          )
          .set(skills.querySelector('#expertise-panel'), { clipPath: 'none' });
      },
      experience,
    );
    const navigate = (event) => {
      if (event.detail.id !== 'experience') return;
      const spacer = experience.parentElement.closest('.pin-spacer');
      if (!spacer) return;
      event.preventDefault();
      // The pinned section's rectangle is visual. Its spacer stays at the
      // original document position while Skills covers it.
      const top = spacer.getBoundingClientRect().top + scrollY - 24;
      scrollToPosition(Math.max(0, top), event.detail.duration);
    };
    window.addEventListener('portfolio:navigate', navigate);
    return () => {
      window.removeEventListener('portfolio:navigate', navigate);
      media.revert();
    };
  }, [enabled, section]);
}

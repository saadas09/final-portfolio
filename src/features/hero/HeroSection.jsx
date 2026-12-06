import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useMotion } from '../../components/MotionProvider';
import CloudVeil from './CloudVeil';
import TunnelFilm from './TunnelFilm';
import { scrollToPosition } from './scrollToPosition';
import { prepareLandscape, scenePending, sceneReady } from './startup';

const sceneMedia = '(min-width:320px) and (min-height:601px)';
const canEnhance = (enabled) =>
  enabled &&
  matchMedia(sceneMedia).matches &&
  !navigator.connection?.saveData &&
  !(navigator.hardwareConcurrency <= (matchMedia('(max-width:999px)').matches ? 2 : 4));
gsap.registerPlugin(ScrollTrigger);
export default function HeroSection({ worldRef, worldSlotRef }) {
  const root = useRef(null),
    host = useRef(null),
    progress = useRef(0);
  const [ready, setReady] = useState(false);
  const { enabled } = useMotion();
  const [initializing, setInitializing] = useState(() => canEnhance(enabled));
  useEffect(() => {
    let disposed = false,
      cleanup = () => {},
      trigger,
      deadline,
      media = matchMedia(sceneMedia),
      generation = 0;
    const start = async () => {
      const run = ++generation;
      cleanup();
      cleanup = () => {};
      trigger?.kill();
      clearTimeout(deadline);
      setReady(false);
      const fallback = () => {
        if (disposed || run !== generation) return;
        generation++;
        clearTimeout(deadline);
        trigger?.kill();
        cleanup();
        cleanup = () => {};
        setReady(false);
        setInitializing(false);
        sceneReady('fallback');
      };
      if (!canEnhance(enabled)) {
        fallback();
        return;
      }
      setInitializing(true);
      scenePending();
      // A slow import or unavailable GPU must never leave the loading screen stuck.
      deadline = setTimeout(fallback, 7000);

      try {
        const { mountSkyfold } = await import('./skyfold/engine');
        const landscape = await prepareLandscape();
        if (disposed || run !== generation || !media.matches) return;
        cleanup = mountSkyfold({
          host: host.current,
          world: worldRef.current,
          slot: worldSlotRef.current,
          progress,
          landscape,
          onReady: () => {
            if (disposed || run !== generation || !media.matches) return;
            clearTimeout(deadline);
            setReady(true);
            setInitializing(false);
            requestAnimationFrame(() => {
              if (disposed || run !== generation) return;
              ScrollTrigger.refresh();
              sceneReady('enhanced');
            });
          },
          onFailure: () => {
            requestAnimationFrame(() => {
              fallback();
            });
          },
        });
        trigger = ScrollTrigger.create({
          trigger: root.current,
          start: 'top top',
          end: () => `+=${root.current.offsetHeight - host.current.clientHeight}`,
          scrub: true,
          onUpdate: (self) => {
            progress.current = self.progress;
            cleanup.wake?.();
          },
          onRefresh: (self) => {
            progress.current = self.progress;
            cleanup.wake?.();
          },
        });
      } catch (error) {
        fallback();
        console.warn('Skyfold uses its lightweight fallback.', error.message);
      }
    };
    start();
    media.addEventListener('change', start);
    return () => {
      disposed = true;
      clearTimeout(deadline);
      media.removeEventListener('change', start);
      trigger?.kill();
      cleanup();
    };
  }, [enabled, worldRef, worldSlotRef]);
  const enter = () => {
    const destination =
      worldSlotRef.current.getBoundingClientRect().top + scrollY + (ready ? 2 : 0);
    scrollToPosition(destination, enabled ? 280 : 0);
  };
  return (
    <section
      id="hero"
      ref={root}
      className={`skyfold-hero ${ready || initializing ? 'is-enhanced' : 'is-fallback'}`}
    >
      <div className="skyfold-viewport">
        <div className="skyfold-landscape" aria-hidden="true" />
        <CloudVeil active={enabled && !ready && !initializing} />
        <div ref={host} className="skyfold-stage" />
        <div className="skyfold-copy">
          <div className="availability">
            <span className="status-dot" />
            OPEN FOR A PFE INTERNSHIP
          </div>
          <p className="eyebrow">SAAD ABS / ENGINEERING & CURIOSITY</p>
          <h1>
            A curious mind.
            <br />
            <em>A world to explore.</em>
          </h1>
          <p>
            Data, AI & software.
            <br />
            Final-year engineer at ENSA Al Hoceima.
          </p>
          <button className="button" onClick={enter}>
            Enter my world
          </button>
          <a href="#about">Meet Saad directly</a>
        </div>
        <div className="skyfold-device-fallback" aria-hidden="true">
          <div className="skyfold-fallback-display">
            {!ready && !initializing && <TunnelFilm className="skyfold-fallback-film" />}
            <small>SAAD.ABS / ENGINEERING STUDIO</small>
            <strong>
              Saad Abs.
              <br />
              <em>A world within.</em>
            </strong>
            <span>DATA · AI · SOFTWARE</span>
          </div>
          <div className="skyfold-fallback-base" />
        </div>
        <div className="skyfold-scroll-label">
          <span>SCROLL TO STEP INSIDE</span>
          <span>A WORLD ENGINEERED BY SAAD ABS</span>
        </div>
      </div>
    </section>
  );
}

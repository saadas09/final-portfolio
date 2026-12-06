import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';

export default function useChapterMotion(active, enabled) {
  const [displayed, setDisplayed] = useState(active);
  const panel = useRef(null);
  const list = useRef(null);
  const marker = useRef(null);
  const entering = useRef(null);
  const previous = useRef(active);
  const direction = useRef(0);

  // Keep the old page readable until its short departure finishes. Cleanup
  // cancels stale selections, so rapid clicks always land on the latest chapter.
  useLayoutEffect(() => {
    const node = panel.current;
    const changed = previous.current !== active;
    previous.current = active;
    if (!enabled) {
      entering.current?.kill();
      node.inert = false;
      gsap.set([node, ...node.children], { clearProps: 'opacity,transform,visibility,willChange' });
      setDisplayed(active);
      node.dataset.transition = 'settled';
      return;
    }
    if (!changed) return;
    entering.current?.kill();
    if (active === displayed) {
      node.inert = false;
      gsap.set(
        node.querySelectorAll(
          '.journey-mask > *, .chapter-role, .chapter-description, .chapter-bottom',
        ),
        { clearProps: 'opacity,transform' },
      );
      const restore = gsap.to(node, {
        opacity: 1,
        y: 0,
        duration: 0.16,
        onComplete: () => {
          node.dataset.transition = 'settled';
        },
      });
      return () => restore.kill();
    }
    node.dataset.transition = 'leaving';
    node.inert = true;
    direction.current = Math.sign(active - displayed);
    const departure = gsap.timeline({ onComplete: () => setDisplayed(active) });
    departure
      .to(node, { opacity: 0, y: -14 * direction.current, duration: 0.1, ease: 'power2.in' }, 0)
      .to(
        node.querySelectorAll('.journey-mask > *'),
        {
          yPercent: -95 * direction.current,
          duration: 0.1,
          ease: 'power2.in',
        },
        0,
      );
    return () => departure.kill();
    // displayed changes at the end of this effect; its entrance has its own lifecycle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, enabled]);

  useLayoutEffect(() => {
    const node = panel.current;
    node.inert = false;
    if (!enabled) {
      gsap.set([node, ...node.children], { clearProps: 'opacity,transform,visibility,willChange' });
      node.dataset.transition = 'settled';
      return;
    }
    if (!direction.current) {
      node.dataset.transition = 'settled';
      return;
    }
    node.dataset.transition = 'entering';
    const slide = direction.current;
    direction.current = 0;
    const masked = node.querySelectorAll('.journey-mask > *');
    const content = node.querySelectorAll('.chapter-role, .chapter-description, .chapter-bottom');
    const timeline = gsap.timeline({
      onComplete: () => {
        node.dataset.transition = 'settled';
        gsap.set(node, { clearProps: 'willChange' });
      },
    });
    entering.current = timeline;
    timeline
      .fromTo(
        node,
        { opacity: 0, y: 10 * slide, willChange: 'transform,opacity' },
        { opacity: 1, y: 0, duration: 0.19, ease: 'power3.out' },
      )
      .fromTo(
        masked,
        { yPercent: 105 * slide },
        { yPercent: 0, duration: 0.28, stagger: 0.025, ease: 'power3.out' },
        0,
      )
      .fromTo(
        content,
        { opacity: 0.45, y: 6 * slide },
        { opacity: 1, y: 0, duration: 0.18, stagger: 0.016, ease: 'power2.out' },
        0.02,
      );
    return () => timeline.kill();
  }, [displayed, enabled]);

  useLayoutEffect(() => {
    let tween;
    const align = () => {
      const button = list.current.querySelector(`[id="chapter-tab-${active}"]`);
      tween?.kill();
      tween = gsap.to(marker.current, {
        y: button.offsetTop,
        height: button.offsetHeight,
        duration: enabled ? 0.36 : 0,
        ease: 'power3.out',
      });
    };
    const observer = new ResizeObserver(align);
    observer.observe(list.current);
    align();
    return () => {
      tween?.kill();
      observer.disconnect();
    };
  }, [active, enabled]);

  return { displayed, panel, list, marker };
}

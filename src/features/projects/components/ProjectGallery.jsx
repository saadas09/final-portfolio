import { useEffect, useRef, useState } from 'react';
import { projects } from '../../../data/portfolioData';
import { useMotion } from '../../../components/MotionProvider';
import ProjectEvidence from './ProjectEvidence';
import './work-carousel.css';

const featured = ['findurway', 'lms', 'darija', 'rag', 'pfe-planning']
  .map((id) => projects.find((project) => project.id === id))
  .filter(Boolean);
const wrap = (value, count) => ((((value + count / 2) % count) + count) % count) - count / 2;

// One fractional position owns every transform. Automatic motion, dragging and
// selection never run competing CSS transitions or independent timelines.
export default function ProjectGallery({ onOpen, paused = false }) {
  const stage = useRef(null);
  const cards = useRef([]);
  const controller = useRef(null);
  const position = useRef(0);
  const pointer = useRef(null);
  const swiped = useRef(false);
  const [active, setActive] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const { enabled } = useMotion();

  useEffect(() => {
    const element = stage.current;
    const count = featured.length;
    const navigation = document.getElementById('editorial-menu');
    let frame = 0,
      last = 0,
      visible = false,
      target = null;
    let hovered = -1,
      focused = false;
    const hoverAmounts = Array(count).fill(0);
    let speed = 0,
      width = 400,
      spacing = 0.64,
      activeIndex = -1,
      focusAfter = false;
    const draw = () => {
      const nearest = ((Math.round(position.current) % count) + count) % count;
      if (nearest !== activeIndex) {
        activeIndex = nearest;
        setActive(nearest);
      }
      cards.current.forEach((card, index) => {
        if (!card) return;
        const offset = wrap(index - position.current, count);
        const distance = Math.abs(offset);
        const hover = hoverAmounts[index];
        const x = offset * width * spacing * (1 - hover * 0.07);
        const z = -distance * 115 + hover * 150;
        const scale = 1 - distance * 0.075 + hover * 0.025;
        const rotation = -offset * 17 * (1 - hover * 0.94);
        // The only wrap happens at the back, after a card is fully invisible.
        const edge = Math.max(0, Math.min(1, (count / 2 - distance - 0.025) / 0.32));
        card.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${distance * 14 - hover * 12}px, ${z}px) rotateY(${rotation}deg) scale(${scale})`;
        card.style.opacity =
          edge *
          (1 - distance * 0.045) *
          (1 - (hovered >= 0 && index !== hovered ? Math.max(...hoverAmounts) * 0.1 : 0));
        card.style.zIndex = String(Math.round(100 - distance * 20 + hover * 80));
        card.style.pointerEvents = edge < 0.15 ? 'none' : 'auto';
        card.style.setProperty('--image-zoom', 1 + hover * 0.035);
        card.dataset.offset = offset.toFixed(4);
        card.inert = edge < 0.15;
      });
      element.dataset.position = position.current.toFixed(5);
    };
    const canPlay = () =>
      enabled &&
      !paused &&
      visible &&
      !document.hidden &&
      !navigation?.open &&
      hovered < 0 &&
      !focused &&
      !pointer.current;
    const animate = (now) => {
      frame = 0;
      const dt = Math.min(0.048, Math.max(0.001, (now - (last || now - 16)) / 1000));
      last = now;
      const blend = 1 - Math.exp(-dt * 14);
      let hoverSettling = false;
      hoverAmounts.forEach((amount, index) => {
        const next = amount + ((hovered === index ? 1 : 0) - amount) * (enabled ? blend : 1);
        hoverAmounts[index] = next < 0.001 ? 0 : next;
        if (Math.abs((hovered === index ? 1 : 0) - hoverAmounts[index]) > 0.001)
          hoverSettling = true;
      });
      const desiredSpeed = canPlay() && target === null ? 0.145 : 0;
      speed += (desiredSpeed - speed) * (1 - Math.exp(-dt * 6));
      if (Math.abs(speed) < 0.0001) speed = 0;
      if (target !== null) {
        const delta = target - position.current;
        position.current += delta * (enabled ? blend : 1);
        if (Math.abs(delta) < 0.0008 || !enabled) {
          position.current = target;
          target = null;
          if (focusAfter) {
            focusAfter = false;
            const index = ((Math.round(position.current) % count) + count) % count;
            cards.current[index]?.querySelector('.work-card-cover')?.focus({ preventScroll: true });
          }
        }
      } else if (!pointer.current) {
        position.current += speed * dt;
      }
      draw();
      const settling = hoverSettling || speed > 0;
      if (visible && !document.hidden && (canPlay() || target !== null || settling))
        frame = requestAnimationFrame(animate);
    };
    const wake = () => {
      if (!frame && visible && !document.hidden) {
        last = 0;
        frame = requestAnimationFrame(animate);
      }
    };
    const menuObserver = new MutationObserver(wake);
    if (navigation)
      menuObserver.observe(navigation, { attributes: true, attributeFilter: ['open'] });
    const select = (index, keyboard = false) => {
      target = position.current + wrap(index - position.current, count);
      focusAfter = keyboard;
      setAnnouncement(featured[((index % count) + count) % count].title);
      wake();
    };
    controller.current = {
      hover(index) {
        hovered = index;
        wake();
      },
      focus(value) {
        focused = value;
        wake();
      },
      select,
      move(direction, keyboard = false) {
        select(Math.round(target ?? position.current) + direction, keyboard);
      },
      drag(value) {
        target = null;
        speed = 0;
        position.current = value;
        draw();
      },
      release() {
        target = Math.round(position.current);
        wake();
      },
      stride: () => width * spacing,
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
        speed = 0;
      }
    });
    observer.observe(element);
    const resize = new ResizeObserver(() => {
      width = cards.current[0]?.getBoundingClientRect().width || 400;
      // Read the untransformed width, not a perspective-scaled DOM rectangle.
      width = cards.current[0]?.offsetWidth || width;
      spacing = parseFloat(getComputedStyle(element).getPropertyValue('--work-card-step')) || 0.64;
      draw();
    });
    resize.observe(element);
    const visibility = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      speed = 0;
      if (!document.hidden) wake();
    };
    const wheel = (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) && !event.shiftKey) return;
      event.preventDefault();
      if (pointer.current) return;
      const delta = event.deltaX || event.deltaY;
      target = null;
      position.current += Math.max(-0.65, Math.min(0.65, delta / (width * spacing)));
      draw();
      wake();
    };
    element.addEventListener('wheel', wheel, { passive: false });
    document.addEventListener('visibilitychange', visibility);
    draw();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      menuObserver.disconnect();
      resize.disconnect();
      element.removeEventListener('wheel', wheel);
      document.removeEventListener('visibilitychange', visibility);
      controller.current = null;
      pointer.current = null;
    };
  }, [enabled, paused]);

  const endDrag = (event) => {
    const point = pointer.current;
    pointer.current = null;
    if (stage.current.hasPointerCapture(event.pointerId))
      stage.current.releasePointerCapture(event.pointerId);
    stage.current.classList.remove('is-dragging');
    if (point) controller.current?.release();
  };

  return (
    <div
      className="work-carousel"
      role="region"
      aria-label="Featured project gallery"
      aria-roledescription="carousel"
    >
      <div
        ref={stage}
        className="work-carousel-stage"
        tabIndex={0}
        aria-label="Drag to browse projects, or use left and right arrow keys"
        onDragStart={(event) => event.preventDefault()}
        onPointerLeave={() => controller.current?.hover(-1)}
        onFocusCapture={(event) =>
          controller.current?.focus(event.target.matches(':focus-visible'))
        }
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) controller.current?.focus(false);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            event.preventDefault();
            controller.current?.focus(true);
            controller.current?.move(event.key === 'ArrowRight' ? 1 : -1, true);
          }
        }}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          swiped.current = false;
          pointer.current = {
            x: event.clientX,
            y: event.clientY,
            position: position.current,
            dragging: false,
          };
        }}
        onPointerMove={(event) => {
          const point = pointer.current;
          if (!point) return;
          const dx = event.clientX - point.x,
            dy = event.clientY - point.y;
          if (!point.dragging && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            point.dragging = true;
            swiped.current = true;
            stage.current.setPointerCapture(event.pointerId);
            stage.current.classList.add('is-dragging');
            controller.current?.hover(-1);
          }
          if (point.dragging)
            controller.current?.drag(point.position - dx / controller.current.stride());
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={(event) => {
          // Touch starts with implicit capture on a child. Its capture-loss
          // event bubbles when the stage takes over; the drag is still live.
          if (event.target !== event.currentTarget) return;
          if (pointer.current) {
            pointer.current = null;
            controller.current?.release();
          }
        }}
        onClickCapture={(event) => {
          if (swiped.current) {
            event.preventDefault();
            event.stopPropagation();
            swiped.current = false;
          }
        }}
      >
        {featured.map((project, index) => (
          <article
            key={project.id}
            ref={(element) => {
              cards.current[index] = element;
            }}
            className={`work-carousel-card ${active === index ? 'is-current' : ''}`}
            data-project={project.id}
            onClick={(event) => {
              if (!event.target.closest('button')) {
                active === index ? onOpen(project) : controller.current?.select(index);
              }
            }}
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse' && !pointer.current)
                controller.current?.hover(index);
            }}
            onPointerLeave={() => controller.current?.hover(-1)}
          >
            <button
              className="work-card-cover"
              aria-label={`${active === index ? 'Explore' : 'Select'} ${project.title}`}
              onClick={() =>
                active === index ? onOpen(project) : controller.current?.select(index)
              }
            >
              <ProjectEvidence project={project} />
            </button>
            <div className="work-card-copy">
              <h3>{project.title}</h3>
              <p>{project.description}</p>
              <p className="work-card-discipline">{project.tags.slice(0, 3).join(' / ')}</p>
              <button className="work-card-story" onClick={() => onOpen(project)}>
                Read the case study
              </button>
            </div>
          </article>
        ))}
      </div>
      <div className="work-carousel-note">
        <p>Drag to explore. Use your arrow keys.</p>
      </div>
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark } from 'lucide-react';
import { projects } from '../../../data/portfolioData';
import ProjectEvidence from './ProjectEvidence';

const contributions = [
  'Semantic matching & daily data ingestion',
  'Full-stack platform & secure access',
  'Image preprocessing & text recognition',
  'Document retrieval & grounded answers',
];
export default function ProjectGallery({ onOpen, saved, toggleSave }) {
  const [active, setActive] = useState(0);
  const start = useRef(null);
  const swiped = useRef(false);
  const stage = useRef(null);
  const keyboardMove = useRef(false);
  const wheelLock = useRef(0);
  const wheelAmount = useRef(0);
  const [drag, setDrag] = useState(0);
  const featured = projects.slice(0, 4);
  const move = (direction) =>
    setActive((value) => (value + direction + featured.length) % featured.length);
  useEffect(() => {
    const element = stage.current;
    const onWheel = (event) => {
      if (Math.abs(event.deltaX) < Math.abs(event.deltaY) && !event.shiftKey) return;
      event.preventDefault();
      if (Date.now() - wheelLock.current < 650) return;
      wheelAmount.current += event.deltaX || event.deltaY;
      if (Math.abs(wheelAmount.current) > 35) {
        move(wheelAmount.current > 0 ? 1 : -1);
        wheelLock.current = Date.now();
        wheelAmount.current = 0;
      }
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, []);
  useEffect(() => {
    if (keyboardMove.current) {
      stage.current.querySelector('.is-active .gallery-cover')?.focus({ preventScroll: true });
      keyboardMove.current = false;
    }
  }, [active]);
  return (
    <div
      className="project-gallery"
      role="region"
      aria-label="Featured project gallery"
      aria-roledescription="carousel"
    >
      <div
        className={`gallery-stage ${drag ? 'is-dragging' : ''}`}
        tabIndex={0}
        aria-label="Drag to browse projects, or use left and right arrow keys"
        style={{ '--drag': `${drag}px` }}
        onDragStart={(event) => event.preventDefault()}
        ref={stage}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            event.preventDefault();
            keyboardMove.current = true;
            move(event.key === 'ArrowRight' ? 1 : -1);
          }
        }}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          start.current = { x: event.clientX, y: event.clientY, target: event.target };
          swiped.current = false;
        }}
        onPointerMove={(event) => {
          const point = start.current;
          if (!point) return;
          const dx = event.clientX - point.x;
          const dy = event.clientY - point.y;
          if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            swiped.current = true;
            stage.current.setPointerCapture(event.pointerId);
            setDrag(Math.max(-220, Math.min(220, dx * 0.65)));
          }
        }}
        onPointerUp={(event) => {
          const point = start.current;
          start.current = null;
          setDrag(0);
          if (stage.current.hasPointerCapture(event.pointerId))
            stage.current.releasePointerCapture(event.pointerId);
          if (!point) return;
          const dx = event.clientX - point.x,
            dy = event.clientY - point.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
            swiped.current = true;
            move(dx < 0 ? 1 : -1);
          }
        }}
        onPointerCancel={() => {
          start.current = null;
          setDrag(0);
        }}
        onClickCapture={(event) => {
          if (swiped.current) {
            event.preventDefault();
            event.stopPropagation();
            swiped.current = false;
          }
        }}
      >
        {featured.map((project, index) => {
          let offset = (index - active + featured.length) % featured.length;
          if (offset > 2) offset -= featured.length;
          const current = index === active;
          return (
            <article
              key={project.id}
              className={`gallery-card ${current ? 'is-active' : ''}`}
              data-distance={Math.abs(offset)}
              style={{
                '--offset': offset,
                '--depth': Math.abs(offset),
                zIndex: 5 - Math.abs(offset),
              }}
              aria-label={`${index + 1} of ${featured.length}: ${project.title}`}
            >
              <button
                className="gallery-cover"
                tabIndex={current || Math.abs(offset) === 1 ? 0 : -1}
                aria-label={current ? `Explore ${project.title}` : `Select ${project.title}`}
                onClick={() => {
                  if (swiped.current) {
                    swiped.current = false;
                    return;
                  }
                  current ? onOpen(project) : setActive(index);
                }}
              >
                <ProjectEvidence project={project} />
                <span className="gallery-cover-index">0{index + 1} / SELECTED WORK</span>
                <span className="gallery-cover-arrow">
                  <ArrowUpRight size={20} />
                </span>
              </button>
              <div className="gallery-card-copy" aria-hidden={!current}>
                <span className="eyebrow">{project.type}</span>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <div className="gallery-contribution">
                  <span>MY PART</span>
                  {contributions[index]}
                </div>
                <div className="gallery-card-actions">
                  <button tabIndex={current ? 0 : -1} onClick={() => onOpen(project)}>
                    Read the story <ArrowUpRight size={16} />
                  </button>
                  <button
                    tabIndex={current ? 0 : -1}
                    onClick={() => toggleSave(project.id)}
                    aria-label={`${saved.includes(project.id) ? 'Unsave' : 'Save'} featured ${project.title}`}
                    aria-pressed={saved.includes(project.id)}
                  >
                    <Bookmark
                      size={17}
                      fill={saved.includes(project.id) ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <div className="gallery-controls">
        <button onClick={() => move(-1)} aria-label="Previous project">
          <ArrowLeft size={19} />
        </button>
        <div className="gallery-dots">
          {featured.map((project, index) => (
            <button
              key={project.id}
              aria-label={`Show ${project.title}`}
              aria-current={active === index ? 'true' : undefined}
              onClick={() => setActive(index)}
            >
              <span />
            </button>
          ))}
        </div>
        <button onClick={() => move(1)} aria-label="Next project">
          <ArrowRight size={19} />
        </button>
      </div>
      <p className="gallery-caption" aria-live="polite">
        <span>0{active + 1} / 04</span> {featured[active].title}{' '}
        <span>DRAG · SCROLL ↔ · ARROW KEYS</span>
      </p>
    </div>
  );
}

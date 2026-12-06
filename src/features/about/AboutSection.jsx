import { useRef, useState } from 'react';
import { useMotion } from '../../components/MotionProvider';
import { ArrowUpRight } from 'lucide-react';
import useChapterMotion from './useChapterMotion';
import useJourneyHandoffs from './useJourneyHandoffs';
import { scrollToPosition } from '../hero/scrollToPosition';
import './journey-motion.css';
const journey = [
  {
    year: '26',
    date: 'JUL — SEP 2026',
    name: 'Maroc Modis / Triumph',
    title: 'Software Development Intern',
    description:
      'Built an employee learning platform with five user roles, courses, quizzes, certificates, and centralized progress reporting.',
    label: 'INDUSTRY',
    project: 'lms',
  },
  {
    year: '25',
    date: 'JUL — AUG 2025',
    name: 'SavoirExpert',
    title: 'Software Development Intern',
    description:
      'Developed a document-readiness tracking platform, bringing statuses, pending work, and staff follow-up into one place.',
    label: 'INDUSTRY',
    project: 'savoirexpert',
  },
  {
    year: '27',
    date: '2022 — 2027 · EXPECTED',
    name: 'ENSA Al Hoceima',
    title: 'Engineering · Digital Transformation & AI',
    description:
      'Software engineering, artificial intelligence, and data systems. Expected graduation: July 2027.',
    label: 'EDUCATION',
  },
];

function ChapterDetails({ step }) {
  return (
    <>
      <span className="chapter-year journey-mask" aria-hidden="true">
        <span>{step.year}</span>
      </span>
      <h3 className="journey-mask">
        <span>{step.name}</span>
      </h3>
      <p className="chapter-role">{step.title}</p>
      <p className="chapter-description">{step.description}</p>
      <div className="chapter-bottom">
        <span>{step.date}</span>
        {step.project && (
          <button
            className="text-link"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent('portfolio:open-project', { detail: step.project }),
              )
            }
          >
            Explore the project <ArrowUpRight size={15} />
          </button>
        )}
      </div>
    </>
  );
}

export default function AboutSection() {
  const [active, setActive] = useState(0);
  const [preview, setPreview] = useState(null);
  const { enabled } = useMotion();
  const current = enabled ? (preview ?? active) : active;
  const { displayed, panel, list, marker } = useChapterMotion(current, enabled);
  const step = journey[displayed];
  const section = useRef(null);
  const card = useRef(null);
  useJourneyHandoffs(section, enabled);

  const select = (index, event) => {
    setActive(index);
    setPreview(null);
    if (event.nativeEvent.pointerType !== 'touch' || !matchMedia('(max-width: 650px)').matches)
      return;
    const { top } = card.current.getBoundingClientRect();
    if (top > innerHeight * 0.58) scrollToPosition(top + scrollY - 72, enabled ? 280 : 0);
  };

  const tilt = (event) => {
    if (!enabled || event.pointerType !== 'mouse') return;
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - left) / width - 0.5;
    const y = (event.clientY - top) / height - 0.5;
    card.current.style.setProperty('--chapter-tilt-x', `${-y * 4}deg`);
    card.current.style.setProperty('--chapter-tilt-y', `${x * 5}deg`);
    card.current.style.setProperty('--chapter-year-x', `${x * 9}px`);
  };
  return (
    <section
      id="experience"
      ref={section}
      className="experience-section section-container"
      aria-labelledby="experience-title"
    >
      <div className="journey-page">
        <div>
          <div className="section-label">
            <span>EXPERIENCE & EDUCATION</span>
          </div>
          <div className="experience-heading">
            <h2 id="experience-title">
              <span className="journey-mask">
                <span>From the classroom.</span>
              </span>
              <span className="journey-mask">
                <em>Into the real world.</em>
              </span>
            </h2>
            <p>
              Two internships, a growing body of projects, and an engineering degree in progress.
              Here’s where I’ve put the learning to work.
            </p>
          </div>
        </div>
        <div className="experience-book">
          <div
            className="chapter-list"
            ref={list}
            role="tablist"
            aria-label="Experience chapters"
            aria-orientation="vertical"
            data-previewing={preview !== null && enabled}
            onPointerLeave={() => setPreview(null)}
          >
            <span ref={marker} className="chapter-marker" aria-hidden="true" />
            {journey.map((item, index) => (
              <button
                key={item.name}
                id={`chapter-tab-${index}`}
                role="tab"
                aria-selected={active === index}
                data-highlighted={current === index}
                aria-controls="chapter-panel"
                tabIndex={active === index ? 0 : -1}
                onClick={(event) => select(index, event)}
                onPointerEnter={(event) => {
                  if (enabled && event.pointerType === 'mouse') setPreview(index);
                }}
                onKeyDown={(event) => {
                  const keys = {
                    ArrowDown: (active + 1) % 3,
                    ArrowUp: (active + 2) % 3,
                    Home: 0,
                    End: 2,
                  };
                  if (event.key in keys) {
                    event.preventDefault();
                    const next = keys[event.key];
                    setPreview(null);
                    setActive(next);
                    document.getElementById(`chapter-tab-${next}`)?.focus();
                  }
                }}
              >
                <span>
                  <small>
                    {item.label} · {item.date}
                  </small>
                  <strong>{item.name}</strong>
                </span>
              </button>
            ))}
          </div>
          <div
            className="chapter-paper-slot"
            onPointerMove={tilt}
            onPointerLeave={() => {
              for (const property of ['--chapter-tilt-x', '--chapter-tilt-y', '--chapter-year-x'])
                card.current.style.removeProperty(property);
            }}
            id="chapter-panel"
            role="tabpanel"
            tabIndex={0}
            aria-busy={displayed !== current}
            aria-labelledby={`chapter-tab-${displayed}`}
          >
            <div className="chapter-paper" ref={card}>
              {journey.map((entry) => (
                <article className="chapter-size" key={entry.name} inert aria-hidden="true">
                  <ChapterDetails step={entry} />
                </article>
              ))}
              <article className="chapter-current" key={displayed} ref={panel}>
                <ChapterDetails step={step} />
              </article>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { useState, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { useMotion } from '../../components/MotionProvider';
import { ArrowUpRight } from 'lucide-react';
import Reveal from '../../components/Reveal';
const journey = [
  {
    date: 'JUL — SEP 2026',
    name: 'Maroc Modis / Triumph',
    title: 'Software Development Intern',
    description:
      'Built an employee learning platform with five user roles, courses, quizzes, certificates, and centralized progress reporting.',
    label: 'INDUSTRY',
    project: 'lms',
  },
  {
    date: 'JUL — AUG 2025',
    name: 'SavoirExpert',
    title: 'Software Development Intern',
    description:
      'Developed a document-readiness tracking platform, bringing statuses, pending work, and staff follow-up into one place.',
    label: 'INDUSTRY',
    project: 'savoirexpert',
  },
  {
    date: '2022 — 2027 · EXPECTED',
    name: 'ENSA Al Hoceima',
    title: 'Engineering · Digital Transformation & AI',
    description:
      'Software engineering, artificial intelligence, and data systems. Expected graduation: July 2027.',
    label: 'EDUCATION',
  },
];
export default function AboutSection() {
  const [active, setActive] = useState(0);
  const { enabled } = useMotion();
  const step = journey[active];
  const paper = useRef(null);
  useLayoutEffect(() => {
    if (!enabled) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.chapter-paper article > *',
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.035, ease: 'power3.out' },
      );
    }, paper);
    return () => ctx.revert();
  }, [active, enabled]);
  return (
    <section
      id="experience"
      className="experience-section section-container"
      aria-labelledby="experience-title"
    >
      <Reveal>
        <div className="section-label">
          <span>03 / EXPERIENCE & EDUCATION</span>
          <span>LEARNING BY BUILDING.</span>
        </div>
        <div className="experience-heading">
          <h2 id="experience-title">
            From the classroom.
            <br />
            <em>Into the real world.</em>
          </h2>
          <p>
            Two internships, a growing body of projects, and an engineering degree in progress.
            Here’s where I’ve put the learning to work.
          </p>
        </div>
      </Reveal>
      <div className="experience-book" ref={paper}>
        <div
          className="chapter-list"
          role="tablist"
          aria-label="Experience chapters"
          aria-orientation="vertical"
        >
          <span className="eyebrow">FIELD NOTES / 2022—2027</span>
          {journey.map((item, index) => (
            <button
              key={item.name}
              id={`chapter-tab-${index}`}
              role="tab"
              aria-selected={active === index}
              aria-controls="chapter-panel"
              tabIndex={active === index ? 0 : -1}
              onClick={() => setActive(index)}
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
                  setActive(next);
                  document.getElementById(`chapter-tab-${next}`)?.focus();
                }
              }}
            >
              <span className="chapter-index">0{index + 1}</span>
              <span>
                <small>
                  {item.label} · {item.date}
                </small>
                <strong>{item.name}</strong>
              </span>
              <ArrowUpRight size={20} />
            </button>
          ))}
          <p>Each chapter leaves something to build on.</p>
        </div>
        <div
          className="chapter-paper"
          id="chapter-panel"
          role="tabpanel"
          aria-labelledby={`chapter-tab-${active}`}
        >
          <article key={active}>
            <div className="chapter-paper-top">
              <span>SAAD ABS / FIELD NOTES</span>
              <span>CHAPTER 0{active + 1}</span>
            </div>
            <span className="chapter-year" aria-hidden="true">
              {active === 0 ? '26' : active === 1 ? '25' : '27'}
            </span>
            <span className="chapter-stamp">
              {step.label === 'EDUCATION' ? 'IN PROGRESS' : 'IN THE FIELD'}
            </span>
            <h3>{step.name}</h3>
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
          </article>
        </div>
      </div>
    </section>
  );
}

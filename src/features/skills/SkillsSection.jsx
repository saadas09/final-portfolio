import { useState, useRef } from 'react';
import { useMotion } from '../../components/MotionProvider';
import { ArrowUpRight } from 'lucide-react';
import { expertise, projects } from '../../data/portfolioData';
import ProjectDialog from '../projects/components/ProjectDialog';
import useExpertiseChapters from './useExpertiseChapters';
import { scrollToPosition } from '../hero/scrollToPosition';
import './expertise-chapters.css';

const names = ['Intelligence', 'Connection', 'Creation'];

export default function SkillsSection() {
  const [active, setActive] = useState(0);
  const [selected, setSelected] = useState(null);
  const rail = useRef(null);
  const options = useRef(null);
  const { enabled } = useMotion();
  useExpertiseChapters(rail, enabled, setActive);

  const jump = (index) => {
    const stop = rail.current.querySelectorAll('.expertise-stop')[index];
    const anchor = matchMedia('(max-width: 760px)').matches
      ? options.current.offsetHeight + 42
      : 84;
    scrollToPosition(stop.getBoundingClientRect().top + scrollY - anchor, enabled ? 380 : 0);
  };
  return (
    <section id="skills" className="expertise-section">
      <div className="section-container">
        <div>
          <div className="section-label">
            <span>SKILLS & EXPERTISE</span>
          </div>
          <div className="skills-heading">
            <h2>
              <span className="journey-mask">
                <span>Never just</span>
              </span>
              <span className="journey-mask">
                <em>one thing.</em>
              </span>
            </h2>
            <p>
              The interesting things happen
              <br />
              where disciplines overlap.
              <br />
              That’s where I like to work.
            </p>
          </div>
        </div>
        <div className="expertise-layout">
          <nav ref={options} className="expertise-options" aria-label="Expertise areas">
            {expertise.map((entry, i) => (
              <button
                id={`expertise-tab-${entry.id}`}
                key={entry.id}
                className="expertise-option"
                aria-current={active === i ? 'location' : undefined}
                aria-controls={`expertise-chapter-${entry.id}`}
                onClick={() => jump(i)}
                onKeyDown={(e) => {
                  let next;
                  if (['ArrowDown', 'ArrowRight'].includes(e.key)) next = (i + 1) % 3;
                  if (['ArrowUp', 'ArrowLeft'].includes(e.key)) next = (i + 2) % 3;
                  if (e.key === 'Home') next = 0;
                  if (e.key === 'End') next = 2;
                  if (next !== undefined) {
                    e.preventDefault();
                    // This key starts the jump. Later scroll keys can still interrupt it.
                    e.stopPropagation();
                    document
                      .getElementById(`expertise-tab-${expertise[next].id}`)
                      .focus({ preventScroll: true });
                    jump(next);
                  }
                }}
              >
                <strong>
                  {names[i]}
                  <small>{entry.label}</small>
                </strong>
              </button>
            ))}
          </nav>
          <div className="expertise-chapters" ref={rail}>
            {expertise.map((item, index) => (
              <Chapter
                key={item.id}
                item={item}
                name={names[index]}
                index={index}
                onProject={setSelected}
                onCoveredFocus={() => jump(index)}
              />
            ))}
          </div>
        </div>
      </div>
      <ProjectDialog project={selected} onClose={() => setSelected(null)} />
    </section>
  );
}

function Chapter({ item, name, index, onProject, onCoveredFocus }) {
  return (
    <>
      <div className="expertise-stop" aria-hidden="true" />
      <section
        className="expertise-chapter"
        id={`expertise-chapter-${item.id}`}
        aria-labelledby={`expertise-title-${item.id}`}
        style={{ '--chapter-layer': index + 1 }}
        onFocus={(event) => {
          if (!event.target.matches(':focus-visible')) return;
          const { x, y, width, height } = event.target.getBoundingClientRect();
          const hit = document.elementFromPoint(x + width / 2, y + height / 2);
          if (hit?.closest('.expertise-chapter') && !event.currentTarget.contains(hit))
            onCoveredFocus();
        }}
      >
        <div
          data-discipline={item.id}
          id={index === 0 ? 'expertise-panel' : undefined}
          className="expertise-panel"
        >
          <span className="expertise-page-shade" aria-hidden="true" />
          <div className="expertise-chapter-label">{name}</div>
          <h3 className="journey-mask" id={`expertise-title-${item.id}`}>
            <span>{item.title}</span>
          </h3>
          <p>{item.text}</p>
          <div className="skill-tags">
            {item.tools.map((tool) => (
              <span key={tool}>{tool}</span>
            ))}
          </div>
          <div className="foundations">
            <span>ALSO EXPLORING & STUDYING</span>
            <p>{item.foundations.join(' · ')}</p>
          </div>
          <div className="skills-in-practice">
            <span>SEE IT IN PRACTICE</span>
            {item.projectIds.map((id) => {
              const project = projects.find((p) => p.id === id);
              return (
                <button key={id} onClick={() => onProject(project)}>
                  {project.title}
                  <ArrowUpRight size={16} />
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}

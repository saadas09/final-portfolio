import { useState, useEffect } from 'react';
import { ArrowDown, ArrowUpRight, Plus, Minus, Bookmark } from 'lucide-react';
import { projects } from '../../data/portfolioData';
import ProjectGallery from './components/ProjectGallery';
import ProjectDialog from './components/ProjectDialog';
import Reveal from '../../components/Reveal';
import ProjectExplorer from './components/ProjectExplorer';
export default function ProjectsSection() {
  const [selected, setSelected] = useState(
    () =>
      projects.find((p) => p.id === new URLSearchParams(window.location.search).get('project')) ||
      null,
  );
  useEffect(() => {
    const open = (event) => {
      const project = projects.find((p) => p.id === event.detail);
      if (project) setSelected(project);
    };
    window.addEventListener('portfolio:open-project', open);
    return () => window.removeEventListener('portfolio:open-project', open);
  }, []);
  const [expanded, setExpanded] = useState(false);
  const [saved, setSaved] = useState(() => {
    try {
      const value = JSON.parse(localStorage.getItem('saad-project-shortlist') || '[]');
      return Array.isArray(value)
        ? value.filter((id) => projects.some((p) => p.id === id)).slice(0, projects.length)
        : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('saad-project-shortlist', JSON.stringify(saved));
    } catch {
      /* Saving remains available for this visit. */
    }
  }, [saved]);
  const toggleSave = (id) =>
    setSaved((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  return (
    <>
      <section id="projects" className="work-section section-container">
        <Reveal>
          <div className="section-label">
            <span>02 / SELECTED PROJECTS</span>
            <span>MY WORK, IN CONTEXT</span>
          </div>
          <div className="work-heading">
            <h2>
              A few things
              <br />
              <em>from my world.</em>
              <sup>(04)</sup>
            </h2>
            <p>
              Real problems. Different disciplines.
              <br />A few things I’ve helped bring to life.
              <br />
              <a href="#project-index" className="text-link">
                See the full project index <ArrowDown size={15} />
              </a>
            </p>
          </div>
        </Reveal>
        <ProjectGallery onOpen={setSelected} saved={saved} toggleSave={toggleSave} />
        {saved.length > 0 && (
          <button
            className="collection-shortcut"
            onClick={() => {
              setExpanded(true);
              document.getElementById('project-index').scrollIntoView();
            }}
          >
            <Bookmark size={16} /> Your collection ({saved.length}) <span>Compare & explore ↗</span>
          </button>
        )}
        <div className="project-index" id="project-index">
          <div className="index-heading">
            <div>
              <span className="eyebrow">THERE’S MORE WHERE THAT CAME FROM</span>
              <h3>
                The project index<span>({projects.length})</span>
              </h3>
            </div>
            <button
              className="index-toggle"
              aria-expanded={expanded}
              aria-controls="index-content"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? 'Close index' : `Explore all ${projects.length} projects`}
              {expanded ? <Minus /> : <Plus />}
            </button>
          </div>
          <div id="index-content" hidden={!expanded}>
            <ProjectExplorer saved={saved} toggleSave={toggleSave} onOpen={setSelected} />
          </div>
        </div>
        <ProjectDialog
          project={selected}
          onClose={() => {
            setSelected(null);
            if (new URLSearchParams(window.location.search).has('project')) {
              const url = new URL(window.location.href);
              url.searchParams.delete('project');
              window.history.replaceState({}, '', url);
            }
          }}
        />
      </section>
    </>
  );
}

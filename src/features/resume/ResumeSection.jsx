import { useState } from 'react';
import { ArrowUpRight, Download, Plus, Minus } from 'lucide-react';
import { resumes, resumeProfiles } from '../../data/portfolioData';
import Reveal from '../../components/Reveal';
export default function ResumeSection() {
  const [active, setActive] = useState('full');
  return (
    <section id="resumes" className="resume-section">
      <div className="section-container">
        <Reveal>
          <div className="section-label">
            <span>05 / THE DOCUMENT COLLECTION</span>
            <span>THREE PROFILES · TWO LANGUAGES</span>
          </div>
          <div className="resume-heading">
            <h2>
              A closer look,
              <br />
              <em>on paper.</em>
            </h2>
            <p>
              Choose a focus, then a language.
              <br />
              Six updated CVs. One curious engineer.
            </p>
          </div>
        </Reveal>
        <div className="resume-folders">
          {resumeProfiles.map((profile) => (
            <article
              key={profile.id}
              className={`resume-folder folder-${profile.color} ${active === profile.id ? 'is-open' : ''}`}
            >
              <button
                className="folder-tab"
                aria-expanded={active === profile.id}
                aria-controls={`folder-${profile.id}`}
                onClick={() => setActive(profile.id)}
              >
                <span>{profile.number}</span>
                <strong>{profile.name}</strong>
                {active === profile.id ? <Minus size={20} /> : <Plus size={20} />}
              </button>
              <div
                className="folder-content"
                id={`folder-${profile.id}`}
                hidden={active !== profile.id}
              >
                <span className="eyebrow">{profile.label}</span>
                <p>{profile.description}</p>
                <div className="folder-documents">
                  {resumes
                    .filter((resume) => resume.group === profile.id)
                    .map((resume) => (
                      <div key={resume.id} className="folder-document">
                        <span className="document-language">{resume.code}</span>
                        <div>
                          <strong>{resume.language}</strong>
                          <small>PDF · {resume.pages}</small>
                        </div>
                        <a
                          className="resume-download"
                          href={resume.url}
                          download={resume.filename}
                          aria-label={`Download ${resume.name} CV in ${resume.language}`}
                        >
                          <Download size={18} />
                          <span>Download</span>
                        </a>
                        <a
                          className="resume-preview"
                          href={resume.url}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Preview ${resume.name} CV in ${resume.language}`}
                        >
                          <ArrowUpRight size={19} />
                        </a>
                      </div>
                    ))}
                </div>
              </div>
            </article>
          ))}
        </div>
        <p className="resume-footnote">
          Updated profiles · Expected graduation July 2027 · English & Français
        </p>
      </div>
    </section>
  );
}

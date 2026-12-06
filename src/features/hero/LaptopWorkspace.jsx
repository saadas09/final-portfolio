import { useEffect, useRef, useState } from 'react';
import { useMotion } from '../../components/MotionProvider';
import TunnelFilm from './TunnelFilm';
import useTunnelJourney from './useTunnelJourney';

export default function LaptopWorkspace() {
  const ref = useRef(null);
  const { enabled } = useMotion();
  const [compact, setCompact] = useState(() => matchMedia('(max-height:600px)').matches);
  useEffect(() => {
    const query = matchMedia('(max-height:600px)');
    const update = () => setCompact(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const staticMode = !enabled || compact || Boolean(navigator.connection?.saveData);
  useTunnelJourney(ref, staticMode);
  return (
    <div ref={ref} className="screen-experience tunnel-viewport" data-static={staticMode}>
      <TunnelFilm disabled={staticMode} />
      <div className="tunnel-vignette" aria-hidden="true" />
      <div className="tunnel-exit-distance" aria-hidden="true" />
      <div className="tunnel-exit-surface" aria-hidden="true" />
      <div className="tunnel-exit-frame" aria-hidden="true" />
      <header className="tunnel-masthead">
        <span>
          SAAD ABS <span className="tunnel-header-note">/ ENGINEERING PORTFOLIO</span>
        </span>
        <a href="#about">Skip introduction</a>
      </header>
      <div className="tunnel-scenes">
        <article className="tunnel-panel" aria-labelledby="tunnel-name">
          <p className="tunnel-eyebrow">A PERSON BEHIND THE SYSTEMS</p>
          <h2 id="tunnel-name">
            Saad Abs<span>.</span>
          </h2>
          <p className="tunnel-lead">
            Curiosity is where
            <br />
            <em>my work begins.</em>
          </p>
          <p className="tunnel-copy">
            Final-year engineering student at ENSA Al Hoceima. I bring AI, data and software
            together to build things people can use.
          </p>
          <a className="tunnel-text-link" href="#about">
            Get to know me
          </a>
        </article>
        <article className="tunnel-panel" aria-labelledby="tunnel-method" aria-hidden={!staticMode}>
          <p className="tunnel-eyebrow">THE WAY I THINK</p>
          <h2 id="tunnel-method">
            Understand.
            <br />
            <em>Connect. Build.</em>
          </h2>
          <p className="tunnel-copy">
            I like seeing the whole problem: the information behind it, the intelligence within it
            and the experience someone will use.
          </p>
          <dl className="tunnel-disciplines">
            <div>
              <dt>AI</dt>
              <dd>Vision, language & meaningful signals</dd>
            </div>
            <div>
              <dt>Data</dt>
              <dd>Pipelines, retrieval & connected systems</dd>
            </div>
            <div>
              <dt>Software</dt>
              <dd>Applications shaped around people</dd>
            </div>
          </dl>
        </article>
        <article className="tunnel-panel" aria-labelledby="tunnel-next" aria-hidden={!staticMode}>
          <p className="tunnel-eyebrow">THE NEXT CHAPTER</p>
          <h2 id="tunnel-next">
            Ready to learn.
            <br />
            <em>Ready to contribute.</em>
          </h2>
          <p className="tunnel-copy">
            Two internships, a growing body of projects and an engineering degree in progress. I’m
            looking for a PFE internship where I can build, learn and contribute to a real team.
          </p>
          <div className="tunnel-facts">
            <span>BASED IN MOROCCO</span>
            <span>EXPECTED GRADUATION · JULY 2027</span>
          </div>
          <div className="tunnel-actions">
            <a href="#projects">Explore my work</a>
            <a href="#contact">Let’s connect</a>
          </div>
        </article>
      </div>
      <footer className="tunnel-footer">
        <nav className="tunnel-chapters" aria-label="Introduction chapters">
          <button data-journey-stop="0" aria-current="step">
            Who I am
          </button>
          <button data-journey-stop="0.48">How I think</button>
          <button data-journey-stop="0.87">What’s next</button>
        </nav>
        <a className="tunnel-continue" href="#about">
          Continue to the portfolio
        </a>
        <div className="tunnel-progress" aria-hidden="true">
          <span />
        </div>
      </footer>
    </div>
  );
}

import { ArrowDown, ArrowUpRight, Sparkles } from 'lucide-react';
import { projects } from '../../data/portfolioData';

export default function HeroSection() {
  const open = (id) =>
    window.dispatchEvent(new CustomEvent('portfolio:open-project', { detail: id }));
  return (
    <section id="hero" className="studio-hero">
      <div className="sky-window" aria-hidden="true">
        <div className="sky-landscape" />
        <div className="sky-haze" />
      </div>
      <div className="studio-hero-copy">
        <div className="availability">
          <span className="status-dot" /> OPEN FOR A FINAL-YEAR INTERNSHIP
        </div>
        <p className="hero-hello">Hello, I’m Saad Abs.</p>
        <h1>
          A curious mind.
          <br />
          <em>Built to engineer.</em>
        </h1>
        <p className="hero-description">
          I connect data, AI and software to build things that help.
          <br /> Final-year engineering student. Always exploring.
        </p>
        <div className="studio-hero-actions">
          <a href="#projects" className="button">
            Step into my work <ArrowUpRight size={17} />
          </a>
          <a href="#about" className="button button-ghost">
            A little about me <ArrowDown size={16} />
          </a>
        </div>
      </div>
      <div className="hero-floating-project float-left">
        <button onClick={() => open('darija')} aria-label="Discover Moroccan Darija OCR">
          <span className="floating-label">
            <span>01 / LANGUAGE & AI</span>
            <ArrowUpRight size={17} />
          </span>
          <img
            src="/projects/art/darija-product.webp"
            width="1536"
            height="1024"
            alt="Darija OCR: an Arabic text image beside its transcription"
            loading="lazy"
          />
          <strong>
            Giving our language
            <br />a digital voice.
          </strong>
        </button>
      </div>
      <div className="hero-floating-project float-right">
        <button onClick={() => open('findurway')} aria-label="Discover FindUrWay">
          <span className="floating-label">
            <span>02 / DATA & OPPORTUNITY</span>
            <ArrowUpRight size={17} />
          </span>
          <img
            src="/projects/art/findurway-product.webp"
            width="1536"
            height="1024"
            alt="FindUrWay: skills matched with job opportunities"
            loading="lazy"
          />
          <strong>
            Connecting skills.
            <br />
            Opening possibilities.
          </strong>
        </button>
      </div>
      <div className="hero-personal-card">
        <span className="personal-monogram">
          sa<span>✳</span>
        </span>
        <div>
          <strong>Saad Abs</strong>
          <span>ENSA Al Hoceima · Class of 2027</span>
        </div>
        <Sparkles size={21} />
      </div>
      <div className="studio-hero-foot">
        <span>
          BASED IN MOROCCO
          <br />
          <b>Thinking beyond borders.</b>
        </span>
        <a href="#about" aria-label="Scroll to meet Saad">
          <ArrowDown size={20} />
          <span>SCROLL TO DISCOVER</span>
        </a>
        <span>
          {String(projects.length).padStart(2, '0')} PROJECTS · 02 INTERNSHIPS
          <br />
          <b>One growing story.</b>
        </span>
      </div>
    </section>
  );
}

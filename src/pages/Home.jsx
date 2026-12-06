import { useRef } from 'react';
import HeroSection from '../features/hero/HeroSection';
import ProjectsSection from '../features/projects/ProjectsSection';
import SkillsSection from '../features/skills/SkillsSection';
import AboutSection from '../features/about/AboutSection';
import ResumeSection from '../features/resume/ResumeSection';
import ContactSection from '../features/contact/ContactSection';
import StudioEffects from '../components/StudioEffects';
import ProfileIntro from '../features/about/ProfileIntro';
import LaptopWorkspace from '../features/hero/LaptopWorkspace';
export default function Home() {
  const world = useRef(null),
    slot = useRef(null);
  return (
    <>
      <HeroSection worldRef={world} worldSlotRef={slot} />
      <div ref={slot} className="skyfold-world-slot">
        <div ref={world} id="portfolio-world">
          <section
            className="skyfold-digital-intro portal-live-workspace"
            aria-label="Meet Saad Abs"
          >
            <LaptopWorkspace />
          </section>
          <ProfileIntro />
          <ProjectsSection />
          <AboutSection />
          <SkillsSection />
          <ResumeSection />
          <ContactSection />
        </div>
      </div>
      <StudioEffects />
    </>
  );
}

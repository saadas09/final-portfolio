import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useMotion } from './MotionProvider';
import './editorial-navigation.css';
import { installSectionNavigation } from '../features/hero/sectionNavigation';

const links = [
  ['Home', 'hero'],
  ['About', 'about'],
  ['Work', 'projects'],
  ['Experience', 'experience'],
  ['Expertise', 'skills'],
  ['CVs', 'resumes'],
  ['Contact', 'contact'],
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('hero');
  const dialog = useRef(null);
  const trigger = useRef(null);
  const { enabled } = useMotion();
  useEffect(() => installSectionNavigation(enabled), [enabled]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length) setActive(visible[visible.length - 1].target.id);
      },
      { rootMargin: '-15% 0px -55% 0px' },
    );
    links.forEach(([, id]) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    const element = dialog.current;
    const previous = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = previous;
      trigger.current?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <header className="editorial-navigation">
      <button
        ref={trigger}
        className="editorial-menu-trigger"
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="editorial-menu"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <span>Menu</span>
        <span className="editorial-menu-lines" aria-hidden="true">
          <i />
          <i />
        </span>
      </button>
      <dialog
        id="editorial-menu"
        className="editorial-menu"
        ref={dialog}
        aria-label="Explore the portfolio"
        onKeyDown={(event) => {
          if (event.key !== 'Tab') return;
          const controls = [...event.currentTarget.querySelectorAll('a[href], button')];
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
      >
        <div className="editorial-menu-top">
          <span>Explore the portfolio</span>
          <button
            className="editorial-menu-close"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            autoFocus
          >
            Close <span aria-hidden="true">×</span>
          </button>
        </div>
        <div className="editorial-menu-body">
          <p className="editorial-menu-aside">
            A little curiosity.
            <br />A different perspective.
          </p>
          <nav aria-label="Main navigation" className="editorial-menu-links">
            {links.map(([label, id], index) => (
              <a
                href={`#${id}`}
                key={id}
                style={{ '--link-delay': `${index * 20}ms` }}
                aria-current={active === id ? 'location' : undefined}
                onClick={() => setOpen(false)}
              >
                <span>{label}</span>
                {id === active && <span className="editorial-link-caption">You are here</span>}
              </a>
            ))}
          </nav>
        </div>
        <div className="editorial-menu-bottom">
          <span>AI. Data. Software.</span>
        </div>
      </dialog>
    </header>
  );
}

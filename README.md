# Saad Abs — Personal Studio

A personal engineering portfolio built with React, Vite, GSAP and Lucide. The November 2026 design uses warm ivory, lake blue, translucent surfaces, Fraunces typography and a photographic landscape. It follows the references supplied in `insiprations/`.

Live site: https://abs-saad.netlify.app/

## Development

```sh
npm ci
npm run dev
npm run build
npm run preview
npm run format:check
```

## Content and design

- `src/data/portfolioData.js`: 15 projects, skills, contact information, three CV profiles and six English/French PDF imports. The new PDFs remain unmodified in the repository root.
- `src/data/caseStudies.js`: deeper engineering walkthroughs and original project evidence. Direct links use `?project=findurway`, `?project=lms`, etc.
- `src/features/hero/HeroSection.jsx`: atmospheric introduction and floating project previews.
- `src/features/projects/components/ProjectGallery.jsx`: four featured projects with reversible CSS depth transitions, swipe, arrow buttons, keyboard navigation and bookmarks. The full index retains search, filters and comparison.
- `src/features/resume/ResumeSection.jsx`: three expanding folders, each containing English and French downloads and previews.
- `src/components/StudioEffects.jsx`: entrances, scroll parallax and offscreen animation pausing. `MotionProvider.jsx` handles system preferences and the motion toggle.
- `src/studio.css`: the current visual system, layered over the shared component styles in `src/index.css`.
- `src/studio-fonts.css` and `public/fonts/`: locally hosted fonts, with their original SIL Open Font Licenses.
- `docs/studio-design.md`: design rationale, source CV notes and the landscape prompt/provenance.

Expected graduation is July 2027, as stated in the six replacement CVs. The Jenkins workshop is taken from the updated software CV. Personal and team contributions remain distinguished.

The landscape has a 70 KB desktop WebP and a 17 KB mobile WebP. The current app does not load Three.js or create a WebGL canvas. Project dialogs load on demand; project images load lazily. Native vertical scrolling is preserved over the gallery. Motion can be paused, and reduced-motion mode makes navigation immediate. Historic sculpture and stacking components remain in the source history but are not used by the current page.

## Browser verification

With Python 3.13, Playwright and Google Chrome installed, run these against the local server:

```sh
py -3.13 scripts/check_studio.py
py -3.13 scripts/check_studio_motion.py
```

Either script accepts a URL argument for a production preview or live deployment. The current checks cover all 15 project dialogs, keyboard/focus behavior, all six PDF contents and downloads, mobile navigation, nine viewport widths (320–1920), touch swipes, native vertical scrolling, animation transitions, offscreen pausing and reduced motion. Screenshots are saved under the ignored `.qa/studio/` directory. Earlier `check_*` scripts describe previous designs and are retained as historical checks.

## Automatic deployment

Netlify is connected to `saadas09/final-portfolio`, branch `main`. `netlify.toml` runs `npm run build` and publishes `dist`. Commit and push changes to trigger deployment; saving files locally does not publish them. Hashed build assets use immutable caching, while fonts are cached for one day. New PDF contents receive new Vite filenames automatically.

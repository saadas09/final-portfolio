# Saad Abs — SKYFOLD portfolio

React, Vite, GSAP and a lazy Three.js enhancement. The floating laptop contains a scroll-controlled architectural tunnel. Entering its screen reveals three spatial chapters about Saad, his approach and his next step. Forward and reverse scroll seek the same film; normal scrolling then continues through the detailed portfolio. Interior colors and structural frames follow the supplied graphite-and-charcoal video.

```sh
npm ci
npm run dev
npm run build
npm run preview
npm run format:check
```

See [architecture, profiling results, verification and limitations](docs/skyfold.md). Current checks:

```sh
py -3.13 scripts/check_screen_refinement.py
py -3.13 scripts/check_tunnel_exit.py
py -3.13 scripts/check_skyfold.py
py -3.13 scripts/check_cloud_motion.py
py -3.13 scripts/profile_screen_entry.py
py -3.13 scripts/check_work_navigation.py
py -3.13 scripts/check_startup_navigation.py
py -3.13 scripts/check_dynamic_journey.py
```

These require the local Vite server, Python 3.13, Playwright and Chrome. Older portal scripts target historical layouts.

The inline loading screen appears before the application downloads. It reveals the first view after its landscape, tunnel poster, three critical fonts, and scene setup settle; it does not wait for below-the-fold projects or add a fixed delay. The optional 3D enhancement has a seven-second deadline and safely resolves to the lightweight view on failure. A late import cannot replace that fallback unexpectedly. Section links share an interruptible 280 ms scroll, with Back/Forward support and the live About portal preserved. Set `PORTFOLIO_URL` to a production-preview URL to run the startup, navigation, tunnel-exit, and cloud checks against the built site.

Content remains centralized in `src/data/portfolioData.js` and `src/data/caseStudies.js`: 16 projects, real contact links, skills and six unmodified English/French CVs. Mobile uses a lightweight animated cloud atmosphere and the native site. Reduced motion and unavailable WebGL preserve a static, usable fallback. The original project screenshots and supplied video are retained. Optimized, silent desktop/mobile tunnel films and a still poster are served from `public/videos/`. Run `./scripts/prepare_tunnel_video.ps1` with FFmpeg installed to regenerate them. Reduced motion and Save Data display all introduction chapters as normal readable content without requesting video.

Selected work uses a continuous five-card carousel, with one animation controller for automatic movement, hover, drag, and selection. It pauses offscreen, while hovered or keyboard-focused, or when a project dialog opens. Arrow keys, horizontal wheel input, mouse dragging, and touch swipes are supported. Motion follows the device's reduced-motion preference; there are no visible motion switches. The borderless menu trigger opens an editorial native dialog with keyboard focus management. Component styles live in `work-carousel.css` and `editorial-navigation.css`; the surrounding portfolio is preserved. PFE Planning System is credited to its four-person ENSAH team using the [original repository](https://github.com/TahaLamhandi/PFE-Planning-System). Its cover is a screenshot of the repository's actual home interface.

Experience chapters use a cancellable departure and entrance, staggered text, and a moving selection rail. Cloud interaction reuses the existing shaders: mouse input changes their wind, shape and depth without adding noise samples, render loops, or React updates per frame. Touch scrolling stays native, and both cloud renderers stop behind the menu or outside the viewport. Reduced motion presents the same content immediately.

Active styles are `src/index.css`, `src/studio.css`, `src/skyfold.css`, `src/screen-experience.css` and `src/tunnel-portfolio.css`. Earlier design and image-generation notes remain under `docs/` as provenance.

Netlify builds and publishes from `main` in `saadas09/final-portfolio` using `npm run build` and the `dist` publish directory.

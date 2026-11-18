# Personal Studio — November 2026

## Supplied references

The five screenshots in `insiprations/` informed the design; their branding and interface screenshots were not copied into the published site.

- `image.png`: layered museum cards, translucent edges and a navigable collection.
- `image copy.png`: a framed landscape, pale sky and a calm central introduction.
- `image copy 2.png`: large editorial serif, italic emphasis and small floating cards.
- `image copy 3.png`: atmospheric blue/apricot light and glass panels at different depths.
- `image copy 4.png`: numbered folder tabs, translated into the expanding CV collection.

The palette combines ivory `#f7f5ef`, ink blue `#243e46`, lake blue `#477884`, pale sage `#dfe6db` and apricot `#ebdcd0`. Fraunces supplies the editorial display typography; DM Sans and IBM Plex Mono retain clarity for body text and small labels. The fonts are hosted locally.

## Motion

The hero has a gentle floating loop and scroll-linked landscape movement. The project collection has CSS perspective transitions controlled by buttons, keyboard arrows and horizontal touch gestures. Vertical gestures still scroll the page. CV folders expand with a restrained transition; expertise retains its animated content changes. There is no autoplay carousel or scroll hijacking. Hero loops stop offscreen, and the existing motion preference/control applies throughout.

## Updated source information

All six new PDFs are one page, unmodified. They form three pairs: Data/AI/Development, Data/AI, and Software/Digital Transformation, each in English and French. All state July 2027 as the expected graduation date. The software pair adds the Jenkins workshop with a shared controller, student agents, parallel tests and delivery blocked on failed tests. This is now project 15. No new repository URL or measured outcome was invented.

## Landscape asset

Mode: built-in image generation tool. This is a decorative landscape, not a claim about a photographed location or a project result.

Published assets:

- `public/studio/landscape.webp` — 1536 × 1024, 70,484 bytes.
- `public/studio/landscape-mobile.webp` — 768 × 512, 16,676 bytes.

Original retained at `C:/Users/hmssa/.codex/generated_images/01a17def-49a7-7431-80d7-d73c667f55f1/exec-adc3c79f-3bb2-46cc-8c37-85fcde65ea73.png`.

Exact generation prompt:

> Create a premium atmospheric photographic background for an engineer's personal portfolio website. Wide cinematic landscape, 3:2 aspect ratio, finely detailed natural landscape photography, a quiet blue lake, rolling northern Moroccan mountain silhouettes on the distant horizon, muted sage foothills, softly luminous pale blue sky with delicate ivory clouds and a very subtle warm apricot glow near the horizon. Sky occupies the top 65 percent, horizon in the lower third, lake below, no prominent foreground objects. Elegant restrained colours, airy and peaceful, realistic natural light, subtle film texture, not oversaturated, not fantasy, not futuristic, not painterly, not obviously AI-looking. This is ONLY the landscape photograph, no text, no people, no buildings, no devices, no interface, no borders, no typography, no watermark. It will sit behind real HTML typography and transparent glass cards, so keep the upper central sky clear and quiet.

The output was converted to WebP and resized for mobile. The four existing project-interface illustrations and real case-study evidence remain separate from this decorative asset.

## Gallery and field-notes revision — 18 November 2026

The supplied museum screenshot now informs a closer overlapping card fan: a mineral-blue exhibition space, perspective cards, a glass control capsule and a subtle floor grid. Mouse dragging updates card position continuously; release eases into the next selection. Horizontal wheel/trackpad gestures, Shift+wheel, arrow keys and touch are supported. Vertical page scrolling remains native. Experience is now a three-chapter field notebook with keyboard-accessible tabs and staggered detail transitions. Oxblood, brass and parchment accents give the broader palette a warmer signature. Animations use the existing GSAP runtime and respect reduced motion.

Verified with `scripts/check_gallery_revision.py`, `scripts/check_studio_motion.py` and `scripts/check_studio.py`, including actual touch gestures, mouse drag, both wheel directions, keyboard selection, chapter project links, all project dialogs and six CV downloads.

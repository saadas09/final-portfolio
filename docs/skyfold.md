# SKYFOLD - architectural tunnel and scroll narrative

The latest revision replaces the kinetic sculpture with the supplied architectural tunnel. The floating laptop, mountain environment, original personal data, 15 projects and six CVs remain. The interior now follows the film's graphite, charcoal, fine structural lines and metallic light.

## Film preparation

The supplied `Camera_gliding_through_architect...1080p.mp4` is approximately 7.93 seconds at 1920 x 1080, H.264 with audio. Its opening shows a second laptop. `scripts/prepare_tunnel_video.ps1` preserves the original and trims the first 2.75 seconds so that only the tunnel appears inside the existing 3D laptop. It removes audio and generates 24 FPS, YUV420p, all-intra H.264 with progressive loading. Every frame can be decoded independently for responsive seeking.

- `public/videos/architectural-tunnel.mp4`: 1280 x 720, 5.083 seconds, 2,773,882 bytes.
- `public/videos/architectural-tunnel-mobile.mp4`: 768 x 432, 1,175,470 bytes.
- `public/videos/architectural-tunnel-poster.webp`: 57,678 bytes.

The clip does not autoplay or loop. `TunnelFilm.jsx` keeps it paused and maps normalized scroll depth to `currentTime`. While a seek is in flight, only the latest requested position is retained. Frame requests stop when the film is offscreen or the page is hidden. Source selection occurs when the film first becomes visible. Data Saver and reduced motion make no MP4 request; unavailable media retains the poster.

## Narrative and continuity

`LaptopWorkspace.jsx` presents three personal chapters: Who I am, How I think, What's next. The visitor controls the pace. Panels approach from depth, hold for reading, then move past the viewpoint before the next panel appears. Headlines do not overlap. Inactive panels are inert and hidden from assistive technology. Three persistent chapter buttons provide direct navigation; Skip introduction and Continue to the portfolio preserve immediate access to the real sections.

`useTunnelJourney.js` reads the same native scroll position as the existing camera timeline. The scroll event updates depth, panel styles, accessibility state and header theme immediately; resize measurements alone are queued to an animation frame. Unchanged progress outside the sequence is skipped. It does not apply extra scroll damping, intercept wheel events or update React state during manual scrolling. The film consumes depth events and seeks to a matching frame.

The first 18% of film depth belongs to approaching the physical laptop. Native scrolling through the introduction supplies the remaining 82%. The intro occupies 1.95 viewport heights on desktop and 2.1 on smaller devices, with a native sticky viewport. The section then releases naturally into About and the remaining portfolio. Chapter buttons use a cancellable 320 ms scroll. The Enter button uses 400 ms. Wheel, touch and scroll-key input cancel these explicit button animations immediately; manual scrolling is never animated by the helper. Skip links retain browser scrolling.

The engine projects only the intro through CSS3DRenderer, using the same camera as WebGL. A placeholder reserves the entire narrative's native height while the intro is on the laptop. At the endpoint, the same element returns to the document. Its viewport geometry and current film frame remain continuous. Reverse scrolling returns it to the screen. Scene cleanup restores the element, clears stale stage data and disposes GPU resources.

Reduced motion, Data Saver and compact landscape viewports (600px high or less) replace the sticky sequence with all three chapters in normal document flow. No information is available only through animation. Compact layouts down to 320 x 667 keep active text between the masthead and chapter navigation. The separate 844 x 390 and 1440 x 540 landscape checks expose all chapters without a clipped sticky region.

## Interior visual system

`screen-experience.css` defines the tunnel composition, readable overlays, depth transitions, chapter controls and responsive/static layouts. `tunnel-portfolio.css` continues the charcoal palette through About, projects, experience, expertise, CVs, contact and project dialogs. The original project imagery remains intact. Functional controls remain; decorative emoji/star marks were removed in the preceding revision. The header changes to a dark rectangular frame inside the portfolio.

## Retained scene optimizations

Earlier profiling identified redundant camera damping and invisible volumetric work. The engine now uses direct coordinated progress, adaptive resolution, reduced cloud ray-marching steps during approach and no WebGL draw calls after 82.5% camera progress. The live HTML display continues through the remainder. Native handoff ends the scene animation loop until reverse entry. No postprocessing stack is added.

Desktop clouds retain evolving 3D density and drifting volumes. The lightweight `CloudVeil.jsx` provides mobile/fallback atmosphere. Mobile omits the heavy Three.js chunk. WebGL failure retains a complete fallback laptop and usable portfolio.

## Verification

```powershell
npm run dev
# Python 3.13, Playwright and Chrome:
py -3.13 scripts/check_screen_refinement.py
py -3.13 scripts/check_skyfold.py
py -3.13 scripts/check_cloud_motion.py
py -3.13 scripts/profile_screen_entry.py
npm run build
npm run format:check
npx vite preview --host 127.0.0.1 --port 4173
```

The current tunnel test passed: projected/native viewport displacement 0.0079 CSS pixels, identical film time at the handoff in the local sample, forward and reverse seeking, stationary playback while scrolling is idle, independent chapter access, no superimposed chapter text, skip navigation, seven viewport sizes including 320 x 667, fresh mobile source selection, reduced motion, Data Saver and unavailable-media fallback. No JavaScript errors were recorded. Screenshots and measurements are in ignored `.qa/tunnel/`.

The integration check covers all 15 project dialogs, six actual PDF downloads, navigation, mobile menu, viewport changes, reduced motion and unavailable WebGL. Profiling data is phase-specific; it does not guarantee a frame rate on every GPU or browser. Browser automation uses local Chrome and device emulation; physical-device and cross-browser testing remain outside this local check. The desktop Three.js chunk retains Vite's existing size warning.

This revision remains local. No push, deployment or Netlify configuration change is performed.

## Faster pacing revision

The physical entry now spans 0.65 viewport heights instead of 1.6 (hero height 165svh instead of 260svh). The native tunnel spans 0.95 viewport heights on desktop instead of 2.2, and 1.1 on mobile instead of 2.5. At 1440 x 1000, total desktop travel before releasing into About is 1,600 px instead of 3,800 px: 58% less travel.

The tunnel no longer waits an extra requestAnimationFrame after the native scroll event. A local 1.5-second progress sweep increased sampled render cadence from 56.1 to 58.7 FPS; the 95th-percentile presented-video tracking error dropped from 0.233 to 0.168 seconds of film time (about 84 to 60 ms of wall time at that sweep rate). These are local measurements, not universal performance guarantees.

The WebGL renderer begins at actual device pixel ratio capped at 1, so its quality controller cannot accidentally raise resolution on a 1x device while trying to reduce it. Adaptation reacts after 45 frames instead of 120. Cloud marching budgets are 14, 10 and 8 samples through approach, preserving motion while lowering the pixel workload.

A frame trace also exposed a pause at about 76% camera progress: the laptop changed from opaque to transparent rendering at that point. The engine now preserves the original material modes and lets the physical bezel pass beyond the viewport, then removes the hidden device. No material-mode switch occurs in the transition. Button durations are animation targets; actual presented time depends on browser/GPU scheduling.

## Continuous exit into About

The introduction's last viewport now reveals the actual About section through the tunnel's final outer frame. `createTunnelExit.js` derives that frame from the original 1280 x 720 footage, compensates for object-fit cropping, and coordinates the film zoom, expanding aperture, live page scale and a faint grid overlay. No screenshot or second copy of About is used.

The exit consumes `clamp(180px, 26svh, 280px)` of native scroll. About overlaps the final intro viewport and its temporary translation cancels its native offset while the portal opens. At the end it has its exact native position, scale and geometry; subsequent scrolling proceeds normally. The same calculations reverse when scrolling back. The short portal replaces the former full-viewport vertical slide, preserving the faster pacing.

`ProfileIntro.jsx` now has a full-width outer surface and its original inner content container. Its two independent Reveal wrappers were removed so they cannot fade the text a second time during arrival. The tunnel frame's grid fades into the native profile borders. About links become interactive when the page fills the viewport. Incomplete surfaces are inert and hidden from assistive technology.

The 3D display's placeholder reserves the exit distance as well as the narrative. Geometry uses fractional CSS measurements and a half-pixel handoff tolerance. About/Skip/Continue links are routed to the native end position, since a browser anchor otherwise targets the temporarily transformed surface. Direct `#about` entry is aligned during initial layout; pointer, wheel or keyboard input releases that initial alignment. Reduced motion, Data Saver and compact landscape layouts keep normal document flow and omit the portal.

Run `py -3.13 scripts/check_tunnel_exit.py` for the dedicated exit checks. Artifacts and intermediate screenshots are saved under ignored `.qa/tunnel-exit/`.

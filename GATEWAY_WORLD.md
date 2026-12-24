# Gateway world notes

This note explains the current scroll-world implementation and gives future changes a few safe starting points.

## Where things live

- `src/App.tsx` routes `/` to the gateway and keeps the existing portfolio at `/portfolio`.
- `src/pages/Gateway.tsx` owns the film-style canvas sequence, scroll-scrubbed scene copy, optional video playback, and portfolio handoff.
- `src/pages/Gateway.css` owns the visual world, responsive layout, scroll-driven transforms, and the portfolio return button.
- `src/pages/GatewayFilm.css` styles the full-screen film, captions, skip action, and progress bar.

## How scroll drives the film

The film spans `600svh`; passive scroll and resize events schedule a `requestAnimationFrame` update. Progress is clamped from the page's scroll offset and eased toward the scroll target.

- The canvas gathers deterministic code particles into a rotating planet, then opens the planet into a tunnel. Particle geometry is prepared once per visit; animation frames only run while scroll progress is catching up to the latest target.
- Three caption beats fade in and out across the journey. A full-screen flash and bottom progress line follow progress.
- Set `VIDEO_SRC` in `Gateway.tsx` to a public video path to use a scroll-scrubbed clip instead of the generated canvas scene.
- Reaching the final progress threshold or choosing “Skip to portfolio” navigates to `/portfolio`.

For an optional local video, keep the canvas absent when `VIDEO_SRC` is set. Video seeks are skipped while a seek is in progress and are only requested when the target differs by at least 1/30 second.

## Notes for future enhancements

- Keep particle setup outside the animation frame and keep frame scheduling scroll-driven; avoid continuous rendering while the page is idle.
- Preserve the “Skip to portfolio” action, reduced-motion behavior, and video/canvas mutual exclusion.
- Keep colors and typography aligned with the portfolio's dark terminal/HUD style and its teal/mint theme tokens.

## Quick verification

Run `npm run build` and `npx eslint src/pages/Gateway.tsx`. In the browser, check all three caption beats, canvas movement while scrolling, idle behavior after the scene settles, skip navigation, reduced motion, and a ~375px viewport. Test video scrubbing if `VIDEO_SRC` is configured.

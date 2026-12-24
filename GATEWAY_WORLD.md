# Gateway film notes

The gateway is a scroll-scrubbed, full-screen sequence that transitions into the existing portfolio.

## Where things live

- `src/pages/Gateway.tsx` owns scroll progress, procedural canvas rendering, scene captions, optional video scrubbing, and portfolio navigation.
- `src/pages/GatewayFilm.css` styles the full-screen film, caption overlays, skip control, flash, and progress bar.
- `src/pages/Gateway.css` remains imported to preserve `.portfolio-gateway-return` styling on the portfolio route.
- `src/App.tsx` routes `/` to the gateway and `/portfolio` to the portfolio.

## How scroll drives the film

The page is `600svh` tall. The gateway maps document scroll position to a clamped `0–1` progress value and eases toward it each animation frame. A canvas draws deterministic code fragments that gather into a rotating sphere (`0.2–0.48`) and open into a tunnel (`0.62–1`). Three caption shots fade across the journey, a flash builds near the end, and a bottom progress bar tracks the film.

At progress `0.995`, the gateway scrolls to the top and navigates to `/portfolio`. The **Skip to portfolio** button does the same immediately.

To scrub a rendered video instead of drawing the canvas, place the video in `public/` and set `VIDEO_SRC` in `Gateway.tsx`, for example `"/intro.mp4"`. The video is muted and seeks to the eased scroll progress. For responsive seeking, use an all-intra encode (`-g 1`) and web-friendly `faststart` metadata.

## Notes for future changes

- Keep the `.film` journey height and normalized progress calculation in sync; changing the height changes how much scrolling each scene requires.
- Keep the frame loop lightweight. Canvas dimensions are scaled for device pixel ratio (capped at 2), and the star/code positions use deterministic pseudo-random values so each scroll position is reproducible.
- Preserve the skip control, reduced-motion progress behavior, and immediate route handoff when changing the film.
- The legacy `Gateway.css` is intentionally still imported for portfolio return-button styles; do not remove it without moving those styles elsewhere.

## Quick verification

Run `npm run build` and `npx eslint src/pages/Gateway.tsx`. In the browser, check the top, sphere-formation, tunnel, and final handoff states on desktop and a phone-sized viewport. Confirm the skip button works. If `VIDEO_SRC` is set, verify the video loads and scrubs to the matching scroll position.

# Gateway world notes

This note explains the current scroll-world implementation and gives future changes a few safe starting points.

## Where things live

- `src/App.tsx` routes `/` to the gateway and keeps the existing portfolio at `/portfolio`.
- `src/pages/Gateway.tsx` owns the scene copy, scroll progress, accessibility state, and automatic portal handoff.
- `src/pages/Gateway.css` owns the visual world, responsive layout, and scroll-driven transforms. The 3D effect is CSS perspective and transforms; it does not use a WebGL scene or an extra animation dependency.

## How scroll drives the world

The gateway measures the journey height minus the viewport height, then converts the journey's scroll offset to a clamped `0–1` progress value. Passive scroll and resize events schedule one `requestAnimationFrame` update.

That update:

- Selects one of three copy scenes: before `0.34`, before `0.69`, or the final scene.
- Writes CSS custom properties on `.gateway-stage` to turn the world and globe, move satellites and the scan beam, drift the starfield, and reveal the portal.
- Rounds progress to an integer for the visible footer percentage and the accessible progress bar.
- Starts the portfolio transition at `0.995`; Escape cancels it, and scrolling upward allows another attempt.

The journey is `320svh` on larger screens and `280svh` below `760px`. These heights affect how much scrolling it takes to reach each scene and the portal.

## Notes for future enhancements

- Keep scroll math in `Gateway.tsx` and visual interpolation in `Gateway.css`; prefer adding CSS variables over direct per-element style mutations.
- Keep frame work small: avoid layout reads after style writes, heavy filters, or spawning DOM nodes in the scroll update.
- Preserve the reduced-motion branch, keyboard skip link, Escape cancellation, and progress-bar ARIA values when changing the journey.
- Recheck the scene thresholds, footer percentage, and automatic handoff together if journey height or scroll behavior changes.
- Keep colors and typography aligned with the existing theme tokens and gateway styles.

## Quick verification

Run `npm run build` and `npx eslint src/pages/Gateway.tsx`. In the browser, check the top, middle, and final scene, confirm the percentage tracks the scroll, then test the portal transition and Escape cancellation.

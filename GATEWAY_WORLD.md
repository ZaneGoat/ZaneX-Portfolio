# Gateway world notes

This note explains the current scroll-world implementation and gives future changes a few safe starting points.

## Where things live

- `src/App.tsx` routes `/` to the gateway and keeps the existing portfolio at `/portfolio`.
- `src/pages/Gateway.tsx` owns the scene copy, scroll progress, accessibility state, and automatic portal handoff.
- `src/pages/Gateway.css` owns the visual world, responsive layout, scroll-driven transforms, and the portfolio return button.
- `src/pages/ZaneUniverse.tsx` adds the animated starfield, scroll/pointer response, start hint, and arrival screen; `ZaneUniverse.css` styles those layers.

## How scroll drives the world

The gateway measures the journey height minus the viewport height, then converts the journey's scroll offset to a clamped `0–1` progress value. Passive scroll and resize events schedule one `requestAnimationFrame` update.

That update:

- Selects one of three copy scenes: source below `0.34`, systems/build below `0.69`, and the compiled portfolio from `0.69` onward.
- Eases progress with a `smoothstep` helper for the preview entrance (`0.28–0.9`), preview opacity (`0.28–0.72`), portal scale (`0.62–0.97`), and portal opacity (`0.62–0.92`). Module opacity follows a sine bell curve (`0.32` → `1` → `0.32`) so the final composition belongs to the preview.
- Writes CSS custom properties on `.gateway-stage` to move a code-editor panel out of the way, lift and rotate the connected system modules, bring a portfolio-interface preview forward, move its scanline, drift the starfield, and reveal the entry portal.
- Lets CSS derive secondary motion directly from `--world-progress` and `--build-progress`: grid and ring rotation, build-axis scale/opacity, source/process label fades, and starfield scale. The 3D layers also carry short linear transitions (`90–160ms`) and `will-change` hints to smooth per-frame scroll updates.
- Rounds progress to an integer for the visible footer percentage and the accessible progress bar.
- Starts the portfolio transition at `0.995`; Escape or the arrival screen's “Stay here” button cancels it, and scrolling back below `0.96` re-arms the automatic entry. The Zane Universe arrival plays for 1800ms before navigating to `/portfolio`.

The 3D graphic is a staged construction: source code → interface/systems/security modules → a miniature ZANEX portfolio preview. It is composed with HTML/CSS perspective and transforms, so it does not require WebGL or another animation dependency. Scene markers hold the text only; the `01/02/03` prefix is rendered separately by `.gateway-scene-marker`.

The Universe layer uses a 2D canvas starfield whose streaks respond to scroll speed and pointer position. It displays a scroll/swipe hint at the top and a “Welcome to the Zane Universe” arrival with a cancel action at the end. Reduced-motion mode skips continuous starfield animation and enters the portfolio without the timed arrival.

The journey is `320svh` on larger screens and `280svh` below `600px`. Below `600px` the world width is also capped by `37svh` (times the `1.08` aspect ratio) so the composition keeps its proportions instead of being squashed by a max-height. These values affect how much scrolling it takes to reach each scene and the portal.

Under `prefers-reduced-motion: reduce`, the scroll update skips all transform writes. A media query pins the stage custom properties to the final composition statically, disables transitions/animations, and the entry transition navigates immediately.

## Notes for future enhancements

- Keep scroll math in `Gateway.tsx` and visual interpolation in `Gateway.css`; prefer adding CSS variables over direct per-element style mutations.
- Keep frame work small: avoid layout reads after style writes, heavy filters, or spawning DOM nodes in the scroll update.
- Keep the JS-written custom properties and their CSS defaults on `.gateway-stage` in sync, including the reduced-motion overrides. If you add a new scroll variable, add it in all three places.
- Preserve the reduced-motion branch, keyboard skip link, Escape and “Stay here” cancellation, and progress-bar ARIA values when changing the journey.
- Recheck the scene thresholds (`0.34` / `0.69`), the auto-entry trigger (`0.995`), the re-arm threshold (`0.96`), footer percentage, and automatic handoff together if journey height or scroll behavior changes.
- Keep colors and typography aligned with the portfolio's dark terminal/HUD style and its teal/mint theme tokens.

## Quick verification

Run `npm run build` and `npx eslint src/pages/Gateway.tsx src/pages/ZaneUniverse.tsx`. In the browser, check the source view, middle assembly state, and final preview; verify the 3D layers and starfield track scroll, the scene number renders once, the percentage stays accurate, and the arrival leads to `/portfolio`. Check that “Stay here” cancels entry, reduced motion skips continuous animation, and a ~375px viewport keeps the world in frame.

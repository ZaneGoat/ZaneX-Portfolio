---
description: Fast-change library, verification rules, and architecture map for ZaneX-Portfolio.
---

# ZaneX-Portfolio — Fast-Change Library

## Verification Commands
- **App typecheck**: `npx tsc -p tsconfig.app.json --noEmit` (do **not** rely on bare `npx tsc --noEmit` — `tsconfig.json` uses project references and exits `0` without checking `src/`).
- **Lint**: `npx eslint <changed-files>` (or `npm run lint`).
- **Build**: `npm run build` (Vite output in `dist/`).
- **Dev server**: `npm run dev` (default port `8080` in `vite.config.ts`).

---

## Route & Page Map (`src/App.tsx`)

| Route | Component | Purpose |
| :--- | :--- | :--- |
| `/` | `src/pages/Gateway.tsx` | 600svh scroll-driven canvas intro (`Gateway.css`, `GatewayFilm.css`), navigates to `/portfolio` at `p >= 0.995`. |
| `/portfolio` | `src/pages/Index.tsx` | Main portfolio wrapped with `Gateway` return button (`PortfolioRoute`). |
| `/arcade` | `src/pages/ArcadeStore.tsx` | External game redirect vault (`MatrixRain`, `MatrixWatchingEye` header, `STORE_GAMES`). |
| `/ascii-art` | `src/pages/AsciiArtStudio.tsx` | Local `/ascii-art/index.html` iframe tool. |

---

## Where to Edit Common Things Fast

| What to Change | File | Symbol / Section |
| :--- | :--- | :--- |
| **Gateway intro shots / particles / video** | `src/pages/Gateway.tsx` | `shots`, `words`, `VIDEO_SRC` |
| **Arcade / Redirect Store games** | `src/pages/ArcadeStore.tsx` | `STORE_GAMES`, `CATEGORIES` |
| **Portfolio contact links (Discord, Telegram, Email, GitHub)** | `src/data/portfolio.ts` | `contactLinks` |
| **Discord invite URL (all occurrences)** | `src/data/portfolio.ts`, `src/pages/Index.tsx`, `src/components/sections/Pricing.tsx`, `src/components/FriendLoungeCard.tsx`, `src/components/TerminalOverlay.tsx` | Keep `https://discord.com/invite/...` synced in all 5 files |
| **Telegram link** | `src/data/portfolio.ts`, `src/pages/Index.tsx` | `contactLinks`, footer links |
| **Pricing / Collab tiers** | `src/data/portfolio.ts`, `src/components/sections/Pricing.tsx` | `PricingTier` / tiers |
| **Games / Arena section** | `src/components/sections/Games.tsx` | Breach Protocol, Celestial Zen, Chess.com, Game Vault link |
| **Music playlist** | `src/data/playlist.ts`, `src/context/MusicContext.tsx` | Tracks & player state |
| **GitHub fallback repos** | `src/services/github.ts`, `src/components/sections/LiveRepositories.tsx` | Repo list & sync |
| **Supabase Guestbook** | `src/lib/supabase.ts` | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (has public fallbacks) |
| **Top Visor & Cursor-Following Eye** | `src/components/Navigation.tsx`, `src/components/MatrixWatchingEye.tsx` | Center WebGL eye pod |
| **Terminal (`\`` key) commands** | `src/components/TerminalOverlay.tsx` | `switch` command cases |

---

## Guardrails & Conventions
1. **Check iframe headers before embedding external URLs**: Run `curl -sI <url>` and verify there is no `X-Frame-Options: DENY/SAMEORIGIN` or `Content-Security-Policy: frame-ancestors 'self'`. If cross-origin framing is blocked, add an explicit `target="_blank" rel="noopener noreferrer"` card in `src/pages/ArcadeStore.tsx` (`STORE_GAMES`) instead.
2. **Standalone page layout**: New standalone pages (like `/arcade`) should use `MatrixRain`, the `scanlines` overlay, and a sticky header with a `PORTFOLIO` back link (`state={{ skipIntro: true }}`) + centered `MatrixWatchingEye`.
3. **Gateway performance**: Keep particle setup outside `requestAnimationFrame` and keep `Gateway.tsx` scroll-driven (no idle rendering loop).

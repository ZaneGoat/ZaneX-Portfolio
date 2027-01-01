import { useCallback, useMemo, useState, type MouseEvent as ReactMouseEvent } from "react";
import {
  Anchor,
  ArrowUpLeft,
  Car,
  Crosshair,
  Flame,
  Gauge,
  HardDriveDownload,
  Lock,
  Maximize2,
  Monitor,
  Moon,
  Play,
  Save,
  SaveOff,
  Search,
  Skull,
  Smartphone,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { MatrixRain } from "@/components/MatrixRain";
import { MatrixWatchingEye } from "@/components/MatrixWatchingEye";
import { ArcadeIntro } from "@/components/ArcadeIntro";
import { LocalGameModal } from "@/components/LocalGameModal";
import { RouteFab } from "@/components/RouteFab";
import { LOCAL_GAMES } from "@/data/localGames";
import { usePersona } from "@/context/PersonaContext";
import { sound } from "@/lib/sound";

type GameCategory = "All" | "Local Vault" | "RockStar" | "Atmospheric" | "Arcade" | "Old But Gold" | "Upcoming";

interface StoreGame {
  id: string;
  title: string;
  studio: string;
  category: Exclude<GameCategory, "All">;
  description: string;
  url?: string;
  localSrc?: string;
  tags: string[];
  icon: LucideIcon;
  image?: string;
  featured?: boolean;
  saveStatus?: "auto" | "none";
  saveNote?: string;
  mobileReady: boolean;
}

const STORE_GAMES: StoreGame[] = [
  {
    id: "mafia-2",
    title: "Mafia II",
    studio: "mafia2.cc",
    category: "RockStar",
    description:
      "Play the original Mafia II (PC, 2010) in a browser tab. Empire Bay, story chapters, quick saves and controller support — no download or emulator.",
    url: "https://mafia2.cc/",
    tags: ["Open World", "Action", "External"],
    icon: Skull,
    image: "/games/mafia2.jpg",
    saveStatus: "auto",
    saveNote: "Progress saves in this browser · F5 quick save / F9 quick load",
    mobileReady: false,
  },
  {
    id: "nights-gloria",
    title: "Nights",
    studio: "madebygloria.com",
    category: "Atmospheric",
    description:
      "A calm, atmospheric night-time world to wander around in.",
    url: "https://nights.madebygloria.com/",
    tags: ["WebGL", "Interactive", "External"],
    icon: Moon,
    image: "/games/nights-gloria.jpg",
    featured: true,
    mobileReady: true,
  },
  {
    id: "rally-bench",
    title: "Rally Bench",
    studio: "matthewabides.xyz",
    category: "Arcade",
    description:
      "A rally driving experience you can jump into from the browser.",
    url: "https://rallybenchbymatthewabides.xyz",
    tags: ["Web", "Interactive", "External"],
    icon: Gauge,
    image: "/games/rally-bench.jpg",
    mobileReady: false,
  },
  ...LOCAL_GAMES,
  {
    id: "raft-wars",
    title: "Raft Wars",
    studio: "Martijn Kunst // Poki",
    category: "Old But Gold",
    description:
      "Turn-based Flash artillery classic. Defend your treasure from pirates and vikings from your raft.",
    url: "https://poki.com/en/g/raft-wars",
    tags: ["Flash Classic", "Artillery", "External"],
    icon: Anchor,
    image: "/games/raft-wars.jpg",
    mobileReady: true,
  },
  {
    id: "happy-wheels",
    title: "Happy Wheels",
    studio: "Totaljerkface",
    category: "Old But Gold",
    description:
      "Iconic ragdoll physics obstacle course game, ported to run natively in modern browsers.",
    url: "https://totaljerkface.com/happy_wheels.tjf",
    tags: ["Flash Classic", "Physics", "External"],
    icon: Flame,
    image: "/games/happy-wheels.jpg",
    mobileReady: false,
  },
  {
    id: "nekruha",
    title: "Nekruha",
    studio: "nekruha.online",
    category: "Arcade",
    description:
      "A browser game. The site is in Russian.",
    url: "https://nekruha.online/ru/",
    tags: ["Web", "Interactive", "External"],
    icon: Crosshair,
    image: "/games/nekruha.jpg",
    mobileReady: true,
  },
  {
    id: "otsechka",
    title: "Otsechka",
    studio: "otsechka.online",
    category: "Arcade",
    description:
      "Night drifting from the driver's seat of an old E36. Handbrake, clutch kicks and smoke — earn cash and tune a real simulated engine with turbos, a dyno and your own tune.",
    url: "https://otsechka.online/en",
    tags: ["Web", "Driving", "External"],
    icon: Car,
    image: "/games/otsechka.jpg",
    saveStatus: "auto",
    saveNote: "Progress saves in this browser",
    mobileReady: true,
  },
];

const CATEGORIES: GameCategory[] = ["All", "Local Vault", "RockStar", "Atmospheric", "Arcade", "Old But Gold"];

/**
 * External games block iframing (X-Frame-Options / CSP frame-ancestors), so
 * launch them in a popup window sized to the full screen instead. If the
 * popup is blocked, let the anchor's native target="_blank" behavior run.
 */
const launchFullscreen = (e: ReactMouseEvent<HTMLAnchorElement>, url: string) => {
  sound.playBoot();
  const scr = window.screen as Screen & { availLeft?: number; availTop?: number };
  const width = Math.round(scr.availWidth || window.innerWidth);
  const height = Math.round(scr.availHeight || window.innerHeight);
  const left = Math.round(scr.availLeft ?? 0);
  const top = Math.round(scr.availTop ?? 0);
  const win = window.open(
    url,
    "_blank",
    `popup=yes,width=${width},height=${height},left=${left},top=${top}`
  );
  if (!win) return;
  e.preventDefault();
  try {
    win.opener = null;
  } catch {
    // Cross-origin opener assignment can be blocked in some browsers.
  }
  win.focus();
};

const ArcadeStore = () => {
  const { telemetry, deviceChoice } = usePersona();
  const isPhone = telemetry.isMobile || deviceChoice === "phone";
  const phoneReadyCount = STORE_GAMES.filter((game) => game.mobileReady).length;
  const desktopOnlyCount = STORE_GAMES.length - phoneReadyCount;
  const [showIntro, setShowIntro] = useState(true);
  const endIntro = useCallback(() => setShowIntro(false), []);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<GameCategory>("All");
  const [activeLocalGame, setActiveLocalGame] = useState<StoreGame | null>(null);

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = STORE_GAMES.filter((game) => {
      const matchesCategory =
        activeCategory === "All" ||
        (activeCategory === "Local Vault"
          ? Boolean(game.localSrc)
          : game.category === activeCategory);
      const matchesQuery =
        !q ||
        game.title.toLowerCase().includes(q) ||
        game.studio.toLowerCase().includes(q) ||
        game.description.toLowerCase().includes(q) ||
        game.tags.some((t) => t.toLowerCase().includes(q)) ||
        (game.saveNote?.toLowerCase().includes(q) ?? false);
      return matchesCategory && matchesQuery;
    });
    if (!isPhone) return matches;
    // Phone detected: surface games that work on touch devices first.
    return [...matches].sort((a, b) => Number(b.mobileReady) - Number(a.mobileReady));
  }, [query, activeCategory, isPhone]);

  return (
    <div className="min-h-screen relative overflow-x-hidden bg-background text-foreground font-sans selection:bg-primary selection:text-background">
      {showIntro && <ArcadeIntro onDone={endIntro} />}
      <RouteFab to="/portfolio" label="Portfolio" icon={ArrowUpLeft} />
      <MatrixRain />
      <div className="scanlines fixed inset-0 pointer-events-none z-10 opacity-30" />

      {/* Top Sticky Visor Header with Cursor-Following Overwatch Eye */}
      <header className="sticky top-0 z-40 border-b border-primary/20 bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-14 sm:h-16 grid grid-cols-3 items-center gap-2">
          <div className="flex items-center justify-start">
            <Link
              to="/portfolio"
              state={{ skipIntro: true }}
              onClick={() => sound.playClick()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/25 bg-black/50 px-2.5 py-1.5 font-mono text-[11px] font-bold text-primary transition-colors hover:bg-primary/15"
              aria-label="Return to portfolio"
            >
              <ArrowUpLeft aria-hidden="true" size={14} />
              <span>PORTFOLIO</span>
            </Link>
          </div>

          {/* Center Cursor-Following Eye */}
          <div className="flex items-center justify-center select-none">
            <div className="relative p-0.5 rounded-xl visor-cradle">
              <MatrixWatchingEye />
            </div>
          </div>

          <div aria-hidden="true" />
        </div>
      </header>

      <main className="relative z-20 max-w-6xl mx-auto px-3.5 sm:px-6 pt-6 pb-24 space-y-6">
        <section className="space-y-4">
          <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-foreground">
            Game Vault
          </h1>
          {isPhone && (
            <div className="flex items-start gap-3 rounded-xl border border-primary/35 bg-primary/[0.07] px-4 py-3 font-mono">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <div className="space-y-0.5 text-[11px] leading-relaxed">
                <p className="font-bold uppercase tracking-wider text-primary">
                  {telemetry.isMobile
                    ? "Phone detected · Mobile vault active"
                    : "Phone mode active · Mobile vault preview"}
                </p>
                <p className="text-muted-foreground">
                  {phoneReadyCount} games work on phone and are shown first. {desktopOnlyCount} desktop-only
                  titles are locked with a “Desktop only” notice.
                </p>
              </div>
            </div>
          )}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActiveCategory(category);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-mono text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                    active
                      ? "bg-primary text-background border-primary shadow-[0_0_16px_rgba(0,255,157,0.25)]"
                      : "bg-black/50 text-muted-foreground border-white/10 hover:border-primary/35 hover:text-foreground"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
            {/* Search Input */}
            <div className="relative w-full lg:w-72 shrink-0">
              <Search className="w-4 h-4 text-primary/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter games or tags..."
                aria-label="Filter games"
                className="w-full rounded-lg border border-primary/25 bg-black/60 pl-9 pr-3 py-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60"
              />
            </div>
          </div>
        </section>

        {/* Store Card Grid */}
        {filteredGames.length === 0 ? (
          <div className="hud-card p-10 text-center font-mono text-sm text-muted-foreground">
            No games match "{query}".
          </div>
        ) : (
          <section
            aria-label="Game catalog"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {filteredGames.map((game) => {
              const isLocal = Boolean(game.localSrc);
              const isLive = Boolean(game.url || game.localSrc);
              const blockedOnPhone = isPhone && !game.mobileReady;
              const GameIcon = game.icon;
              return (
                <article
                  key={game.id}
                  className={`hud-card p-5 sm:p-6 flex flex-col justify-between gap-6 transition-transform duration-200 ${
                    blockedOnPhone
                      ? "border border-white/10 opacity-80"
                      : `hover:-translate-y-0.5 ${
                          isLocal
                            ? "border border-primary/50 bg-gradient-to-b from-primary/[0.07] via-transparent to-transparent shadow-[0_0_34px_rgba(0,255,157,0.14)]"
                            : game.featured
                              ? "border border-primary/45 shadow-[0_0_28px_rgba(0,255,157,0.08)]"
                              : "border border-white/10"
                        }`
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isLocal && (
                          <span className="inline-flex items-center gap-1.5 rounded border border-primary/60 bg-primary/20 px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-primary shadow-[0_0_14px_rgba(0,255,157,0.22)]">
                            <HardDriveDownload className="w-3 h-3" />
                            Local Vault
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider border ${
                            isLive
                              ? isLocal
                                ? "bg-black/50 border-primary/25 text-primary/80"
                                : "bg-primary/15 border-primary/35 text-primary"
                              : "bg-white/5 border-white/15 text-muted-foreground"
                          }`}
                        >
                          {!isLive && <Lock className="w-3 h-3" />}
                          {game.featured ? "Featured" : game.category}
                        </span>
                        {isPhone && (
                          <span
                            className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                              blockedOnPhone
                                ? "border-amber-400/45 bg-amber-400/10 text-amber-200"
                                : "border-primary/40 bg-primary/10 text-primary"
                            }`}
                          >
                            {blockedOnPhone ? (
                              <Monitor className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <Smartphone className="h-3 w-3" aria-hidden="true" />
                            )}
                            {blockedOnPhone ? "Desktop only" : "Phone ready"}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 text-right font-mono text-[11px] text-muted-foreground truncate">
                        {game.studio}
                      </span>
                    </div>

                    <div>
                      {game.image ? (
                        <div
                          className={`relative mb-4 aspect-video w-full overflow-hidden rounded-xl border bg-black/60 ${
                            isLocal
                              ? "border-primary/30 shadow-[0_0_26px_rgba(0,255,157,0.12)]"
                              : "border-white/10"
                          }`}
                        >
                          <img
                            src={game.image}
                            alt={`${game.title} cover`}
                            loading="lazy"
                            className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                              blockedOnPhone ? "opacity-60 saturate-50" : ""
                            }`}
                          />
                          {isLocal && (
                            <span className="absolute left-2 top-2 inline-flex items-center gap-1.5 rounded border border-primary/35 bg-black/80 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-primary backdrop-blur-sm">
                              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                              Installed
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary shadow-[0_0_18px_rgba(0,255,157,0.12)]">
                          <GameIcon className="h-6 w-6" />
                        </div>
                      )}
                      <h2 className="text-xl font-black uppercase tracking-tight text-foreground mb-2">
                        {game.title}
                      </h2>
                      <p className="font-mono text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        {game.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {game.tags.map((tag) => (
                        <span
                          key={tag}
                          className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                            tag === "Local Vault"
                              ? "border-primary/35 bg-primary/10 text-primary"
                              : "border-white/10 bg-black/50 text-muted-foreground"
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    {game.saveNote && (
                      <p
                        className={`flex items-start gap-1.5 pt-0.5 font-mono text-[10px] leading-relaxed ${
                          game.saveStatus === "none" ? "text-muted-foreground/80" : "text-primary/80"
                        }`}
                      >
                        {game.saveStatus === "none" ? (
                          <SaveOff className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Save className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{game.saveNote}</span>
                      </p>
                    )}
                  </div>

                  {blockedOnPhone ? (
                    <div className="space-y-2">
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-amber-400/35 bg-amber-400/10 py-3 font-mono text-xs font-bold text-amber-200 cursor-not-allowed sm:text-sm"
                      >
                        <Lock className="w-4 h-4" aria-hidden="true" />
                        <span>DESKTOP ONLY</span>
                      </button>
                      <p className="text-center font-mono text-[10px] uppercase tracking-[0.18em] text-amber-200/70">
                        Desktop only · open on a computer to play
                      </p>
                    </div>
                  ) : game.localSrc ? (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playBoot();
                          setActiveLocalGame(game);
                        }}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-primary via-emerald-300 to-primary bg-[length:200%_100%] text-background font-mono font-black py-3 text-xs sm:text-sm shadow-[0_0_24px_rgba(0,255,157,0.28)] hover:bg-[position:100%_0] active:scale-[0.98] transition-all cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>PLAY LOCAL</span>
                      </button>
                      <p className="text-center font-mono text-[10px] uppercase tracking-[0.18em] text-primary/65">
                        Installed in vault · no redirect
                      </p>
                    </div>
                  ) : isLive && game.url ? (
                    <a
                      href={game.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => launchFullscreen(e, game.url!)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-background font-mono font-bold py-3 text-xs sm:text-sm hover:bg-primary/90 active:scale-[0.98] transition-all"
                    >
                      <span>LAUNCH FULLSCREEN</span>
                      <Maximize2 className="w-4 h-4" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-black/40 text-muted-foreground font-mono font-bold py-3 text-xs sm:text-sm cursor-not-allowed"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>COMING SOON</span>
                    </button>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </main>

      {activeLocalGame?.localSrc && (
        <LocalGameModal
          key={activeLocalGame.id}
          game={{
            id: activeLocalGame.id,
            title: activeLocalGame.title,
            studio: activeLocalGame.studio,
            description: activeLocalGame.description,
            localSrc: activeLocalGame.localSrc,
            url: activeLocalGame.url,
            image: activeLocalGame.image,
          }}
          onClose={() => setActiveLocalGame(null)}
        />
      )}
    </div>
  );
};

export default ArcadeStore;

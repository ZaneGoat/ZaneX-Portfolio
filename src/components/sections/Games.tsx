import { useState } from "react";
import { Swords, Zap, Play, Trophy, Gamepad2, Clock, Moon, ExternalLink, HardDriveDownload, Save, SaveOff, Lock, Monitor, Smartphone } from "lucide-react";
import { Link } from "react-router-dom";
import { sound } from "@/lib/sound";
import { SectionHeader } from "@/components/SectionHeader";
import { CelestialZenLogo } from "@/components/CelestialZenLogo";
import { LocalGameModal } from "@/components/LocalGameModal";
import { LOCAL_GAMES, type LocalGame } from "@/data/localGames";
import { usePersona } from "@/context/PersonaContext";

interface GamesProps {
  onOpenBreach?: () => void;
  onOpenCelestial?: () => void;
}

export const Games = ({ onOpenBreach, onOpenCelestial }: GamesProps) => {
  const { persona, telemetry, deviceChoice } = usePersona();
  const isFriend = persona === "friend";
  const isPhone = telemetry.isMobile || deviceChoice === "phone";
  const [activeLocalGame, setActiveLocalGame] = useState<LocalGame | null>(null);

  return (
    <>
    <section id="games" className="py-12 sm:py-16 md:py-24 relative z-10 cv-auto">
      <div className="container mx-auto px-3.5 sm:px-6">
        <SectionHeader
          index="04"
          kicker={isFriend ? "Arcade & Games" : "Interactive"}
          title={isFriend ? "The Gaming Lounge" : "Arena"}
          subtitle={
            isFriend
              ? "Unwind under the Celestial Zen night sky, enter the Local Vault, challenge the quick puzzle, or challenge me to chess."
              : "Play Breach Protocol, enter the Local Vault, unwind in Celestial Zen night arcade, send a chess challenge, or check on the standalone game in production."
          }
        />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 max-w-6xl mx-auto">
        {/* 1 — Breach Protocol */}
        <div className="hud-card p-5 sm:p-7 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between mb-4 sm:mb-5">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-secondary/10 border border-secondary/25 flex items-center justify-center text-secondary">
                <Zap className="w-5 h-5" />
              </div>
              <span className="font-mono text-[11px] text-muted-foreground flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-secondary" /> 35s · 6-slot buffer
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-foreground uppercase tracking-tight mb-2">
              Breach Protocol
            </h3>
            <p className="text-muted-foreground text-xs sm:text-sm font-mono leading-relaxed">
              Alternate rows and columns across a 5×5 hex matrix to match the target byte sequence before time runs out.
            </p>
          </div>
          <button
            onClick={() => { sound.playBoot(); onOpenBreach?.(); }}
            className="w-full flex items-center justify-center gap-2 bg-secondary text-background font-mono font-bold py-3 sm:py-3.5 rounded-lg hover:bg-secondary/90 active:scale-[0.98] transition-all text-xs sm:text-sm cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" /> PLAY BREACH
          </button>
        </div>

        {/* 2 — Celestial Zen Night Mode Arcade */}
        <div className="hud-card p-5 sm:p-7 flex flex-col justify-between gap-6 border border-blue-300/20">
          <div>
            <div className="flex items-center justify-between mb-4 sm:mb-5">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black border border-white/30 flex items-center justify-center shadow-[0_0_14px_rgba(255,255,255,0.28)]">
                <CelestialZenLogo className="w-6 h-6 fill-white" />
              </div>
              <span className="font-mono text-[11px] text-blue-200/80 flex items-center gap-1">
                <Moon className="w-3.5 h-3.5 text-amber-200" /> 3 Modes · Night Sky
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-foreground uppercase tracking-tight mb-2">
              Celestial Zen
            </h3>
            <p className="text-muted-foreground text-xs sm:text-sm font-mono leading-relaxed">
              Night-mode arcade with serene cosmic chimes: climb in Starlight Ascent, clear constellations in Lunar Breaker, or drift in Zero-G Flow.
            </p>
          </div>
          <button
            onClick={() => onOpenCelestial?.()}
            className="w-full flex items-center justify-center gap-2 bg-white text-slate-950 font-mono font-bold py-3 sm:py-3.5 rounded-lg hover:bg-blue-50 active:scale-[0.98] transition-all text-xs sm:text-sm cursor-pointer"
          >
            <CelestialZenLogo className="w-4 h-4 fill-slate-950" /> PLAY CELESTIAL ZEN
          </button>
        </div>

        {/* 3 — Chess */}
        <div className="hud-card md:col-span-2 lg:col-span-1 p-5 sm:p-7 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between mb-4 sm:mb-5">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <Swords className="w-5 h-5" />
              </div>
              <span className="font-mono text-[11px] text-muted-foreground">chess.com/AzizXe</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-foreground uppercase tracking-tight mb-2">
              Rapid & Blitz Chess
            </h3>
            <p className="text-muted-foreground text-xs sm:text-sm font-mono leading-relaxed">
              Tactics, endgame calculation, and positional play. Send a correspondence or rapid challenge on Chess.com.
            </p>
          </div>
          <a
            href="https://www.chess.com/member/AzizXe"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => sound.playClick()}
            className="w-full flex items-center justify-center gap-2 bg-primary text-background font-mono font-bold py-3 sm:py-3.5 rounded-lg hover:bg-primary/90 active:scale-[0.98] transition-all text-xs sm:text-sm cursor-pointer"
          >
            <Swords className="w-4 h-4" /> CHALLENGE ON CHESS.COM
          </a>
        </div>

        {/* 4 — Local Vault installed games */}
        <div className="hud-card md:col-span-2 lg:col-span-3 p-5 sm:p-7 border border-primary/40 bg-gradient-to-br from-primary/[0.07] via-transparent to-transparent shadow-[0_0_34px_rgba(0,255,157,0.10)]">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/40 bg-primary/15 text-primary shadow-[0_0_18px_rgba(0,255,157,0.18)]">
                <HardDriveDownload className="w-5 h-5" />
              </span>
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-primary/80">
                  Local Vault // Installed
                </p>
                <h3 className="text-lg sm:text-xl font-black uppercase tracking-tight text-foreground">
                  Play Instantly · No Redirect
                </h3>
              </div>
            </div>
            <Link
              to="/arcade"
              onClick={() => sound.playClick()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-primary/35 bg-primary/10 px-3 py-2 font-mono text-[11px] font-bold text-primary hover:bg-primary/20 transition-colors"
            >
              <span>OPEN FULL VAULT</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          {isPhone && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-400/[0.06] px-4 py-3 font-mono text-[11px] leading-relaxed">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
              <p className="text-amber-100/85">
                <span className="font-bold uppercase tracking-wider text-amber-200">
                  {telemetry.isMobile ? "Phone detected." : "Phone mode active."}
                </span>{" "}
                Desktop-only local games are locked below — open this page on a computer to play them.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {LOCAL_GAMES.map((game) => {
              const blockedOnPhone = isPhone && !game.mobileReady;
              return (
              <article
                key={game.id}
                className={`group relative flex flex-col overflow-hidden rounded-xl border bg-black/55 transition-all ${
                  blockedOnPhone
                    ? "border-white/10 opacity-80"
                    : "border-primary/30 hover:border-primary/55 hover:shadow-[0_0_28px_rgba(0,255,157,0.14)]"
                }`}
              >
                <div className="relative aspect-video overflow-hidden border-b border-primary/20 bg-black">
                  <img
                    src={game.image}
                    alt={`${game.title} cover`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded border border-primary/40 bg-black/80 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-primary backdrop-blur-sm">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                    Installed
                  </span>
                  {blockedOnPhone && (
                    <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1.5 rounded border border-amber-400/45 bg-black/80 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-amber-200 backdrop-blur-sm">
                      <Monitor className="h-3 w-3" aria-hidden="true" />
                      Desktop only
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
                  <div className="space-y-2">
                    <p className="font-mono text-[10px] text-muted-foreground truncate">{game.studio}</p>
                    <h4 className="text-lg font-black uppercase tracking-tight text-foreground">
                      {game.title}
                    </h4>
                    <p className="font-mono text-xs leading-relaxed text-muted-foreground">
                      {game.description}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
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
                      <p className="text-center font-mono text-[10px] uppercase tracking-[0.16em] text-amber-200/70">
                        Desktop only · open on a computer to play
                      </p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playBoot();
                        setActiveLocalGame(game);
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-primary via-emerald-300 to-primary bg-[length:200%_100%] text-background font-mono font-black py-3 text-xs sm:text-sm shadow-[0_0_22px_rgba(0,255,157,0.25)] hover:bg-[position:100%_0] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>PLAY LOCAL</span>
                    </button>
                  )}
                </div>
              </article>
              );
            })}
          </div>
        </div>

        {/* 5 — Upcoming Standalone Game in Production */}
        <div className="hud-card md:col-span-2 lg:col-span-3 p-5 sm:p-8 border border-amber-500/30 font-mono">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Long-term solo build
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <Gamepad2 className="w-5 h-5 sm:w-6 sm:h-6 text-amber-300 shrink-0" />
                <h3 className="text-xl sm:text-2xl font-black text-foreground uppercase tracking-tight">
                  Standalone Game — Work in Progress
                </h3>
              </div>

              <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">
                There is a full game currently in production behind the scenes. Building it properly from scratch will take real time—it will drop when it's ready, if I'm still alive by then.
              </p>
            </div>

            <div className="shrink-0 bg-black/55 border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-2.5 text-xs md:min-w-[220px]">
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">Status</span>
                <span className="text-amber-300 font-bold">Active Dev</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">Scope</span>
                <span className="text-foreground font-semibold">Full Standalone</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">ETA</span>
                <span className="text-foreground font-semibold">Takes time (if alive)</span>
              </div>
              <Link
                to="/arcade"
                onClick={() => sound.playClick()}
                className="mt-1 w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-primary/35 bg-primary/10 px-3 py-2 font-mono text-[11px] font-bold text-primary hover:bg-primary/20 transition-colors"
              >
                <span>OPEN GAME VAULT</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  {activeLocalGame && (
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
    </>
  );
};

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Maximize2, Minimize2, X } from "lucide-react";
import { sound } from "@/lib/sound";

export interface LocalGameInfo {
  id: string;
  title: string;
  studio: string;
  description: string;
  localSrc: string;
  url?: string;
  image?: string;
}

interface LocalGameModalProps {
  game: LocalGameInfo;
  onClose: () => void;
}

/** Immersive in-page player for games installed in the local vault. */
export const LocalGameModal = ({ game, onClose }: LocalGameModalProps) => {
  const shellRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, [onClose]);

  const toggleFullscreen = useCallback(async () => {
    sound.playClick();
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await shellRef.current?.requestFullscreen();
      }
    } catch {
      // Fullscreen API can be unavailable (e.g. iOS Safari); the modal still fills the viewport.
    }
  }, []);

  return createPortal(
    <div
      ref={shellRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${game.title} local player`}
      className="fixed inset-0 z-[120] flex flex-col bg-[#02050c]/95 text-foreground backdrop-blur-md"
    >
      {/* Ambient vault glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgba(0,255,157,0.16),transparent_45%),radial-gradient(circle_at_85%_100%,rgba(0,224,255,0.12),transparent_45%)]"
      />

      <header className="relative z-20 flex items-center justify-between gap-3 border-b border-primary/25 bg-black/60 px-3 py-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary/80">
              Local Vault // Now Playing
            </p>
            <h2 className="truncate font-mono text-sm font-black uppercase tracking-tight text-foreground sm:text-base">
              {game.title}
            </h2>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {game.url && (
            <a
              href={game.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => sound.playClick()}
              className="hidden items-center gap-1.5 rounded-lg border border-primary/25 bg-black/60 px-3 py-1.5 font-mono text-[11px] font-bold text-primary transition-colors hover:bg-primary/15 sm:inline-flex"
            >
              <span>SOURCE</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit browser fullscreen" : "Enter browser fullscreen"}
            aria-label={isFullscreen ? "Exit browser fullscreen" : "Enter browser fullscreen"}
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary/25 bg-black/60 px-2.5 py-1.5 font-mono text-[11px] font-bold text-primary transition-colors hover:bg-primary/15 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? "WINDOWED" : "FULLSCREEN"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            title="Close player"
            aria-label="Close player"
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/35 bg-black/60 px-2.5 py-1.5 font-mono text-[11px] font-bold text-red-300 transition-colors hover:bg-red-500/15 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">EXIT</span>
          </button>
        </div>
      </header>

      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center p-2 sm:p-4">
        <div className="relative h-full w-full overflow-hidden rounded-xl border border-primary/35 bg-black shadow-[0_0_55px_rgba(0,255,157,0.16)]">
          <iframe
            key={game.id}
            src={game.localSrc}
            title={`${game.title} — local player`}
            onLoad={() => setLoading(false)}
            allow="autoplay; fullscreen; gamepad; clipboard-read; clipboard-write"
            allowFullScreen
            className="absolute inset-0 h-full w-full border-0 bg-black"
          />

          {loading && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-[#02050c] px-6 text-center font-mono">
              <div className="h-9 w-9 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">
                  Loading local cartridge
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {game.title} · installed in vault · no redirect
                </p>
              </div>
            </div>
          )}

          <div
            aria-hidden="true"
            className="scanlines pointer-events-none absolute inset-0 z-20 opacity-[0.12]"
          />
        </div>
      </div>

      <footer className="relative z-20 flex items-center justify-between gap-4 border-t border-primary/15 bg-black/50 px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        <span className="truncate">{game.description}</span>
        <span className="hidden shrink-0 text-primary/60 sm:inline">ESC — Exit Player</span>
      </footer>
    </div>,
    document.body
  );
};

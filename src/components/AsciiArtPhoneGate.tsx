import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpLeft } from "lucide-react";

const INTRO_DURATION = 2600;
const GLYPHS = "01#@$%&*+=<>/\\|ｱｲｳｴｵｶｷｸ";
const ease = (t: number) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);

/** Phone-only ASCII boot animation for the local ASCII Art Studio. */
const AsciiStudioIntro = ({ onDone }: { onDone: () => void }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onDone();
      return;
    }
    let w = 0, h = 0, frame = 0, start = 0;
    let points: { x: number; y: number; sx: number; sy: number; d: number }[] = [];
    let stars: { a: number; r: number; v: number }[] = [];

    const setup = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Draw the word off screen, then sample it into character positions.
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const o = off.getContext("2d")!;
      const size = Math.min(w / 3.9, h / 3);
      o.font = `900 ${size}px monospace`;
      o.textAlign = "center";
      o.textBaseline = "middle";
      o.fillText("ASCII", w / 2, h / 2, w * 0.86);
      const data = o.getImageData(0, 0, w, h).data;
      const step = Math.max(5, Math.round(size / 18));
      points = [];
      for (let y = 0; y < h; y += step)
        for (let x = 0; x < w; x += step)
          if (data[(y * w + x) * 4 + 3] > 128)
            points.push({
              x,
              y,
              sx: Math.random() * w,
              sy: Math.random() * h,
              d: (x / w) * 420 + Math.random() * 280,
            });
      stars = Array.from({ length: 140 }, () => ({
        a: Math.random() * Math.PI * 2,
        r: Math.random(),
        v: 0.15 + Math.random() * 0.45,
      }));
    };

    const glyph = (i: number) => GLYPHS[i % GLYPHS.length];

    const draw = (now: number) => {
      start ||= now;
      const t = now - start;
      if (t >= INTRO_DURATION) return onDone();

      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(3,6,14,0.35)";
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Warp tunnel
      const reach = Math.hypot(w, h) / 2;
      ctx.font = "12px monospace";
      ctx.fillStyle = "#00e0ff";
      stars.forEach((s, i) => {
        const r = (s.r + (t / 1000) * s.v) % 1;
        ctx.globalAlpha = r * 0.65;
        ctx.fillText(
          glyph(i),
          w / 2 + Math.cos(s.a) * r * r * reach,
          h / 2 + Math.sin(s.a) * r * r * reach
        );
      });

      // Word assembles and shimmers in ASCII cells
      const zoom = 1 + ease((t - 2200) / 400) * 1.4;
      ctx.font = `bold ${Math.max(8, Math.min(w / 78, 14))}px monospace`;
      points.forEach((p, i) => {
        const k = ease((t - 250 - p.d) / 1000);
        if (k === 0) return;
        const x = p.sx + (p.x - p.sx) * k;
        const y = p.sy + (p.y - p.sy) * k + Math.sin(t / 260 + p.x / 45) * 3 * k;
        const shine = Math.abs(p.x - (((t - 1200) / 1300) % 1.4) * w) < w * 0.05;
        ctx.globalAlpha = k;
        ctx.fillStyle = shine && t > 1200 ? "#ffffff" : "#00ff9e";
        ctx.fillText(
          glyph(i + Math.floor(t / (k < 1 ? 60 : 400))),
          w / 2 + (x - w / 2) * zoom,
          h / 2 + (y - h / 2) * zoom
        );
      });

      // Loading bar and prompt
      ctx.globalAlpha = ease((t - 350) / 400);
      ctx.fillStyle = "#00ff9e";
      ctx.font = "bold 14px monospace";
      const load = ease((t - 500) / 1600);
      const cells = Math.round(load * 24);
      ctx.fillText(`[${"█".repeat(cells)}${"░".repeat(24 - cells)}]`, w / 2, h * 0.76);
      if (load < 1) ctx.fillText("LOADING ASCII ART STUDIO", w / 2, h * 0.76 + 28);
      else if (Math.floor(t / 220) % 2) ctx.fillText("STUDIO READY", w / 2, h * 0.76 + 28);

      frame = requestAnimationFrame(draw);
    };

    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onDone();
    setup();
    frame = requestAnimationFrame(draw);
    window.addEventListener("resize", setup);
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", setup);
      window.removeEventListener("keydown", onKey);
    };
  }, [onDone]);

  return (
    <div
      className="fixed inset-0 z-[200] bg-[#03060e]"
      role="status"
      aria-label="Loading ASCII Art Studio"
    >
      <canvas ref={ref} aria-hidden="true" className="h-full w-full" />
      <button
        type="button"
        autoFocus
        onClick={onDone}
        className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 rounded-full border border-primary/40 bg-black/50 px-5 py-2 font-mono text-xs font-bold text-primary hover:bg-primary/15"
      >
        Skip
      </button>
    </div>
  );
};

const ROTATE_STYLES = `
  @keyframes ascii-phone-rotate {
    0%, 12% { transform: rotate(0deg); }
    46%, 64% { transform: rotate(90deg); }
    100% { transform: rotate(0deg); }
  }
  .ascii-phone-mock { animation: ascii-phone-rotate 2.8s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) {
    .ascii-phone-mock { animation: none; transform: rotate(90deg); }
  }
`;

const RotatePhonePrompt = () => (
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="ascii-rotate-title"
    className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-6 overflow-hidden bg-background px-6 text-center font-mono"
  >
    <style>{ROTATE_STYLES}</style>
    <div
      className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,255,157,0.13),transparent_65%)]"
      aria-hidden="true"
    />
    <div className="scanlines pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />

    <Link
      to="/portfolio"
      state={{ skipIntro: true }}
      className="absolute left-4 top-[max(1rem,env(safe-area-inset-top))] inline-flex items-center gap-1.5 rounded-lg border border-primary/25 bg-black/50 px-2.5 py-1.5 text-[11px] font-bold text-primary transition-colors hover:bg-primary/15"
      aria-label="Return to portfolio"
    >
      <ArrowUpLeft aria-hidden="true" size={14} />
      <span>PORTFOLIO</span>
    </Link>

    <div className="relative flex h-40 w-40 items-center justify-center" aria-hidden="true">
      <div className="absolute h-32 w-32 rounded-full border border-primary/20 shadow-[0_0_44px_rgba(0,255,157,0.12)]" />
      <div className="ascii-phone-mock relative flex h-[104px] w-[60px] items-center justify-center rounded-[14px] border-2 border-primary/80 bg-primary/[0.06] shadow-[0_0_24px_rgba(0,255,157,0.25)]">
        <span className="absolute left-1/2 top-2 h-1 w-5 -translate-x-1/2 rounded-full bg-primary/60" />
        <span className="absolute bottom-2 left-1/2 h-1 w-7 -translate-x-1/2 rounded-full bg-primary/60" />
        <span className="text-[10px] font-black tracking-[0.14em] text-primary/85">A</span>
      </div>
    </div>

    <div className="relative space-y-2.5">
      <p className="text-[10px] font-bold uppercase tracking-[0.32em] text-primary/75">Orientation lock</p>
      <h1
        id="ascii-rotate-title"
        className="text-2xl font-black uppercase tracking-tight text-foreground sm:text-3xl"
      >
        Rotate your phone
      </h1>
      <p className="mx-auto max-w-sm text-xs leading-relaxed text-muted-foreground">
        Turn your device horizontally to use the ASCII Art Studio in landscape mode. The studio unlocks
        automatically.
      </p>
    </div>

    <p className="relative rounded-full border border-primary/30 bg-primary/[0.07] px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-primary/85">
      Horizontal · Landscape mode
    </p>
  </div>
);

interface AsciiArtPhoneGateProps {
  isPortrait: boolean;
}

/**
 * Phone gate for the ASCII Art Studio: plays the ASCII boot intro, then
 * requires landscape orientation and shows a rotate-phone prompt in portrait.
 */
export const AsciiArtPhoneGate = ({ isPortrait }: AsciiArtPhoneGateProps) => {
  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);

  if (!introDone) return <AsciiStudioIntro onDone={finishIntro} />;
  if (!isPortrait) return null;
  return <RotatePhonePrompt />;
};

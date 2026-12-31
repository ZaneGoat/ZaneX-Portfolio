import { useEffect, useRef } from "react";

const DURATION = 7500;
const GLYPHS = "01#@$%&*+=<>/\\|ｱｲｳｴｵｶｷｸ";
const ease = (t: number) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);

/** ASCII arcade intro: warp tunnel, "ARCADE" assembling, loading bar, zoom-out. */
export const ArcadeIntro = ({ onDone }: { onDone: () => void }) => {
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
      const size = Math.min(w / 4.6, h / 3);
      o.font = `900 ${size}px monospace`;
      o.textAlign = "center";
      o.textBaseline = "middle";
      o.fillText("ARCADE", w / 2, h / 2, w * 0.9);
      const data = o.getImageData(0, 0, w, h).data;
      const step = Math.max(6, Math.round(size / 18));
      points = [];
      for (let y = 0; y < h; y += step)
        for (let x = 0; x < w; x += step)
          if (data[(y * w + x) * 4 + 3] > 128)
            points.push({ x, y, sx: Math.random() * w, sy: Math.random() * h, d: (x / w) * 900 + Math.random() * 500 });
      stars = Array.from({ length: 180 }, () => ({
        a: Math.random() * Math.PI * 2, r: Math.random(), v: 0.15 + Math.random() * 0.45,
      }));
    };

    const glyph = (i: number) => GLYPHS[i % GLYPHS.length];

    const draw = (now: number) => {
      start ||= now;
      const t = now - start;
      if (t >= DURATION) return onDone();
      const out = ease((t - 6500) / 1000);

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
        ctx.globalAlpha = r * 0.7 * (1 - out);
        ctx.fillText(glyph(i), w / 2 + Math.cos(s.a) * r * r * reach, h / 2 + Math.sin(s.a) * r * r * reach);
      });

      // Word assembles, shimmers, then zooms past the viewer
      const zoom = 1 + out * 5;
      ctx.font = `bold ${Math.max(8, Math.min(w / 110, 13))}px monospace`;
      points.forEach((p, i) => {
        const k = ease((t - 900 - p.d) / 1600);
        if (k === 0) return;
        const x = p.sx + (p.x - p.sx) * k;
        const y = p.sy + (p.y - p.sy) * k + Math.sin(t / 260 + p.x / 45) * 3 * k;
        const shine = Math.abs(p.x - (((t - 3600) / 1800) % 1.4) * w) < w * 0.04;
        ctx.globalAlpha = k * (1 - out);
        ctx.fillStyle = shine && t > 3600 ? "#ffffff" : "#00ff9e";
        ctx.fillText(glyph(i + Math.floor(t / (k < 1 ? 60 : 400))), w / 2 + (x - w / 2) * zoom, h / 2 + (y - h / 2) * zoom);
      });

      // Loading bar and prompt
      ctx.globalAlpha = ease((t - 2800) / 600) * (1 - out);
      ctx.fillStyle = "#00ff9e";
      ctx.font = "bold 14px monospace";
      const load = ease((t - 2900) / 3000);
      const cells = Math.round(load * 24);
      ctx.fillText(`[${"█".repeat(cells)}${"░".repeat(24 - cells)}]`, w / 2, h * 0.76);
      if (load < 1) ctx.fillText("LOADING GAME VAULT", w / 2, h * 0.76 + 28);
      else if (Math.floor(t / 250) % 2) ctx.fillText("PLAYER 1 READY", w / 2, h * 0.76 + 28);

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
    <div className="fixed inset-0 z-[100] bg-[#03060e]">
      <canvas ref={ref} aria-hidden="true" className="h-full w-full" />
      <button
        type="button"
        autoFocus
        onClick={onDone}
        className="absolute bottom-6 right-6 rounded-full border border-primary/40 px-5 py-2 font-mono text-xs font-bold text-primary hover:bg-primary/15"
      >
        Skip
      </button>
    </div>
  );
};

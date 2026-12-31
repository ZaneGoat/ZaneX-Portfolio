import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

const DURATION = 9000;
const RAMP = " .:-=+*#%@";
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };

type Ctx = CanvasRenderingContext2D;

const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, rot = 0) => {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fill();
};

const shape = (c: Ctx, pts: number[], fill: string) => {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fill();
};

const heart = (c: Ctx, x: number, y: number, s: number, fill: string) => {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(x, y + s);
  c.bezierCurveTo(x - s * 1.7, y - s * 0.1, x - s * 0.8, y - s * 1.3, x, y - s * 0.45);
  c.bezierCurveTo(x + s * 0.8, y - s * 1.3, x + s * 1.7, y - s * 0.1, x, y + s);
  c.fill();
};

/** Original night owl, drawn in a 200 x 240 space centred on (0, 0). */
const drawOwl = (c: Ctx, open: number, lookX: number) => {
  const silhouette = (grow: number, fill: string) => {
    oval(c, 0, 20, 68 + grow, 86 + grow, fill);
    oval(c, 0, -40, 72 + grow, 58 + grow, fill);
    shape(c, [-68 - grow, -58, -66 - grow, -118 - grow, -18, -90 - grow], fill);
    shape(c, [68 + grow, -58, 66 + grow, -118 - grow, 18, -90 - grow], fill);
  };
  silhouette(9, "#f4dfe0"); // pale sticker edge
  silhouette(2, "#1b0408");
  silhouette(-3, "#b0142f");

  // Wings and chest feathers
  oval(c, -50, 36, 20, 60, "#6e0b1d", 0.2);
  oval(c, 50, 36, 20, 60, "#6e0b1d", -0.2);
  c.strokeStyle = "#e0425c";
  c.lineWidth = 4;
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i < 5 - (row % 2); i++) {
      const x = -30 + i * 15 + (row % 2) * 7.5;
      c.beginPath();
      c.arc(x, 24 + row * 14, 7, 0.2, Math.PI - 0.2);
      c.stroke();
    }
  }

  // Face discs, eyes and beak
  for (const side of [-1, 1]) {
    const x = side * 33;
    oval(c, x, -42, 34, 34, "#f08a98");
    oval(c, x, -42, 27, 27, "#1b0408");
    const h = Math.max(1.5, 24 * open);
    oval(c, x, -42, 24, h, "#ff1f45");
    oval(c, x + lookX, -42, 10, Math.min(h, 10), "#120204");
    if (open > 0.5) oval(c, x + lookX - 6, -49, 4, 4, "#ffffff");
  }
  shape(c, [-11, -22, 11, -22, 0, 4], "#f4dfe0");
  for (const x of [-26, 26]) oval(c, x, 106, 15, 7, "#f08a98");
};

const Overlay = ({ onDone }: { onDone: () => void }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const off = document.createElement("canvas");
    const o = off.getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx || !o) return onDone();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, cw = 7, ch = 11, cols = 0, rows = 0, frame = 0, start = 0, look = 0, target = 0;

    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      cw = w < 640 ? 4 : 7;
      ch = w < 640 ? 7 : 11;
      cols = off.width = Math.ceil(w / cw);
      rows = off.height = Math.ceil(h / ch);
    };

    const draw = (now: number) => {
      start ||= now;
      const t = calm ? 1500 : now - start;
      if (!calm && t >= DURATION) return onDone();

      const blink = (at: number) => clamp(Math.abs(t - at) / 160);
      const open = Math.min(blink(2000), blink(3300));
      const dive = ease((t - 4200) / 2400);
      const toHeart = ease((t - 5000) / 1200);
      look += (target - look) * 0.1;

      o.setTransform(1, 0, 0, 1, 0, 0);
      o.clearRect(0, 0, cols, rows);
      // Work in screen pixels, scaled down to one pixel per character
      o.scale(1 / cw, 1 / ch);
      o.translate(w / 2, h / 2);

      if (toHeart < 1) {
        const s = Math.min(w / 190, h / 270) * (1 + Math.pow(dive, 3) * 14);
        o.save();
        o.globalAlpha = 1 - toHeart;
        o.scale(s, s);
        o.translate(33 * dive, 42 * dive); // dive into the left eye
        drawOwl(o, open, look);
        o.restore();
      }
      if (toHeart > 0) {
        const beat = 1 + 0.07 * Math.pow(Math.sin(t / 170), 4);
        const s = Math.min(w, h) * 0.27 * toHeart * beat;
        o.globalAlpha = toHeart;
        heart(o, 0, 0, s * 1.12, "#5c0816");
        heart(o, 0, 0, s, "#ff1f45");
        heart(o, -s * 0.35, -s * 0.25, s * 0.25, "#ffb3c1");
      }

      const data = o.getImageData(0, 0, cols, rows).data;
      const fade = calm ? 1 : ease(t / 1000) * (1 - ease((t - 8000) / 1000));
      ctx.fillStyle = "#050507";
      ctx.fillRect(0, 0, w, h);
      ctx.font = `bold ${ch}px monospace`;
      ctx.textBaseline = "top";
      ctx.globalAlpha = fade;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = (r * cols + c) * 4;
          if (data[i + 3] < 30) continue;
          const lum = (data[i] * 0.5 + data[i + 1] * 0.3 + data[i + 2] * 0.2) / 255;
          ctx.fillStyle = `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`;
          ctx.fillText(RAMP[Math.max(2, Math.round(lum * (RAMP.length - 1)))], c * cw, r * ch);
        }
      }
      ctx.globalAlpha = 1;
      if (!calm) frame = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => { target = (e.clientX / w - 0.5) * 18; };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onDone();
    const onResize = () => { resize(); if (calm) frame = requestAnimationFrame(draw); };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    resize();
    frame = requestAnimationFrame(draw);
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = overflow;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointermove", onMove);
    };
  }, [onDone]);

  return (
    <div className="fixed inset-0 z-[99999] bg-[#050507]" onClick={(e) => e.stopPropagation()}>
      <canvas ref={ref} aria-label="ASCII night owl animation" className="block h-full w-full" />
      <button
        type="button"
        onClick={onDone}
        className="absolute bottom-6 right-6 rounded-full border border-white/30 bg-black/60 px-5 py-2 font-mono text-xs font-bold text-white hover:bg-white/15"
      >
        Skip
      </button>
    </div>
  );
};

// Portalled to the body so the header cannot clip or offset it
export const OwlAsciiOverlay = ({ onDone }: { onDone: () => void }) =>
  createPortal(<Overlay onDone={onDone} />, document.body);

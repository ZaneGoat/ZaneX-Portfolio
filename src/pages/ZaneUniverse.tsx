import { useEffect, useRef, useState } from "react";
import "./ZaneUniverse.css";

type Props = { entering: boolean; onCancel: () => void };
type Star = { x: number; y: number; z: number; tint: number };

const ZaneUniverse = ({ entering, onCancel }: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const enteringRef = useRef(entering);
  const [atStart, setAtStart] = useState(true);
  enteringRef.current = entering;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const css = getComputedStyle(canvas);
    const token = (name: string, fallback: string) =>
      `hsl(${css.getPropertyValue(name).trim() || fallback})`;
    const colors = ["#dcfff6", token("--primary", "160 90% 55%"), token("--secondary", "190 90% 60%")];

    const count = window.innerWidth < 600 ? 220 : 480;
    const stars: Star[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * 2 - 1,
      y: Math.random() * 2 - 1,
      z: Math.random() * 0.95 + 0.05,
      tint: i % 7 === 0 ? 1 : i % 11 === 0 ? 2 : 0,
    }));

    let w = 0, h = 0, frame = 0, speed = 0, lastY = window.scrollY, lastTime = performance.now();
    const pointer = { x: 0, y: 0 }, eased = { x: 0, y: 0 };

    const draw = (now: number) => {
      const dt = Math.min(2.5, (now - lastTime) / 16.67);
      lastTime = now;
      const delta = window.scrollY - lastY;
      lastY = window.scrollY;
      const travel = document.documentElement.scrollHeight - window.innerHeight;
      const progress = travel > 0 ? Math.min(1, Math.max(0, window.scrollY / travel)) : 0;

      // Scrolling drives the warp; entering the universe maxes it out.
      const target = enteringRef.current ? 0.045 : 0.0009 + progress * 0.002 + delta * 0.00035;
      speed += (target - speed) * 0.08 * dt;
      eased.x += (pointer.x - eased.x) * 0.05;
      eased.y += (pointer.y - eased.y) * 0.05;

      ctx.clearRect(0, 0, w, h);
      const cx = w / 2 + eased.x * 40, cy = h / 2 + eased.y * 40;
      const scale = Math.max(w, h) * 0.34;
      ctx.lineCap = "round";

      for (const s of stars) {
        s.z -= speed * dt;
        if (s.z <= 0.05 || s.z > 1) {
          s.z = s.z <= 0.05 ? 1 : 0.06;
          s.x = Math.random() * 2 - 1;
          s.y = Math.random() * 2 - 1;
        }
        const tail = Math.min(1, Math.max(0.05, s.z + speed * 7));
        const x = cx + (s.x / s.z) * scale, y = cy + (s.y / s.z) * scale;
        ctx.strokeStyle = colors[s.tint];
        ctx.globalAlpha = Math.min(1, (1 - s.z) * 1.3);
        ctx.lineWidth = (1 - s.z) * 2.2 + 0.3;
        ctx.beginPath();
        ctx.moveTo(cx + (s.x / tail) * scale, cy + (s.y / tail) * scale);
        ctx.lineTo(x + 0.1, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (!reduced) frame = requestAnimationFrame(draw);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduced) draw(performance.now());
    };
    const move = (e: PointerEvent) => {
      pointer.x = e.clientX / window.innerWidth - 0.5;
      pointer.y = e.clientY / window.innerHeight - 0.5;
    };
    const scroll = () => setAtStart(window.scrollY < 40);

    resize();
    if (!reduced) frame = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", scroll);
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className={`zane-stars${entering ? " is-warping" : ""}`} aria-hidden="true" />
      {atStart && !entering && (
        <div className="zane-swipe" aria-hidden="true">
          <i />
          <span className="zane-swipe-touch">Swipe up</span>
          <span className="zane-swipe-mouse">Scroll down</span>
        </div>
      )}
      {entering && (
        <div className="zane-arrival">
          <p role="status">Welcome to the<strong>Zane Universe</strong></p>
          <button type="button" onClick={onCancel}>Stay here</button>
        </div>
      )}
    </>
  );
};

export default ZaneUniverse;

import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "./Gateway.css"; // keeps the portfolio's return button styled
import "./GatewayFilm.css";

// Optional: put a video in /public and set e.g. "/intro.mp4" to scrub it instead.
const VIDEO_SRC = "";

const shots = [
  { title: "Aziz Maaizate", text: "Breaking things. Fixing them.", from: 0, to: 0.3 },
  { title: "Code becomes a world.", text: "Software, Linux systems and security tools.", from: 0.34, to: 0.64 },
  { title: "Zane Universe", text: "Keep going to step inside.", from: 0.68, to: 0.92 },
];
const words = ["const", "sudo", "</>", "git push", "nmap", "{ }", "=>", "chmod", "React", "0x5A"];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ramp = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Fixed pseudo-random numbers, so every scroll position always shows the same frame.
const rand = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

const Gateway = () => {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const shotRefs = useRef<(HTMLDivElement | null)[]>([]);

  const enter = () => {
    window.scrollTo(0, 0);
    navigate("/portfolio");
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d") ?? null;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const primary = getComputedStyle(canvas ?? document.documentElement).getPropertyValue("--primary").trim() || "160 90% 55%";
    const mint = `hsl(${primary})`;
    const total = window.innerWidth < 600 ? 320 : 640;
    let w = 0, h = 0, p = 0, frame = 0, done = false;

    const resize = () => {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, w, h);
      const form = ramp(0.2, 0.48, p); // code gathers into a planet
      const dive = ramp(0.62, 1, p); // camera flies through it
      const size = Math.min(w, h) * 0.34;
      const spin = p * 7;
      ctx.textAlign = "center";

      for (let i = 0; i < total; i++) {
        // Position 1: a cloud of code rushing at the camera.
        const z = ((rand(i + 3) - p * 2.2) % 1 + 1) % 1 * 0.92 + 0.08;
        const ax = ((rand(i + 1) - 0.5) * w * 0.55) / z;
        const ay = ((rand(i + 2) - 0.5) * h * 0.55) / z;
        // Position 2: a turning sphere.
        const lat = Math.acos(1 - (2 * (i + 0.5)) / total);
        const lon = i * 2.39996 + spin;
        const depth = Math.sin(lat) * Math.sin(lon);
        const bx = Math.sin(lat) * Math.cos(lon) * size;
        const by = Math.cos(lat) * size;
        // Position 3: the sphere opens into a tunnel.
        const burst = 1 + dive * dive * (3 + rand(i + 4) * 14);
        const x = w / 2 + mix(ax, bx, form) * burst;
        const y = h / 2 + mix(ay, by, form) * burst;
        const alpha = mix(1 - z, 0.35 + (depth + 1) * 0.32, form);

        ctx.globalAlpha = clamp(alpha);
        ctx.fillStyle = ctx.strokeStyle = i % 5 === 0 ? "#dcfff6" : mint;
        if (dive > 0.02) {
          ctx.lineWidth = 1 + dive * 2;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(mix(x, w / 2, dive * 0.3), mix(y, h / 2, dive * 0.3));
          ctx.stroke();
        } else if (i % 6 === 0 && form < 0.9) {
          ctx.font = `${mix(7 / z, 9, form)}px "IBM Plex Mono", monospace`;
          ctx.fillText(words[i % words.length], x, y);
        } else {
          const r = mix(1.6 * (1 - z) + 0.4, 1.3 + depth * 0.7, form);
          ctx.fillRect(x, y, r * 1.6, r * 1.6);
        }
      }

      // Orbit rings around the planet.
      ctx.globalAlpha = form * (1 - dive) * 0.7;
      ctx.strokeStyle = mint;
      ctx.lineWidth = 1;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.ellipse(w / 2, h / 2, size * (1.3 + k * 0.22), size * (0.28 + k * 0.07), -0.35 + k * 0.25 + p, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const tick = () => {
      const travel = document.documentElement.scrollHeight - window.innerHeight;
      const target = travel > 0 ? clamp(window.scrollY / travel) : 0;
      p += (target - p) * (reduced ? 1 : 0.09); // easing makes scrubbing feel like film
      if (Math.abs(target - p) < 0.0005) p = target;

      const video = videoRef.current;
      if (video) {
        if (video.duration && !video.seeking) video.currentTime = p * (video.duration - 0.05);
      } else draw();

      shots.forEach((shot, i) => {
        const el = shotRefs.current[i];
        if (!el) return;
        const fadeIn = shot.from === 0 ? 1 : ramp(shot.from, shot.from + 0.06, p);
        const show = fadeIn * (1 - ramp(shot.to - 0.06, shot.to, p));
        el.style.opacity = `${show}`;
        el.style.transform = `translateY(${(1 - show) * 24}px)`;
      });
      if (flashRef.current) flashRef.current.style.opacity = `${ramp(0.92, 0.995, p)}`;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;

      if (p >= 0.995 && !done) {
        done = true;
        enter();
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener("resize", resize);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
    // Runs once per visit to the gateway.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="film">
      <div className="film-stage">
        {VIDEO_SRC ? (
          <video ref={videoRef} className="film-screen" src={VIDEO_SRC} muted playsInline preload="auto" />
        ) : (
          <canvas ref={canvasRef} className="film-screen" aria-hidden="true" />
        )}
        {shots.map((shot, i) => (
          <div key={shot.title} className="film-shot" ref={(el) => { shotRefs.current[i] = el; }}>
            {i === 0 ? <h1>{shot.title}</h1> : <h2>{shot.title}</h2>}
            <p>{shot.text}</p>
          </div>
        ))}
        <div ref={flashRef} className="film-flash" />
        <button type="button" className="film-skip" onClick={enter}>Skip to portfolio</button>
        <div ref={barRef} className="film-bar" />
      </div>
    </main>
  );
};

export default Gateway;

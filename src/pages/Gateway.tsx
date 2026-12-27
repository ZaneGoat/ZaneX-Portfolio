import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "./Gateway.css"; // keeps the portfolio's return button styled
import "./GatewayFilm.css";

// Optional: put a video in /public and set e.g. "/intro.mp4" to scrub it instead.
const VIDEO_SRC = "";

const shots = [
  { title: "Greetings  !!!", text: "Have Fun Exploring <3.", from: 0, to: 0.3 },
  { title: "Code becomes a world . as Much as the opposite", text: "Grass, Fire , Water, ROCK", from: 0.34, to: 0.64 },
  { title: "Zane Universe", text: "Swipe up or tap to step inside.", from: 0.68, to: 0.92 },
];
const words = ["const", "sudo", "</>", "git push", "nmap", "{ }", "=>", "chmod", "React", "0x5A", "Zane", "Aziz", "Billy", "<3", "0_0", ">\\_<"];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ramp = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Fixed pseudo-random numbers keep the scene deterministic while scrolling.
const rand = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

type Particle = {
  cloudZ: number;
  cloudX: number;
  cloudY: number;
  latitude: number;
  longitude: number;
  burst: number;
  word: string;
  isText: boolean;
  isBright: boolean;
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
    const ctx = canvas?.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const primary = canvas
      ? getComputedStyle(canvas).getPropertyValue("--primary").trim() || "160 90% 55%"
      : "160 90% 55%";
    const mint = `hsl(${primary})`;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const total = window.innerWidth < 600 ? 200 : touch ? 300 : 480;
    let drag = 0, velocity = 0, lastX: number | null = null, startX = 0, startY = 0, beat = 0, last = 0;
    const particles: Particle[] = canvas && ctx
      ? Array.from({ length: total }, (_, i) => {
          const latitude = Math.acos(1 - (2 * (i + 0.5)) / total);
          return {
            cloudZ: rand(i + 3),
            cloudX: (rand(i + 1) - 0.5) * 0.55,
            cloudY: (rand(i + 2) - 0.5) * 0.55,
            latitude,
            longitude: i * 2.39996,
            burst: 3 + rand(i + 4) * 14,
            word: words[i % words.length],
            isText: i % 6 === 0,
            isBright: i % 5 === 0,
          };
        })
      : [];
    let w = 0, h = 0, p = 0, frame = 0, done = false;

    const resize = () => {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, touch ? 1.5 : 2);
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
      const spin = p * 7 + drag;
      ctx.textAlign = "center";

      for (let i = 0; i < particles.length; i++) {
        const particle = particles[i];
        // Position 1: a cloud of code rushing at the camera.
        const z = ((particle.cloudZ - p * 2.2) % 1 + 1) % 1 * 0.92 + 0.08;
        const ax = (particle.cloudX * w) / z;
        const ay = (particle.cloudY * h) / z;
        // Position 2: a turning sphere.
        const lon = particle.longitude + spin;
        const sinLatitude = Math.sin(particle.latitude);
        const depth = sinLatitude * Math.sin(lon);
        const bx = sinLatitude * Math.cos(lon) * size;
        const by = Math.cos(particle.latitude) * size;
        // Position 3: the sphere opens into a tunnel.
        const burst = 1 + dive * dive * particle.burst;
        const x = w / 2 + mix(ax, bx, form) * burst;
        const y = h / 2 + mix(ay, by, form) * burst;
        const alpha = mix(1 - z, 0.35 + (depth + 1) * 0.32, form);

        ctx.globalAlpha = clamp(alpha);
        ctx.fillStyle = ctx.strokeStyle = particle.isBright ? "#dcfff6" : mint;
        if (dive > 0.02) {
          ctx.lineWidth = 1 + dive * 2;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(mix(x, w / 2, dive * 0.3), mix(y, h / 2, dive * 0.3));
          ctx.stroke();
        } else if (particle.isText && form < 0.9) {
          ctx.font = `${Math.round(Math.min(32, mix(7 / z, 9, form)) / 2) * 2}px "IBM Plex Mono", monospace`;
          ctx.fillText(particle.word, x, y);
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

    const tick = (now: number) => {
      frame = 0;
      const step = last ? Math.min(3, (now - last) / 16.7) : 1;
      last = now;
      drag += velocity * step;
      velocity *= Math.pow(0.93, step);
      if (Math.abs(velocity) < 0.001) velocity = 0;
      const travel = document.documentElement.scrollHeight - window.innerHeight;
      const target = travel > 0 ? clamp(window.scrollY / travel) : 0;
      p += (target - p) * (reduced ? 1 : 1 - Math.pow(touch ? 0.84 : 0.91, step)); // easing makes scrubbing feel like film
      if (Math.abs(target - p) < 0.0005) p = target;

      const video = videoRef.current;
      if (video) {
        const time = p * Math.max(0, video.duration - 0.05);
        if (Number.isFinite(video.duration) && !video.seeking && Math.abs(video.currentTime - time) >= 1 / 30) {
          video.currentTime = time;
        }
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

      const nextBeat = p < 0.32 ? 0 : p < 0.66 ? 1 : 2;
      if (nextBeat !== beat) {
        beat = nextBeat;
        if (touch && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(12);
      }

      if (p >= 0.995 && !done) {
        done = true;
        enter();
        return;
      }
      if (Math.abs(target - p) >= 0.0005 || velocity) frame = requestAnimationFrame(tick);
      else last = 0;
    };

    const scheduleTick = () => {
      if (frame === 0) frame = requestAnimationFrame(tick);
    };
    const handleResize = () => {
      resize();
      scheduleTick();
    };
    const handleScroll = () => scheduleTick();

    // Own eased tween: native smooth scroll varies a lot between phones.
    let tween = 0;
    const stopTween = () => cancelAnimationFrame(tween);
    const glide = (to: number) => {
      stopTween();
      if (reduced) return window.scrollTo(0, to);
      const from = window.scrollY, t0 = performance.now();
      const run = (t: number) => {
        const k = clamp((t - t0) / 1100);
        window.scrollTo(0, mix(from, to, k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2));
        if (k < 1 && !done) tween = requestAnimationFrame(run);
      };
      tween = requestAnimationFrame(run);
    };
    window.addEventListener("wheel", stopTween, { passive: true });

    // Drag sideways to spin the planet; tap to fly to the next chapter.
    const down = (e: PointerEvent) => {
      stopTween();
      lastX = startX = e.clientX;
      startY = e.clientY;
      velocity = 0;
    };
    const move = (e: PointerEvent) => {
      if (lastX === null || reduced) return;
      velocity = (e.clientX - lastX) * 0.006;
      lastX = e.clientX;
      scheduleTick();
    };
    const up = (e: PointerEvent) => {
      lastX = null;
      if (e.type !== "pointerup" || Math.hypot(e.clientX - startX, e.clientY - startY) > 8) return;
      const travel = document.documentElement.scrollHeight - window.innerHeight;
      const now = window.scrollY / travel;
      const stop = [0.49, 0.8, 1].find((s) => s > now + 0.02) ?? 1;
      glide(stop * travel);
    };
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);

    resize();
    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    scheduleTick();
    return () => {
      cancelAnimationFrame(frame);
      stopTween();
      window.removeEventListener("wheel", stopTween);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll);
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
        <p className="film-hint">Swipe up or tap. Drag sideways to spin.</p>
        <div ref={flashRef} className="film-flash" />
        <div ref={barRef} className="film-bar" />
      </div>
    </main>
  );
};

export default Gateway;

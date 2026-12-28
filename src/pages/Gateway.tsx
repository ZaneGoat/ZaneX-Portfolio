import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "./Gateway.css"; // keeps the portfolio's return button styled
import "./GatewayFilm.css";

// Optional: put a video in /public and set e.g. "/intro.mp4" to scrub it instead.
const VIDEO_SRC = "";

const shots = [
  {
    index: "01",
    label: "SIGNAL",
    title: "Aziz Maaizate",
    text: "Breaking things. Fixing them.",
    from: 0,
    to: 0.3,
  },
  {
    index: "02",
    label: "ARCHITECTURE",
    title: "Code becomes a world.",
    text: "Software, Linux systems and security tools.",
    from: 0.34,
    to: 0.64,
  },
  {
    index: "03",
    label: "ENTRY",
    title: "Zane Universe",
    text: "Keep going to step inside.",
    from: 0.68,
    to: 0.92,
  },
];

const words = [
  "const",
  "sudo",
  "</>",
  "git push",
  "nmap",
  "{ }",
  "=>",
  "chmod",
  "React",
  "0x5A",
  "Zane",
  "Aziz",
  "Billy",
  "<3",
  "0_0",
  ">\\_<",
];

// Crisp monochrome palette for cinematic depth on pure black.
const MONO_BRIGHT = "#ffffff";
const MONO_LIGHT = "#dcdcdc";
const MONO_MID = "#8e8e8e";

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
  tone: 0 | 1 | 2;
};

const getPhaseLabel = (p: number) => {
  if (p < 0.32) return "01 // SIGNAL";
  if (p < 0.66) return "02 // WORLD";
  if (p < 0.93) return "03 // APERTURE";
  return "04 // ENTER";
};

const Gateway = () => {
  const navigate = useNavigate();
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<HTMLSpanElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);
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
    const total = window.innerWidth < 600 ? 260 : 540;
    const particles: Particle[] =
      canvas && ctx
        ? Array.from({ length: total }, (_, i) => {
            const latitude = Math.acos(1 - (2 * (i + 0.5)) / total);
            const tone: 0 | 1 | 2 = i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
            return {
              cloudZ: rand(i + 3),
              cloudX: (rand(i + 1) - 0.5) * 0.56,
              cloudY: (rand(i + 2) - 0.5) * 0.56,
              latitude,
              longitude: i * 2.39996,
              burst: 3.2 + rand(i + 4) * 15,
              word: words[i % words.length],
              isText: i % 6 === 0,
              tone,
            };
          })
        : [];

    let w = 0;
    let h = 0;
    let p = 0;
    let frame = 0;
    let done = false;
    let lastPhase = "";
    let lastPercent = "";

    // Interactive 3D camera state (horizontal swipe/drag, pointer parallax, arrow keys)
    let yaw = 0;
    let yawVelocity = 0;
    let targetPitch = 0;
    let pitch = 0;
    let targetPanX = 0;
    let panX = 0;
    let dragging = false;
    let dragPointerId: number | null = null;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let dragLockedHorizontal = false;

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
      const cx = w / 2;
      const cy = h / 2;
      ctx.clearRect(0, 0, w, h);

      const form = ramp(0.18, 0.48, p); // code gathers into a monochrome planet
      const dive = ramp(0.62, 1, p); // camera flies through the singularity
      const size = Math.min(w, h) * 0.31;
      const spin = p * 7.2 + yaw;
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const vanishX = cx + panX * w * 0.12;
      const vanishY = cy + pitch * h * 0.12;

      // Subtle atmospheric halo behind the forming sphere.
      const haloAlpha = form * (1 - dive * 0.85) * 0.22;
      if (haloAlpha > 0.005) {
        const halo = ctx.createRadialGradient(cx, cy, size * 0.2, cx, cy, size * 1.9);
        halo.addColorStop(0, `rgba(255, 255, 255, ${haloAlpha})`);
        halo.addColorStop(0.55, `rgba(255, 255, 255, ${haloAlpha * 0.28})`);
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, size * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Delicate concentric graticule / observatory ring that breathes with scroll & swipe.
      const ringFade = clamp((1 - dive) * (0.28 + form * 0.5));
      if (ringFade > 0.01) {
        const outerR = size * mix(1.45, 1.18, form);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
        ctx.lineWidth = 1;
        ctx.globalAlpha = ringFade;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
        ctx.stroke();

        // Crosshair tick marks on the observatory ring.
        const ticks = 24;
        for (let t = 0; t < ticks; t++) {
          const angle = (t / ticks) * Math.PI * 2 + p * 0.9 + yaw * 0.25;
          const isMajor = t % 6 === 0;
          const len = isMajor ? 10 : 4;
          const r1 = outerR - len * 0.5;
          const r2 = outerR + len * 0.5;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
          ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2);
          ctx.stroke();
        }
      }

      // Dark occluded core gives the monochrome sphere crisp 3D separation.
      const coreAlpha = form * (1 - dive * 0.95);
      if (coreAlpha > 0.01) {
        ctx.globalAlpha = coreAlpha * 0.72;
        ctx.fillStyle = "#000000";
        ctx.beginPath();
        ctx.arc(cx, cy, size * 0.985, 0, Math.PI * 2);
        ctx.fill();

        // Fine white Fresnel rim around the sphere silhouette.
        ctx.globalAlpha = coreAlpha * 0.34;
        ctx.strokeStyle = MONO_BRIGHT;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, size, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.textAlign = "center";

      for (let i = 0; i < particles.length; i++) {
        const particle = particles[i];

        // Position 1: a monochrome cloud of code rushing past the lens.
        const z = (((particle.cloudZ - p * 2.2) % 1) + 1) % 1 * 0.92 + 0.08;
        const ax = ((particle.cloudX - panX * 0.24) * w) / z;
        const ay = ((particle.cloudY - pitch * 0.22) * h) / z;

        // Position 2: a turning 3D Fibonacci sphere rotated by yaw (swipe) & pitch (tilt).
        const lon = particle.longitude + spin;
        const sinLat = Math.sin(particle.latitude);
        const sx = sinLat * Math.cos(lon);
        const sy = Math.cos(particle.latitude);
        const sz = sinLat * Math.sin(lon);
        const ry = sy * cosP - sz * sinP;
        const depth = sy * sinP + sz * cosP; // -1 (back) .. +1 (front)
        const bx = sx * size;
        const by = ry * size;

        // Position 3: the sphere opens into a high-contrast warp tunnel.
        const burst = 1 + dive * dive * particle.burst;
        const x = cx + mix(ax, bx, form) * burst;
        const y = cy + mix(ay, by, form) * burst;

        const baseAlpha = mix(1 - z, 0.14 + Math.max(0, (depth + 1) * 0.43), form);
        ctx.globalAlpha = clamp(baseAlpha);

        const color =
          particle.tone === 2
            ? MONO_BRIGHT
            : particle.tone === 1
              ? MONO_LIGHT
              : MONO_MID;
        ctx.fillStyle = color;
        ctx.strokeStyle = color;

        if (dive > 0.02) {
          ctx.lineWidth = (particle.tone === 2 ? 1.5 : 0.9) + dive * 1.9;
          const tail = Math.min(0.42, dive * 0.34);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(mix(x, vanishX, tail), mix(y, vanishY, tail));
          ctx.stroke();
        } else if (particle.isText && form < 0.9) {
          const fontSize = mix(7.2 / z, 9.2, form);
          ctx.font = `${fontSize}px "IBM Plex Mono", monospace`;
          ctx.fillText(particle.word, x, y);
        } else {
          const r = mix(1.5 * (1 - z) + 0.45, 1.15 + (depth + 1) * 0.52, form);
          const s = r * 1.5;
          ctx.fillRect(x - s * 0.5, y - s * 0.5, s, s);
        }
      }

      // Three monochrome orbital rings with tiny orbiting satellite dots.
      const orbitAlpha = form * (1 - dive) * 0.56;
      if (orbitAlpha > 0.01) {
        ctx.lineWidth = 1;
        for (let k = 0; k < 3; k++) {
          const rx = size * (1.28 + k * 0.24);
          const ry = size * (0.26 + k * 0.08 + Math.abs(pitch) * 0.16);
          const tilt = -0.36 + k * 0.28 + p * (0.9 - k * 0.15) + panX * 0.22 * (k % 2 === 0 ? 1 : -1);

          ctx.globalAlpha = orbitAlpha * (k === 0 ? 0.9 : 0.52);
          ctx.strokeStyle = k === 0 ? MONO_BRIGHT : MONO_LIGHT;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, tilt, 0, Math.PI * 2);
          ctx.stroke();

          // Orbiting marker node along each ellipse.
          const theta = p * (5.2 - k * 1.1) + yaw * 0.85 + k * 2.1;
          const lx = Math.cos(theta) * rx;
          const ly = Math.sin(theta) * ry;
          const cosT = Math.cos(tilt);
          const sinT = Math.sin(tilt);
          const nsx = cx + lx * cosT - ly * sinT;
          const nsy = cy + lx * sinT + ly * cosT;

          ctx.globalAlpha = orbitAlpha * 1.15;
          ctx.fillStyle = MONO_BRIGHT;
          ctx.beginPath();
          ctx.arc(nsx, nsy, k === 0 ? 2.6 : 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Expanding white aperture ring during the final dive.
      if (dive > 0.15) {
        const apertureT = ramp(0.15, 1, dive);
        const apertureR = size * (0.12 + apertureT * 2.4);
        ctx.globalAlpha = clamp((1 - apertureT * 0.35) * 0.72);
        ctx.strokeStyle = MONO_BRIGHT;
        ctx.lineWidth = 1 + apertureT * 2.2;
        ctx.beginPath();
        ctx.arc(vanishX, vanishY, apertureR, 0, Math.PI * 2);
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

      if (!reduced) {
        if (!dragging) {
          yaw += yawVelocity;
          yawVelocity *= 0.92;
          if (Math.abs(yawVelocity) < 0.0002) yawVelocity = 0;
        }
        pitch += (targetPitch - pitch) * 0.08;
        if (Math.abs(targetPitch - pitch) < 0.0005) pitch = targetPitch;
        panX += (targetPanX - panX) * 0.08;
        if (Math.abs(targetPanX - panX) < 0.0005) panX = targetPanX;
      }

      const video = videoRef.current;
      if (video) {
        const time = p * Math.max(0, video.duration - 0.05);
        if (
          Number.isFinite(video.duration) &&
          !video.seeking &&
          Math.abs(video.currentTime - time) >= 1 / 30
        ) {
          video.currentTime = time;
        }
      } else {
        draw();
      }

      shots.forEach((shot, i) => {
        const el = shotRefs.current[i];
        if (!el) return;
        const fadeIn = shot.from === 0 ? 1 : ramp(shot.from, shot.from + 0.06, p);
        const show = fadeIn * (1 - ramp(shot.to - 0.06, shot.to, p));
        el.style.opacity = `${show}`;
        el.style.transform = reduced
          ? "none"
          : `translate3d(0, ${(1 - show) * 26}px, 0) scale(${mix(0.975, 1, show)})`;
      });

      if (phaseRef.current) {
        const nextPhase = getPhaseLabel(p);
        if (nextPhase !== lastPhase) {
          lastPhase = nextPhase;
          phaseRef.current.textContent = nextPhase;
        }
      }
      if (percentRef.current) {
        const nextPercent = `${String(Math.round(p * 100)).padStart(3, "0")}%`;
        if (nextPercent !== lastPercent) {
          lastPercent = nextPercent;
          percentRef.current.textContent = nextPercent;
        }
      }
      if (cueRef.current) {
        const cueOpacity = 1 - ramp(0.01, 0.09, p);
        cueRef.current.style.opacity = `${cueOpacity}`;
        cueRef.current.style.transform = reduced
          ? "translateX(-50%)"
          : `translate3d(-50%, ${(1 - cueOpacity) * 10}px, 0)`;
      }

      if (flashRef.current) flashRef.current.style.opacity = `${ramp(0.91, 0.995, p)}`;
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
      const needsMore =
        Math.abs(target - p) >= 0.0005 ||
        Math.abs(yawVelocity) >= 0.0002 ||
        Math.abs(targetPitch - pitch) >= 0.0005 ||
        Math.abs(targetPanX - panX) >= 0.0005 ||
        dragging;
      if (needsMore) frame = requestAnimationFrame(tick);
    };

    const scheduleTick = () => {
      if (frame === 0) frame = requestAnimationFrame(tick);
    };
    const handleResize = () => {
      resize();
      scheduleTick();
    };
    const handleScroll = () => scheduleTick();

    const stage = stageRef.current;
    const handlePointerDown = (e: PointerEvent) => {
      if (reduced || e.button > 0) return;
      dragging = true;
      dragLockedHorizontal = e.pointerType === "mouse";
      dragPointerId = e.pointerId;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      yawVelocity = 0;
      if (e.pointerType === "mouse") stage?.classList.add("is-dragging");
    };
    const handlePointerMove = (e: PointerEvent) => {
      if (reduced) return;
      if (dragging && e.pointerId === dragPointerId) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        if (!dragLockedHorizontal) {
          if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
            dragLockedHorizontal = true;
            stage?.classList.add("is-dragging");
          } else {
            return;
          }
        }
        const deltaYaw = dx * 0.0065;
        yaw += deltaYaw;
        yawVelocity = deltaYaw * 0.85;
        targetPanX = Math.max(-1, Math.min(1, e.clientX / Math.max(1, w) - 0.5)) * 1.1;
        targetPitch = Math.max(-0.45, Math.min(0.45, (e.clientY / Math.max(1, h) - 0.5) * 0.7));
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        scheduleTick();
        return;
      }
      if (e.pointerType === "mouse") {
        targetPanX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 0.9;
        targetPitch = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 0.42;
        scheduleTick();
      }
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== dragPointerId) return;
      dragging = false;
      dragPointerId = null;
      dragLockedHorizontal = false;
      stage?.classList.remove("is-dragging");
      scheduleTick();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (reduced) return;
      if (e.key === "ArrowLeft") {
        yawVelocity -= 0.045;
        scheduleTick();
      } else if (e.key === "ArrowRight") {
        yawVelocity += 0.045;
        scheduleTick();
      }
    };

    resize();
    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    window.addEventListener("pointercancel", handlePointerUp, { passive: true });
    window.addEventListener("keydown", handleKeyDown);
    stage?.addEventListener("pointerdown", handlePointerDown);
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
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      window.removeEventListener("keydown", handleKeyDown);
      stage?.removeEventListener("pointerdown", handlePointerDown);
      stage?.classList.remove("is-dragging");
    };
    // Runs once per visit to the gateway.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="film">
      <div ref={stageRef} className="film-stage">
        {VIDEO_SRC ? (
          <video
            ref={videoRef}
            className="film-screen"
            src={VIDEO_SRC}
            muted
            playsInline
            preload="auto"
          />
        ) : (
          <canvas ref={canvasRef} className="film-screen" aria-hidden="true" />
        )}

        <div className="film-vignette" aria-hidden="true" />
        <div className="film-grain" aria-hidden="true" />
        <div className="film-scanlines" aria-hidden="true" />

        <div className="film-frame" aria-hidden="true">
          <span className="film-corner film-corner-tl" />
          <span className="film-corner film-corner-tr" />
          <span className="film-corner film-corner-bl" />
          <span className="film-corner film-corner-br" />
        </div>

        <header className="film-hud-top" aria-hidden="true">
          <span className="film-brand">
            <span className="film-brand-dot" />
            <span>ZANE</span>
            <span className="film-brand-sep">//</span>
            <span>GATEWAY</span>
          </span>
          <span className="film-telemetry">
            <span ref={phaseRef} className="film-phase">
              01 // SIGNAL
            </span>
            <span ref={percentRef} className="film-percent">
              000%
            </span>
          </span>
        </header>

        {shots.map((shot, i) => (
          <div
            key={shot.title}
            className="film-shot"
            ref={(el) => {
              shotRefs.current[i] = el;
            }}
          >
            <span className="film-eyebrow">
              <span className="film-eyebrow-rule" aria-hidden="true" />
              <span>
                {shot.index} / {shot.label}
              </span>
              <span className="film-eyebrow-rule" aria-hidden="true" />
            </span>
            {i === 0 ? <h1>{shot.title}</h1> : <h2>{shot.title}</h2>}
            <p>{shot.text}</p>
          </div>
        ))}

        <div ref={cueRef} className="film-scroll-cue" aria-hidden="true">
          <span>Scroll · Swipe 3D</span>
          <span className="film-scroll-line" />
        </div>

        <div ref={flashRef} className="film-flash" aria-hidden="true" />
        <div className="film-bar-track" aria-hidden="true">
          <div ref={barRef} className="film-bar" />
        </div>
      </div>
    </main>
  );
};

export default Gateway;

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowDown, ExternalLink, Github, Mail, MessageCircle } from "lucide-react";
import "./Gateway.css";

const scenes = [
  {
    marker: "SIGNAL FOUND · CASABLANCA, MA",
    title: "Aziz Maaizate",
    description:
      "Systems & security engineer. Building custom software, useful automation, and tools that reach all the way down to the hardware.",
    label: "IDENTITY",
  },
  {
    marker: "FROM REGISTERS TO REAL PRODUCTS",
    title: "Break it. Understand it. Build it better.",
    description:
      "Custom ERP platforms, Linux hardware telemetry, data pipelines, and reliable web applications — connected by curiosity.",
    label: "THE WORK",
  },
  {
    marker: "PORTFOLIO GATEWAY · READY",
    title: "Follow the signal.",
    description:
      "Step inside for projects, systems, experiments, and the details behind each build.",
    label: "OPEN PORTFOLIO",
  },
];

const Gateway = () => {
  const navigate = useNavigate();
  const journeyRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const enteringRef = useRef(false);
  const autoEntryDismissedRef = useRef(false);
  const entryTimerRef = useRef<number | null>(null);
  const [activeScene, setActiveScene] = useState(0);
  const [progressPercent, setProgressPercent] = useState(0);
  const [isEntering, setIsEntering] = useState(false);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previousBehavior;
  }, []);

  const enterPortfolio = useCallback(() => {
    if (enteringRef.current) return;

    enteringRef.current = true;
    setIsEntering(true);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      navigate("/portfolio");
      return;
    }

    entryTimerRef.current = window.setTimeout(() => {
      entryTimerRef.current = null;
      navigate("/portfolio");
    }, 940);
  }, [navigate]);

  const cancelPortfolioEntry = useCallback(() => {
    if (!enteringRef.current) return;

    if (entryTimerRef.current !== null) {
      window.clearTimeout(entryTimerRef.current);
      entryTimerRef.current = null;
    }

    enteringRef.current = false;
    autoEntryDismissedRef.current = true;
    setIsEntering(false);
  }, []);

  useEffect(() => {
    let frame = 0;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const updateScene = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const journey = journeyRef.current;
        const stage = stageRef.current;
        if (!journey || !stage) return;

        const travel = journey.offsetHeight - window.innerHeight;
        const progress =
          travel > 0
            ? Math.min(1, Math.max(0, -journey.getBoundingClientRect().top / travel))
            : 0;

        if (!enteringRef.current) {
          if (!prefersReducedMotion) {
            stage.style.setProperty("--world-progress", progress.toFixed(4));
            stage.style.setProperty("--world-lift", `${-progress * 84}px`);
            stage.style.setProperty("--world-turn", `${progress * 40}deg`);
            stage.style.setProperty("--world-tilt", `${-12 + progress * 24}deg`);
            stage.style.setProperty("--core-turn", `${progress * 92}deg`);
            stage.style.setProperty(
              "--core-scale",
              `${1 + Math.sin(progress * Math.PI) * 0.08}`
            );
            stage.style.setProperty("--orbit-turn", `${progress * 140}deg`);
            stage.style.setProperty("--satellite-orbit-one", `${-34 + progress * 290}deg`);
            stage.style.setProperty("--satellite-orbit-two", `${142 - progress * 250}deg`);
            stage.style.setProperty("--satellite-orbit-three", `${-118 + progress * 220}deg`);
            stage.style.setProperty("--portal-turn", `${progress * 170}deg`);
            stage.style.setProperty("--scan-position", `${41 + progress * 42}%`);
            stage.style.setProperty("--star-drift", `${-progress * 28}px`);
            stage.style.setProperty("--world-aura", `${0.12 + progress * 0.38}`);
            stage.style.setProperty("--world-aura-scale", `${0.92 + progress * 0.18}`);
            stage.style.setProperty("--portal-scale", `${0.68 + progress * 0.45}`);
            stage.style.setProperty(
              "--portal-opacity",
              `${Math.min(1, Math.max(0, (progress - 0.42) * 2.2))}`
            );
          }
        }

        const nextScene = progress < 0.34 ? 0 : progress < 0.69 ? 1 : 2;
        setActiveScene((current) => (current === nextScene ? current : nextScene));
        const nextPercent = Math.round(progress * 100);
        setProgressPercent((current) => (current === nextPercent ? current : nextPercent));

        if (progress < 0.96) autoEntryDismissedRef.current = false;
        if (progress >= 0.995 && !autoEntryDismissedRef.current) enterPortfolio();
      });
    };

    updateScene();
    window.addEventListener("scroll", updateScene, { passive: true });
    window.addEventListener("resize", updateScene, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateScene);
      window.removeEventListener("resize", updateScene);
      if (entryTimerRef.current !== null) window.clearTimeout(entryTimerRef.current);
    };
  }, [enterPortfolio]);

  useEffect(() => {
    if (!isEntering) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancelPortfolioEntry();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [cancelPortfolioEntry, isEntering]);

  const scene = scenes[activeScene];

  return (
    <main className="gateway-journey" ref={journeyRef}>
      <a className="gateway-skip" href="#gateway-content">
        Skip to gateway content
      </a>

      <div
        className={`gateway-stage scene-${activeScene + 1}${isEntering ? " is-entering" : ""}`}
        ref={stageRef}
      >
        <div className="gateway-grain" aria-hidden="true" />
        <div className="gateway-starfield" aria-hidden="true" />
        <div className={`gateway-transition${isEntering ? " is-entering" : ""}`} aria-hidden={!isEntering}>
          <div className="gateway-transition-copy" role="status" aria-live="polite">
            <span>ROUTE TRANSFER · ZANEX</span>
            <strong>Entering the portfolio</strong>
            <span>Press Esc to stay in the gateway</span>
          </div>
        </div>

        <header className="gateway-header">
          <Link className="gateway-wordmark" to="/" aria-label="Zane Goat gateway home">
            <span className="gateway-mark">Z</span>
            <span>ZANEX<span className="gateway-wordmark-period">.</span></span>
          </Link>

          <div className="gateway-header-status">
            <span className="gateway-status-light" aria-hidden="true" />
            <span>PERSONAL PORTFOLIO / ONLINE</span>
          </div>

          <nav className="gateway-socials" aria-label="Social links">
            <a href="https://github.com/ZaneGoat" target="_blank" rel="noreferrer" aria-label="GitHub">
              <Github aria-hidden="true" size={17} />
            </a>
            <a href="https://discord.gg/rVDZwx4XV" target="_blank" rel="noreferrer" aria-label="Discord">
              <MessageCircle aria-hidden="true" size={17} />
            </a>
            <a href="mailto:azizmaaizat@outlook.com" aria-label="Email Aziz">
              <Mail aria-hidden="true" size={17} />
            </a>
            <a
              href="https://github.com/ZaneGoat/ZaneX-Portfolio"
              target="_blank"
              rel="noreferrer"
              aria-label="Portfolio source code"
            >
              <ExternalLink aria-hidden="true" size={16} />
            </a>
          </nav>
        </header>

        <div className="gateway-stage-layout" id="gateway-content" tabIndex={-1}>
          <section
            key={activeScene}
            className="gateway-copy"
            aria-live="off"
            aria-atomic="true"
          >
            <p className="gateway-scene-marker">
              <span>{String(activeScene + 1).padStart(2, "0")}</span>
              {scene.marker}
            </p>

            {activeScene === 0 ? (
              <h1 className="gateway-title">
                Aziz
                <br />
                <span>Maaizate</span>
              </h1>
            ) : (
              <h1 className="gateway-title gateway-title-compact">{scene.title}</h1>
            )}

            <p className="gateway-tagline">
              Breaking things<span>.</span> Fixing them<span>.</span>
            </p>
            <p className="gateway-description">{scene.description}</p>

          </section>

          <div className="gateway-world" aria-hidden="true">
            <div className="gateway-world-depth" aria-hidden="true">
              <div className="gateway-orbit gateway-orbit-far" />
              <div className="gateway-orbit gateway-orbit-near" />
              <div className="gateway-satellite gateway-satellite-one" />
              <div className="gateway-satellite gateway-satellite-two" />
              <div className="gateway-satellite gateway-satellite-three" />

              <div className="gateway-world-core">
                <div className="gateway-core-shell">
                  <div className="gateway-core-continent gateway-continent-one" />
                  <div className="gateway-core-continent gateway-continent-two" />
                  <div className="gateway-core-continent gateway-continent-three" />
                  <div className="gateway-core-scan" />
                </div>
                <div className="gateway-core-base" />
                <span className="gateway-core-beacon" />
              </div>

              <div className="gateway-node gateway-node-one">
                <span className="gateway-node-dot" />
                <span>ERP / SOFTWARE</span>
              </div>
              <div className="gateway-node gateway-node-two">
                <span className="gateway-node-dot" />
                <span>LINUX / SYSTEMS</span>
              </div>
              <div className="gateway-node gateway-node-three">
                <span className="gateway-node-dot" />
                <span>SECURITY / SIGNAL</span>
              </div>

              <div className="gateway-portal" id="gateway-portal">
                <div className="gateway-portal-ring gateway-portal-ring-outer" />
                <div className="gateway-portal-ring gateway-portal-ring-inner" />
                <div className="gateway-portal-aperture" />
                <span className="gateway-portal-cross gateway-portal-cross-one" />
                <span className="gateway-portal-cross gateway-portal-cross-two" />
              </div>
            </div>

            <div className="gateway-coordinate">
              <span>33.5731° N</span>
              <span>CASABLANCA, MOROCCO</span>
            </div>
            <div className="gateway-world-caption">
              <span className="gateway-caption-rule" />
              <span>{scene.label}</span>
            </div>
          </div>
        </div>

        <footer className="gateway-footer">
          <div className="gateway-progress-copy">
            <span>WORLD ENTRY</span>
            <span>{String(activeScene + 1).padStart(2, "0")} / 03</span>
          </div>
          <div
            className="gateway-progress-track"
            role="progressbar"
            aria-label="Scroll journey progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
            aria-valuetext={`${progressPercent}% to the portfolio gateway`}
          >
            <span style={{ width: `${progressPercent}%` }} />
          </div>
          <div className="gateway-scroll-cue">
            <span>{activeScene === 2 ? "PORTAL AHEAD" : "SCROLL TO TRAVEL"}</span>
            <span className="gateway-scroll-percent">{progressPercent}%</span>
            <ArrowDown aria-hidden="true" size={14} />
          </div>
        </footer>
      </div>
    </main>
  );
};

export default Gateway;

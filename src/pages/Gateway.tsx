import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowDown, ExternalLink, Github, Mail, MessageCircle } from "lucide-react";
import "./Gateway.css";
import ZaneUniverse from "./ZaneUniverse";

const scenes = [
  {
    marker: "SOURCE MATERIAL · CASABLANCA, MA",
    title: "Aziz Maaizate",
    description:
      "Every build starts with a signal: curiosity, a difficult problem, and the code to make an idea real.",
    label: "SOURCE · IDEAS + CODE",
  },
  {
    marker: "SYSTEMS COMING TOGETHER",
    title: "Code becomes a world.",
    description:
      "Interfaces, automation, Linux systems, and security tools — connected into one interactive portfolio.",
    label: "BUILD · SYSTEMS + INTERFACE",
  },
  {
    marker: "EXPERIENCE COMPILED · READY",
    title: "Step inside the build.",
    description:
      "Explore the finished work: projects, experiments, tools, and the details behind how they were made.",
    label: "RUN · PORTFOLIO",
  },
];

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (start: number, end: number, value: number) => {
  const t = clamp01((value - start) / (end - start));
  return t * t * (3 - 2 * t);
};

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
    }, 1800);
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
            const previewIn = smoothstep(0.28, 0.9, progress);
            const portalIn = smoothstep(0.62, 0.97, progress);
            stage.style.setProperty("--world-progress", progress.toFixed(4));
            stage.style.setProperty("--world-lift", `${-progress * 34}px`);
            stage.style.setProperty("--world-turn", `${(progress - 0.5) * 16}deg`);
            stage.style.setProperty("--world-tilt", `${-8 + progress * 13}deg`);
            stage.style.setProperty("--build-progress", progress.toFixed(4));
            stage.style.setProperty("--build-turn", `${(0.5 - progress) * 22}deg`);
            stage.style.setProperty("--code-shift", `${-progress * 86}px`);
            stage.style.setProperty("--modules-shift", `${(0.5 - progress) * 52}px`);
            stage.style.setProperty("--preview-shift", `${(1 - previewIn) * 108}px`);
            stage.style.setProperty("--preview-scale", `${0.7 + previewIn * 0.3}`);
            stage.style.setProperty("--preview-opacity", `${smoothstep(0.28, 0.72, progress)}`);
            stage.style.setProperty("--code-opacity", `${1 - progress * 0.86}`);
            stage.style.setProperty(
              "--modules-opacity",
              `${0.32 + Math.sin(progress * Math.PI) * 0.68}`
            );
            stage.style.setProperty("--scan-position", `${25 + progress * 54}%`);
            stage.style.setProperty("--star-drift", `${-progress * 22}px`);
            stage.style.setProperty("--world-aura", `${0.08 + progress * 0.3}`);
            stage.style.setProperty("--portal-turn", `${progress * 120}deg`);
            stage.style.setProperty("--portal-scale", `${0.68 + portalIn * 0.42}`);
            stage.style.setProperty("--portal-opacity", `${smoothstep(0.62, 0.92, progress)}`);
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
        <ZaneUniverse entering={isEntering} onCancel={cancelPortfolioEntry} />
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
            <div className="gateway-world-grid" />
            <div className="gateway-world-depth">
              <div className="gateway-build-axis" />
              <div className="gateway-code-layer gateway-build-panel">
                <div className="gateway-panel-topline">
                  <span>01 / SOURCE</span>
                  <span className="gateway-live-dot" />
                </div>
                <div className="gateway-code-window">
                  <div><i>01</i><b>const</b> portfolio = {'{'}</div>
                  <div><i>02</i>&nbsp; <b>signal</b>: <em>"curiosity"</em>,</div>
                  <div><i>03</i>&nbsp; <b>systems</b>: [</div>
                  <div><i>04</i>&nbsp;&nbsp; <em>"software"</em>,</div>
                  <div><i>05</i>&nbsp;&nbsp; <em>"security"</em>,</div>
                  <div><i>06</i>&nbsp; ],</div>
                  <div><i>07</i>&nbsp; <b>build</b>: <strong>createWorld</strong>()</div>
                  <div><i>08</i>{'}'}</div>
                </div>
                <div className="gateway-panel-footer"><span>TSX</span><span>BUILD / 001</span></div>
              </div>

              <div className="gateway-module-layer">
                <div className="gateway-module gateway-module-interface">
                  <span className="gateway-module-icon">UI</span>
                  <span>INTERFACE</span>
                  <small>REACT / MOTION</small>
                </div>
                <div className="gateway-module gateway-module-systems">
                  <span className="gateway-module-icon">SYS</span>
                  <span>SYSTEMS</span>
                  <small>LINUX / DATA</small>
                </div>
                <div className="gateway-module gateway-module-security">
                  <span className="gateway-module-icon">SEC</span>
                  <span>SECURITY</span>
                  <small>RESEARCH / TOOLS</small>
                </div>
                <div className="gateway-module-link gateway-module-link-one" />
                <div className="gateway-module-link gateway-module-link-two" />
              </div>

              <div className="gateway-app-layer gateway-build-panel">
                <div className="gateway-app-topbar">
                  <div className="gateway-window-controls"><i /><i /><i /></div>
                  <span>ZANEX / PORTFOLIO</span>
                  <span className="gateway-app-live">LIVE</span>
                </div>
                <div className="gateway-app-body">
                  <div className="gateway-app-sidebar">
                    <span className="gateway-app-monogram">Z</span>
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="gateway-app-content">
                    <div className="gateway-app-eyebrow">SYSTEMS · SOFTWARE · SECURITY</div>
                    <div className="gateway-app-heading">Ideas into<br /><b>working systems.</b></div>
                    <div className="gateway-app-lines"><i /><i /><i /></div>
                    <div className="gateway-app-cards">
                      <div><b>01</b><span>PROJECTS</span></div>
                      <div><b>02</b><span>TOOLS</span></div>
                      <div><b>03</b><span>RESEARCH</span></div>
                    </div>
                  </div>
                </div>
                <div className="gateway-app-scan" />
              </div>

              <div className="gateway-build-label gateway-build-label-source">
                <span>INPUT</span><b>RAW CODE</b>
              </div>
              <div className="gateway-build-label gateway-build-label-process">
                <span>PROCESS</span><b>CONNECTED SYSTEMS</b>
              </div>
              <div className="gateway-build-label gateway-build-label-output">
                <span>OUTPUT</span><b>INTERACTIVE PORTFOLIO</b>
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
            <span style={{ transform: `scaleX(${progressPercent / 100})` }} />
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

import { useEffect, useState } from "react";

const KEY = "zanex_lanterns";
const W = 64, H = 22;

// Playable chapters. Later ones are described in LANTERNS.md.
const CHAPTERS = [
  { name: "The Moon", riddle: "I follow you from the top of the page, and I blink.", hint: "Look up.", answers: ["eye", "the eye"] },
  { name: "The Sea", riddle: "The first thing you saw here ended in me. I was red, and I kept time.", hint: "Replay the intro.", answers: ["heart", "the heart", "a heart"] },
  { name: "The Shore", riddle: "In the Friend Lounge something fresh is always brewing.", hint: "It is mint.", answers: ["tea", "mint tea"] },
];
const SEALED = [
  "IV · The Boat: something left, and left a wake.",
  "V · The Keeper: someone has to hold the light.",
  "VI · The Stars: they spell what the riddles did not.",
  "VII · The Letter: from the one who built this.",
];

const scene = (lit: number, t: number) =>
  Array.from({ length: H }, (_, y) =>
    Array.from({ length: W }, (_, x) => {
      const moon = Math.hypot((x - 48) / 2, y - 5);
      if (lit >= 1 && moon < 3.4) return moon < 2.3 ? "@" : "o";
      if (lit >= 3) {
        const top = 19 - Math.round(Math.max(0, 18 - x) / 4);
        if (x < 26 && y >= top) return y === top ? "_" : ":";
      }
      if (lit >= 2 && y >= 14) {
        if (lit >= 1 && Math.abs(x - 48) < (y - 12) / 1.5 && (x + y + t) % 3) return "=";
        return Math.sin(x / 3 + y * 1.7 - t / 3) > 0.6 ? "~" : " ";
      }
      return (x * 37 + y * 91) % 113 === 0 ? ((x + t) % 9 ? "." : "+") : " ";
    }).join("")
  ).join("\n");

export const LanternWorld = ({ onOpenTerminal }: { onOpenTerminal: () => void }) => {
  const [lit, setLit] = useState(() => {
    try { return Math.min(CHAPTERS.length, Number(localStorage.getItem(KEY)) || 0); } catch { return 0; }
  });
  const [tick, setTick] = useState(0);
  const [guess, setGuess] = useState("");
  const [note, setNote] = useState("");
  const chapter = CHAPTERS[lit];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setTick((n) => n + 1), 220);
    return () => window.clearInterval(id);
  }, []);

  const save = (n: number) => {
    setLit(n);
    setGuess("");
    setNote("");
    try { localStorage.setItem(KEY, String(n)); } catch { /* progress lasts this visit only */ }
  };

  const button = "border border-white/50 px-3 py-2 text-xs font-bold hover:bg-white hover:text-black";

  return (
    <section className="max-w-3xl mx-auto px-4 pb-16 space-y-4 font-mono text-white">
      <h1 className="text-xl sm:text-3xl font-bold tracking-widest">SEVEN LANTERNS</h1>
      <p className="text-xs text-white/60">The picture is dark. Each answer lights part of it. {lit} of 7 lit.</p>
      <pre
        aria-label={`ASCII night scene, ${lit} of 7 lanterns lit`}
        className="border border-white/30 bg-black p-2 overflow-hidden text-center leading-tight text-[7px] sm:text-[13px]"
      >
        {scene(lit, tick)}
      </pre>

      {chapter ? (
        <form
          className="space-y-3 border border-white/40 bg-black p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (chapter.answers.includes(guess.trim().toLowerCase())) save(lit + 1);
            else setNote("Still dark. Try again.");
          }}
        >
          <h2 className="text-sm font-bold">{chapter.name}</h2>
          <p className="text-sm">{chapter.riddle}</p>
          <div className="flex flex-wrap gap-2">
            <input
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              aria-label="Your answer"
              placeholder="Your answer"
              className="flex-1 min-w-[10rem] border border-white/40 bg-black px-3 py-2 text-sm"
            />
            <button type="submit" className={button}>Light it</button>
            <button type="button" className={button} onClick={() => setNote(chapter.hint)}>Hint</button>
          </div>
          <p role="status" className="text-xs text-white/70">{note}</p>
        </form>
      ) : (
        <p className="border border-white/40 bg-black p-4 text-sm">Three lanterns are lit. The other four are not built yet. Come back.</p>
      )}

      <ul className="space-y-1 text-xs text-white/45">
        {SEALED.map((line) => <li key={line}>{line}</li>)}
      </ul>
      <div className="flex gap-2">
        <button type="button" className={button} onClick={onOpenTerminal}>Open console</button>
        <button type="button" className={button} onClick={() => save(0)}>Start over</button>
      </div>
    </section>
  );
};

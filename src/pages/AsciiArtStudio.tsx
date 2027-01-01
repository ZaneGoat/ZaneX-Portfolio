import { ArrowUpLeft, Code2 } from "lucide-react";
import { Link } from "react-router-dom";
import { AsciiArtPhoneGate } from "@/components/AsciiArtPhoneGate";
import { usePersona } from "@/context/PersonaContext";

const AsciiArtStudio = () => {
  const { telemetry } = usePersona();
  const isPhone =
    telemetry.deviceCategory === "phone" ||
    (telemetry.touchCapable && Math.min(telemetry.viewportWidth, telemetry.viewportHeight) < 768);
  const isPortrait = telemetry.viewportHeight >= telemetry.viewportWidth;

  return (
    <main className="fixed inset-0 z-[100] flex min-h-0 flex-col bg-background text-foreground">
      <header className="flex h-10 shrink-0 items-center gap-3 border-b border-primary/25 bg-background px-3 font-mono text-[11px] sm:px-5">
        <Link
          to="/portfolio"
          state={{ skipIntro: true }}
          className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-primary transition-colors hover:bg-primary/10"
          aria-label="Return to portfolio"
        >
          <ArrowUpLeft aria-hidden="true" size={15} />
          <span>PORTFOLIO</span>
        </Link>

        <div className="mx-auto hidden items-center gap-2 text-primary/80 sm:flex" aria-hidden="true">
          <Code2 size={14} />
          <span>ASCII ART STUDIO // LOCAL TOOL</span>
        </div>

        <span className="ml-auto hidden text-[10px] tracking-wider text-muted-foreground sm:block">
          100% LOCAL
        </span>
      </header>

      <iframe
        src="/ascii-art/index.html"
        title="Zane ASCII Art Studio"
        className="min-h-0 w-full flex-1 border-0 bg-[#070a09]"
        allow="clipboard-read; clipboard-write"
      />

      {isPhone && <AsciiArtPhoneGate isPortrait={isPortrait} />}
    </main>
  );
};

export default AsciiArtStudio;

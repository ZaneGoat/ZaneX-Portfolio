import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { sound } from "@/lib/sound";

interface Props {
  to: string;
  label: string;
  icon: LucideIcon;
  className?: string;
}

/** Floating button for jumping between the portfolio and the arcade. */
export const RouteFab = ({ to, label, icon: Icon, className = "bottom-4 sm:bottom-5" }: Props) => (
  <Link
    to={to}
    state={{ skipIntro: true }}
    onClick={() => sound.playClick()}
    className={`fixed right-4 sm:right-5 z-40 inline-flex h-12 items-center gap-2 rounded-full border border-primary/40 bg-[#050914]/95 px-4 font-mono text-xs font-bold text-primary shadow-[0_0_20px_rgba(0,255,158,0.18)] transition-colors hover:bg-primary hover:text-background ${className}`}
  >
    <Icon aria-hidden="true" className="h-4 w-4" />
    {label}
  </Link>
);

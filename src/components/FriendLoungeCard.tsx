import React from "react";
import { motion } from "framer-motion";
import {
  HeartHandshake,
  Gamepad2,
  Coffee,
  Music,
  Play,
  Pause,
  Sparkles,
  MessageSquare,
  ExternalLink,
  Terminal
} from "lucide-react";
import { friendLoungeData } from "@/data/portfolio";
import { sound } from "@/lib/sound";
import { useMusic } from "@/context/MusicContext";
import { MOODS } from "@/data/playlist";
import { usePersona } from "@/context/PersonaContext";
import { GuestbookScratchpad } from "@/components/GuestbookScratchpad";

export const FriendLoungeCard: React.FC = () => {
  const { persona } = usePersona();
  const isOperator = persona === "operator";
  const { currentTrack, isPlaying, togglePlay, mood, openMoodMenu } = useMusic();

  const triggerFriendPulse = () => {
    sound.playEmpPulse();
    sound.haptic([80, 40, 120]);
    const root = document.documentElement;
    root.classList.add("scanlines-fast");
    setTimeout(() => root.classList.remove("scanlines-fast"), 600);
    window.dispatchEvent(new CustomEvent("zanex:vibe-pulse"));
  };

  return (
    <motion.div
      id="friend-lounge"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`hud-card md:col-span-2 lg:col-span-4 p-5 sm:p-7 relative overflow-hidden font-mono border ${
        isOperator ? "border-primary/40 bg-[#050814]/90" : "border-emerald-500/35 bg-black/60"
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4 mb-5">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 border rounded-lg ${
            isOperator ? "bg-primary/10 border-primary/25 text-primary" : "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
          }`}>
            {isOperator ? <Terminal className="w-5 h-5" /> : <HeartHandshake className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg sm:text-xl font-bold text-foreground tracking-tight uppercase">
                {isOperator ? "Live Guestbook & Lounge Scratchpad" : "Friend Lounge"}
              </h3>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                isOperator ? "bg-primary/15 text-primary border-primary/30" : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
              }`}>
                PUBLIC BROADCAST
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {isOperator ? "Global visitor guestbook stream, Zanophy audio deck, and community scratchpad." : "Off-duty setup, Zanophy soundtrack, and live guestbook."}
            </p>
          </div>
        </div>

        <button
          onClick={triggerFriendPulse}
          className={`px-3 py-1.5 bg-white/[0.04] border text-xs font-bold rounded-lg transition-colors active:scale-95 flex items-center gap-1.5 cursor-pointer ${
            isOperator ? "hover:bg-primary/15 border-white/10 hover:border-primary/35 text-primary" : "hover:bg-emerald-500/15 border-white/10 hover:border-emerald-500/35 text-emerald-300"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span>VIBE PULSE</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6">
        {/* Left Column */}
        <div className="md:col-span-6 space-y-3">
          <div className="bg-black/50 border border-white/[0.08] rounded-xl p-3.5 sm:p-4 space-y-3">
            <span className={`text-[10px] uppercase font-bold tracking-wider block ${
              isOperator ? "text-primary" : "text-emerald-400"
            }`}>
              Off-Duty Setup
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.07] flex items-start gap-2">
                <Gamepad2 className={`w-4 h-4 shrink-0 mt-0.5 ${isOperator ? "text-primary" : "text-emerald-400"}`} />
                <div>
                  <span className="text-muted-foreground block text-[10px]">ROTATION</span>
                  <span className="font-bold text-foreground">Cyberpunk 2077, CS2, Elden Ring</span>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.07] flex items-start gap-2">
                <Coffee className={`w-4 h-4 shrink-0 mt-0.5 ${isOperator ? "text-primary" : "text-emerald-400"}`} />
                <div>
                  <span className="text-muted-foreground block text-[10px]">DAILY FUEL</span>
                  <span className="font-bold text-foreground">{friendLoungeData.teaIntake}</span>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.07] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:col-span-2">
                <div className="flex items-start gap-2 min-w-0">
                  <div className={`p-1.5 border rounded-md shrink-0 mt-0.5 ${
                    isOperator ? "bg-primary/15 border-primary/25 text-primary" : "bg-emerald-500/15 border-emerald-500/25 text-emerald-400"
                  }`}>
                    <Music className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <span className={`block text-[10px] font-bold ${isOperator ? "text-primary" : "text-emerald-400"}`}>
                      ZANOPHY {isPlaying ? "· PLAYING" : "· READY"}
                    </span>
                    <span className="font-bold text-foreground truncate block">
                      {currentTrack.title} — {currentTrack.artist}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => {
                      sound.playClick();
                      togglePlay();
                    }}
                    className={`p-1.5 rounded-md font-bold active:scale-95 transition-transform cursor-pointer ${
                      isOperator ? "bg-primary text-background" : "bg-emerald-500 text-background"
                    }`}
                    title={isPlaying ? "Pause Track" : "Play Track"}
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
                  </button>
                  <button
                    onClick={() => {
                      sound.playBoot();
                      openMoodMenu();
                    }}
                    className={`px-2 py-1 border rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                      mood === "jazz"
                        ? "bg-amber-500/15 border-amber-500/35 text-amber-300"
                        : isOperator
                        ? "bg-primary/10 border-primary/25 text-primary"
                        : "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
                    }`}
                  >
                    MOOD: {MOODS[mood].name.toUpperCase()}
                  </button>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-black/60 border border-white/[0.07] text-xs text-muted-foreground leading-relaxed">
              <p className={`font-bold mb-1 ${isOperator ? "text-primary" : "text-emerald-400"}`}>Note:</p>
              <p>{friendLoungeData.homieNote}</p>
            </div>

            {/* Official Discord Server Banner */}
            <a
              href="https://discord.com/invite/5Z9uCxkkNF"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => sound.playClick()}
              className="p-3 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/15 border border-indigo-500/30 hover:border-indigo-400/60 flex items-center justify-between gap-2.5 transition-colors group cursor-pointer text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-md bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 shrink-0">
                  <MessageSquare className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <span className="font-bold text-foreground group-hover:text-indigo-300 transition-colors block text-xs">
                    Official Discord Server
                  </span>
                  <span className="text-[11px] text-muted-foreground truncate block font-mono">
                    discord.com/invite/5Z9uCxkkNF · Gaming, beats & chats
                  </span>
                </div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-indigo-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </a>
          </div>
        </div>

        {/* Right Column: Upgraded Guestbook & Scratchpad */}
        <div className="md:col-span-6 flex flex-col justify-between">
          <GuestbookScratchpad isOperator={isOperator} />
        </div>
      </div>
    </motion.div>
  );
};

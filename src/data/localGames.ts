import { Cpu, Zap, type LucideIcon } from "lucide-react";

export interface LocalGame {
  id: string;
  title: string;
  studio: string;
  category: "Arcade" | "Old But Gold";
  description: string;
  url: string;
  localSrc: string;
  tags: string[];
  icon: LucideIcon;
  image: string;
  saveStatus?: "auto" | "none";
  saveNote?: string;
  /** Whether the game is playable on a phone/touch device without a keyboard. */
  mobileReady: boolean;
}

/** Games installed in the Local Vault and played in-page with the local player. */
export const LOCAL_GAMES: LocalGame[] = [
  {
    id: "fancy-pants-adventure",
    title: "The Fancy Pants Adventure",
    studio: "Brad Borne // Newgrounds",
    category: "Old But Gold",
    description:
      "Hand-drawn Flash platformer. Run, slide and wall-jump through World 1.",
    url: "https://www.newgrounds.com/portal/view/301341",
    localSrc: "/games/fancy-pants/index.html",
    tags: ["Flash Classic", "Platformer", "Local Vault"],
    icon: Zap,
    image: "/games/fancy-pants-adventure.jpg",
    saveStatus: "auto",
    saveNote: "Progress & unlocks auto-save in this browser",
    mobileReady: false,
  },
  {
    id: "ai-ai",
    title: "ai.ai",
    studio: "Flashartist4ever // Newgrounds",
    category: "Arcade",
    description:
      "A satirical Silicon Valley adventure RPG poking fun at AI hype.",
    url: "https://www.newgrounds.com/portal/view/1069259",
    localSrc: "/games/ai-ai/index.html",
    tags: ["Satire", "Adventure RPG", "Local Vault"],
    icon: Cpu,
    image: "/games/ai-ai.jpg",
    saveStatus: "none",
    saveNote: "No save support — progress resets on reload",
    mobileReady: false,
  },
];

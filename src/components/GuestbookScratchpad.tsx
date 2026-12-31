import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  CheckCircle2,
  Wifi,
  Radio,
  Loader2,
  Search,
  X,
  Maximize2,
  Minimize2,
  RefreshCw,
  Copy,
  Check,
  Reply,
  Users,
  Sparkles,
  Grid3X3,
  MessageSquareText,
  Trash2,
  ArrowUp,
  Lock,
  Unlock
} from "lucide-react";
import { sound } from "@/lib/sound";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

interface Shoutout {
  id: string;
  author: string;
  message: string;
  timestamp: string;
  createdAt?: string;
}

interface GuestbookScratchpadProps {
  isOperator: boolean;
}

const MAX_MESSAGE_LEN = 180;
const MAX_AUTHOR_LEN = 25;
const DELETE_PASSWORD = "azerty123";
const DELETE_UNLOCKED_KEY = "zanex_guestbook_delete_unlocked";
const HIDDEN_IDS_KEY = "zanex_guestbook_hidden_ids";
const AUTHOR_STORAGE_KEY = "zanex_guestbook_author";
const LOCAL_SHOUTOUTS_KEY = "zanex_friend_shoutouts";
const SCRATCHPAD_GRID_KEY = "zanex_scratchpad_grid_v2";

const GRID_ROWS = 6;
const GRID_COLS = 12;
const PIXEL_ON = "#";
const PIXEL_OFF = " ";

const DEFAULT_SHOUTOUTS: Shoutout[] = [
  {
    id: "init-1",
    author: "Zane (Aziz)",
    message: "Welcome to the lounge, homie! Grab some Moroccan mint tea, throw on the beats, and make yourself at home.",
    timestamp: "Pinned"
  }
];

const QUICK_REACTIONS = ["Mint tea", "Game night", "Great beats", "Good vibes", "Hey Zane!"];
const QUICK_EMOJIS = ["☕", "🎧", "👾", "⚡", "✨"];

type GridPresetName = "heart" | "tea" | "smile";

const createEmptyGrid = (): string[][] =>
  Array.from({ length: GRID_ROWS }, () => Array.from({ length: GRID_COLS }, () => PIXEL_OFF));

const PRESET_GRIDS: Record<GridPresetName, string[]> = {
  tea: [
    "   #  #  #  ",
    "  ########  ",
    "  #      ###",
    "  #      # #",
    "  ########  ",
    " ########## "
  ],
  heart: [
    "  ###  ###  ",
    " ##### #####",
    " ###########",
    "  ######### ",
    "   #######  ",
    "     ###    "
  ],
  smile: [
    "   ######   ",
    "  #      #  ",
    " #  #  #  # ",
    " #        # ",
    "  # #### #  ",
    "   ######   "
  ]
};

const buildPresetGrid = (name: GridPresetName): string[][] =>
  PRESET_GRIDS[name].map((row) =>
    row
      .padEnd(GRID_COLS, PIXEL_OFF)
      .slice(0, GRID_COLS)
      .split("")
      .map((ch) => (ch === PIXEL_OFF ? PIXEL_OFF : PIXEL_ON))
  );

// Preserve leading spaces on every row so ASCII shapes never shift left when posted
const gridToAscii = (grid: string[][]): string => {
  const lines = grid.map((row) => row.join("").replace(/[ \t]+$/, ""));
  while (lines.length > 0 && lines[0] === "") lines.shift();
  while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  return lines.join("\n");
};

const formatTime = (isoString?: string): string => {
  if (!isoString) return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  try {
    return new Date(isoString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "Just now";
  }
};

const formatRelativeTime = (createdAt: string | undefined, fallback: string, nowMs: number): string => {
  if (fallback === "Pinned") return "Pinned";
  if (!createdAt) return fallback;
  const ts = Date.parse(createdAt);
  if (Number.isNaN(ts)) return fallback;

  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 45) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const diffDays = Math.floor(diffSec / 86400);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(ts).toLocaleDateString([], { month: "short", day: "numeric" });
};

export const GuestbookScratchpad: React.FC<GuestbookScratchpadProps> = ({ isOperator }) => {
  const [activeTab, setActiveTab] = useState<"guestbook" | "scratchpad">("guestbook");
  const [shoutouts, setShoutouts] = useState<Shoutout[]>(DEFAULT_SHOUTOUTS);
  const [authorInput, setAuthorInput] = useState(() => {
    try {
      return localStorage.getItem(AUTHOR_STORAGE_KEY) || "";
    } catch {
      return "";
    }
  });
  const [messageInput, setMessageInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isLiveConnected, setIsLiveConnected] = useState(false);

  // Feed controls
  const [fetchLimit, setFetchLimit] = useState(20);
  const [hasMoreRemote, setHasMoreRemote] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [pendingDeleteEntry, setPendingDeleteEntry] = useState<Shoutout | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);
  const [hiddenIds, setHiddenIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(HIDDEN_IDS_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [deleteUnlocked, setDeleteUnlocked] = useState(() => {
    try {
      return sessionStorage.getItem(DELETE_UNLOCKED_KEY) === "1";
    } catch {
      return false;
    }
  });

  // Realtime presence, typing, and vibe pulse
  const [onlineCount, setOnlineCount] = useState(1);
  const [typingAuthors, setTypingAuthors] = useState<Record<string, number>>({});
  const [livePulseNotice, setLivePulseNotice] = useState<string | null>(null);

  // Simple 12x6 binary draw pad (click empty = draw, click filled = erase)
  const [grid, setGrid] = useState<string[][]>(() => {
    try {
      const saved = localStorage.getItem(SCRATCHPAD_GRID_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === GRID_ROWS) {
          return parsed.map((row: unknown[]) =>
            Array.isArray(row)
              ? row.slice(0, GRID_COLS).map((cell) => (cell === PIXEL_OFF ? PIXEL_OFF : PIXEL_ON))
              : Array.from({ length: GRID_COLS }, () => PIXEL_OFF)
          );
        }
      }
    } catch {
      // ignore
    }
    return buildPresetGrid("tea");
  });
  const [dragPaintChar, setDragPaintChar] = useState<string | null>(null);

  const clientIdRef = useRef<string>(
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `visitor-${Math.random().toString(36).slice(2, 10)}`
  );
  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>["channel"]> | null>(null);
  const feedRef = useRef<HTMLDivElement | null>(null);
  const hiddenIdsRef = useRef<string[]>(hiddenIds);
  useEffect(() => {
    hiddenIdsRef.current = hiddenIds;
    try {
      localStorage.setItem(HIDDEN_IDS_KEY, JSON.stringify(hiddenIds));
    } catch {
      // ignore
    }
  }, [hiddenIds]);

  const messageInputRef = useRef<HTMLInputElement | null>(null);
  const deleteInputRef = useRef<HTMLInputElement | null>(null);
  const lastTypingEmitRef = useRef<number>(0);

  // Update relative timestamps every 30s
  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);

  // Persist author name and pixel grid
  useEffect(() => {
    try {
      if (authorInput.trim()) {
        localStorage.setItem(AUTHOR_STORAGE_KEY, authorInput);
      } else {
        localStorage.removeItem(AUTHOR_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [authorInput]);

  useEffect(() => {
    try {
      localStorage.setItem(SCRATCHPAD_GRID_KEY, JSON.stringify(grid));
    } catch {
      // ignore
    }
  }, [grid]);

  // Cooldown timer after posting
  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = setTimeout(() => setCooldownSec((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldownSec]);

  // Prune expired remote typing indicators
  useEffect(() => {
    if (Object.keys(typingAuthors).length === 0) return;
    const timer = setInterval(() => {
      const cutoff = Date.now() - 2600;
      setTypingAuthors((prev) => {
        const next: Record<string, number> = {};
        let changed = false;
        for (const [name, ts] of Object.entries(prev)) {
          if (ts > cutoff) {
            next[name] = ts;
          } else {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 800);
    return () => clearInterval(timer);
  }, [typingAuthors]);

  // Stop mouse-drag drawing on global pointerup
  useEffect(() => {
    const stopDrawing = () => setDragPaintChar(null);
    window.addEventListener("pointerup", stopDrawing);
    return () => window.removeEventListener("pointerup", stopDrawing);
  }, []);

  const showNotice = useCallback((text: string) => {
    setStatusNotice(text);
    setTimeout(() => {
      setStatusNotice((curr) => (curr === text ? null : curr));
    }, 4000);
  }, []);

  const triggerPulseBanner = useCallback((sender: string) => {
    const msg = `${sender} sent a vibe pulse!`;
    setLivePulseNotice(msg);
    setTimeout(() => {
      setLivePulseNotice((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  // Fetch entries from Supabase or fallback to local storage
  const loadGuestbook = useCallback(
    async (limitToUse = fetchLimit) => {
      setIsRefreshing(true);
      if (isSupabaseConfigured && supabase) {
        try {
          const { data, error } = await supabase
            .from("guestbook")
            .select("id, author, message, created_at")
            .order("created_at", { ascending: false })
            .limit(limitToUse);

          if (!error && data) {
            setHasMoreRemote(data.length >= limitToUse);
            const hiddenSet = new Set(hiddenIdsRef.current);
            const mapped: Shoutout[] = [
              DEFAULT_SHOUTOUTS[0],
              ...data
                .filter((row) => !hiddenSet.has(row.id))
                .map((row) => ({
                  id: row.id,
                  author: row.author,
                  message: row.message,
                  timestamp: formatTime(row.created_at),
                  createdAt: row.created_at
                }))
            ];
            setShoutouts(mapped);
            setIsLiveConnected(true);
            setIsRefreshing(false);
            return;
          }
        } catch (e) {
          console.warn("Supabase fetch failed, falling back to local store:", e);
        }
      }

      // Fallback: local storage
      try {
        const saved = localStorage.getItem(LOCAL_SHOUTOUTS_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setShoutouts([DEFAULT_SHOUTOUTS[0], ...parsed.filter((p: Shoutout) => p.id !== "init-1")]);
          }
        }
      } catch {
        // ignore
      }
      setIsRefreshing(false);
    },
    [fetchLimit]
  );

  useEffect(() => {
    loadGuestbook(fetchLimit);
  }, [loadGuestbook, fetchLimit]);

  // Realtime Postgres + Presence + Broadcast channel
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const clientId = clientIdRef.current;
    const channel = supabase.channel("realtime-guestbook", {
      config: { presence: { key: clientId } }
    });
    channelRef.current = channel;

    channel
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "guestbook" },
        (payload) => {
          const newRow = payload.new as { id: string; author: string; message: string; created_at: string };
          if (hiddenIdsRef.current.includes(newRow.id)) return;
          setShoutouts((prev) => {
            if (prev.some((item) => item.id === newRow.id)) return prev;
            return [
              DEFAULT_SHOUTOUTS[0],
              {
                id: newRow.id,
                author: newRow.author,
                message: newRow.message,
                timestamp: formatTime(newRow.created_at),
                createdAt: newRow.created_at
              },
              ...prev.filter((p) => p.id !== "init-1")
            ];
          });

          if (feedRef.current && feedRef.current.scrollTop > 40) {
            setUnreadCount((c) => c + 1);
          }
          sound.playSuccess();
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "guestbook" },
        (payload) => {
          const oldRow = payload.old as { id?: string } | undefined;
          if (!oldRow?.id) return;
          setShoutouts((prev) => prev.filter((item) => item.id !== oldRow.id));
        }
      )
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        const count = Object.keys(state).length;
        setOnlineCount(Math.max(1, count));
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (!payload || payload.clientId === clientId) return;
        const name = String(payload.author || "Someone").slice(0, MAX_AUTHOR_LEN);
        setTypingAuthors((prev) => ({ ...prev, [name]: Date.now() }));
      })
      .on("broadcast", { event: "vibe_pulse" }, ({ payload }) => {
        if (!payload || payload.clientId === clientId) return;
        const sender = String(payload.author || "Visitor").slice(0, MAX_AUTHOR_LEN);
        sound.playRadarPing();
        triggerPulseBanner(`@${sender}`);
      })
      .subscribe(async (status) => {
        const subscribed = status === "SUBSCRIBED";
        setIsLiveConnected(subscribed);
        if (subscribed) {
          try {
            await channel.track({
              clientId,
              onlineAt: new Date().toISOString()
            });
          } catch {
            // ignore presence track error
          }
        }
      });

    return () => {
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [triggerPulseBanner]);

  // Listen for VIBE PULSE clicks from FriendLoungeCard header
  useEffect(() => {
    const handleLocalPulse = () => {
      const sender = authorInput.trim() || (isOperator ? "Operator" : "Friend");
      triggerPulseBanner(`@${sender}`);
      if (channelRef.current && isLiveConnected) {
        channelRef.current
          .send({
            type: "broadcast",
            event: "vibe_pulse",
            payload: { clientId: clientIdRef.current, author: sender }
          })
          .catch(() => {});
      }
    };

    window.addEventListener("zanex:vibe-pulse", handleLocalPulse);
    return () => window.removeEventListener("zanex:vibe-pulse", handleLocalPulse);
  }, [authorInput, isOperator, isLiveConnected, triggerPulseBanner]);

  const emitTyping = useCallback(() => {
    if (!channelRef.current || !isLiveConnected) return;
    const now = Date.now();
    if (now - lastTypingEmitRef.current < 1400) return;
    lastTypingEmitRef.current = now;
    const author = authorInput.trim() || (isOperator ? "Operator" : "Visitor");
    channelRef.current
      .send({
        type: "broadcast",
        event: "typing",
        payload: { clientId: clientIdRef.current, author }
      })
      .catch(() => {});
  }, [authorInput, isOperator, isLiveConnected]);

  const submitMessage = async (
    rawMessage: string,
    clearComposer = true,
    preserveLeadingIndent = false
  ): Promise<boolean> => {
    if (!rawMessage.trim() || isSubmitting || cooldownSec > 0) return false;
    const cleanMsg = preserveLeadingIndent
      ? rawMessage.replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g, "")
      : rawMessage.trim();

    if (cleanMsg.length > MAX_MESSAGE_LEN) {
      sound.playError();
      showNotice(`Message must be ${MAX_MESSAGE_LEN} chars or less.`);
      return false;
    }

    const author = authorInput.trim() || (isOperator ? "Operator" : "Friend");
    setIsSubmitting(true);

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from("guestbook")
          .insert([{ author, message: cleanMsg }])
          .select("id, author, message, created_at")
          .single();

        if (error) throw error;

        if (data) {
          const entry: Shoutout = {
            id: data.id,
            author: data.author,
            message: data.message,
            timestamp: formatTime(data.created_at),
            createdAt: data.created_at
          };
          setShoutouts((prev) => [
            DEFAULT_SHOUTOUTS[0],
            entry,
            ...prev.filter((p) => p.id !== "init-1" && p.id !== entry.id)
          ]);
        }
        showNotice("Broadcasted to live guestbook!");
      } catch (err: unknown) {
        console.error("Supabase insert error:", err);
        const nowIso = new Date().toISOString();
        const localEntry: Shoutout = {
          id: Date.now().toString(),
          author,
          message: cleanMsg,
          timestamp: formatTime(nowIso),
          createdAt: nowIso
        };
        setShoutouts((prev) => [DEFAULT_SHOUTOUTS[0], localEntry, ...prev.filter((p) => p.id !== "init-1")]);
        showNotice("Saved locally (cloud sync offline).");
      }
    } else {
      const nowIso = new Date().toISOString();
      const localEntry: Shoutout = {
        id: Date.now().toString(),
        author,
        message: cleanMsg,
        timestamp: formatTime(nowIso),
        createdAt: nowIso
      };
      const nonPinned = shoutouts.filter((p) => p.id !== "init-1");
      const updated = [localEntry, ...nonPinned.slice(0, 19)];
      setShoutouts([DEFAULT_SHOUTOUTS[0], ...updated]);
      try {
        localStorage.setItem(LOCAL_SHOUTOUTS_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      showNotice("Saved to browser session.");
    }

    if (clearComposer) {
      setMessageInput("");
    }
    setIsSubmitting(false);
    setCooldownSec(3);
    sound.playSuccess();
    sound.haptic([40, 20, 60]);
    feedRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    setUnreadCount(0);
    return true;
  };

  const handlePostShoutout = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitMessage(messageInput, true, false);
  };

  const handleCopyEntry = async (entry: Shoutout) => {
    try {
      await navigator.clipboard.writeText(`@${entry.author}: ${entry.message}`);
      setCopiedId(entry.id);
      sound.playClick();
      setTimeout(() => setCopiedId((curr) => (curr === entry.id ? null : curr)), 1500);
    } catch {
      sound.playError();
    }
  };

  const handleReplyEntry = (author: string) => {
    sound.playClick();
    setActiveTab("guestbook");
    const mention = `@${author} `;
    setMessageInput((prev) => {
      if (prev.startsWith(mention)) return prev;
      return `${mention}${prev}`.slice(0, MAX_MESSAGE_LEN);
    });
    setTimeout(() => messageInputRef.current?.focus(), 40);
  };

  const removeFromLocalShoutouts = (entryId: string) => {
    setShoutouts((prev) => {
      const next = prev.filter((item) => item.id !== entryId);
      try {
        localStorage.setItem(
          LOCAL_SHOUTOUTS_KEY,
          JSON.stringify(next.filter((p) => p.id !== "init-1"))
        );
      } catch {
        // ignore
      }
      return next;
    });
  };

  const hideLocally = (entryId: string) => {
    setHiddenIds((prev) => (prev.includes(entryId) ? prev : [...prev, entryId]));
    removeFromLocalShoutouts(entryId);
  };

  const performDelete = async (entry: Shoutout): Promise<boolean> => {
    if (isDeletingId) return false;
    setIsDeletingId(entry.id);
    setDeleteError(null);

    const isLikelyLocalId = /^\d+$/.test(entry.id);

    if (isSupabaseConfigured && supabase && !isLikelyLocalId) {
      try {
        const { data, error } = await supabase
          .from("guestbook")
          .delete()
          .eq("id", entry.id)
          .select("id");

        if (error) throw error;

        if (!data || data.length === 0) {
          hideLocally(entry.id);
          sound.playSuccess();
          showNotice("Removed locally (enable Supabase DELETE policy for global delete).");
          setIsDeletingId(null);
          return true;
        }

        removeFromLocalShoutouts(entry.id);
        showNotice("Message deleted from guestbook.");
      } catch (err: unknown) {
        console.error("Supabase delete error:", err);
        hideLocally(entry.id);
        sound.playSuccess();
        showNotice("Removed locally (cloud delete blocked by RLS).");
        setIsDeletingId(null);
        return true;
      }
    } else {
      removeFromLocalShoutouts(entry.id);
      showNotice("Message deleted.");
    }

    sound.playSuccess();
    setIsDeletingId(null);
    return true;
  };

  const openDeletePasswordPopup = (entry: Shoutout | null) => {
    sound.playClick();
    setPendingDeleteEntry(entry);
    setDeletePassword("");
    setDeleteError(null);
    setDeleteModalOpen(true);
    setTimeout(() => deleteInputRef.current?.focus(), 50);
  };

  const closeDeletePasswordPopup = () => {
    setDeleteModalOpen(false);
    setPendingDeleteEntry(null);
    setDeletePassword("");
    setDeleteError(null);
  };

  const handleConfirmDeletePopup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDeletingId) return;

    if (deletePassword !== DELETE_PASSWORD) {
      sound.playError();
      setDeleteError("Incorrect password");
      return;
    }

    setDeleteUnlocked(true);
    try {
      sessionStorage.setItem(DELETE_UNLOCKED_KEY, "1");
    } catch {
      // ignore
    }

    const target = pendingDeleteEntry;
    closeDeletePasswordPopup();

    if (target) {
      await performDelete(target);
    } else {
      sound.playSuccess();
      showNotice("Delete mode unlocked for this session.");
    }
  };

  const handleFeedScroll = () => {
    if (feedRef.current && feedRef.current.scrollTop <= 20 && unreadCount > 0) {
      setUnreadCount(0);
    }
  };

  const setCellValue = (r: number, c: number, value: string) => {
    setGrid((prev) => {
      if (prev[r][c] === value) return prev;
      return prev.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? value : cell)) : row));
    });
  };

  const asciiArt = useMemo(() => gridToAscii(grid), [grid]);
  const asciiEmpty = asciiArt.trim().length === 0;

  const handleStampAscii = async () => {
    if (asciiEmpty) return;
    const ok = await submitMessage(asciiArt, false, true);
    if (ok) {
      setActiveTab("guestbook");
    }
  };

  const filteredShoutouts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return shoutouts;
    return shoutouts.filter(
      (s) =>
        s.author.toLowerCase().includes(q) ||
        s.message.toLowerCase().includes(q)
    );
  }, [shoutouts, searchQuery]);

  const activeTypers = Object.keys(typingAuthors);
  const accentText = isOperator ? "text-primary" : "text-emerald-400";
  const accentBorderFocus = isOperator ? "focus:border-primary/50" : "focus:border-emerald-500/50";
  const accentButton = isOperator
    ? "bg-primary hover:bg-primary/90 text-black"
    : "bg-emerald-500 hover:bg-emerald-400 text-black";
  const accentTabActive = isOperator
    ? "bg-primary/15 border-primary/40 text-primary"
    : "bg-emerald-500/15 border-emerald-500/40 text-emerald-300";

  return (
    <div className="bg-black/50 border border-white/[0.08] rounded-xl p-3.5 sm:p-4 space-y-3 flex-1 flex flex-col relative">
      {/* Top Bar: Tabs + Live Telemetry + Feed Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setActiveTab("guestbook");
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase flex items-center gap-1.5 border transition-colors cursor-pointer ${
              activeTab === "guestbook"
                ? accentTabActive
                : "bg-white/[0.03] border-white/10 text-muted-foreground hover:text-foreground"
            }`}
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            <span>Guestbook</span>
            <span className="text-[9px] opacity-75">({Math.max(0, shoutouts.length - 1)})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setActiveTab("scratchpad");
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase flex items-center gap-1.5 border transition-colors cursor-pointer ${
              activeTab === "scratchpad"
                ? accentTabActive
                : "bg-white/[0.03] border-white/10 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            <span>Scratchpad</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-[10px] font-mono">
          <span
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/10 text-muted-foreground"
            title="Visitors currently viewing this lounge"
          >
            <Users className="w-3 h-3" />
            <span>{onlineCount}</span>
          </span>

          {isLiveConnected ? (
            <span className={`inline-flex items-center gap-1 ${accentText}`}>
              <Radio className="w-3 h-3 animate-pulse" /> LIVE
            </span>
          ) : isSupabaseConfigured ? (
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <Wifi className="w-3 h-3" /> SYNC
            </span>
          ) : (
            <span className="text-muted-foreground">LOCAL</span>
          )}

          {activeTab === "guestbook" && (
            <>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSearchOpen((prev) => !prev);
                }}
                title="Search guestbook"
                className={`p-1 rounded border transition-colors cursor-pointer ${
                  searchOpen
                    ? accentTabActive
                    : "bg-white/[0.03] border-white/10 text-muted-foreground hover:text-foreground"
                }`}
              >
                <Search className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setIsExpanded((prev) => !prev);
                }}
                title={isExpanded ? "Compact feed" : "Expand feed"}
                className="p-1 rounded bg-white/[0.03] border border-white/10 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                {isExpanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (deleteUnlocked) {
                    sound.playClick();
                    setDeleteUnlocked(false);
                    try {
                      sessionStorage.removeItem(DELETE_UNLOCKED_KEY);
                    } catch {
                      // ignore
                    }
                    showNotice("Delete mode locked.");
                  } else {
                    openDeletePasswordPopup(null);
                  }
                }}
                title={
                  deleteUnlocked
                    ? "Delete mode unlocked (click to lock)"
                    : "Unlock delete mode (once per session)"
                }
                className={`p-1 rounded border transition-colors cursor-pointer ${
                  deleteUnlocked
                    ? "bg-red-500/15 border-red-500/40 text-red-400"
                    : "bg-white/[0.03] border-white/10 text-muted-foreground hover:text-foreground"
                }`}
              >
                {deleteUnlocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  loadGuestbook(fetchLimit);
                }}
                disabled={isRefreshing}
                title="Refresh guestbook"
                className="p-1 rounded bg-white/[0.03] border border-white/10 text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${isRefreshing ? "animate-spin" : ""}`} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Live Vibe Pulse Banner */}
      <AnimatePresence>
        {livePulseNotice && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center justify-between gap-2 ${
              isOperator
                ? "bg-primary/15 border-primary/40 text-primary"
                : "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              {livePulseNotice}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {activeTab === "guestbook" ? (
        <>
          {/* Optional Search Bar */}
          <AnimatePresence>
            {searchOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-2 bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5">
                  <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter by @name or message..."
                    className="flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground/60"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Unread New Messages Pill */}
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                feedRef.current?.scrollTo({ top: 0, behavior: "smooth" });
                setUnreadCount(0);
              }}
              className={`self-center px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 shadow cursor-pointer ${accentButton}`}
            >
              <ArrowUp className="w-3 h-3" />
              <span>{unreadCount} new message{unreadCount > 1 ? "s" : ""}</span>
            </button>
          )}

          {/* Feed */}
          <div
            ref={feedRef}
            onScroll={handleFeedScroll}
            className={`space-y-2 flex-1 overflow-y-auto pr-1 custom-scrollbar transition-[max-height] duration-200 ${
              isExpanded ? "max-h-[420px]" : "max-h-56"
            }`}
          >
            {filteredShoutouts.length === 0 ? (
              <div className="p-4 text-center text-xs text-muted-foreground border border-dashed border-white/10 rounded-lg">
                No entries match &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {filteredShoutouts.map((s) => {
                  const isPinned = s.timestamp === "Pinned";
                  const relTime = formatRelativeTime(s.createdAt, s.timestamp, nowMs);
                  const fullTime = s.createdAt ? new Date(s.createdAt).toLocaleString() : s.timestamp;
                  const isMultilineArt = s.message.includes("\n");

                  return (
                    <motion.div
                      key={s.id}
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className={`group p-2.5 rounded-lg text-xs space-y-1 border ${
                        isPinned
                          ? isOperator
                            ? "bg-primary/10 border-primary/35"
                            : "bg-emerald-500/10 border-emerald-500/35"
                          : "bg-white/[0.02] border-white/[0.07] hover:border-white/15"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className={`font-bold truncate ${accentText}`}>@{s.author}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isPinned && (
                            <div className="flex items-center gap-1 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={() => handleReplyEntry(s.author)}
                                title={`Reply to @${s.author}`}
                                className="p-0.5 rounded hover:bg-white/10 text-muted-foreground hover:text-foreground cursor-pointer"
                              >
                                <Reply className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopyEntry(s)}
                                title="Copy message"
                                className="p-0.5 rounded hover:bg-white/10 text-muted-foreground hover:text-foreground cursor-pointer"
                              >
                                {copiedId === s.id ? (
                                  <Check className={`w-3 h-3 ${accentText}`} />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                              <button
                                type="button"
                                disabled={isDeletingId === s.id}
                                onClick={() => {
                                  if (deleteUnlocked) {
                                    sound.playClick();
                                    void performDelete(s);
                                    return;
                                  }
                                  openDeletePasswordPopup(s);
                                }}
                                title={
                                  deleteUnlocked
                                    ? "Delete message (session unlocked)"
                                    : "Delete message (password required once per session)"
                                }
                                className="p-0.5 rounded hover:bg-red-500/15 transition-colors cursor-pointer disabled:opacity-50 text-muted-foreground hover:text-red-400"
                              >
                                {isDeletingId === s.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin text-red-400" />
                                ) : (
                                  <Trash2 className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          )}
                          <span className="text-muted-foreground text-[9px]" title={fullTime}>
                            {relTime}
                          </span>
                        </div>
                      </div>
                      {isMultilineArt ? (
                        <pre
                          className={`font-mono text-[11px] leading-[1.15] tracking-[0.14em] whitespace-pre overflow-x-auto pt-0.5 ${accentText}`}
                        >
                          {s.message}
                        </pre>
                      ) : (
                        <p className="text-foreground/90 break-words leading-relaxed">{s.message}</p>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}

            {isSupabaseConfigured && hasMoreRemote && !searchQuery && fetchLimit < 100 && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setFetchLimit((prev) => Math.min(100, prev + 30));
                }}
                className="w-full py-1.5 text-[10px] font-bold uppercase rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                Load Older Messages
              </button>
            )}
          </div>

          {/* Live Typing Indicator */}
          {activeTypers.length > 0 && (
            <div className={`text-[10px] font-mono flex items-center gap-1.5 ${accentText}`}>
              <span className="inline-flex gap-0.5">
                <span className="w-1 h-1 rounded-full bg-current animate-bounce" />
                <span className="w-1 h-1 rounded-full bg-current animate-bounce [animation-delay:120ms]" />
                <span className="w-1 h-1 rounded-full bg-current animate-bounce [animation-delay:240ms]" />
              </span>
              <span>
                {activeTypers.slice(0, 2).map((n) => `@${n}`).join(", ")}
                {activeTypers.length > 2 ? ` +${activeTypers.length - 2}` : ""} typing...
              </span>
            </div>
          )}

          {/* Composer Form */}
          <form onSubmit={handlePostShoutout} className="pt-2 space-y-2 border-t border-white/[0.07]">
            <div className="flex flex-wrap items-center justify-between gap-1.5 pb-0.5">
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[10px] text-muted-foreground mr-0.5">Vibe:</span>
                {QUICK_REACTIONS.map((reaction) => (
                  <button
                    key={reaction}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setMessageInput((prev) => {
                        const next = prev ? `${prev} ${reaction}` : reaction;
                        return next.slice(0, MAX_MESSAGE_LEN);
                      });
                    }}
                    className={`text-[10px] px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/10 text-foreground/80 transition-colors cursor-pointer ${
                      isOperator
                        ? "hover:bg-primary/15 hover:border-primary/35 hover:text-primary"
                        : "hover:bg-emerald-500/15 hover:border-emerald-500/35 hover:text-emerald-300"
                    }`}
                  >
                    {reaction}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                {QUICK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setMessageInput((prev) => `${prev}${emoji}`.slice(0, MAX_MESSAGE_LEN));
                    }}
                    className="text-[11px] px-1.5 py-0.5 rounded bg-white/[0.04] hover:bg-white/10 border border-white/10 cursor-pointer"
                    title={`Insert ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={authorInput}
                onChange={(e) => setAuthorInput(e.target.value)}
                placeholder="Your Name / Handle"
                className={`sm:w-32 bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 sm:py-1.5 text-xs text-foreground outline-none placeholder:text-muted-foreground/60 ${accentBorderFocus}`}
                maxLength={MAX_AUTHOR_LEN}
                disabled={isSubmitting}
              />
              <div className="flex gap-2 flex-1">
                <div className="relative flex-1 min-w-0 flex items-center">
                  <input
                    ref={messageInputRef}
                    type="text"
                    value={messageInput}
                    onChange={(e) => {
                      setMessageInput(e.target.value);
                      emitTyping();
                    }}
                    placeholder="Leave a message in Zane's guestbook..."
                    className={`w-full bg-black/60 border border-white/15 rounded-lg pl-2.5 pr-12 py-2 sm:py-1.5 text-xs text-foreground outline-none placeholder:text-muted-foreground/60 ${accentBorderFocus}`}
                    maxLength={MAX_MESSAGE_LEN}
                    disabled={isSubmitting}
                  />
                  <span
                    className={`absolute right-2 text-[9px] font-mono pointer-events-none ${
                      messageInput.length >= MAX_MESSAGE_LEN
                        ? "text-red-400 font-bold"
                        : messageInput.length > 145
                        ? "text-amber-400"
                        : "text-muted-foreground/60"
                    }`}
                  >
                    {messageInput.length}/{MAX_MESSAGE_LEN}
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting || cooldownSec > 0 || !messageInput.trim()}
                  className={`px-3.5 py-2 sm:py-1.5 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-xs rounded-lg active:scale-95 transition-all flex items-center gap-1 shrink-0 cursor-pointer ${accentButton}`}
                >
                  {isSubmitting ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Send className="w-3 h-3" />
                  )}
                  <span>{cooldownSec > 0 ? `${cooldownSec}s` : "POST"}</span>
                </button>
              </div>
            </div>

            {statusNotice && (
              <div className={`text-[10px] flex items-center gap-1 font-bold animate-fade-in ${accentText}`}>
                <CheckCircle2 className="w-3 h-3" /> {statusNotice}
              </div>
            )}
          </form>
        </>
      ) : (
        /* SCRATCHPAD TAB: Simple 12x6 Draw Pad + Live Chat Preview */
        <div className="flex-1 flex flex-col justify-between space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-muted-foreground">
              Click or drag to draw &amp; erase
            </span>
            <div className="flex items-center gap-1">
              {(["tea", "heart", "smile"] as GridPresetName[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setGrid(buildPresetGrid(preset));
                  }}
                  className="text-[10px] px-2 py-0.5 rounded bg-white/[0.04] hover:bg-white/10 border border-white/10 text-muted-foreground hover:text-foreground uppercase cursor-pointer"
                >
                  {preset}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setGrid(createEmptyGrid());
                }}
                title="Clear pad"
                className="text-[10px] px-2 py-0.5 rounded bg-white/[0.04] hover:bg-red-500/20 border border-white/10 text-muted-foreground hover:text-red-300 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          {/* Interactive Pixel Pad */}
          <div
            className="grid gap-1 p-2.5 rounded-lg bg-black/70 border border-white/10 select-none touch-none mx-auto w-fit"
            style={{ gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))` }}
            onPointerMove={(e) => {
              if (dragPaintChar === null) return;
              const target = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
              const coords = target?.dataset?.cell;
              if (!coords) return;
              const [rStr, cStr] = coords.split(",");
              const r = Number(rStr);
              const c = Number(cStr);
              if (!Number.isNaN(r) && !Number.isNaN(c)) {
                setCellValue(r, c, dragPaintChar);
              }
            }}
          >
            {grid.map((row, rIdx) =>
              row.map((cell, cIdx) => {
                const isFilled = cell !== PIXEL_OFF;
                return (
                  <button
                    key={`${rIdx}-${cIdx}`}
                    type="button"
                    data-cell={`${rIdx},${cIdx}`}
                    aria-label={`Cell ${rIdx + 1},${cIdx + 1}`}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      try {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      } catch {
                        // ignore
                      }
                      const nextVal = isFilled ? PIXEL_OFF : PIXEL_ON;
                      setDragPaintChar(nextVal);
                      setCellValue(rIdx, cIdx, nextVal);
                    }}
                    className={`w-5 h-5 sm:w-6 sm:h-6 rounded-[3px] border transition-colors cursor-crosshair ${
                      isFilled
                        ? isOperator
                          ? "bg-primary border-primary/80 shadow-[0_0_8px_rgba(0,255,158,0.35)]"
                          : "bg-emerald-400 border-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.35)]"
                        : "bg-white/[0.03] border-white/[0.08] hover:border-white/25"
                    }`}
                  />
                );
              })
            )}
          </div>

          {/* Exact Chat Preview */}
          <div className="bg-black/60 border border-white/[0.08] rounded-lg px-3 py-2 space-y-1">
            <span className="text-[10px] uppercase text-muted-foreground block">Chat Preview</span>
            {asciiEmpty ? (
              <span className="text-[11px] text-muted-foreground/60 italic">Draw something above...</span>
            ) : (
              <pre
                className={`font-mono text-[11px] leading-[1.15] tracking-[0.14em] whitespace-pre overflow-x-auto ${accentText}`}
              >
                {asciiArt}
              </pre>
            )}
          </div>

          {/* Handle + Send to Chat */}
          <div className="flex flex-col sm:flex-row gap-2 pt-1 border-t border-white/[0.07]">
            <input
              type="text"
              value={authorInput}
              onChange={(e) => setAuthorInput(e.target.value)}
              placeholder="Your Name / Handle"
              className={`sm:w-36 bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 sm:py-1.5 text-xs text-foreground outline-none placeholder:text-muted-foreground/60 ${accentBorderFocus}`}
              maxLength={MAX_AUTHOR_LEN}
              disabled={isSubmitting}
            />
            <button
              type="button"
              disabled={isSubmitting || cooldownSec > 0 || asciiEmpty}
              onClick={handleStampAscii}
              className={`flex-1 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer ${accentButton}`}
            >
              {isSubmitting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
              <span>{cooldownSec > 0 ? `WAIT ${cooldownSec}s` : "SEND TO CHAT"}</span>
            </button>
          </div>

          {statusNotice && (
            <div className={`text-[10px] flex items-center gap-1 font-bold animate-fade-in ${accentText}`}>
              <CheckCircle2 className="w-3 h-3" /> {statusNotice}
            </div>
          )}
        </div>
      )}

      {/* One-Time Session Password Popup Modal */}
      <AnimatePresence>
        {deleteModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDeletePasswordPopup}
            className="fixed inset-0 z-[10002] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.form
              initial={{ scale: 0.92, opacity: 0, y: 8 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleConfirmDeletePopup}
              className="w-full max-w-xs rounded-xl bg-[#070b14] border border-red-500/40 p-4 space-y-3 shadow-[0_0_40px_rgba(239,68,68,0.2)] font-mono"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div className="flex items-center gap-2 text-red-400 text-xs font-bold uppercase">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Guestbook Mod Access</span>
                </div>
                <button
                  type="button"
                  onClick={closeDeletePasswordPopup}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Enter password once for this session to unlock message deletion.
              </p>

              {pendingDeleteEntry && (
                <div className="p-2 rounded bg-white/[0.03] border border-white/10 text-[10px] text-foreground/80 truncate">
                  <span className={`font-bold ${accentText}`}>@{pendingDeleteEntry.author}:</span>{" "}
                  {pendingDeleteEntry.message}
                </div>
              )}

              <input
                ref={deleteInputRef}
                type="password"
                autoFocus
                value={deletePassword}
                onChange={(e) => {
                  setDeletePassword(e.target.value);
                  if (deleteError) setDeleteError(null);
                }}
                placeholder="Enter password..."
                className="w-full bg-black/70 border border-red-500/35 focus:border-red-400 rounded-lg px-3 py-2 text-xs text-foreground outline-none placeholder:text-muted-foreground/60"
              />

              {deleteError && (
                <div className="text-[11px] text-red-400 font-bold">{deleteError}</div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={!deletePassword}
                  className="flex-1 py-2 rounded-lg bg-red-500 hover:bg-red-400 disabled:opacity-40 text-white font-bold text-xs uppercase cursor-pointer transition-colors"
                >
                  {pendingDeleteEntry ? "Unlock & Delete" : "Unlock Delete"}
                </button>
                <button
                  type="button"
                  onClick={closeDeletePasswordPopup}
                  className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-foreground text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

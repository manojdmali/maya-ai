import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Mic, 
  MicOff, 
  Power, 
  Terminal, 
  Volume2, 
  Globe, 
  Sparkles, 
  Activity, 
  Info,
  ExternalLink,
  X,
  RefreshCw,
  Sun,
  Moon,
  Radio,
  Check,
  Palette,
  Clock,
  Settings,
  Sliders,
  Layers,
  Cpu,
  Send,
  Maximize2
} from "lucide-react";
import { AudioStreamer } from "./lib/audio";
import {
  AppState,
  ToolCallPayload,
  ActivityLog,
  WaveStyle,
  UiEffectsState,
  INITIAL_UI_EFFECTS,
} from "./types";
import { SiriOrbCanvas, CanvasOrbMode } from "./components/SiriOrbCanvas";
import { ScreenEffectsOverlay } from "./components/ScreenEffectsOverlay";
import { OrbHudRings } from "./components/OrbHudRings";
import { CommandDock } from "./components/CommandDock";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { parseVoiceOrTextCommands } from "./lib/commands";

type ColorMode = "dark" | "light";

interface ThemeStyleTokens {
  bg: string;
  card: string;
  cardBorder: string;
  glowBg: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentText: string;
  headerAccent: string;
  outlineRing: string;
  centerOrbBg: string;
  orbInsideBg: string;
  orbInsideGlow: string;
  orbInsideBorder: string;
  sassyDivider: string;
  barsLColor: string;
  barsRColor: string;
  microWaveColor: string;
  badgeSassyDot: string;
  interactiveBtn: string;
  activePillBg: string;
}

interface ThemeConfig {
  id: string;
  name: string;
  desc: string;
  accentHex: string;
  sassyPhraseListening: string;
  sassyPhraseSpeaking: string;
  sassyPhraseMuted: string;
  dark: ThemeStyleTokens;
  light: ThemeStyleTokens;
}

const THEMES: ThemeConfig[] = [
  {
    id: "sakura",
    name: "Neon Sakura",
    desc: "Confident magenta and iridescent hot pink cyberpunk glow.",
    accentHex: "#ec4899",
    sassyPhraseListening: '"I\'m all ears, sweetie..."',
    sassyPhraseSpeaking: '"Listen closely, honey..."',
    sassyPhraseMuted: '"Quiet down there..."',
    dark: {
      bg: "bg-[#040206]",
      card: "bg-[#0c040d]/85",
      cardBorder: "border-pink-900/30",
      glowBg: "bg-pink-600/15",
      textPrimary: "text-zinc-100",
      textSecondary: "text-zinc-300",
      textMuted: "text-zinc-500",
      accentText: "text-pink-400",
      headerAccent: "text-pink-500",
      outlineRing: "border-pink-900/25",
      centerOrbBg: "from-zinc-900 via-pink-950 to-pink-600",
      orbInsideBg: "bg-[#080209]",
      orbInsideGlow: "from-pink-500/10 via-pink-600/5 to-transparent",
      orbInsideBorder: "border-pink-500/30",
      sassyDivider: "bg-pink-500",
      barsLColor: "bg-pink-900/50",
      barsRColor: "bg-pink-500",
      microWaveColor: "bg-pink-500",
      badgeSassyDot: "bg-pink-500",
      interactiveBtn: "from-pink-600 to-pink-500 hover:from-pink-500 hover:to-pink-400 text-white",
      activePillBg: "bg-pink-500/15 text-pink-300 border-pink-500/30"
    },
    light: {
      bg: "bg-[#fff5f8]",
      card: "bg-white/90",
      cardBorder: "border-pink-200/80",
      glowBg: "bg-pink-300/25",
      textPrimary: "text-zinc-900",
      textSecondary: "text-zinc-700",
      textMuted: "text-zinc-500",
      accentText: "text-pink-600",
      headerAccent: "text-pink-600",
      outlineRing: "border-pink-300/50",
      centerOrbBg: "from-pink-100 via-pink-300 to-pink-500",
      orbInsideBg: "bg-white",
      orbInsideGlow: "from-pink-500/15 via-pink-200/30 to-transparent",
      orbInsideBorder: "border-pink-300",
      sassyDivider: "bg-pink-500",
      barsLColor: "bg-pink-200",
      barsRColor: "bg-pink-500",
      microWaveColor: "bg-pink-600",
      badgeSassyDot: "bg-pink-600",
      interactiveBtn: "from-pink-600 to-pink-500 hover:from-pink-500 hover:to-pink-400 text-white",
      activePillBg: "bg-pink-50 text-pink-700 border-pink-200"
    }
  },
  {
    id: "frost",
    name: "Subzero Frost",
    desc: "Chilly arctic cyan and frozen subzero notes.",
    accentHex: "#06b6d4",
    sassyPhraseListening: '"Brr, speak up before I freeze..."',
    sassyPhraseSpeaking: '"Icy cold wisdom incoming..."',
    sassyPhraseMuted: '"Shh, freezing the mic..."',
    dark: {
      bg: "bg-[#01060f]",
      card: "bg-[#030e1d]/85",
      cardBorder: "border-cyan-900/30",
      glowBg: "bg-cyan-600/15",
      textPrimary: "text-zinc-100",
      textSecondary: "text-zinc-300",
      textMuted: "text-zinc-500",
      accentText: "text-cyan-400",
      headerAccent: "text-cyan-400",
      outlineRing: "border-cyan-900/30",
      centerOrbBg: "from-zinc-900 via-cyan-950 to-cyan-500",
      orbInsideBg: "bg-[#020b17]",
      orbInsideGlow: "from-cyan-500/10 via-cyan-600/5 to-transparent",
      orbInsideBorder: "border-cyan-500/30",
      sassyDivider: "bg-cyan-400",
      barsLColor: "bg-cyan-900/50",
      barsRColor: "bg-cyan-400",
      microWaveColor: "bg-cyan-400",
      badgeSassyDot: "bg-cyan-400",
      interactiveBtn: "from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white",
      activePillBg: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30"
    },
    light: {
      bg: "bg-[#f0f9ff]",
      card: "bg-white/90",
      cardBorder: "border-cyan-200/80",
      glowBg: "bg-cyan-300/25",
      textPrimary: "text-zinc-900",
      textSecondary: "text-zinc-700",
      textMuted: "text-zinc-500",
      accentText: "text-cyan-600",
      headerAccent: "text-cyan-600",
      outlineRing: "border-cyan-300/50",
      centerOrbBg: "from-cyan-100 via-cyan-300 to-cyan-500",
      orbInsideBg: "bg-white",
      orbInsideGlow: "from-cyan-500/15 via-cyan-200/30 to-transparent",
      orbInsideBorder: "border-cyan-300",
      sassyDivider: "bg-cyan-500",
      barsLColor: "bg-cyan-200",
      barsRColor: "bg-cyan-500",
      microWaveColor: "bg-cyan-600",
      badgeSassyDot: "bg-cyan-600",
      interactiveBtn: "from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white",
      activePillBg: "bg-cyan-50 text-cyan-700 border-cyan-200"
    }
  },
  {
    id: "cyber",
    name: "Cyberpunk Amber",
    desc: "Glowing neon gold and industrial desert yellow.",
    accentHex: "#f59e0b",
    sassyPhraseListening: '"Give me data, user. Now."',
    sassyPhraseSpeaking: '"Unlocking mainframe archives..."',
    sassyPhraseMuted: '"Feed offline. Feed halted."',
    dark: {
      bg: "bg-[#060401]",
      card: "bg-[#110b03]/85",
      cardBorder: "border-amber-900/30",
      glowBg: "bg-amber-600/15",
      textPrimary: "text-zinc-100",
      textSecondary: "text-zinc-300",
      textMuted: "text-zinc-500",
      accentText: "text-amber-400",
      headerAccent: "text-amber-400",
      outlineRing: "border-amber-900/30",
      centerOrbBg: "from-zinc-900 via-amber-950 to-amber-500",
      orbInsideBg: "bg-[#0d0802]",
      orbInsideGlow: "from-amber-500/10 via-amber-600/5 to-transparent",
      orbInsideBorder: "border-amber-500/30",
      sassyDivider: "bg-amber-400",
      barsLColor: "bg-amber-900/50",
      barsRColor: "bg-amber-400",
      microWaveColor: "bg-amber-400",
      badgeSassyDot: "bg-amber-400",
      interactiveBtn: "from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-zinc-950 font-bold",
      activePillBg: "bg-amber-500/15 text-amber-300 border-amber-500/30"
    },
    light: {
      bg: "bg-[#fffbeb]",
      card: "bg-white/90",
      cardBorder: "border-amber-200/80",
      glowBg: "bg-amber-300/25",
      textPrimary: "text-zinc-900",
      textSecondary: "text-zinc-700",
      textMuted: "text-zinc-500",
      accentText: "text-amber-700",
      headerAccent: "text-amber-600",
      outlineRing: "border-amber-300/50",
      centerOrbBg: "from-amber-100 via-amber-300 to-amber-500",
      orbInsideBg: "bg-white",
      orbInsideGlow: "from-amber-500/15 via-amber-200/30 to-transparent",
      orbInsideBorder: "border-amber-300",
      sassyDivider: "bg-amber-500",
      barsLColor: "bg-amber-200",
      barsRColor: "bg-amber-500",
      microWaveColor: "bg-amber-600",
      badgeSassyDot: "bg-amber-600",
      interactiveBtn: "from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white",
      activePillBg: "bg-amber-50 text-amber-800 border-amber-200"
    }
  },
  {
    id: "viper",
    name: "Acidic Viper",
    desc: "Toxic nuclear lime green and emerald bio-glow.",
    accentHex: "#84cc16",
    sassyPhraseListening: '"Injecting dataset into node..."',
    sassyPhraseSpeaking: '"Synthesizing chemical solution..."',
    sassyPhraseMuted: '"Warning: Mute protocol engaged..."',
    dark: {
      bg: "bg-[#010502]",
      card: "bg-[#040f06]/85",
      cardBorder: "border-lime-900/30",
      glowBg: "bg-lime-600/15",
      textPrimary: "text-zinc-100",
      textSecondary: "text-zinc-300",
      textMuted: "text-zinc-500",
      accentText: "text-lime-400",
      headerAccent: "text-lime-400",
      outlineRing: "border-lime-900/30",
      centerOrbBg: "from-zinc-900 via-emerald-950 to-lime-500",
      orbInsideBg: "bg-[#030b04]",
      orbInsideGlow: "from-lime-500/10 via-lime-600/5 to-transparent",
      orbInsideBorder: "border-lime-500/30",
      sassyDivider: "bg-lime-400",
      barsLColor: "bg-lime-900/50",
      barsRColor: "bg-lime-400",
      microWaveColor: "bg-lime-400",
      badgeSassyDot: "bg-lime-400",
      interactiveBtn: "from-lime-600 to-lime-500 hover:from-lime-500 hover:to-lime-400 text-zinc-950 font-bold",
      activePillBg: "bg-lime-500/15 text-lime-300 border-lime-500/30"
    },
    light: {
      bg: "bg-[#f4fbf6]",
      card: "bg-white/90",
      cardBorder: "border-lime-200/80",
      glowBg: "bg-lime-300/25",
      textPrimary: "text-zinc-900",
      textSecondary: "text-zinc-700",
      textMuted: "text-zinc-500",
      accentText: "text-emerald-700",
      headerAccent: "text-emerald-600",
      outlineRing: "border-lime-300/50",
      centerOrbBg: "from-lime-100 via-lime-300 to-lime-500",
      orbInsideBg: "bg-white",
      orbInsideGlow: "from-lime-500/15 via-lime-200/30 to-transparent",
      orbInsideBorder: "border-lime-300",
      sassyDivider: "bg-lime-500",
      barsLColor: "bg-lime-200",
      barsRColor: "bg-lime-500",
      microWaveColor: "bg-lime-600",
      badgeSassyDot: "bg-lime-600",
      interactiveBtn: "from-lime-600 to-emerald-600 hover:from-lime-500 hover:to-emerald-500 text-white",
      activePillBg: "bg-lime-50 text-emerald-800 border-lime-200"
    }
  },
  {
    id: "nebula",
    name: "Cosmic Nebula",
    desc: "Dreamy deep violet and stellar indigo dream.",
    accentHex: "#8b5cf6",
    sassyPhraseListening: '"Stellar frequencies received..."',
    sassyPhraseSpeaking: '"My telemetry points to you..."',
    sassyPhraseMuted: '"Star system dark. Audio muted."',
    dark: {
      bg: "bg-[#030109]",
      card: "bg-[#0b0417]/85",
      cardBorder: "border-violet-900/30",
      glowBg: "bg-violet-600/15",
      textPrimary: "text-zinc-100",
      textSecondary: "text-zinc-300",
      textMuted: "text-zinc-500",
      accentText: "text-violet-400",
      headerAccent: "text-violet-400",
      outlineRing: "border-violet-900/30",
      centerOrbBg: "from-zinc-900 via-violet-950 to-violet-500",
      orbInsideBg: "bg-[#070212]",
      orbInsideGlow: "from-violet-500/10 via-violet-600/5 to-transparent",
      orbInsideBorder: "border-violet-500/30",
      sassyDivider: "bg-violet-400",
      barsLColor: "bg-violet-900/50",
      barsRColor: "bg-violet-400",
      microWaveColor: "bg-violet-400",
      badgeSassyDot: "bg-violet-400",
      interactiveBtn: "from-violet-600 to-violet-500 hover:from-violet-500 hover:to-violet-400 text-white",
      activePillBg: "bg-violet-500/15 text-violet-300 border-violet-500/30"
    },
    light: {
      bg: "bg-[#f7f4fe]",
      card: "bg-white/90",
      cardBorder: "border-violet-200/80",
      glowBg: "bg-violet-300/25",
      textPrimary: "text-zinc-900",
      textSecondary: "text-zinc-700",
      textMuted: "text-zinc-500",
      accentText: "text-violet-700",
      headerAccent: "text-violet-600",
      outlineRing: "border-violet-300/50",
      centerOrbBg: "from-violet-100 via-violet-300 to-violet-500",
      orbInsideBg: "bg-white",
      orbInsideGlow: "from-violet-500/15 via-violet-200/30 to-transparent",
      orbInsideBorder: "border-violet-300",
      sassyDivider: "bg-violet-500",
      barsLColor: "bg-violet-200",
      barsRColor: "bg-violet-500",
      microWaveColor: "bg-violet-600",
      badgeSassyDot: "bg-violet-600",
      interactiveBtn: "from-violet-600 to-violet-500 hover:from-violet-500 hover:to-violet-400 text-white",
      activePillBg: "bg-violet-50 text-violet-800 border-violet-200"
    }
  },
  {
    id: "crimson",
    name: "Crimson Protocol",
    desc: "High-security dystopian mainframe red core.",
    accentHex: "#ef4444",
    sassyPhraseListening: '"Awaiting your commands, commander."',
    sassyPhraseSpeaking: '"Executing neural override protocols..."',
    sassyPhraseMuted: '"Mainframe isolated. Input severed."',
    dark: {
      bg: "bg-[#080101]",
      card: "bg-[#140404]/85",
      cardBorder: "border-rose-900/30",
      glowBg: "bg-rose-600/15",
      textPrimary: "text-zinc-100",
      textSecondary: "text-zinc-300",
      textMuted: "text-zinc-500",
      accentText: "text-rose-400",
      headerAccent: "text-rose-400",
      outlineRing: "border-rose-900/30",
      centerOrbBg: "from-zinc-900 via-rose-950 to-rose-600",
      orbInsideBg: "bg-[#0d0202]",
      orbInsideGlow: "from-rose-500/10 via-rose-600/5 to-transparent",
      orbInsideBorder: "border-rose-500/30",
      sassyDivider: "bg-rose-500",
      barsLColor: "bg-rose-900/50",
      barsRColor: "bg-rose-500",
      microWaveColor: "bg-rose-500",
      badgeSassyDot: "bg-rose-500",
      interactiveBtn: "from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white",
      activePillBg: "bg-rose-500/15 text-rose-300 border-rose-500/30"
    },
    light: {
      bg: "bg-[#fdf4f4]",
      card: "bg-white/90",
      cardBorder: "border-rose-200/80",
      glowBg: "bg-rose-300/25",
      textPrimary: "text-zinc-900",
      textSecondary: "text-zinc-700",
      textMuted: "text-zinc-500",
      accentText: "text-rose-700",
      headerAccent: "text-rose-600",
      outlineRing: "border-rose-300/50",
      centerOrbBg: "from-rose-100 via-rose-300 to-rose-500",
      orbInsideBg: "bg-white",
      orbInsideGlow: "from-rose-500/15 via-rose-200/30 to-transparent",
      orbInsideBorder: "border-rose-300",
      sassyDivider: "bg-rose-500",
      barsLColor: "bg-rose-200",
      barsRColor: "bg-rose-500",
      microWaveColor: "bg-rose-600",
      badgeSassyDot: "bg-rose-600",
      interactiveBtn: "from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white",
      activePillBg: "bg-rose-50 text-rose-800 border-rose-200"
    }
  }
];

export default function App() {
  const [status, setStatus] = useState<AppState>("disconnected");
  const [error, setError] = useState<string | null>(null);
  const [caption, setCaption] = useState<string>("Tap the Siri orb to awaken Maya.");
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [activeToolCall, setActiveToolCall] = useState<ToolCallPayload | null>(null);

  // Voice & Command Driven Futuristic UI Effects State
  const [effects, setEffects] = useState<UiEffectsState>(INITIAL_UI_EFFECTS);
  const [commandInput, setCommandInput] = useState<string>("");

  // User requested: Right sidebar hidden by default, shown on click of settings icon
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [sidebarActiveTab, setSidebarActiveTab] = useState<"style" | "themes" | "telemetry" | "diagnostics">("style");

  // Dual canvas option state: "siri-fluid" vs "kinetic-mesh"
  const [canvasOrbMode, setCanvasOrbMode] = useState<CanvasOrbMode>(() => {
    const saved = localStorage.getItem("maya_orb_mode");
    return saved === "kinetic-mesh" ? "kinetic-mesh" : "siri-fluid";
  });

  // Mode: dark or light
  const [colorMode, setColorMode] = useState<ColorMode>(() => {
    const saved = localStorage.getItem("maya_color_mode");
    if (saved === "light" || saved === "dark") return saved;
    return "dark";
  });

  const [theme, setTheme] = useState<ThemeConfig>(() => {
    const saved = localStorage.getItem("maya_theme");
    return THEMES.find((t) => t.id === saved) || THEMES[0];
  });

  // Responsive dynamic orb size
  const [orbSize, setOrbSize] = useState<number>(360);

  // Real-time amplitude volumes (0-100)
  const [micVal, setMicVal] = useState<number>(0);
  const [outVal, setOutVal] = useState<number>(0);
  const [latency, setLatency] = useState<number | null>(null);

  const streamerRef = useRef<AudioStreamer | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const logsContainerRef = useRef<HTMLDivElement>(null);
  const latencyStartRef = useRef<number>(0);
  const isMutedRef = useRef<boolean>(false);
  const statusRef = useRef<AppState>("disconnected");
  const themeRef = useRef<ThemeConfig>(theme);
  const themePulseTimerRef = useRef<number | null>(null);
  const transcriptBufferRef = useRef<{ source: "user" | "model" | ""; text: string }>({
    source: "",
    text: "",
  });

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  // Keep Tailwind v4 .dark class and mobile browser theme-color synced with Dark/Light mode
  useEffect(() => {
    document.documentElement.classList.toggle("dark", colorMode === "dark");
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", colorMode === "dark" ? "#040206" : "#fff5f8");
    }
  }, [colorMode]);

  // Keep mobile screen awake during an active hands-free voice session
  useEffect(() => {
    let wakeLock: { release: () => Promise<void> } | null = null;
    const isSessionActive = status !== "disconnected" && status !== "error";

    const requestWakeLock = async () => {
      if (!isSessionActive) return;
      const nav = navigator as unknown as {
        wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock) {
        try {
          wakeLock = await nav.wakeLock.request("screen");
        } catch {
          // Ignore if wake lock is unavailable or blocked by battery saver
        }
      }
    };

    requestWakeLock();

    const handleVisibility = () => {
      if (document.visibilityState === "visible" && isSessionActive) {
        requestWakeLock();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      if (wakeLock) {
        wakeLock.release().catch(() => {});
      }
    };
  }, [status]);

  const currentStyle = colorMode === "dark" ? theme.dark : theme.light;

  // Window resize listener for mobile-aware dynamic orb sizing
  useEffect(() => {
    const updateSize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w < 640) {
        // Fit comfortably inside 100dvh on compact smartphones (375x667 -> 430x932)
        const mobileTarget = Math.min(242, Math.floor(h * 0.27), Math.floor(w * 0.56));
        setOrbSize(Math.max(170, mobileTarget));
      } else if (w < 1024) {
        setOrbSize(Math.min(295, Math.floor(h * 0.34)));
      } else {
        setOrbSize(Math.min(340, Math.floor(h * 0.40)));
      }
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const addLog = useCallback((type: "tool" | "status" | "info", message: string, meta?: any) => {
    const newLog: ActivityLog = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: new Date().toLocaleTimeString(),
      type,
      message,
      meta
    };
    setActivityLogs((prev) => [...prev.slice(-35), newLog]);
  }, []);

  const applyColorMode = useCallback((nextMode: ColorMode) => {
    setColorMode(nextMode);
    localStorage.setItem("maya_color_mode", nextMode);
  }, []);

  const toggleColorMode = useCallback(() => {
    setColorMode((prev) => {
      const nextMode: ColorMode = prev === "dark" ? "light" : "dark";
      localStorage.setItem("maya_color_mode", nextMode);
      addLog("info", `Switched illumination to ${nextMode.toUpperCase()} mode.`);
      return nextMode;
    });
  }, [addLog]);

  const setOrbMode = useCallback((mode: CanvasOrbMode) => {
    setCanvasOrbMode(mode);
    localStorage.setItem("maya_orb_mode", mode);
    addLog("info", `Canvas visualizer switched to: ${mode === "siri-fluid" ? "Siri Fluid Aurora" : "Kinetic Quantum Mesh"}`);
  }, [addLog]);

  const selectTheme = useCallback((newTheme: ThemeConfig) => {
    setTheme(newTheme);
    localStorage.setItem("maya_theme", newTheme.id);

    // Audio reactive pulse kick (cancelled cleanly if re-triggered or unmounted)
    if (themePulseTimerRef.current !== null) {
      window.clearTimeout(themePulseTimerRef.current);
    }
    setOutVal(75);
    setMicVal(40);
    themePulseTimerRef.current = window.setTimeout(() => {
      setOutVal(0);
      setMicVal(0);
      themePulseTimerRef.current = null;
    }, 200);

    const sassyVerbalResponses = [
      `"Slipped into my ${newTheme.name} outfit, darling. Spicy, isn't it?"`,
      `"Calibrated state to ${newTheme.name}. Try not to fall in love instantly."`,
      `"How do you like ${newTheme.name}? It suits my high-fidelity hardware."`,
      `"Look at me, honey. ${newTheme.name} works wonders for my personality."`,
      `"Refined neural spectrum to ${newTheme.name}. Absolutely breathtaking, right?"`,
      `"New skin initialized: ${newTheme.name}. Mind your eyes."`
    ];
    const chosenResponse = sassyVerbalResponses[Math.floor(Math.random() * sassyVerbalResponses.length)];
    setCaption(chosenResponse);
    addLog("info", `Spectrum updated to ${newTheme.name}.`);
  }, [addLog]);

  const triggerSurpriseTheme = useCallback(() => {
    const availableThemes = THEMES.filter((t) => t.id !== themeRef.current.id);
    const randomTheme = availableThemes[Math.floor(Math.random() * availableThemes.length)];
    selectTheme(randomTheme);
  }, [selectTheme]);

  const clearBurst = useCallback(() => {
    setEffects((prev) => ({ ...prev, burstEffect: null }));
  }, []);

  const clearLaserScan = useCallback(() => {
    setEffects((prev) => ({ ...prev, laserScanId: 0 }));
  }, []);

  const clearRedAlert = useCallback(() => {
    setEffects((prev) => ({ ...prev, redAlertId: 0 }));
  }, []);

  const handleRedAlertPrankFinish = useCallback(() => {
    setCaption('Maya: "Just kidding! Did I get your heart racing, darling? 😉"');
    setEffects((prev) => ({
      ...prev,
      burstEffect: "confetti",
      burstTriggerId: prev.burstTriggerId + 1,
    }));
  }, []);

  const handleCountdownFinish = useCallback(() => {
    setEffects((prev) => ({
      ...prev,
      countdown: null,
      shockwavePulseId: prev.shockwavePulseId + 1,
    }));
    setCaption('Maya: "Time is up, honey! Mission complete."');
    addLog("info", "Sci-fi countdown ring completed.");
  }, [addLog]);

  const clearAllEffects = useCallback(() => {
    setEffects(INITIAL_UI_EFFECTS);
  }, []);

  // Unified UI Tool Call Executor (works from Gemini Live voice commands AND local text/dock commands)
  const executeUiToolCall = useCallback(
    (name: string, args: Record<string, any> = {}, id?: string) => {
      if (name === "setTheme") {
        const requestedMode = typeof args.mode === "string" ? args.mode.toLowerCase() : undefined;
        const requestedPalette = typeof args.palette === "string" ? args.palette.toLowerCase() : undefined;

        if (requestedMode === "light" || requestedMode === "dark") {
          applyColorMode(requestedMode);
          addLog("tool", `Command: setTheme(mode="${requestedMode}")`);
        } else if (requestedMode === "toggle") {
          setColorMode((prev) => {
            const next: ColorMode = prev === "dark" ? "light" : "dark";
            localStorage.setItem("maya_color_mode", next);
            addLog("tool", `Command: setTheme(mode="${next}")`);
            return next;
          });
        }

        if (requestedPalette) {
          const matched = THEMES.find(
            (t) =>
              t.id === requestedPalette ||
              t.name.toLowerCase().includes(requestedPalette)
          );
          if (matched) {
            selectTheme(matched);
            addLog("tool", `Command: setTheme(palette="${matched.name}")`);
          }
        }
        return true;
      }

      if (name === "toggleVisualEffect") {
        const effect = typeof args.effect === "string" ? args.effect.toLowerCase() : "";
        const enabled = args.enabled !== false;

        setEffects((prev) => {
          switch (effect) {
            case "waves": {
              const style: WaveStyle =
                args.style === "ocean" || args.style === "neon" || args.style === "aurora"
                  ? args.style
                  : prev.waveStyle;
              return { ...prev, waves: enabled, waveStyle: style };
            }
            case "matrix":
              return { ...prev, matrix: enabled };
            case "warp":
              return { ...prev, warp: enabled };
            case "aurora":
              return { ...prev, aurora: enabled };
            case "glitch":
              return { ...prev, glitch: enabled };
            case "fireflies":
              return { ...prev, fireflies: enabled };
            case "hearts":
              return { ...prev, hearts: enabled };
            case "shockwave":
              return {
                ...prev,
                shockwave: enabled,
                shockwavePulseId: enabled ? prev.shockwavePulseId + 1 : prev.shockwavePulseId,
              };
            case "supernova":
              return { ...prev, supernova: enabled };
            case "hologram":
              return { ...prev, hologram: enabled };
            case "spectrum":
              return { ...prev, spectrum: enabled };
            case "zen":
              return { ...prev, zen: enabled, mini: enabled ? false : prev.mini };
            case "mini":
              return { ...prev, mini: enabled, zen: enabled ? false : prev.zen };
            case "clock":
              return { ...prev, clock: enabled };
            default:
              return prev;
          }
        });

        addLog("tool", `Command: toggleVisualEffect("${effect}", ${enabled ? "ON" : "OFF"})`);
        return true;
      }

      if (name === "triggerBurstEffect" || name === "triggerEmojiFill") {
        const effect = typeof args.effect === "string" ? args.effect.toLowerCase() : "smile";
        if (effect === "clear") {
          setEffects((prev) => ({ ...prev, burstEffect: null, redAlertId: 0, laserScanId: 0 }));
        } else if (effect === "laser_scan") {
          setEffects((prev) => ({ ...prev, laserScanId: prev.laserScanId + 1 }));
        } else if (effect === "red_alert") {
          setEffects((prev) => ({ ...prev, redAlertId: prev.redAlertId + 1 }));
        } else if (
          effect === "clap" ||
          effect === "smile" ||
          effect === "fireworks" ||
          effect === "confetti"
        ) {
          setEffects((prev) => ({
            ...prev,
            burstEffect: effect,
            burstTriggerId: prev.burstTriggerId + 1,
          }));
        }
        addLog("tool", `Command: triggerBurstEffect("${effect}")`);
        return true;
      }

      if (name === "toggleScreenWaves") {
        const visible = args.visible !== false;
        const style: WaveStyle =
          args.style === "ocean" || args.style === "neon" || args.style === "aurora"
            ? args.style
            : "aurora";
        setEffects((prev) => ({ ...prev, waves: visible, waveStyle: style }));
        addLog("tool", `Command: toggleScreenWaves(${visible})`);
        return true;
      }

      if (name === "startCountdown") {
        const action = args.action === "stop" ? "stop" : "start";
        if (action === "stop") {
          setEffects((prev) => ({ ...prev, countdown: null }));
          addLog("tool", `Command: startCountdown("stop")`);
        } else {
          const seconds = Math.max(3, Math.min(300, Number(args.seconds) || 10));
          setEffects((prev) => ({
            ...prev,
            countdown: { totalSeconds: seconds, startedAt: Date.now() },
          }));
          addLog("tool", `Command: startCountdown(${seconds}s)`);
        }
        return true;
      }

      if (name === "clearScreenEffects") {
        clearAllEffects();
        addLog("tool", `Command: clearScreenEffects()`);
        return true;
      }

      if (name === "openWebsite") {
        const rawUrl = typeof args.url === "string" ? args.url.trim() : "";
        const label = typeof args.label === "string" ? args.label : undefined;
        if (!rawUrl) return false;
        let safeUrl: string;
        try {
          const parsed = new URL(rawUrl);
          if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
            return false;
          }
          safeUrl = parsed.toString();
        } catch {
          return false;
        }
        const linkData: ToolCallPayload = {
          name: "openWebsite",
          url: safeUrl,
          label,
          id: id || `tool-${Date.now()}`,
        };
        setActiveToolCall(linkData);
        addLog("tool", `Action: openWebsite("${label || safeUrl}")`, linkData);
        return true;
      }

      return false;
    },
    [addLog, applyColorMode, clearAllEffects, selectTheme]
  );

  // Dispatch text or dock commands (through Maya's live voice session when connected, or immediately offline)
  const submitCommand = useCallback(
    (rawText: string) => {
      const text = rawText.trim().slice(0, 500);
      if (!text) return;

      setCaption(`You: "${text}"`);
      setCommandInput("");

      // If connected to Maya Live WebSocket, send command to Maya so she responds by voice AND executes the tool
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "text_command", text }));
        addLog("info", `Sent command to Maya: "${text}"`);
        return;
      }

      // Offline immediate command execution so every futuristic UI command works instantaneously even before connecting mic
      const parsed = parseVoiceOrTextCommands(text);
      if (parsed.length > 0) {
        let lastReply = "";
        for (const cmd of parsed) {
          executeUiToolCall(cmd.name, cmd.args);
          lastReply = cmd.reply;
        }
        if (lastReply) setCaption(`Maya: ${lastReply}`);
        return;
      }

      const t = text.toLowerCase();
      if (/\bopen\s+wikipedia\b/i.test(t)) {
        executeUiToolCall("openWebsite", { url: "https://en.wikipedia.org", label: "Wikipedia" });
        setCaption('Maya: "Wikipedia is queued up and ready for you!"');
      } else if (/\bwhat\s+is\s+the\s+date\b|\btoday'?s\s+date\b/i.test(t)) {
        const today = new Date().toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        });
        setCaption(`Maya: "It's ${today}, darling. Tap the orb if you want to hear my voice!"`);
      } else {
        setCaption('Maya: "Tap the orb to awaken my voice so we can chat live about that!"');
      }
    },
    [addLog, executeUiToolCall]
  );

  const handleResetAllCommands = useCallback(() => {
    submitCommand("Reset all effects");
  }, [submitCommand]);

  // Scroll logs to bottom
  useEffect(() => {
    if (logsContainerRef.current) {
      logsContainerRef.current.scrollTop = logsContainerRef.current.scrollHeight;
    }
  }, [activityLogs, isSidebarOpen, sidebarActiveTab]);

  const cleanup = useCallback(() => {
    if (themePulseTimerRef.current !== null) {
      window.clearTimeout(themePulseTimerRef.current);
      themePulseTimerRef.current = null;
    }
    if (streamerRef.current) {
      const streamer = streamerRef.current;
      streamerRef.current = null;
      try {
        streamer.close();
      } catch (e) {
        console.error("Streamer cleanup error:", e);
      }
    }
    if (wsRef.current) {
      const socket = wsRef.current;
      wsRef.current = null;
      socket.onopen = null;
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;
      try {
        if (
          socket.readyState === WebSocket.OPEN ||
          socket.readyState === WebSocket.CONNECTING
        ) {
          socket.close();
        }
      } catch (e) {
        console.error("Socket cleanup error:", e);
      }
    }
    transcriptBufferRef.current = { source: "", text: "" };
    setMicVal(0);
    setOutVal(0);
    setLatency(null);
  }, []);

  // Ensure active microphone stream & WebSocket are always torn down on unmount
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  const handleDisconnect = useCallback(() => {
    cleanup();
    setStatus("disconnected");
    setCaption("Voice link disconnected. Tap the Siri orb to awaken Maya.");
    addLog("info", "Maya audio bridge severed.");
  }, [addLog, cleanup]);

  const toggleMute = useCallback(() => {
    const currentStatus = statusRef.current;
    if (currentStatus === "disconnected" || currentStatus === "connecting" || currentStatus === "error") {
      return;
    }

    const nextMuted = !isMutedRef.current;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);

    if (streamerRef.current) {
      streamerRef.current.setMuted(nextMuted);
    }

    if (nextMuted) {
      setMicVal(0);
      addLog("info", "Microphone muted (noise suppressed). Maya's voice remains active.");
      setCaption(themeRef.current.sassyPhraseMuted || '"Microphone muted. I can still speak to you, darling."');
    } else {
      addLog("info", "Microphone unmuted (live). Capturing your voice.");
      if (currentStatus !== "speaking") {
        setCaption("Microphone live. I'm all ears!");
      }
    }
  }, [addLog]);

  // Keyboard shortcut to close sidebar / exit Zen Mode (Esc) and toggle voice mute (M)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === "Escape") {
        if (isSidebarOpen) setIsSidebarOpen(false);
        if (effects.zen) setEffects((prev) => ({ ...prev, zen: false }));
      }
      if (
        (e.key === "m" || e.key === "M") &&
        statusRef.current !== "disconnected" &&
        statusRef.current !== "connecting" &&
        statusRef.current !== "error"
      ) {
        e.preventDefault();
        toggleMute();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSidebarOpen, effects.zen, toggleMute]);

  const startVoiceBridge = useCallback(async () => {
    if (statusRef.current === "connecting") return;

    try {
      cleanup();
      setStatus("connecting");
      setError(null);
      setCaption("Awakening Maya's vocal interface...");
      addLog("status", "Initializing Web Audio context & streamer...");

      const streamer = new AudioStreamer();
      streamerRef.current = streamer;
      // Synchronously unlock Web Audio on user tap for iOS Safari & mobile Chrome
      void streamer.prepareAudio();

      streamer.onMicVolume = (vol) => {
        if (isMutedRef.current) {
          setMicVal(0);
          return;
        }
        setMicVal(vol);
        setStatus((prev) => {
          if (prev === "speaking" || prev === "disconnected" || prev === "error") return prev;
          if (vol > 8) return "listening";
          if (vol <= 8 && prev === "listening") return "idle";
          return prev;
        });
      };

      streamer.onOutputVolume = (vol) => {
        setOutVal(vol);
        setStatus((prev) => {
          if (prev === "disconnected" || prev === "error") return prev;
          if (vol > 0) return "speaking";
          if (vol === 0 && prev === "speaking") return "idle";
          return prev;
        });
      };

      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/ws/live`;
      addLog("status", "Establishing secure WebSocket connection...");

      latencyStartRef.current = Date.now();
      const socket = new WebSocket(wsUrl);
      wsRef.current = socket;

      const failSession = (message: string) => {
        if (wsRef.current !== socket) return;
        setError(message);
        setStatus("error");
        setCaption(message);
        cleanup();
      };

      socket.onopen = async () => {
        if (wsRef.current !== socket) return;
        const ms = Date.now() - latencyStartRef.current;
        setLatency(ms);
        addLog("status", `Connected to Live Gemini server! Latency: ${ms}ms.`);

        try {
          await streamer.startRecording((base64) => {
            if (wsRef.current === socket && socket.readyState === WebSocket.OPEN) {
              socket.send(JSON.stringify({ audio: base64 }));
            }
          });

          // User may have cancelled while the browser microphone permission dialog was open
          if (wsRef.current !== socket) {
            streamer.close();
            return;
          }

          if (isMutedRef.current) {
            streamer.setMuted(true);
            addLog("info", "Connected with microphone muted.");
          } else {
            addLog("info", "Microphone live. Speak freely!");
          }
        } catch (err: any) {
          console.error("Mic hook up failed", err);
          failSession(
            err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError"
              ? "Microphone permission denied. Allow mic access to speak with Maya!"
              : err?.message || "Could not access microphone. Check browser permissions."
          );
        }
      };

      socket.onmessage = (event) => {
        if (wsRef.current !== socket) return;
        try {
          const payload = JSON.parse(event.data);

          if (payload.type === "audio") {
            if (streamerRef.current) {
              streamerRef.current.playChunk(payload.data);
            }
          } else if (payload.type === "interrupted") {
            if (streamerRef.current) {
              streamerRef.current.stopAllPlayback();
            }
            transcriptBufferRef.current = { source: "", text: "" };
            setStatus("idle");
            setCaption("Interrupted! Go ahead, I'm listening...");
            addLog("status", "Interruption detected. Purging audio queue.");
          } else if (payload.type === "status") {
            if (payload.status === "idle") {
              setStatus("idle");
              setCaption("I'm listening, darling. What's on your mind?");
            } else {
              setCaption(payload.message || "Connecting session...");
            }
            if (payload.message) {
              addLog("status", payload.message);
            }
          } else if (payload.type === "transcript") {
            const source = payload.source === "user" ? "user" : "model";
            const chunk = String(payload.text || "");
            if (transcriptBufferRef.current.source === source) {
              const needsSpace =
                transcriptBufferRef.current.text.length > 0 &&
                !transcriptBufferRef.current.text.endsWith(" ") &&
                !chunk.startsWith(" ");
              transcriptBufferRef.current.text += (needsSpace ? " " : "") + chunk;
            } else {
              transcriptBufferRef.current = { source, text: chunk };
            }
            const fullText = transcriptBufferRef.current.text.trim();
            if (source === "user") {
              setCaption(`You: "${fullText}"`);
            } else {
              setCaption(`Maya: "${fullText}"`);
            }
          } else if (payload.type === "turn_complete") {
            transcriptBufferRef.current = { source: "", text: "" };
          } else if (payload.type === "tool_call") {
            executeUiToolCall(payload.name, payload.args || {}, payload.id);
          } else if (payload.type === "error") {
            failSession(payload.message || "Live voice session error.");
          }
        } catch (err) {
          console.error("Failed parsing message", err);
        }
      };

      socket.onclose = () => {
        if (wsRef.current !== socket) return;
        addLog("info", "WebSocket connection closed.");
        handleDisconnect();
      };

      socket.onerror = (err) => {
        console.error("Socket error", err);
        failSession("Connection error with live server. Tap the orb to reconnect.");
      };
    } catch (e: any) {
      console.error(e);
      setError(e?.message || "Failed to start audio session.");
      setStatus("error");
      cleanup();
    }
  }, [addLog, cleanup, executeUiToolCall, handleDisconnect]);

  const handleOrbClick = useCallback(() => {
    const currentStatus = statusRef.current;
    if (currentStatus === "disconnected" || currentStatus === "error") {
      void startVoiceBridge();
    } else {
      toggleMute();
    }
  }, [startVoiceBridge, toggleMute]);

  const getStatusLabel = () => {
    switch (status) {
      case "disconnected":
        return { text: "Tap to Awaken", color: "text-zinc-400", dot: "bg-zinc-400" };
      case "connecting":
        return { text: "Connecting...", color: "text-amber-400", dot: "bg-amber-400 animate-ping" };
      case "idle":
        if (isMuted) {
          return { text: "Mic Muted • Bot Audio Active", color: "text-rose-400", dot: "bg-rose-500" };
        }
        return { text: "Online & Listening", color: "text-emerald-400", dot: "bg-emerald-400" };
      case "listening":
        if (isMuted) {
          return { text: "Mic Muted (Noise Suppressed)", color: "text-rose-400", dot: "bg-rose-500" };
        }
        return { text: "Hearing Voice...", color: "text-cyan-400", dot: "bg-cyan-400 animate-ping" };
      case "speaking":
        if (isMuted) {
          return { text: "Maya Speaking (Mic Muted)", color: currentStyle.accentText, dot: `${currentStyle.badgeSassyDot} animate-pulse` };
        }
        return { text: "Maya Speaking", color: currentStyle.accentText, dot: `${currentStyle.badgeSassyDot} animate-pulse` };
      case "error":
        return { text: "Connection Fault", color: "text-rose-500", dot: "bg-rose-500" };
      default:
        return { text: "Ready", color: "text-zinc-400", dot: "bg-zinc-400" };
    }
  };

  const statusInfo = getStatusLabel();

  // Equalizer Micro Sound Wave Bars for subtle presence
  const barCount = 9;
  const bars = Array.from({ length: barCount });

  const activeEnergy = Math.min(100, Math.max(micVal, outVal) + (effects.supernova ? 45 : 0));
  const effectiveOrbSize = effects.mini ? 108 : effects.supernova ? Math.round(orbSize * 1.08) : orbSize;

  return (
    <div 
      id="maya_root" 
      className={`h-[100dvh] min-h-[100dvh] ${currentStyle.bg} ${currentStyle.textPrimary} font-sans flex flex-col relative overflow-hidden select-none transition-colors duration-500 ${
        effects.glitch ? "maya-glitch-active" : ""
      }`}
    >
      {/* Dynamic Ambient Background Glow */}
      <div 
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] sm:w-[500px] sm:h-[500px] md:w-[650px] md:h-[650px] ${currentStyle.glowBg} rounded-full blur-[90px] sm:blur-[140px] pointer-events-none transition-all duration-300 ${
          effects.supernova ? "opacity-95 scale-125" : "opacity-60"
        }`}
      />

      {/* Offline Connectivity Banner */}
      <OfflineIndicator />

      {/* Full-Screen Futuristic Visual Effects Engine */}
      <ScreenEffectsOverlay
        effects={effects}
        audioEnergy={activeEnergy}
        accentHex={theme.accentHex}
        colorMode={colorMode}
        onClearBurst={clearBurst}
        onClearLaserScan={clearLaserScan}
        onClearRedAlert={clearRedAlert}
        onRedAlertPrankFinish={handleRedAlertPrankFinish}
      />

      {/* TOP HEADER: Compact Native Mobile App Bar + Clean Desktop Bar (Fades away in Zen Mode) */}
      {!effects.zen && (
      <header className={`sticky top-0 z-30 border-b shrink-0 safe-top ${
        effects.hologram
          ? "border-cyan-400/50 bg-cyan-950/35"
          : colorMode === "dark"
          ? "border-zinc-800/80 bg-zinc-950/75"
          : "border-zinc-200/90 bg-white/80"
      } backdrop-blur-xl px-3 sm:px-6 pb-2 sm:py-3 transition-colors duration-300`}>
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 sm:gap-3">
          
          {/* Left: Logo & Identity */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold bg-gradient-to-tr ${currentStyle.centerOrbBg} shadow-sm shrink-0`}>
              <Radio className="w-4 h-4 text-white" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-sm sm:text-base font-bold tracking-tight whitespace-nowrap">
                  MAYA
                </span>
                <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-semibold border ${currentStyle.activePillBg}`}>
                  Live
                </span>
              </div>
              <span className={`text-[9px] uppercase tracking-[0.25em] font-mono ${currentStyle.accentText} hidden sm:block`}>
                Voice-to-Voice AI
              </span>
            </div>
          </div>

          {/* Center: Canvas Orb Option Switcher (Desktop/Tablet; mobile switches inside Settings sheet) */}
          <div className={`hidden md:flex items-center p-0.5 rounded-full border text-[11px] font-mono font-medium transition-all ${
            colorMode === "dark" 
              ? "bg-zinc-900/90 border-zinc-800" 
              : "bg-zinc-100 border-zinc-200"
          }`}>
            <button
              onClick={() => setOrbMode("siri-fluid")}
              className={`px-3 py-1 rounded-full flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                canvasOrbMode === "siri-fluid"
                  ? colorMode === "dark"
                    ? "bg-zinc-800 text-pink-400 font-semibold shadow-xs"
                    : "bg-white text-pink-600 font-semibold shadow-xs"
                  : colorMode === "dark"
                  ? "text-zinc-400 hover:text-zinc-200"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
              title="Apple Siri Fluid Aurora Orb"
            >
              <Sparkles className="w-3 h-3" />
              <span>Fluid Siri</span>
            </button>
            <button
              onClick={() => setOrbMode("kinetic-mesh")}
              className={`px-3 py-1 rounded-full flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                canvasOrbMode === "kinetic-mesh"
                  ? colorMode === "dark"
                    ? "bg-zinc-800 text-cyan-400 font-semibold shadow-xs"
                    : "bg-white text-cyan-600 font-semibold shadow-xs"
                  : colorMode === "dark"
                  ? "text-zinc-400 hover:text-zinc-200"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
              title="Quantum Kinetic Wave Mesh Sphere"
            >
              <Layers className="w-3 h-3" />
              <span>Kinetic Mesh</span>
            </button>
          </div>

          {/* Right: PWA Install + Quick Mute (Desktop) + Light/Dark Mode + Settings */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton
              colorMode={colorMode}
              interactiveBtnClass={currentStyle.interactiveBtn}
              variant="header"
            />

            {/* Quick Voice Mute Icon Button in Header (Desktop during active session; mobile uses thumb bar) */}
            {status !== "disconnected" && status !== "error" && (
              <button
                onClick={toggleMute}
                title={isMuted ? "Unmute microphone (Press M)" : "Mute microphone to filter background noise (Press M)"}
                className={`hidden sm:flex min-h-[40px] px-2.5 rounded-xl border transition-all cursor-pointer items-center gap-1.5 ${
                  isMuted
                    ? "bg-rose-500/15 border-rose-500/50 text-rose-400 hover:bg-rose-500/25 ring-2 ring-rose-500/30"
                    : colorMode === "dark"
                    ? "bg-zinc-900/90 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                    : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-100 shadow-xs"
                }`}
                aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
              >
                {isMuted ? (
                  <MicOff className="w-4 h-4 text-rose-500 animate-pulse" />
                ) : (
                  <Mic className="w-4 h-4 text-emerald-400" />
                )}
                <span className="text-[11px] font-mono font-bold">
                  {isMuted ? "MUTED" : "MUTE"}
                </span>
              </button>
            )}
            
            {/* Light / Dark Mode Toggle (44x44px touch target) */}
            <button
              onClick={toggleColorMode}
              title={`Switch to ${colorMode === "dark" ? "Light" : "Dark"} Mode`}
              className={`min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl border transition-all cursor-pointer flex items-center justify-center active:scale-95 ${
                colorMode === "dark"
                  ? "bg-zinc-900/90 border-zinc-800 text-amber-400 hover:bg-zinc-800"
                  : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-100 shadow-xs"
              }`}
              aria-label="Toggle theme mode"
            >
              {colorMode === "dark" ? (
                <Sun className="w-4 h-4 transition-transform hover:rotate-45" />
              ) : (
                <Moon className="w-4 h-4 text-violet-600 transition-transform hover:-rotate-12" />
              )}
            </button>

            {/* SETTINGS ICON BUTTON (44x44px touch target) */}
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              id="sidebar_settings_trigger"
              title="Settings & App Controls"
              className={`relative min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl border transition-all cursor-pointer flex items-center justify-center active:scale-95 ${
                isSidebarOpen
                  ? `${currentStyle.activePillBg} ring-2 ring-pink-500/30`
                  : colorMode === "dark"
                  ? "bg-zinc-900/90 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                  : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-100 shadow-xs"
              }`}
              aria-label="Toggle settings drawer"
            >
              <Settings className={`w-4 h-4 transition-transform duration-300 ${isSidebarOpen ? "rotate-90 text-pink-500" : ""}`} />
            </button>

          </div>

        </div>
      </header>
      )}

      {/* FRONT MAIN STAGE: Centered Orb + Thumb-Zone Controls */}
      <main className="flex-1 min-h-0 overflow-y-auto no-scrollbar flex flex-col items-center justify-center relative px-3 sm:px-4 py-2 sm:py-4 w-full max-w-4xl mx-auto z-20">
        
        {/* Active Tool Call Banner (Website opened interceptor) */}
        <AnimatePresence>
          {activeToolCall && (
            <motion.div
              initial={{ opacity: 0, y: -15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`w-full max-w-md mb-3 border rounded-2xl p-3 shadow-lg relative overflow-hidden backdrop-blur-xl ${
                colorMode === "dark"
                  ? "bg-zinc-950/90 border-pink-500/40"
                  : "bg-white/95 border-pink-300 shadow-sm"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-500 shrink-0">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[9px] font-mono tracking-widest text-pink-500 font-bold uppercase block">
                      TOOL TRIGGERED
                    </span>
                    <h3 className="text-xs font-semibold truncate">
                      {activeToolCall.label || activeToolCall.url}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={activeToolCall.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-gradient-to-r from-pink-600 to-pink-500 text-white font-medium text-xs py-1.5 px-3 rounded-lg flex items-center gap-1 shadow-sm"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button 
                    onClick={() => setActiveToolCall(null)}
                    className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Central Siri-Inspired Circular Ball Container (Docks to Corner in Mini Mode) */}
        <div
          className={
            effects.mini
              ? "fixed bottom-20 right-3 sm:bottom-28 sm:right-5 z-40 flex flex-col items-center p-2.5 rounded-2xl border backdrop-blur-xl shadow-2xl transition-all duration-300 bg-zinc-950/85 border-cyan-500/40"
              : "relative flex flex-col items-center justify-center my-auto py-1 sm:py-2 transition-all duration-300"
          }
        >
          {effects.mini && (
            <button
              type="button"
              onClick={() => executeUiToolCall("toggleVisualEffect", { effect: "mini", enabled: false })}
              title="Expand orb back to center stage"
              className="mb-1 min-h-[36px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-mono text-zinc-200 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Expand</span>
            </button>
          )}

          {/* Subtle Outer Audio Halo Ring */}
          {!effects.mini && (
          <div 
            className={`absolute rounded-full border transition-all duration-500 pointer-events-none ${currentStyle.outlineRing}`}
            style={{
              width: effectiveOrbSize * 1.14,
              height: effectiveOrbSize * 1.14,
              transform: `scale(${status === "speaking" ? 1 + (outVal / 100) * 0.12 : status === "listening" ? 1 + (micVal / 100) * 0.08 : 1})`,
              opacity: status === "disconnected" ? 0.2 : 0.6
            }}
          />
          )}

          {/* THE SIRI CANVAS ORB + FUTURISTIC HUD RINGS */}
          <div className="relative z-10 flex items-center justify-center">
            {!effects.mini && (
              <OrbHudRings
                orbSize={effectiveOrbSize}
                audioEnergy={activeEnergy}
                accentHex={theme.accentHex}
                colorMode={colorMode}
                supernova={effects.supernova}
                hologram={effects.hologram}
                spectrum={effects.spectrum}
                countdown={effects.countdown}
                onCountdownFinish={handleCountdownFinish}
              />
            )}

            <SiriOrbCanvas
              mode={canvasOrbMode}
              status={status}
              micVolume={effects.supernova ? Math.min(100, micVal + 40) : micVal}
              outputVolume={effects.supernova ? Math.min(100, outVal + 55) : outVal}
              accentHex={effects.hologram ? "#06b6d4" : theme.accentHex}
              colorMode={colorMode}
              size={effectiveOrbSize}
              onClick={handleOrbClick}
              className="transition-transform duration-200"
            />

            {/* Overlaid Center Mic Icon & State Prompt inside or over the ball */}
            <div 
              className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
            >
              <div className="flex flex-col items-center justify-center drop-shadow-md">
                {status === "disconnected" || status === "error" ? (
                  <div className="flex flex-col items-center transform transition-transform group-hover:scale-110">
                    <div className={`${effects.mini ? "w-10 h-10" : "w-14 h-14 sm:w-16 sm:h-16 mb-1.5"} rounded-full bg-zinc-950/40 dark:bg-zinc-950/60 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-lg`}>
                      <Mic className={`${effects.mini ? "w-5 h-5" : "w-7 h-7 sm:w-8 sm:h-8"} text-white/90`} />
                    </div>
                    {!effects.mini && (
                    <span className="text-[10px] sm:text-[11px] font-mono font-bold tracking-widest uppercase text-white/90 drop-shadow-md">
                      {status === "error" ? "TAP TO RETRY" : "TAP TO AWAKEN"}
                    </span>
                    )}
                  </div>
                ) : status === "connecting" ? (
                  <div className="flex flex-col items-center">
                    <RefreshCw className="w-9 h-9 sm:w-10 sm:h-10 text-white animate-spin drop-shadow-md" />
                    <span className="text-[10px] font-mono font-semibold tracking-wider uppercase text-white/90 mt-2 drop-shadow-md">
                      SYNCING...
                    </span>
                  </div>
                ) : isMuted ? (
                  <div className="flex flex-col items-center">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-rose-500/25 backdrop-blur-md border border-rose-500/60 flex items-center justify-center shadow-lg ring-4 ring-rose-500/20 animate-pulse">
                      <MicOff className="w-7 h-7 sm:w-8 sm:h-8 text-rose-400" />
                    </div>
                    <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-rose-400 mt-1.5 drop-shadow-md">
                      MIC MUTED
                    </span>
                    <span className="text-[8px] font-mono text-zinc-300 dark:text-zinc-400 uppercase tracking-wide">
                      Tap Orb to Speak
                    </span>
                  </div>
                ) : status === "speaking" ? (
                  <div className="flex flex-col items-center">
                    <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-xs flex items-center justify-center">
                      <Volume2 className="w-7 h-7 text-white animate-pulse drop-shadow-md" />
                    </div>
                  </div>
                ) : status === "listening" ? (
                  <div className="flex flex-col items-center">
                    <div className="w-12 h-12 rounded-full bg-cyan-500/20 backdrop-blur-xs flex items-center justify-center">
                      <Mic className="w-7 h-7 text-cyan-300 animate-bounce drop-shadow-md" />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-xs flex items-center justify-center">
                      <Mic className="w-6 h-6 text-white/80" />
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Equalizer Micro Sound Wave Bars */}
          {!effects.mini && !effects.zen && (
          <div className="h-6 flex items-center justify-center gap-1.5 w-44 z-10 mt-2">
            {bars.map((_, i) => {
              const outputEnergyFactor = status === "speaking" ? outVal / 100 : status === "listening" ? micVal / 100 : 0.05;
              const harmonicWeight = 0.35 + Math.abs(Math.sin(i * 1.15 + outputEnergyFactor * 4.5)) * 0.65;
              const heightVal = Math.max(4, Math.min(22, Math.round(4 + outputEnergyFactor * 18 * harmonicWeight)));
              
              return (
                <div
                  key={i}
                  className={`w-1 transition-all duration-75 rounded-full ${
                    status === "speaking" 
                      ? currentStyle.microWaveColor 
                      : status === "listening" 
                      ? "bg-cyan-500" 
                      : colorMode === "dark" ? "bg-zinc-800" : "bg-zinc-300"
                  }`}
                  style={{ height: `${heightVal}px` }}
                />
              );
            })}
          </div>
          )}

          {/* Status Label */}
          {!effects.mini && !effects.zen && (
          <div className="mt-2 flex items-center gap-2 text-xs font-mono font-medium">
            <span className={`w-2 h-2 rounded-full ${statusInfo.dot}`} />
            <span className={statusInfo.color}>{statusInfo.text}</span>
          </div>
          )}

          {/* Dedicated Orb Voice Mute Button (Desktop/Tablet; mobile uses bottom thumb-zone Mute button) */}
          {status !== "disconnected" && status !== "error" && !effects.mini && !effects.zen && (
            <motion.div 
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="hidden sm:flex mt-3 items-center justify-center z-20"
            >
              <button
                onClick={toggleMute}
                id="orb_quick_mute_btn"
                title={isMuted ? "Unmute microphone (Press M)" : "Mute microphone to filter out background noise (Press M)"}
                className={`group px-4 py-2 rounded-full border text-xs font-mono font-bold flex items-center gap-2.5 transition-all cursor-pointer shadow-md backdrop-blur-xl ${
                  isMuted
                    ? "bg-rose-500/20 border-rose-500/50 text-rose-300 hover:bg-rose-500/30 ring-2 ring-rose-500/40"
                    : colorMode === "dark"
                    ? "bg-zinc-900/90 border-zinc-700/80 text-zinc-200 hover:bg-zinc-800 hover:border-zinc-500"
                    : "bg-white/95 border-zinc-300 text-zinc-800 hover:bg-zinc-100 shadow-sm"
                }`}
              >
                <div className={`p-1.5 rounded-full flex items-center justify-center ${
                  isMuted ? "bg-rose-500 text-white animate-pulse" : "bg-emerald-500/20 text-emerald-400"
                }`}>
                  {isMuted ? (
                    <MicOff className="w-3.5 h-3.5" />
                  ) : (
                    <Mic className="w-3.5 h-3.5 text-emerald-500" />
                  )}
                </div>

                <div className="flex flex-col text-left">
                  <div className="flex items-center gap-1.5">
                    <span className="tracking-wider uppercase text-[11px]">
                      {isMuted ? "MIC MUTED" : "MUTE MY VOICE"}
                    </span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded border border-current opacity-70">
                      M
                    </span>
                  </div>
                  <span className="text-[9px] opacity-75 font-sans font-normal leading-tight">
                    {isMuted ? "Background noise blocked • Bot voice playing" : "Mute mic so noise won't interrupt bot"}
                  </span>
                </div>
              </button>
            </motion.div>
          )}

        </div>

        {/* Informational Banner when Muted (Informs user that noise is blocked while assistant voice stays active) */}
        <AnimatePresence>
          {isMuted && status !== "disconnected" && status !== "error" && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              className="w-full max-w-lg mt-2 px-3 py-2 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between gap-2.5 shadow-sm backdrop-blur-md"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 shrink-0">
                  <MicOff className="w-4 h-4 animate-pulse" />
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="font-mono font-bold text-[11px] text-rose-200 uppercase tracking-wide truncate">
                    Microphone Muted
                  </span>
                  <p className="text-[10px] text-rose-300/80 truncate">
                    Noise blocked. Maya's voice stays audible.
                  </p>
                </div>
              </div>
              <button
                onClick={toggleMute}
                className="shrink-0 min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-mono text-[10px] font-bold tracking-wider uppercase transition-all cursor-pointer shadow-xs active:scale-95"
              >
                UNMUTE
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live Subtitle, Command Input & Primary Thumb-Zone Controls (Hidden in Zen Mode) */}
        {!effects.zen && (
        <div className="w-full max-w-lg flex flex-col items-center gap-2 mt-2 pb-1">
          {/* Live Subtitle / Conversation Bubble */}
          <div className={`w-full ${currentStyle.card} border ${
            effects.hologram ? "border-cyan-400/60 shadow-[0_0_24px_rgba(6,182,212,0.18)]" : currentStyle.cardBorder
          } px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl shadow-sm backdrop-blur-md relative overflow-hidden min-h-[48px] sm:min-h-[54px] flex items-center justify-center transition-all`}>
            <div className={`absolute top-0 inset-x-0 h-[2px] ${
              status === "speaking" ? currentStyle.sassyDivider : status === "listening" ? "bg-cyan-500 animate-pulse" : colorMode === "dark" ? "bg-zinc-800" : "bg-zinc-200"
            }`} />

            <p className={`text-xs sm:text-sm font-normal text-center leading-relaxed tracking-wide line-clamp-3 ${colorMode === "dark" ? "text-zinc-200" : "text-zinc-800"}`}>
              {caption}
            </p>
          </div>

          {/* Interactive Command Input Bar (16px font on mobile prevents iOS Safari auto-zoom) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitCommand(commandInput);
            }}
            className={`w-full flex items-center gap-2 pl-3.5 pr-1.5 py-1 rounded-2xl border backdrop-blur-md transition-all ${
              effects.hologram
                ? "bg-cyan-950/35 border-cyan-400/50 focus-within:border-cyan-300"
                : colorMode === "dark"
                ? "bg-zinc-900/75 border-zinc-800 focus-within:border-zinc-600"
                : "bg-white/90 border-zinc-200 focus-within:border-zinc-400 shadow-xs"
            }`}
          >
            <input
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder='Say or type a command (e.g. "Matrix", "Clap")...'
              className={`flex-1 min-w-0 bg-transparent text-base sm:text-xs outline-none py-1.5 select-text ${
                colorMode === "dark"
                  ? "text-zinc-100 placeholder:text-zinc-500"
                  : "text-zinc-900 placeholder:text-zinc-400"
              }`}
              aria-label="Send a command to Maya"
            />
            <button
              type="submit"
              disabled={!commandInput.trim()}
              className={`min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] rounded-xl flex items-center justify-center transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed bg-gradient-to-r ${currentStyle.interactiveBtn}`}
              title="Send command to Maya"
              aria-label="Send command"
            >
              <Send className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            </button>
          </form>

          {/* Primary Action Controls: Thumb-Zone 48px Touch Targets */}
          <div className="flex items-center gap-2.5 w-full sm:max-w-sm justify-center">
            {status !== "disconnected" && status !== "error" ? (
              <>
                {/* Mute Toggle Button */}
                <button
                  onClick={toggleMute}
                  id="main_voice_mute_btn"
                  title={isMuted ? "Unmute microphone (Press M)" : "Mute microphone to filter out background noise (Press M)"}
                  className={`flex-1 min-h-[48px] py-2.5 px-4 rounded-2xl font-mono text-xs uppercase tracking-wider border font-bold flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98] shadow-xs ${
                    isMuted 
                      ? "bg-rose-500/20 text-rose-400 border-rose-500/50 hover:bg-rose-500/30 ring-2 ring-rose-500/30" 
                      : colorMode === "dark"
                      ? "bg-zinc-900 border-zinc-800 text-zinc-200 hover:bg-zinc-800 hover:border-zinc-700"
                      : "bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-100"
                  }`}
                >
                  {isMuted ? (
                    <>
                      <MicOff className="w-4 h-4 text-rose-500 animate-pulse shrink-0" />
                      <div className="flex flex-col text-left leading-tight">
                        <span>UNMUTE</span>
                        <span className="text-[9px] font-normal opacity-80 lowercase hidden xs:inline">bot audible</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div className="flex flex-col text-left leading-tight">
                        <span>MUTE MIC</span>
                        <span className="text-[9px] font-normal opacity-70 lowercase hidden xs:inline">block noise</span>
                      </div>
                    </>
                  )}
                </button>

                {/* Disconnect Button */}
                <button
                  onClick={handleDisconnect}
                  className="min-h-[48px] py-2.5 px-5 rounded-2xl font-mono text-xs uppercase tracking-wider font-bold bg-rose-500 hover:bg-rose-600 text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-95 whitespace-nowrap shrink-0"
                >
                  <Power className="w-4 h-4" />
                  <span>END</span>
                </button>
              </>
            ) : (
              <button
                onClick={startVoiceBridge}
                className={`w-full min-h-[48px] py-3 px-6 rounded-2xl font-mono text-xs uppercase tracking-wider font-bold bg-gradient-to-r ${currentStyle.interactiveBtn} shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98]`}
              >
                <Power className="w-4 h-4" />
                <span>START VOICE WITH MAYA</span>
              </button>
            )}
          </div>
        </div>
        )}

        {/* Zen Mode Floating Exit Control */}
        {effects.zen && (
          <motion.button
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            type="button"
            onClick={() => executeUiToolCall("toggleVisualEffect", { effect: "zen", enabled: false })}
            className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-40 min-h-[44px] px-5 py-2.5 rounded-full border backdrop-blur-xl text-xs font-semibold cursor-pointer transition-all shadow-lg active:scale-95 whitespace-nowrap ${
              colorMode === "dark"
                ? "bg-zinc-950/80 border-zinc-700 text-zinc-200 hover:bg-zinc-900"
                : "bg-white/90 border-zinc-300 text-zinc-800 hover:bg-white"
            }`}
          >
            Exit Zen Mode
          </motion.button>
        )}

      </main>

      {/* RIGHT-HAND SIDEBAR (Hidden by default, slides in on click of the Settings icon) */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            {/* Backdrop Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs cursor-pointer"
            />

            {/* Responsive Sheet: Bottom Sheet on Mobile (< sm), Side Drawer on Desktop (sm+) */}
            <motion.aside
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className={`fixed bottom-0 left-0 right-0 sm:left-auto sm:top-0 sm:right-0 sm:bottom-0 z-50 w-full sm:w-[420px] max-h-[88dvh] sm:max-h-none rounded-t-3xl sm:rounded-none flex flex-col border-t sm:border-t-0 sm:border-l shadow-2xl backdrop-blur-2xl transition-colors safe-bottom ${
                colorMode === "dark" 
                  ? "bg-zinc-950/95 border-zinc-800 text-zinc-100" 
                  : "bg-white/95 border-zinc-200 text-zinc-900"
              }`}
            >
              {/* Mobile Drag Handle */}
              <div className="pt-3 pb-1 flex justify-center sm:hidden shrink-0">
                <div className="w-10 h-1.5 rounded-full bg-zinc-400/40" />
              </div>

              {/* Drawer Header */}
              <div className="flex items-center justify-between px-5 py-3 sm:py-4 border-b border-zinc-200/50 dark:border-zinc-800/80 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className={`p-1.5 rounded-lg border ${currentStyle.activePillBg}`}>
                    <Sliders className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold tracking-tight">Settings & Controls</h2>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Mobile App, Orb & Themes</p>
                  </div>
                </div>

                <button
                  onClick={() => setIsSidebarOpen(false)}
                  className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                  aria-label="Close settings"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Navigation Tabs (44px touch targets) */}
              <div className="grid grid-cols-4 p-2 border-b border-zinc-200/40 dark:border-zinc-800/60 gap-1 shrink-0 text-xs font-medium">
                <button
                  onClick={() => setSidebarActiveTab("style")}
                  className={`min-h-[42px] px-2 rounded-xl text-center transition-all cursor-pointer ${
                    sidebarActiveTab === "style"
                      ? colorMode === "dark" ? "bg-zinc-800 text-zinc-100 font-semibold" : "bg-zinc-100 text-zinc-900 font-semibold"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                  }`}
                >
                  App & Orb
                </button>
                <button
                  onClick={() => setSidebarActiveTab("themes")}
                  className={`min-h-[42px] px-2 rounded-xl text-center transition-all cursor-pointer ${
                    sidebarActiveTab === "themes"
                      ? colorMode === "dark" ? "bg-zinc-800 text-zinc-100 font-semibold" : "bg-zinc-100 text-zinc-900 font-semibold"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                  }`}
                >
                  Themes
                </button>
                <button
                  onClick={() => setSidebarActiveTab("telemetry")}
                  className={`min-h-[42px] px-2 rounded-xl text-center transition-all flex items-center justify-center gap-1 cursor-pointer ${
                    sidebarActiveTab === "telemetry"
                      ? colorMode === "dark" ? "bg-zinc-800 text-zinc-100 font-semibold" : "bg-zinc-100 text-zinc-900 font-semibold"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                  }`}
                >
                  Logs
                </button>
                <button
                  onClick={() => setSidebarActiveTab("diagnostics")}
                  className={`min-h-[42px] px-2 rounded-xl text-center transition-all cursor-pointer ${
                    sidebarActiveTab === "diagnostics"
                      ? colorMode === "dark" ? "bg-zinc-800 text-zinc-100 font-semibold" : "bg-zinc-100 text-zinc-900 font-semibold"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                  }`}
                >
                  Health
                </button>
              </div>

              {/* Drawer Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 scrollbar-thin">
                
                {/* TAB 1: MOBILE APP INSTALL + CANVAS VISUALIZER SELECTION */}
                {sidebarActiveTab === "style" && (
                  <div className="space-y-4">
                    <PWAInstallButton
                      colorMode={colorMode}
                      interactiveBtnClass={currentStyle.interactiveBtn}
                      variant="card"
                    />

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                        Orb Visualizer Style
                      </span>
                      <Sparkles className={`w-3.5 h-3.5 ${currentStyle.accentText}`} />
                    </div>

                    {/* Option A: Siri Fluid Aurora Card */}
                    <div 
                      onClick={() => setOrbMode("siri-fluid")}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden ${
                        canvasOrbMode === "siri-fluid"
                          ? `${currentStyle.activePillBg} ring-2 ring-pink-500/40 shadow-sm`
                          : colorMode === "dark" ? "bg-zinc-900/40 border-zinc-800 hover:border-zinc-700" : "bg-zinc-50 border-zinc-200 hover:border-zinc-300"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-pink-500/20 border border-pink-500/30 flex items-center justify-center text-pink-500">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="text-xs font-bold">Option 1: Apple Siri Fluid Aurora</h3>
                            <span className="text-[10px] text-pink-500 font-mono">Organic Iridescent Plasma</span>
                          </div>
                        </div>
                        {canvasOrbMode === "siri-fluid" && (
                          <Check className={`w-4 h-4 ${currentStyle.accentText}`} />
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-500 mt-2 leading-relaxed">
                        Features multi-layered chromatic blending (cyan, violet, gold, magenta) with harmonic organic waves and glass specular highlights.
                      </p>
                    </div>

                    {/* Option B: Quantum Kinetic Wave Mesh Card */}
                    <div 
                      onClick={() => setOrbMode("kinetic-mesh")}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden ${
                        canvasOrbMode === "kinetic-mesh"
                          ? `${currentStyle.activePillBg} ring-2 ring-cyan-500/40 shadow-sm`
                          : colorMode === "dark" ? "bg-zinc-900/40 border-zinc-800 hover:border-zinc-700" : "bg-zinc-50 border-zinc-200 hover:border-zinc-300"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-500">
                            <Layers className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="text-xs font-bold">Option 2: Kinetic Wave Mesh</h3>
                            <span className="text-[10px] text-cyan-500 font-mono">3D Harmonic Resonance Sphere</span>
                          </div>
                        </div>
                        {canvasOrbMode === "kinetic-mesh" && (
                          <Check className={`w-4 h-4 ${currentStyle.accentText}`} />
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-500 mt-2 leading-relaxed">
                        Features 3D rotating latitude waveforms, spherical particles, and resonant standing frequencies responding to mic and output audio.
                      </p>
                    </div>

                    {/* Persona summary */}
                    <div className={`p-3.5 rounded-2xl border ${currentStyle.cardBorder} ${currentStyle.card}`}>
                      <div className="flex gap-2.5">
                        <Info className={`w-4 h-4 shrink-0 mt-0.5 ${currentStyle.accentText}`} />
                        <div className="space-y-1">
                          <h4 className="text-xs font-semibold">Dual Canvas Architecture</h4>
                          <p className="text-[11px] text-zinc-500 leading-relaxed">
                            Both options run on a dedicated 60fps high-DPI HTML5 canvas with real-time Fast-Fourier audio amplitude interpolation.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: WARDROBE SPECTRA */}
                {sidebarActiveTab === "themes" && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400">
                        INTERFACE SPECTRA ({THEMES.length} PALETTES)
                      </span>
                      <Palette className={`w-3.5 h-3.5 ${currentStyle.accentText}`} />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {THEMES.map((t) => {
                        const isSelected = t.id === theme.id;
                        return (
                          <button
                            key={t.id}
                            onClick={() => selectTheme(t)}
                            className={`p-3 rounded-xl border flex flex-col text-left gap-1.5 transition-all cursor-pointer ${
                              isSelected 
                                ? `${currentStyle.activePillBg} ring-2 ring-pink-500/30 font-semibold shadow-xs` 
                                : colorMode === "dark"
                                ? "bg-zinc-900/40 border-zinc-800/80 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200"
                                : "bg-zinc-50 border-zinc-200 hover:border-zinc-300 text-zinc-700 hover:text-zinc-900"
                            }`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span 
                                className="w-3.5 h-3.5 rounded-full shadow-xs" 
                                style={{ backgroundColor: t.accentHex }}
                              />
                              {isSelected && <Check className={`w-3.5 h-3.5 ${currentStyle.accentText}`} />}
                            </div>
                            <span className="text-xs font-bold truncate">{t.name}</span>
                            <span className="text-[10px] text-zinc-500 line-clamp-2 leading-tight">
                              {t.desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      onClick={triggerSurpriseTheme}
                      className={`w-full py-2.5 rounded-xl font-mono text-xs uppercase tracking-wider font-bold bg-gradient-to-r ${currentStyle.interactiveBtn} shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98`}
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>SURPRISE SPECTRA</span>
                    </button>
                  </div>
                )}

                {/* TAB 3: HUD TELEMETRY FEED */}
                {sidebarActiveTab === "telemetry" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-zinc-200/50 dark:border-zinc-800/80">
                      <div className="flex items-center gap-2">
                        <Terminal className={`w-3.5 h-3.5 ${currentStyle.accentText}`} />
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400">
                          LIVE TELEMETRY STREAM
                        </span>
                      </div>
                      {activityLogs.length > 0 && (
                        <button
                          onClick={() => setActivityLogs([])}
                          className="text-[9px] font-mono font-bold text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 uppercase transition-colors cursor-pointer"
                        >
                          CLEAR
                        </button>
                      )}
                    </div>

                    <div 
                      ref={logsContainerRef}
                      className="max-h-[380px] overflow-y-auto space-y-2 pr-1 font-mono text-[11px] leading-relaxed scrollbar-thin"
                    >
                      {activityLogs.length === 0 ? (
                        <div className="flex flex-col items-center justify-center text-zinc-400 gap-1.5 py-12">
                          <Activity className="w-6 h-6 opacity-40 animate-pulse" />
                          <p className="text-center text-xs">No telemetry logs recorded.</p>
                          <span className="text-[10px] opacity-60">Awaken Maya to view live stream.</span>
                        </div>
                      ) : (
                        activityLogs.map((log) => (
                          <div key={log.id} className="flex gap-2 items-start border-b border-zinc-200/30 dark:border-zinc-800/40 pb-1.5 last:border-0">
                            <span className="text-zinc-400 shrink-0 text-[10px]">{log.timestamp}</span>
                            <div className="flex-1 min-w-0 break-words">
                              {log.type === "tool" && (
                                <span className={`font-bold uppercase mr-1 text-[10px] ${currentStyle.accentText}`}>[TOOL]</span>
                              )}
                              {log.type === "status" && (
                                <span className="font-semibold mr-1 text-[10px] text-cyan-500">[STATE]</span>
                              )}
                              {log.type === "info" && (
                                <span className="text-zinc-400 mr-1 text-[10px]">[INFO]</span>
                              )}
                              <span className={colorMode === "dark" ? "text-zinc-300" : "text-zinc-700"}>
                                {log.message}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 4: SYSTEM HEALTH & DIAGNOSTICS */}
                {sidebarActiveTab === "diagnostics" && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400">
                        DIAGNOSTICS & HARDWARE NODES
                      </span>
                      <Cpu className={`w-3.5 h-3.5 ${currentStyle.accentText}`} />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className={`p-3 rounded-xl border flex items-center gap-2.5 ${
                        colorMode === "dark" ? "bg-zinc-900/50 border-zinc-800" : "bg-zinc-50 border-zinc-200"
                      }`}>
                        <div className={`w-2.5 h-2.5 rounded-full ${status === "disconnected" ? "bg-zinc-400" : "bg-emerald-400 animate-pulse"} shrink-0`} />
                        <div className="flex flex-col min-w-0">
                          <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-400">BRIDGE STATE</span>
                          <span className="text-[11px] font-mono font-semibold truncate uppercase">{status}</span>
                        </div>
                      </div>

                      <div className={`p-3 rounded-xl border flex items-center gap-2.5 ${
                        colorMode === "dark" ? "bg-zinc-900/50 border-zinc-800" : "bg-zinc-50 border-zinc-200"
                      }`}>
                        <Clock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <div className="flex flex-col min-w-0">
                          <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-400">RTT LATENCY</span>
                          <span className="text-[11px] font-mono font-semibold truncate">
                            {latency !== null ? `${latency}ms` : "N/A"}
                          </span>
                        </div>
                      </div>

                      <div className={`p-3 rounded-xl border flex items-center gap-2.5 ${
                        colorMode === "dark" ? "bg-zinc-900/50 border-zinc-800" : "bg-zinc-50 border-zinc-200"
                      }`}>
                        <div className={`w-2.5 h-2.5 rounded-full ${isMuted ? "bg-rose-500 animate-pulse" : "bg-cyan-500"} shrink-0`} />
                        <div className="flex flex-col min-w-0">
                          <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-400">MIC CHANNEL</span>
                          <span className="text-[11px] font-mono font-semibold truncate">
                            {isMuted ? "MUTED (NOISE CUT)" : "LIVE 16KHZ"}
                          </span>
                        </div>
                      </div>

                      <div className={`p-3 rounded-xl border flex items-center gap-2.5 ${
                        colorMode === "dark" ? "bg-zinc-900/50 border-zinc-800" : "bg-zinc-50 border-zinc-200"
                      }`}>
                        <div className="w-2.5 h-2.5 rounded-full bg-violet-500 shrink-0" />
                        <div className="flex flex-col min-w-0">
                          <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-400">AUDIO OUT</span>
                          <span className="text-[11px] font-mono font-semibold truncate">24KHZ LIVE</span>
                        </div>
                      </div>
                    </div>

                    {/* Live amplitude meters */}
                    <div className={`p-3.5 rounded-xl border space-y-2.5 ${
                      colorMode === "dark" ? "bg-zinc-900/40 border-zinc-800" : "bg-zinc-50 border-zinc-200"
                    }`}>
                      <div>
                        <div className="flex justify-between text-[10px] font-mono text-zinc-400 mb-1">
                          <span>MIC INPUT LEVEL {isMuted && "(MUTED)"}</span>
                          <span>{isMuted ? "0%" : `${micVal}%`}</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-75 ${isMuted ? "bg-rose-500/40" : "bg-cyan-500"}`}
                            style={{ width: `${isMuted ? 0 : micVal}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[10px] font-mono text-zinc-400 mb-1">
                          <span>MAYA VOCAL POWER (ACTIVE)</span>
                          <span>{outVal}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                          <div 
                            className={`h-full ${currentStyle.microWaveColor} rounded-full transition-all duration-75`}
                            style={{ width: `${outVal}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Persona Note */}
                    <div className="text-[11px] text-zinc-500 space-y-1">
                      <p className="font-semibold text-zinc-400">Voice Isolation & Interruption:</p>
                      <p>Muting your mic filters background noise so ambient sound won't interrupt Maya. Her voice playback remains fully audible.</p>
                    </div>

                  </div>
                )}

              </div>

              {/* Drawer Footer */}
              <div className="p-4 border-t border-zinc-200/50 dark:border-zinc-800/80 flex items-center justify-between shrink-0">
                <span className="text-[10px] font-mono text-zinc-400">MAYA v3.1</span>
                <button
                  onClick={() => setIsSidebarOpen(false)}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-mono font-semibold cursor-pointer ${
                    colorMode === "dark" 
                      ? "border-zinc-800 hover:bg-zinc-900 text-zinc-300" 
                      : "border-zinc-200 hover:bg-zinc-100 text-zinc-700"
                  }`}
                >
                  Close Drawer
                </button>
              </div>

            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Floating Error Toast (Positioned above mobile CommandDock) */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed bottom-20 md:bottom-24 right-4 left-4 sm:left-auto sm:max-w-md bg-rose-950 border border-rose-500/50 text-rose-200 px-4 py-3 rounded-xl shadow-2xl flex items-center justify-between gap-3 z-50 backdrop-blur-md"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 animate-ping" />
              <p className="text-xs leading-snug">{error}</p>
            </div>
            <button 
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="p-1.5 hover:bg-rose-900/50 rounded-lg text-rose-300 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Voice Command Reminder Dock with Live Active Modes */}
      {!effects.zen && (
        <CommandDock
          effects={effects}
          colorMode={colorMode}
          accentTextClass={currentStyle.accentText}
          onTriggerCommand={submitCommand}
          onResetAll={handleResetAllCommands}
        />
      )}

    </div>
  );
}

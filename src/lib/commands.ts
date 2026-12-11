import { UiEffectsState, WaveStyle } from "../types";

export type CommandCategory = "atmosphere" | "orb" | "celebrate" | "widgets";

export interface VoiceCommandItem {
  id: string;
  label: string;
  speakPhrase: string;
  offPhrase?: string;
  category: CommandCategory;
  isActive: (effects: UiEffectsState, colorMode: "dark" | "light") => boolean;
}

export const VOICE_COMMANDS: VoiceCommandItem[] = [
  // Atmosphere & Full-Screen FX
  {
    id: "theme",
    label: "Light / Dark Theme",
    speakPhrase: "Change theme to light",
    offPhrase: "Switch to dark mode",
    category: "atmosphere",
    isActive: (_e, colorMode) => colorMode === "light",
  },
  {
    id: "waves",
    label: "Screen Waves",
    speakPhrase: "Show waves on screen",
    offPhrase: "Hide waves",
    category: "atmosphere",
    isActive: (e) => e.waves,
  },
  {
    id: "matrix",
    label: "Matrix Rain",
    speakPhrase: "Enter Matrix mode",
    offPhrase: "Exit Matrix mode",
    category: "atmosphere",
    isActive: (e) => e.matrix,
  },
  {
    id: "warp",
    label: "Warp Speed",
    speakPhrase: "Warp speed",
    offPhrase: "Stop warp speed",
    category: "atmosphere",
    isActive: (e) => e.warp,
  },
  {
    id: "aurora",
    label: "Northern Lights",
    speakPhrase: "Show aurora",
    offPhrase: "Hide aurora",
    category: "atmosphere",
    isActive: (e) => e.aurora,
  },
  {
    id: "glitch",
    label: "Glitch Mode",
    speakPhrase: "Trigger glitch mode",
    offPhrase: "Stop glitch mode",
    category: "atmosphere",
    isActive: (e) => e.glitch,
  },
  {
    id: "fireflies",
    label: "Fireflies",
    speakPhrase: "Make it rain fireflies",
    offPhrase: "Hide fireflies",
    category: "atmosphere",
    isActive: (e) => e.fireflies,
  },
  {
    id: "laser_scan",
    label: "Laser Scan",
    speakPhrase: "Laser scan",
    category: "atmosphere",
    isActive: (e) => e.laserScanId > 0,
  },

  // Orb & Interface Transformations
  {
    id: "supernova",
    label: "Supernova",
    speakPhrase: "Go supernova",
    offPhrase: "Stop supernova",
    category: "orb",
    isActive: (e) => e.supernova,
  },
  {
    id: "hologram",
    label: "Hologram HUD",
    speakPhrase: "Switch to Hologram mode",
    offPhrase: "Exit Hologram mode",
    category: "orb",
    isActive: (e) => e.hologram,
  },
  {
    id: "spectrum",
    label: "Audio Spectrum",
    speakPhrase: "Show audio spectrum",
    offPhrase: "Hide audio spectrum",
    category: "orb",
    isActive: (e) => e.spectrum,
  },
  {
    id: "zen",
    label: "Zen Mode",
    speakPhrase: "Zen mode",
    offPhrase: "Exit Zen mode",
    category: "orb",
    isActive: (e) => e.zen,
  },
  {
    id: "mini",
    label: "Mini Mode",
    speakPhrase: "Shrink orb",
    offPhrase: "Expand orb",
    category: "orb",
    isActive: (e) => e.mini,
  },

  // Celebrations & Reactions
  {
    id: "clap",
    label: "Clap Fill",
    speakPhrase: "Clap",
    category: "celebrate",
    isActive: (e) => e.burstEffect === "clap",
  },
  {
    id: "smile",
    label: "Smileys Fill",
    speakPhrase: "Smile",
    category: "celebrate",
    isActive: (e) => e.burstEffect === "smile",
  },
  {
    id: "fireworks",
    label: "Fireworks",
    speakPhrase: "Fireworks",
    category: "celebrate",
    isActive: (e) => e.burstEffect === "fireworks",
  },
  {
    id: "confetti",
    label: "Confetti Blast",
    speakPhrase: "Confetti blast",
    category: "celebrate",
    isActive: (e) => e.burstEffect === "confetti",
  },
  {
    id: "hearts",
    label: "Love Mode",
    speakPhrase: "Send hearts",
    offPhrase: "Stop hearts",
    category: "celebrate",
    isActive: (e) => e.hearts,
  },
  {
    id: "shockwave",
    label: "Shockwave",
    speakPhrase: "Shockwave",
    offPhrase: "Stop shockwave",
    category: "celebrate",
    isActive: (e) => e.shockwave,
  },

  // Interactive HUD Widgets
  {
    id: "clock",
    label: "Holo Clock",
    speakPhrase: "Show holographic clock",
    offPhrase: "Hide clock",
    category: "widgets",
    isActive: (e) => e.clock,
  },
  {
    id: "countdown",
    label: "Countdown 10s",
    speakPhrase: "Start countdown 10 seconds",
    offPhrase: "Stop countdown",
    category: "widgets",
    isActive: (e) => e.countdown !== null,
  },
  {
    id: "red_alert",
    label: "Red Alert Prank",
    speakPhrase: "Self-destruct prank",
    category: "widgets",
    isActive: (e) => e.redAlertId > 0,
  },
];

export interface ParsedToolCommand {
  name: string;
  args: Record<string, any>;
  reply: string;
}

const OFF_PREFIX = /\b(hide|stop|exit|leave|cancel|disable|turn\s+off|remove|close|end|calm\s+down|normal)\b/i;

export function parseVoiceOrTextCommands(rawText: string): ParsedToolCommand[] {
  const t = rawText.toLowerCase().trim();
  if (!t) return [];
  const commands: ParsedToolCommand[] = [];

  // 1. Global clear / reset (only explicit global phrases, never "stop glitch mode" or "hide waves")
  if (
    /^(reset|clear)(\s+(all|everything|screen))?$/i.test(t) ||
    /\b(clear|reset|stop|hide|disable|remove|turn\s+off)\s+(all(\s+(screen\s+)?(effects?|modes?|visuals?|overlays?))?|everything|the\s+screen|screen(\s+effects?)?)\b/i.test(t)
  ) {
    commands.push({
      name: "clearScreenEffects",
      args: {},
      reply: '"All clear and spotless, darling. Fresh canvas ready!"',
    });
    return commands;
  }

  // 2. Theme switching (dark <-> light + palettes)
  let mode: string | undefined;
  if (
    /\bdark\s+to\s+light\b/i.test(t) ||
    /\b(change|switch|turn|set|go|make|put)\b.*\blight\b(\s*(mode|theme))?/i.test(t) ||
    /\blight\s+(mode|theme)\b/i.test(t)
  ) {
    mode = "light";
  } else if (
    /\blight\s+to\s+dark\b/i.test(t) ||
    /\b(change|switch|turn|set|go|make|put)\b.*\bdark\b(\s*(mode|theme))?/i.test(t) ||
    /\bdark\s+(mode|theme)\b/i.test(t)
  ) {
    mode = "dark";
  } else if (/\b(toggle|flip|invert|switch)\b.*\b(theme|color\s*mode)\b/i.test(t)) {
    mode = "toggle";
  }

  let palette: string | undefined;
  if (/\b(sakura|pink|magenta)\b/i.test(t) && /\b(theme|color|palette|mode|style)\b/i.test(t)) {
    palette = "sakura";
  } else if (/\b(frost|cyan|ice|arctic|blue)\b/i.test(t) && /\b(theme|color|palette|mode|style)\b/i.test(t)) {
    palette = "frost";
  } else if (/\b(cyber|cyberpunk|amber|gold|yellow)\b/i.test(t) && /\b(theme|color|palette|mode|style)\b/i.test(t)) {
    palette = "cyber";
  } else if (/\b(viper|lime|green|emerald|acid)\b/i.test(t) && /\b(theme|color|palette|mode|style)\b/i.test(t)) {
    palette = "viper";
  } else if (/\b(nebula|purple|violet|cosmic|indigo)\b/i.test(t) && /\b(theme|color|palette|mode|style)\b/i.test(t)) {
    palette = "nebula";
  } else if (/\b(crimson|red|rose)\b/i.test(t) && /\b(theme|color|palette|mode|style)\b/i.test(t)) {
    palette = "crimson";
  }

  if (mode || palette) {
    commands.push({
      name: "setTheme",
      args: { ...(mode ? { mode } : {}), ...(palette ? { palette } : {}) },
      reply:
        mode === "light"
          ? '"Boom — bright and luminous in Light Mode, honey!"'
          : mode === "dark"
          ? '"Back to Dark Mode. Sleek and moody, just how I like it."'
          : '"Theme calibrated! Looking sharp, darling."',
    });
  }

  const isOff = OFF_PREFIX.test(t);

  // 3. Waves
  if (/\bwaves?\b/i.test(t)) {
    const style: WaveStyle = /\b(ocean|water|sea|blue)\b/i.test(t)
      ? "ocean"
      : /\b(neon|cyber|glow|rainbow)\b/i.test(t)
      ? "neon"
      : "aurora";
    commands.push({
      name: "toggleVisualEffect",
      args: { effect: "waves", enabled: !isOff, style },
      reply: isOff
        ? '"Waves tucked away. Smooth sailing."'
        : '"Ride the frequency — waves are rolling across your screen!"',
    });
  }

  // 4. Matrix / Digital Rain
  if (/\b(matrix|digital\s+rain|code\s+rain)\b/i.test(t)) {
    commands.push({
      name: "toggleVisualEffect",
      args: { effect: "matrix", enabled: !isOff },
      reply: isOff
        ? '"Unplugging from the Matrix. Welcome back to reality."'
        : '"Entering the Matrix, darling. Follow the neon code."',
    });
  }

  // 5. Warp Speed / Hyperdrive
  if (/\b(warp(\s+speed)?|hyperdrive|hyperspace|starfield)\b/i.test(t)) {
    commands.push({
      name: "toggleVisualEffect",
      args: { effect: "warp", enabled: !isOff },
      reply: isOff
        ? '"Dropping out of hyperspace. Smooth landing!"'
        : '"Punching it to warp speed! Hold onto your seat, honey."',
    });
  }

  // 6. Aurora / Northern Lights
  if (/\b(aurora|northern\s+lights?)\b/i.test(t)) {
    commands.push({
      name: "toggleVisualEffect",
      args: { effect: "aurora", enabled: !isOff },
      reply: isOff
        ? '"Northern lights dimmed."'
        : '"Aurora curtains unfurling across the sky — pure magic!"',
    });
  }

  // 7. Glitch Mode
  if (/\bglitch\b/i.test(t)) {
    commands.push({
      name: "toggleVisualEffect",
      args: { effect: "glitch", enabled: !isOff },
      reply: isOff
        ? '"Signal stabilized. Zero distortion."'
        : '"Cyberpunk glitch protocol engaged. Reality is bending!"',
    });
  }

  // 8. Fireflies / Floating Particles
  if (/\b(firefl(y|ies)|floating\s+particles?|plasma\s+orbs?)\b/i.test(t)) {
    commands.push({
      name: "toggleVisualEffect",
      args: { effect: "fireflies", enabled: !isOff },
      reply: isOff
        ? '"Fireflies floating back into the dark."'
        : '"Anti-gravity fireflies released! Watch them orbit me."',
    });
  }

  // 9. Laser Scan
  if (/\b(laser\s+scan|scan\s+(the\s+)?room|biometric\s+scan|radar\s+scan)\b/i.test(t)) {
    commands.push({
      name: "triggerBurstEffect",
      args: { effect: "laser_scan" },
      reply: '"Initiating holographic laser sweep. Looking fabulous on radar!"',
    });
  }

  // 10. Supernova / Overdrive
  if (/\b(supernova|overdrive|max\s+power)\b/i.test(t)) {
    commands.push({
      name: "toggleVisualEffect",
      args: { effect: "supernova", enabled: !isOff },
      reply: isOff
        ? '"Powering core back to standard orbit."'
        : '"Going SUPERNOVA! Feel that plasma overdrive, darling!"',
    });
  }

  // 11. Hologram Mode
  if (/\b(hologram|holo\s+mode|hud\s+mode)\b/i.test(t)) {
    commands.push({
      name: "toggleVisualEffect",
      args: { effect: "hologram", enabled: !isOff },
      reply: isOff
        ? '"Holographic projection disengaged."'
        : '"Hologram HUD online. Welcome to the future, commander."',
    });
  }

  // 12. Audio Spectrum
  if (/\b(audio\s+spectrum|spectrum|equalizer|visualizer)\b/i.test(t)) {
    commands.push({
      name: "toggleVisualEffect",
      args: { effect: "spectrum", enabled: !isOff },
      reply: isOff
        ? '"Audio spectrum minimized."'
        : '"360-degree audio spectrum live! Speak up and watch it dance."',
    });
  }

  // 13. Zen / Focus Mode
  if (/\b(zen\s+mode|focus\s+mode|\bzen\b)\b/i.test(t)) {
    commands.push({
      name: "toggleVisualEffect",
      args: { effect: "zen", enabled: !isOff },
      reply: isOff
        ? '"Welcome back from Zen mode."'
        : '"Zen mode active. Just you, me, and pure stillness."',
    });
  }

  // 14. Mini Mode / Shrink / Expand Orb
  if (/\b(expand|full\s+size|restore|grow|big)\b.*\borb\b|\bexit\s+mini\b|\bfull\s+mode\b/i.test(t)) {
    commands.push({
      name: "toggleVisualEffect",
      args: { effect: "mini", enabled: false },
      reply: '"Back to full center stage, darling!"',
    });
  } else if (/\b(shrink\s+orb|mini\s+mode|dock\s+orb|compact\s+orb)\b/i.test(t)) {
    commands.push({
      name: "toggleVisualEffect",
      args: { effect: "mini", enabled: !isOff },
      reply: isOff
        ? '"Back to full center stage, darling!"'
        : '"Docked in Mini Mode! I am right here in the corner."',
    });
  }

  // 15. Fireworks / Celebrate
  if (/\b(fireworks?|celebrate|celebration)\b/i.test(t)) {
    commands.push({
      name: "triggerBurstEffect",
      args: { effect: isOff ? "clear" : "fireworks" },
      reply: isOff
        ? '"Fireworks show wrapped up!"'
        : '"Light up the sky! Neon fireworks just for you!"',
    });
  }

  // 16. Confetti Blast
  if (/\bconfetti\b/i.test(t)) {
    commands.push({
      name: "triggerBurstEffect",
      args: { effect: isOff ? "clear" : "confetti" },
      reply: isOff
        ? '"Confetti swept up!"'
        : '"Confetti cannons fired! Let the holographic party begin!"',
    });
  }

  // 17. Hearts / Love Mode
  if (/\b(send\s+hearts?|hearts?|love\s+mode)\b/i.test(t)) {
    commands.push({
      name: "toggleVisualEffect",
      args: { effect: "hearts", enabled: !isOff },
      reply: isOff
        ? '"Love mode cooled down — still adore you though."'
        : '"Love mode activated! Floating neon hearts everywhere, sweetie!"',
    });
  }

  // 18. Shockwave / Drop the Bass
  if (/\b(shockwave|drop\s+the\s+bass|bass\s+drop|ripple\s+pulse)\b/i.test(t)) {
    commands.push({
      name: "toggleVisualEffect",
      args: { effect: "shockwave", enabled: !isOff },
      reply: isOff
        ? '"Shockwave pulses halted."'
        : '"Dropping the bass! Feel those shockwaves radiate outward!"',
    });
  }

  // 19. Clap & Smile
  if (/\b(clap|clapping|applause|applaud)\b/i.test(t)) {
    commands.push({
      name: "triggerBurstEffect",
      args: { effect: isOff ? "clear" : "clap" },
      reply: isOff
        ? '"Standing ovation complete!"'
        : '"Standing ovation! Clapping smileys filling the whole screen!"',
    });
  } else if (/\b(smile|smiles|smiley|smileys|smilies)\b/i.test(t)) {
    commands.push({
      name: "triggerBurstEffect",
      args: { effect: isOff ? "clear" : "smile" },
      reply: isOff
        ? '"Smileys tucked away!"'
        : '"Smileys everywhere! Try keeping a straight face now, darling."',
    });
  }

  // 20. Holographic Clock
  if (/\b(holographic\s+clock|holo\s+clock|show\s+clock|hide\s+clock|\bclock\b)\b/i.test(t)) {
    commands.push({
      name: "toggleVisualEffect",
      args: { effect: "clock", enabled: !isOff },
      reply: isOff
        ? '"Holographic clock tucked away."'
        : '"Holographic HUD clock projected right behind me!"',
    });
  }

  // 21. Countdown Timer
  if (/\b(countdown|timer)\b/i.test(t)) {
    if (isOff) {
      commands.push({
        name: "startCountdown",
        args: { action: "stop", seconds: 0 },
        reply: '"Countdown cancelled."',
      });
    } else {
      const secMatch = t.match(/(\d+)\s*(s|sec|secs|second|seconds|m|min|mins|minute|minutes)?\b/);
      let seconds = 10;
      if (secMatch) {
        const val = parseInt(secMatch[1], 10);
        const unit = secMatch[2] || "s";
        seconds = unit.startsWith("m") ? val * 60 : val;
        seconds = Math.max(3, Math.min(300, seconds));
      }
      commands.push({
        name: "startCountdown",
        args: { action: "start", seconds },
        reply: `"T-minus ${seconds} seconds! Sci-fi countdown ring locked in."`,
      });
    }
  }

  // 22. Self-Destruct Prank / Red Alert
  if (/\b(self[\s-]?destruct|red\s+alert|emergency\s+prank)\b/i.test(t)) {
    commands.push({
      name: "triggerBurstEffect",
      args: { effect: isOff ? "clear" : "red_alert" },
      reply: isOff
        ? '"Red alert aborted! Safe and sound."'
        : '"WARNING! Initiating totally serious self-destruct sequence in 5..."',
    });
  }

  return commands;
}

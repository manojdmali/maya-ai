export type AppState = "disconnected" | "connecting" | "idle" | "listening" | "speaking" | "error";

export type WaveStyle = "aurora" | "ocean" | "neon";

export type VisualToggleEffect =
  | "waves"
  | "matrix"
  | "warp"
  | "aurora"
  | "glitch"
  | "fireflies"
  | "hearts"
  | "shockwave"
  | "supernova"
  | "hologram"
  | "spectrum"
  | "zen"
  | "mini"
  | "clock";

export type BurstEffectType = "smile" | "clap" | "fireworks" | "confetti";

export interface CountdownState {
  totalSeconds: number;
  startedAt: number;
}

export interface UiEffectsState {
  waves: boolean;
  waveStyle: WaveStyle;
  matrix: boolean;
  warp: boolean;
  aurora: boolean;
  glitch: boolean;
  fireflies: boolean;
  laserScanId: number;
  supernova: boolean;
  hologram: boolean;
  spectrum: boolean;
  zen: boolean;
  mini: boolean;
  hearts: boolean;
  shockwave: boolean;
  shockwavePulseId: number;
  burstEffect: BurstEffectType | null;
  burstTriggerId: number;
  clock: boolean;
  countdown: CountdownState | null;
  redAlertId: number;
}

export const INITIAL_UI_EFFECTS: UiEffectsState = {
  waves: false,
  waveStyle: "aurora",
  matrix: false,
  warp: false,
  aurora: false,
  glitch: false,
  fireflies: false,
  laserScanId: 0,
  supernova: false,
  hologram: false,
  spectrum: false,
  zen: false,
  mini: false,
  hearts: false,
  shockwave: false,
  shockwavePulseId: 0,
  burstEffect: null,
  burstTriggerId: 0,
  clock: false,
  countdown: null,
  redAlertId: 0,
};

export interface ToolCallPayload {
  name: string;
  url: string;
  label?: string;
  id: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  type: "tool" | "status" | "info";
  message: string;
  meta?: any;
}

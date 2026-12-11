import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CountdownState } from "../types";

interface OrbHudRingsProps {
  orbSize: number;
  audioEnergy: number; // 0 - 100
  accentHex: string;
  colorMode: "dark" | "light";
  supernova: boolean;
  hologram: boolean;
  spectrum: boolean;
  countdown: CountdownState | null;
  onCountdownFinish: () => void;
}

const OrbHudRingsInner: React.FC<OrbHudRingsProps> = ({
  orbSize,
  audioEnergy,
  accentHex,
  colorMode,
  supernova,
  hologram,
  spectrum,
  countdown,
  onCountdownFinish,
}) => {
  const spectrumCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const energyRef = useRef(audioEnergy);
  const [remainingMs, setRemainingMs] = useState<number>(0);
  const [justFinished, setJustFinished] = useState<boolean>(false);

  useEffect(() => {
    energyRef.current = audioEnergy;
  }, [audioEnergy]);

  // Countdown tick loop (throttled to ~15fps to avoid 60fps React re-renders; clears finish timeout cleanly)
  useEffect(() => {
    if (!countdown) {
      setRemainingMs(0);
      setJustFinished(false);
      return;
    }

    let intervalId: ReturnType<typeof setInterval> | null = null;
    let finishTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let finishedTriggered = false;
    const totalMs = countdown.totalSeconds * 1000;

    const tick = () => {
      const elapsed = Date.now() - countdown.startedAt;
      const left = Math.max(0, totalMs - elapsed);
      setRemainingMs(left);

      if (left <= 0 && !finishedTriggered) {
        finishedTriggered = true;
        if (intervalId) {
          clearInterval(intervalId);
          intervalId = null;
        }
        setJustFinished(true);
        finishTimeoutId = setTimeout(() => {
          setJustFinished(false);
          onCountdownFinish();
        }, 1600);
      }
    };

    tick();
    intervalId = setInterval(tick, 65);
    return () => {
      if (intervalId) clearInterval(intervalId);
      if (finishTimeoutId) clearTimeout(finishTimeoutId);
    };
  }, [countdown, onCountdownFinish]);

  // 360-degree Circular Audio Spectrum Ring around the orb
  useEffect(() => {
    if (!spectrum) return;
    const canvas = spectrumCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const ringSize = Math.round(orbSize * 1.48);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = ringSize * dpr;
    canvas.height = ringSize * dpr;
    canvas.style.width = `${ringSize}px`;
    canvas.style.height = `${ringSize}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let animId = 0;
    let time = 0;
    let smoothed = 0;
    const barCount = orbSize < 240 ? 52 : 72;
    const prevHeights = new Float32Array(barCount);

    const render = () => {
      animId = requestAnimationFrame(render);
      if (document.hidden) return;

      const target = Math.min(1, energyRef.current / 100);
      smoothed += (target - smoothed) * 0.16;
      time += 0.045 + smoothed * 0.04;

      ctx.clearRect(0, 0, ringSize, ringSize);
      const cx = ringSize / 2;
      const cy = ringSize / 2;
      const innerR = orbSize * 0.44;
      const maxBarLen = orbSize * 0.24;
      ctx.lineWidth = Math.max(2, orbSize / 120);
      ctx.lineCap = "round";

      for (let i = 0; i < barCount; i++) {
        const angle = (i / barCount) * Math.PI * 2 - Math.PI / 2;
        const harmonic =
          0.35 +
          0.35 * Math.sin(i * 0.45 + time * 2.1) +
          0.3 * Math.cos(i * 0.9 - time * 1.6);
        const energyFactor = 0.12 + smoothed * 0.92;
        const targetH = Math.max(4, harmonic * energyFactor * maxBarLen);
        prevHeights[i] += (targetH - prevHeights[i]) * 0.22;
        const barH = prevHeights[i];

        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const x1 = cx + cosA * innerR;
        const y1 = cy + sinA * innerR;
        const x2 = cx + cosA * (innerR + barH);
        const y2 = cy + sinA * (innerR + barH);

        const hue = (i / barCount) * 140 + (colorMode === "dark" ? 185 : 200);
        ctx.strokeStyle = `hsla(${hue % 360}, 92%, ${colorMode === "dark" ? "64%" : "46%"}, ${
          0.45 + Math.min(0.55, barH / maxBarLen)
        })`;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [spectrum, orbSize, colorMode]);

  const countdownSize = Math.round(orbSize * 1.24);
  const strokeWidth = 4;
  const radius = (countdownSize - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = countdown
    ? Math.max(0, Math.min(1, remainingMs / (countdown.totalSeconds * 1000)))
    : 0;
  const displaySeconds = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(displaySeconds / 60);
  const secs = displaySeconds % 60;
  const formattedTime =
    mins > 0
      ? `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
      : `${String(secs).padStart(2, "0")}s`;

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      {/* Supernova Overdrive Bloom & Plasma Arcs */}
      <AnimatePresence>
        {supernova && (
          <motion.div
            key="supernova-rings"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="absolute flex items-center justify-center"
            style={{ width: orbSize * 1.5, height: orbSize * 1.5 }}
          >
            <div
              className="absolute inset-0 rounded-full blur-3xl opacity-55 animate-pulse"
              style={{
                background: `radial-gradient(circle, ${accentHex} 0%, rgba(251, 146, 60, 0.45) 38%, rgba(236, 72, 153, 0.18) 68%, transparent 78%)`,
              }}
            />
            <div
              className="absolute rounded-full border-2 border-amber-400/70 animate-spin-slow"
              style={{
                width: orbSize * 1.18,
                height: orbSize * 1.18,
                borderStyle: "dashed",
                boxShadow: `0 0 36px ${accentHex}, inset 0 0 24px rgba(251, 191, 36, 0.45)`,
              }}
            />
            <div
              className="absolute rounded-full border border-pink-400/60 animate-spin-reverse-slow"
              style={{
                width: orbSize * 1.32,
                height: orbSize * 1.32,
                borderStyle: "dotted",
                boxShadow: "0 0 28px rgba(236, 72, 153, 0.5)",
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hologram Mode Rotating HUD Reticle */}
      <AnimatePresence>
        {hologram && (
          <motion.div
            key="hologram-reticle"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            className="absolute flex items-center justify-center"
            style={{ width: orbSize * 1.38, height: orbSize * 1.38 }}
          >
            <svg
              viewBox="0 0 200 200"
              className="w-full h-full animate-spin-slow opacity-75"
            >
              <circle
                cx="100"
                cy="100"
                r="92"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="0.9"
                strokeDasharray="10 6 2 6"
              />
              <circle
                cx="100"
                cy="100"
                r="82"
                fill="none"
                stroke="#06b6d4"
                strokeWidth="0.6"
                strokeDasharray="24 14"
              />
              {[0, 90, 180, 270].map((deg) => (
                <line
                  key={deg}
                  x1="100"
                  y1="4"
                  x2="100"
                  y2="14"
                  stroke="#67e8f9"
                  strokeWidth="1.5"
                  transform={`rotate(${deg} 100 100)`}
                />
              ))}
            </svg>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 360-degree Audio Spectrum Ring */}
      {spectrum && (
        <canvas
          ref={spectrumCanvasRef}
          className="absolute pointer-events-none"
          aria-hidden="true"
        />
      )}

      {/* Sci-Fi Countdown Ring around Orb */}
      <AnimatePresence>
        {countdown && (
          <motion.div
            key={`countdown-ring-${countdown.startedAt}`}
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.08 }}
            className="absolute flex items-center justify-center"
            style={{ width: countdownSize, height: countdownSize }}
          >
            <svg
              width={countdownSize}
              height={countdownSize}
              className="-rotate-90 drop-shadow-[0_0_12px_rgba(34,211,238,0.65)]"
            >
              <circle
                cx={countdownSize / 2}
                cy={countdownSize / 2}
                r={radius}
                fill="none"
                stroke={colorMode === "dark" ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}
                strokeWidth={strokeWidth}
              />
              <circle
                cx={countdownSize / 2}
                cy={countdownSize / 2}
                r={radius}
                fill="none"
                stroke={justFinished ? "#22c55e" : displaySeconds <= 3 ? "#f43f5e" : "#22d3ee"}
                strokeWidth={strokeWidth + 1}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
              />
            </svg>

            {/* Countdown Numeric Readout Floating Top-Edge of Ring */}
            <div
              className={`absolute -top-9 px-3 py-1 rounded-lg border backdrop-blur-md font-mono tabular-nums text-xs font-bold tracking-wider shadow-md ${
                justFinished
                  ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                  : displaySeconds <= 3
                  ? "bg-rose-500/20 border-rose-400 text-rose-300 animate-pulse"
                  : colorMode === "dark"
                  ? "bg-zinc-950/85 border-cyan-500/50 text-cyan-300"
                  : "bg-white/90 border-cyan-500/60 text-cyan-700"
              }`}
            >
              {justFinished ? "TIME'S UP!" : `T-${formattedTime}`}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const OrbHudRings = React.memo(OrbHudRingsInner);

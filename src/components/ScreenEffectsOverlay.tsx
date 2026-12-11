import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { UiEffectsState } from "../types";

interface ScreenEffectsOverlayProps {
  effects: UiEffectsState;
  audioEnergy: number; // 0 - 100
  accentHex: string;
  colorMode: "dark" | "light";
  onClearBurst: () => void;
  onClearLaserScan: () => void;
  onClearRedAlert: () => void;
  onRedAlertPrankFinish: () => void;
}

function hexToRgb(hex: string): [number, number, number] {
  let clean = hex.replace("#", "");
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("");
  }
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return [236, 72, 153];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

interface EmojiParticle {
  baseX: number;
  baseY: number;
  size: number;
  emoji: string;
  isClapPair: boolean;
  delay: number;
  phase: number;
  speed: number;
  driftAmpX: number;
  driftAmpY: number;
  rotAmp: number;
  sparkle: boolean;
}

const SMILE_EMOJIS = ["😊", "😄", "😁", "🥰", "😃", "🤩", "😆", "🤗", "😍", "🙂"];
const CLAP_EMOJIS = ["👏", "👏", "🥳", "😄", "🙌", "🤩", "😊", "👏", "✨"];
const MATRIX_CHARS = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEF";

const ScreenEffectsOverlayInner: React.FC<ScreenEffectsOverlayProps> = ({
  effects,
  audioEnergy,
  accentHex,
  colorMode,
  onClearBurst,
  onClearLaserScan,
  onClearRedAlert,
  onRedAlertPrankFinish,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const energyRef = useRef<number>(audioEnergy);
  const effectsRef = useRef<UiEffectsState>(effects);
  const accentRgbRef = useRef<[number, number, number]>(hexToRgb(accentHex));
  const colorModeRef = useRef<"dark" | "light">(colorMode);
  const shockwavesRef = useRef<Array<{ r: number; alpha: number; lineWidth: number; hue: number }>>([]);
  const lastPulseRef = useRef<number>(0);

  // Live holographic clock state
  const [nowTime, setNowTime] = useState<Date>(() => new Date());

  // Laser scan progress
  const [laserActive, setLaserActive] = useState<boolean>(false);

  // Red alert prank state
  const [redAlertStage, setRedAlertStage] = useState<"idle" | "countdown" | "kidding">("idle");
  const [redAlertSec, setRedAlertSec] = useState<number>(5);

  useEffect(() => {
    energyRef.current = audioEnergy;
  }, [audioEnergy]);

  useEffect(() => {
    effectsRef.current = effects;
  }, [effects]);

  useEffect(() => {
    accentRgbRef.current = hexToRgb(accentHex);
  }, [accentHex]);

  useEffect(() => {
    colorModeRef.current = colorMode;
  }, [colorMode]);

  // Spawn an immediate burst of shockwave rings whenever shockwavePulseId increments
  useEffect(() => {
    if (effects.shockwave && effects.shockwavePulseId > 0) {
      shockwavesRef.current.push(
        { r: 40, alpha: 0.95, lineWidth: 5, hue: 195 },
        { r: 10, alpha: 0.85, lineWidth: 3.5, hue: 320 }
      );
    }
  }, [effects.shockwave, effects.shockwavePulseId]);

  // Clock updater
  useEffect(() => {
    if (!effects.clock) return;
    setNowTime(new Date());
    const id = setInterval(() => setNowTime(new Date()), 1000);
    return () => clearInterval(id);
  }, [effects.clock]);

  // Laser Scan timed sweep
  useEffect(() => {
    if (effects.laserScanId <= 0) {
      setLaserActive(false);
      return;
    }
    setLaserActive(true);
    const timer = setTimeout(() => {
      setLaserActive(false);
      onClearLaserScan();
    }, 5200);
    return () => clearTimeout(timer);
  }, [effects.laserScanId, onClearLaserScan]);

  // Red Alert Self-Destruct Prank 5-second sequence
  useEffect(() => {
    if (effects.redAlertId <= 0) {
      setRedAlertStage("idle");
      return;
    }
    setRedAlertStage("countdown");
    setRedAlertSec(5);

    let count = 5;
    let finishTimer: ReturnType<typeof setTimeout> | null = null;
    const interval = setInterval(() => {
      count -= 1;
      if (count > 0) {
        setRedAlertSec(count);
      } else {
        clearInterval(interval);
        setRedAlertStage("kidding");
        onRedAlertPrankFinish();
        finishTimer = setTimeout(() => {
          setRedAlertStage("idle");
          onClearRedAlert();
        }, 2400);
      }
    }, 1000);

    return () => {
      clearInterval(interval);
      if (finishTimer) clearTimeout(finishTimer);
    };
  }, [effects.redAlertId, onClearRedAlert, onRedAlertPrankFinish]);

  const hasBgCanvasEffect =
    effects.waves ||
    effects.matrix ||
    effects.warp ||
    effects.aurora ||
    effects.fireflies ||
    effects.hearts ||
    effects.shockwave ||
    effects.spectrum;

  // =========================================================================
  // 1. UNIFIED 60FPS BACKGROUND ATMOSPHERE & REACTIVE FX CANVAS
  // =========================================================================
  useEffect(() => {
    if (!hasBgCanvasEffect) return;
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let time = 0;
    let smoothedEnergy = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const isMobileViewport = width < 640;

    // Matrix state
    let matrixFontSize = 15;
    let matrixDrops: number[] = [];

    // Warp stars state (scaled for smooth 60fps on mobile)
    const starCount = isMobileViewport ? 140 : 220;
    const stars = Array.from({ length: starCount }, () => ({
      x: (Math.random() - 0.5) * 2000,
      y: (Math.random() - 0.5) * 2000,
      z: Math.random() * 1400 + 80,
      hue: 185 + Math.random() * 140,
    }));

    // Fireflies state
    const fireflyCount = isMobileViewport ? 44 : 72;
    const fireflies = Array.from({ length: fireflyCount }, (_, i) => ({
      angle: Math.random() * Math.PI * 2,
      radius: 90 + Math.random() * 520,
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.65,
      vy: (Math.random() - 0.5) * 0.65,
      size: 2 + Math.random() * 3.8,
      phase: i * 0.45,
      warm: i % 3 !== 0,
    }));

    // Floating hearts state
    const heartCount = isMobileViewport ? 28 : 42;
    const hearts = Array.from({ length: heartCount }, (_, i) => ({
      x: Math.random() * width,
      y: height + Math.random() * height,
      size: 14 + Math.random() * 24,
      speedY: 0.7 + Math.random() * 1.4,
      swayAmp: 18 + Math.random() * 34,
      phase: i * 0.6,
      alpha: 0.45 + Math.random() * 0.45,
    }));

    const initMatrix = () => {
      matrixFontSize = width < 640 ? 14 : 16;
      const cols = Math.ceil(width / matrixFontSize);
      matrixDrops = Array.from({ length: cols }, () => Math.random() * -40);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initMatrix();
    };

    resize();
    window.addEventListener("resize", resize);

    const drawHeart = (cx: number, cy: number, size: number) => {
      ctx.beginPath();
      const topCurveHeight = size * 0.3;
      ctx.moveTo(cx, cy + topCurveHeight);
      ctx.bezierCurveTo(cx, cy, cx - size / 2, cy, cx - size / 2, cy + topCurveHeight);
      ctx.bezierCurveTo(
        cx - size / 2,
        cy + (size + topCurveHeight) / 2,
        cx,
        cy + (size + topCurveHeight) / 1.3,
        cx,
        cy + size
      );
      ctx.bezierCurveTo(
        cx,
        cy + (size + topCurveHeight) / 1.3,
        cx + size / 2,
        cy + (size + topCurveHeight) / 2,
        cx + size / 2,
        cy + topCurveHeight
      );
      ctx.bezierCurveTo(cx + size / 2, cy, cx, cy, cx, cy + topCurveHeight);
      ctx.closePath();
    };

    const render = (now: number) => {
      animId = requestAnimationFrame(render);
      if (document.hidden) return;

      const fx = effectsRef.current;
      const cm = colorModeRef.current;
      const [ar, ag, ab] = accentRgbRef.current;

      const targetEnergy = Math.min(1, energyRef.current / 100);
      smoothedEnergy += (targetEnergy - smoothedEnergy) * 0.14;
      time += 0.02 + smoothedEnergy * 0.03;

      ctx.clearRect(0, 0, width, height);

      // A. WARP SPEED 3D STARFIELD
      if (fx.warp) {
        const cx = width / 2;
        const cy = height / 2;
        const speed = 14 + smoothedEnergy * 28;
        ctx.save();
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const prevZ = s.z;
          s.z -= speed;
          if (s.z <= 12) {
            s.x = (Math.random() - 0.5) * 2000;
            s.y = (Math.random() - 0.5) * 2000;
            s.z = 1400;
            continue;
          }
          const px = (s.x / prevZ) * 420 + cx;
          const py = (s.y / prevZ) * 420 + cy;
          const sx = (s.x / s.z) * 420 + cx;
          const sy = (s.y / s.z) * 420 + cy;

          if (sx < -50 || sx > width + 50 || sy < -50 || sy > height + 50) continue;

          const depthRatio = 1 - s.z / 1400;
          ctx.strokeStyle =
            cm === "dark"
              ? `hsla(${s.hue}, 95%, 80%, ${0.25 + depthRatio * 0.75})`
              : `hsla(${s.hue}, 85%, 45%, ${0.22 + depthRatio * 0.65})`;
          ctx.lineWidth = Math.max(1, depthRatio * 3.2);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        }
        ctx.restore();
      }

      // B. MATRIX DIGITAL RAIN
      if (fx.matrix) {
        ctx.save();
        ctx.font = `600 ${matrixFontSize}px "JetBrains Mono", monospace`;
        const speedStep = 0.42 + smoothedEnergy * 0.85;
        const trailLen = isMobileViewport ? 10 : 14;
        for (let col = 0; col < matrixDrops.length; col++) {
          const headY = matrixDrops[col];
          const x = col * matrixFontSize;

          for (let t = 0; t < trailLen; t++) {
            const rowIdx = Math.floor(headY) - t;
            const y = rowIdx * matrixFontSize;
            if (y < -matrixFontSize || y > height + matrixFontSize) continue;
            const charIdx = Math.abs((rowIdx * 17 + col * 31) % MATRIX_CHARS.length);
            const ch = MATRIX_CHARS[charIdx];
            const alpha = Math.max(0, (1 - t / trailLen) * (cm === "dark" ? 0.82 : 0.65));

            if (t === 0) {
              ctx.fillStyle = cm === "dark" ? `rgba(210, 255, 225, ${alpha})` : `rgba(5, 150, 105, ${alpha})`;
            } else {
              ctx.fillStyle = cm === "dark" ? `rgba(16, 220, 118, ${alpha * 0.78})` : `rgba(16, 185, 129, ${alpha * 0.6})`;
            }
            ctx.fillText(ch, x, y);
          }

          matrixDrops[col] += speedStep;
          if ((matrixDrops[col] - trailLen) * matrixFontSize > height && Math.random() > 0.96) {
            matrixDrops[col] = Math.random() * -12;
          }
        }
        ctx.restore();
      }

      // C. NORTHERN LIGHTS AURORA CURTAINS
      if (fx.aurora) {
        ctx.save();
        const ribbons = [
          { yBase: 0.16, amp: 52, freq: 0.0028, color: cm === "dark" ? "rgba(16, 185, 129, 0.28)" : "rgba(16, 185, 129, 0.20)" },
          { yBase: 0.24, amp: 68, freq: 0.0022, color: cm === "dark" ? "rgba(6, 182, 212, 0.26)" : "rgba(6, 182, 212, 0.18)" },
          { yBase: 0.30, amp: 56, freq: 0.0032, color: cm === "dark" ? "rgba(139, 92, 246, 0.24)" : "rgba(139, 92, 246, 0.18)" },
          { yBase: 0.20, amp: 44, freq: 0.0038, color: `rgba(${ar}, ${ag}, ${ab}, ${cm === "dark" ? 0.22 : 0.16})` },
        ];

        ribbons.forEach((rib, idx) => {
          const curtainH = height * (0.28 + smoothedEnergy * 0.12);
          ctx.beginPath();
          const step = Math.max(14, Math.floor(width / 70));
          for (let x = 0; x <= width + step; x += step) {
            const y =
              height * rib.yBase +
              Math.sin(x * rib.freq + time * (0.8 + idx * 0.18) + idx * 1.6) *
                (rib.amp * (1 + smoothedEnergy * 0.6)) +
              Math.cos(x * rib.freq * 2.1 - time * 0.6) * 22;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.lineTo(width + step, height * rib.yBase + curtainH);
          ctx.lineTo(-step, height * rib.yBase + curtainH);
          ctx.closePath();

          const grad = ctx.createLinearGradient(0, height * rib.yBase - rib.amp, 0, height * rib.yBase + curtainH);
          grad.addColorStop(0, "rgba(0,0,0,0)");
          grad.addColorStop(0.35, rib.color);
          grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = grad;
          ctx.fill();
        });
        ctx.restore();
      }

      // D. AUDIO-REACTIVE SCREEN WAVES
      if (fx.waves) {
        const alphaScale = cm === "dark" ? 1 : 0.78;
        const colors =
          fx.waveStyle === "ocean"
            ? [
                `rgba(6, 182, 212, ${0.34 * alphaScale})`,
                `rgba(14, 165, 233, ${0.30 * alphaScale})`,
                `rgba(59, 130, 246, ${0.26 * alphaScale})`,
                `rgba(45, 212, 191, ${0.24 * alphaScale})`,
                `rgba(56, 189, 248, ${0.20 * alphaScale})`,
              ]
            : fx.waveStyle === "neon"
            ? [
                `rgba(236, 72, 153, ${0.34 * alphaScale})`,
                `rgba(6, 182, 212, ${0.30 * alphaScale})`,
                `rgba(139, 92, 246, ${0.28 * alphaScale})`,
                `rgba(244, 63, 94, ${0.22 * alphaScale})`,
                `rgba(34, 211, 238, ${0.20 * alphaScale})`,
              ]
            : [
                `rgba(${ar}, ${ag}, ${ab}, ${0.34 * alphaScale})`,
                `rgba(6, 182, 212, ${0.30 * alphaScale})`,
                `rgba(139, 92, 246, ${0.28 * alphaScale})`,
                `rgba(${ar}, ${ag}, ${ab}, ${0.22 * alphaScale})`,
                `rgba(56, 189, 248, ${0.22 * alphaScale})`,
              ];

        const waveConfigs = [
          { baseY: 0.78, amp: 44, freq: 0.0042, speed: 1.35, phase: 0.0, filled: true },
          { baseY: 0.70, amp: 52, freq: 0.0034, speed: -1.05, phase: 1.4, filled: true },
          { baseY: 0.62, amp: 40, freq: 0.0050, speed: 1.65, phase: 2.7, filled: true },
          { baseY: 0.48, amp: 34, freq: 0.0046, speed: -1.45, phase: 3.9, filled: false },
          { baseY: 0.32, amp: 28, freq: 0.0038, speed: 1.25, phase: 5.1, filled: false },
        ];

        waveConfigs.forEach((cfg, idx) => {
          const color = colors[idx % colors.length];
          const dynamicAmp = cfg.amp * (1 + smoothedEnergy * 1.15);
          const baseY = height * cfg.baseY;
          const step = Math.max(12, Math.floor(width / 96));

          ctx.beginPath();
          for (let x = 0; x <= width + step; x += step) {
            const y =
              baseY +
              Math.sin(x * cfg.freq + time * cfg.speed + cfg.phase) * dynamicAmp +
              Math.cos(x * cfg.freq * 1.85 - time * cfg.speed * 0.75 + cfg.phase) * (dynamicAmp * 0.38);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }

          if (cfg.filled) {
            ctx.lineTo(width + step, height + 20);
            ctx.lineTo(-step, height + 20);
            ctx.closePath();
            const grad = ctx.createLinearGradient(0, baseY - dynamicAmp, 0, height);
            grad.addColorStop(0, color);
            grad.addColorStop(0.65, color.replace(/[\d.]+\)$/, "0.07)"));
            grad.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = grad;
            ctx.fill();
          } else {
            ctx.strokeStyle = color.replace(/[\d.]+\)$/, cm === "dark" ? "0.62)" : "0.45)");
            ctx.lineWidth = 2.5 + smoothedEnergy * 3;
            ctx.stroke();
          }
        });
      }

      // E. FLOATING ANTI-GRAVITY FIREFLIES
      if (fx.fireflies) {
        const cx = width / 2;
        const cy = height / 2;
        ctx.save();
        for (let i = 0; i < fireflies.length; i++) {
          const f = fireflies[i];
          f.angle += (0.002 + smoothedEnergy * 0.006) * (i % 2 === 0 ? 1 : -1);
          f.x += f.vx + Math.cos(time * 0.8 + f.phase) * 0.35;
          f.y += f.vy - 0.18 + Math.sin(time * 0.9 + f.phase) * 0.35;

          // Gently pull toward gentle orbital zone around center if too far
          const dx = cx - f.x;
          const dy = cy - f.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist > Math.max(width, height) * 0.58) {
            f.x += (dx / dist) * 1.2;
            f.y += (dy / dist) * 1.2;
          }
          if (f.y < -20) f.y = height + 20;
          if (f.x < -20) f.x = width + 20;
          if (f.x > width + 20) f.x = -20;

          const twinkle = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(time * 3.2 + f.phase));
          const r = f.size * (1 + smoothedEnergy * 0.65);
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r * 4.5);
          if (f.warm) {
            grad.addColorStop(0, `rgba(254, 240, 138, ${twinkle})`);
            grad.addColorStop(0.4, `rgba(251, 191, 36, ${twinkle * 0.55})`);
            grad.addColorStop(1, "rgba(251, 191, 36, 0)");
          } else {
            grad.addColorStop(0, `rgba(165, 243, 252, ${twinkle})`);
            grad.addColorStop(0.4, `rgba(34, 211, 238, ${twinkle * 0.55})`);
            grad.addColorStop(1, "rgba(34, 211, 238, 0)");
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, r * 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // F. LOVE MODE / FLOATING NEON HEARTS (fast layered glow without expensive shadowBlur)
      if (fx.hearts) {
        ctx.save();
        const wash = ctx.createRadialGradient(width / 2, height / 2, 40, width / 2, height / 2, Math.max(width, height) * 0.65);
        wash.addColorStop(0, cm === "dark" ? "rgba(244, 63, 94, 0.16)" : "rgba(244, 63, 94, 0.10)");
        wash.addColorStop(1, "rgba(244, 63, 94, 0)");
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, width, height);

        for (let i = 0; i < hearts.length; i++) {
          const h = hearts[i];
          h.y -= h.speedY * (1 + smoothedEnergy * 1.4);
          if (h.y < -h.size * 2) {
            h.y = height + h.size + Math.random() * 80;
            h.x = Math.random() * width;
          }
          const hx = h.x + Math.sin(time * 1.6 + h.phase) * h.swayAmp;
          const pulse = 1 + Math.sin(time * 4 + h.phase) * 0.12 + smoothedEnergy * 0.2;
          ctx.save();
          ctx.translate(hx, h.y);
          ctx.scale(pulse, pulse);
          // Soft outer neon halo (GPU-friendly replacement for shadowBlur)
          ctx.fillStyle = `rgba(244, 63, 94, ${h.alpha * 0.22})`;
          ctx.beginPath();
          ctx.arc(0, h.size * 0.1, h.size * 0.72, 0, Math.PI * 2);
          ctx.fill();

          drawHeart(0, -h.size / 2, h.size);
          ctx.fillStyle =
            i % 2 === 0
              ? `rgba(244, 63, 94, ${h.alpha})`
              : `rgba(236, 72, 153, ${h.alpha})`;
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // G. AUDIO-REACTIVE SHOCKWAVE RIPPLES
      if (fx.shockwave) {
        const cx = width / 2;
        const cy = height / 2;
        const maxR = Math.hypot(cx, cy) * 1.05;

        const minInterval = smoothedEnergy > 0.15 ? 240 : 1250;
        if (now - lastPulseRef.current > minInterval) {
          lastPulseRef.current = now;
          shockwavesRef.current.push({
            r: 55,
            alpha: 0.7 + smoothedEnergy * 0.3,
            lineWidth: 2.5 + smoothedEnergy * 4.5,
            hue: (time * 40) % 360,
          });
        }

        ctx.save();
        for (let i = shockwavesRef.current.length - 1; i >= 0; i--) {
          const sw = shockwavesRef.current[i];
          sw.r += 5.5 + smoothedEnergy * 9;
          sw.alpha *= 0.975;
          if (sw.r > maxR || sw.alpha < 0.02) {
            shockwavesRef.current.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(cx, cy, sw.r, 0, Math.PI * 2);
          ctx.strokeStyle = `hsla(${sw.hue}, 95%, ${cm === "dark" ? "65%" : "48%"}, ${sw.alpha})`;
          ctx.lineWidth = sw.lineWidth;
          ctx.stroke();
        }
        ctx.restore();
      }

      // H. EDGE-TO-EDGE BOTTOM AUDIO SPECTRUM EQUALIZER
      if (fx.spectrum) {
        const bars = Math.min(84, Math.max(32, Math.floor(width / 16)));
        const barW = width / bars;
        ctx.save();
        for (let i = 0; i < bars; i++) {
          const norm = Math.abs(i - bars / 2) / (bars / 2);
          const centerWeight = 1 - norm * 0.65;
          const wave =
            0.35 +
            0.35 * Math.sin(i * 0.38 + time * 3.2) +
            0.3 * Math.cos(i * 0.72 - time * 2.4);
          const h = Math.max(4, wave * centerWeight * (18 + smoothedEnergy * 115));
          const hue = (180 + (i / bars) * 145) % 360;
          ctx.fillStyle = `hsla(${hue}, 92%, ${cm === "dark" ? "60%" : "46%"}, 0.42)`;
          ctx.fillRect(i * barW + 2, height - h, Math.max(2, barW - 4), h);
        }
        ctx.restore();
      }
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [hasBgCanvasEffect]);

  // =========================================================================
  // 2. FULL-SCREEN CELEBRATION BURSTS (SMILE, CLAP, FIREWORKS, CONFETTI)
  // =========================================================================
  useEffect(() => {
    if (!effects.burstEffect) return;
    const canvas = burstCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const startTime = performance.now();
    const effectType = effects.burstEffect;
    const TOTAL_DURATION_MS = effectType === "confetti" ? 8200 : 9500;

    // --- Emoji Particles (smile / clap) ---
    let emojiParticles: EmojiParticle[] = [];
    const buildEmojiParticles = () => {
      const list: EmojiParticle[] = [];
      const cellSize = width < 520 ? 54 : width < 900 ? 66 : 76;
      const cols = Math.ceil(width / cellSize) + 1;
      const rows = Math.ceil(height / cellSize) + 1;
      const cx = width / 2;
      const cy = height / 2;
      const maxDist = Math.hypot(cx, cy) || 1;
      const palette = effectType === "clap" ? CLAP_EMOJIS : SMILE_EMOJIS;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const bx = col * cellSize + cellSize * 0.35 + (Math.random() - 0.5) * cellSize * 0.55;
          const by = row * cellSize + cellSize * 0.35 + (Math.random() - 0.5) * cellSize * 0.55;
          const distRatio = Math.hypot(bx - cx, by - cy) / maxDist;
          const isClapPair = effectType === "clap" && (row + col) % 3 === 0;
          const emoji = isClapPair
            ? ["😊", "😄", "🥳", "😁", "🤩"][(row * 7 + col * 3) % 5]
            : palette[Math.floor(Math.random() * palette.length)];

          list.push({
            baseX: bx,
            baseY: by,
            size: (width < 520 ? 32 : 40) + Math.random() * 20,
            emoji,
            isClapPair,
            delay: distRatio * 520 + Math.random() * 240,
            phase: Math.random() * Math.PI * 2,
            speed: 2.2 + Math.random() * 2.4,
            driftAmpX: 6 + Math.random() * 12,
            driftAmpY: 8 + Math.random() * 14,
            rotAmp: effectType === "clap" ? 0.24 : 0.16,
            sparkle: Math.random() > 0.72,
          });
        }
      }
      emojiParticles = list;
    };

    // --- Fireworks State ---
    interface Rocket {
      x: number;
      y: number;
      vx: number;
      vy: number;
      targetY: number;
      hue: number;
    }
    interface Spark {
      x: number;
      y: number;
      vx: number;
      vy: number;
      alpha: number;
      decay: number;
      hue: number;
      size: number;
    }
    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    let lastRocketAt = 0;

    const spawnRocket = () => {
      rockets.push({
        x: width * (0.14 + Math.random() * 0.72),
        y: height + 10,
        vx: (Math.random() - 0.5) * 2.4,
        vy: -(11 + Math.random() * 5.5),
        targetY: height * (0.14 + Math.random() * 0.38),
        hue: Math.floor(Math.random() * 360),
      });
    };

    // --- Confetti State ---
    interface ConfettiPiece {
      x: number;
      y: number;
      vx: number;
      vy: number;
      w: number;
      h: number;
      color: string;
      rot: number;
      vRot: number;
      tilt: number;
      vTilt: number;
    }
    const confettiPieces: ConfettiPiece[] = [];
    const CONFETTI_COLORS = ["#ec4899", "#06b6d4", "#a855f7", "#facc15", "#22c55e", "#f97316", "#38bdf8", "#ffffff"];

    let secondConfettiWaveFired = false;
    const fireConfettiCannons = () => {
      const pieceCount = width < 640 ? 96 : 150;
      for (let i = 0; i < pieceCount; i++) {
        const fromLeft = i % 2 === 0;
        const angle = fromLeft
          ? -Math.PI / 2.6 + (Math.random() - 0.5) * 0.75
          : -Math.PI + Math.PI / 2.6 + (Math.random() - 0.5) * 0.75;
        const speed = 11 + Math.random() * 14;
        confettiPieces.push({
          x: fromLeft ? -10 : width + 10,
          y: height * (0.72 + Math.random() * 0.25),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - Math.random() * 4,
          w: 7 + Math.random() * 7,
          h: 4 + Math.random() * 5,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.28,
          tilt: Math.random() * Math.PI,
          vTilt: 0.08 + Math.random() * 0.14,
        });
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 640 ? 1.5 : 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (effectType === "smile" || effectType === "clap") {
        buildEmojiParticles();
      }
    };

    resize();
    window.addEventListener("resize", resize);

    if (effectType === "confetti") {
      fireConfettiCannons();
    } else if (effectType === "fireworks") {
      spawnRocket();
      spawnRocket();
    }

    const easeOutBack = (t: number) => {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    };

    const render = (now: number) => {
      const elapsed = now - startTime;
      const sec = elapsed / 1000;

      if (elapsed >= TOTAL_DURATION_MS) {
        onClearBurst();
        return;
      }

      const fadeAlpha =
        elapsed > TOTAL_DURATION_MS - 1400
          ? Math.max(0, (TOTAL_DURATION_MS - elapsed) / 1400)
          : 1;

      ctx.clearRect(0, 0, width, height);

      if (effectType === "smile" || effectType === "clap") {
        ctx.save();
        ctx.globalAlpha = fadeAlpha * (colorMode === "dark" ? 0.22 : 0.14);
        ctx.fillStyle =
          effectType === "clap" ? "rgba(250, 204, 21, 0.24)" : "rgba(244, 114, 182, 0.22)";
        ctx.fillRect(0, 0, width, height);
        ctx.restore();

        const audioBoost = 1 + (energyRef.current / 100) * 0.22;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        for (let i = 0; i < emojiParticles.length; i++) {
          const p = emojiParticles[i];
          const localElapsed = elapsed - p.delay;
          if (localElapsed <= 0) continue;

          const popT = Math.min(1, localElapsed / 420);
          const popScale = easeOutBack(popT);
          const beat =
            effectType === "clap"
              ? Math.abs(Math.sin(sec * 5.8 + p.phase))
              : Math.sin(sec * p.speed + p.phase);

          const x = p.baseX + Math.sin(sec * (p.speed * 0.7) + p.phase) * p.driftAmpX;
          const y =
            p.baseY +
            (effectType === "clap"
              ? -beat * p.driftAmpY
              : Math.cos(sec * p.speed + p.phase) * p.driftAmpY);

          const scale =
            popScale *
            audioBoost *
            (effectType === "clap"
              ? 0.92 + beat * 0.24
              : 0.94 + Math.sin(sec * 3 + p.phase) * 0.1);
          const rot = Math.sin(sec * p.speed * 1.2 + p.phase) * p.rotAmp;

          ctx.save();
          ctx.globalAlpha = Math.min(1, popT * 1.4) * fadeAlpha;
          ctx.translate(x, y);
          ctx.rotate(rot);
          ctx.scale(scale, scale);

          if (p.isClapPair) {
            const handOffset = p.size * (0.58 - beat * 0.16);
            ctx.font = `${Math.round(p.size)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
            ctx.fillText(p.emoji, 0, 0);

            ctx.font = `${Math.round(p.size * 0.62)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
            ctx.save();
            ctx.translate(-handOffset, p.size * 0.24);
            ctx.rotate(-0.2 + beat * 0.32);
            ctx.fillText("👏", 0, 0);
            ctx.restore();

            ctx.save();
            ctx.translate(handOffset, p.size * 0.24);
            ctx.rotate(0.2 - beat * 0.32);
            ctx.fillText("👏", 0, 0);
            ctx.restore();
          } else {
            ctx.font = `${Math.round(p.size)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
            ctx.fillText(p.emoji, 0, 0);
          }

          if (p.sparkle && beat > 0.82 && effectType === "clap") {
            ctx.font = `${Math.round(p.size * 0.42)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
            ctx.fillText("✨", 0, -p.size * 0.62);
          }
          ctx.restore();
        }
      } else if (effectType === "fireworks") {
        if (elapsed < TOTAL_DURATION_MS - 2400 && now - lastRocketAt > 520) {
          lastRocketAt = now;
          spawnRocket();
        }

        // Update rockets (layered glow avoids slow shadowBlur on mobile)
        for (let i = rockets.length - 1; i >= 0; i--) {
          const r = rockets[i];
          r.x += r.vx;
          r.y += r.vy;
          r.vy += 0.14;

          ctx.beginPath();
          ctx.arc(r.x, r.y, 9, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${r.hue}, 100%, 60%, ${fadeAlpha * 0.28})`;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(r.x, r.y, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${r.hue}, 100%, 82%, ${fadeAlpha})`;
          ctx.fill();

          if (r.y <= r.targetY || r.vy >= -1.2) {
            const count = width < 640 ? 44 : 64;
            for (let k = 0; k < count; k++) {
              const ang = (k / count) * Math.PI * 2 + Math.random() * 0.12;
              const spd = 2.2 + Math.random() * 6.5;
              sparks.push({
                x: r.x,
                y: r.y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                alpha: 1,
                decay: 0.012 + Math.random() * 0.015,
                hue: (r.hue + (Math.random() - 0.5) * 45 + 360) % 360,
                size: 1.8 + Math.random() * 2.4,
              });
            }
            rockets.splice(i, 1);
          }
        }

        // Update explosion sparks
        ctx.save();
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          const px = sp.x;
          const py = sp.y;
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vx *= 0.975;
          sp.vy = sp.vy * 0.975 + 0.085;
          sp.alpha -= sp.decay;

          if (sp.alpha <= 0.02) {
            sparks.splice(i, 1);
            continue;
          }

          ctx.strokeStyle = `hsla(${sp.hue}, 100%, ${colorMode === "dark" ? "70%" : "50%"}, ${
            sp.alpha * fadeAlpha
          })`;
          ctx.lineWidth = sp.size;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(sp.x, sp.y);
          ctx.stroke();
        }
        ctx.restore();
      } else if (effectType === "confetti") {
        // Guaranteed second burst wave at 1.9s even on 30fps mobile frames
        if (!secondConfettiWaveFired && elapsed >= 1900) {
          secondConfettiWaveFired = true;
          fireConfettiCannons();
        }

        for (let i = confettiPieces.length - 1; i >= 0; i--) {
          const c = confettiPieces[i];
          c.x += c.vx;
          c.y += c.vy;
          c.vx *= 0.992;
          c.vy += 0.22;
          c.rot += c.vRot;
          c.tilt += c.vTilt;

          if (c.y > height + 40) {
            confettiPieces.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.globalAlpha = fadeAlpha;
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rot);
          ctx.scale(1, Math.cos(c.tilt));
          ctx.fillStyle = c.color;
          ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
          ctx.restore();
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [effects.burstEffect, effects.burstTriggerId, colorMode, onClearBurst]);

  const timeString = nowTime.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const dateString = nowTime.toLocaleDateString([], {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <>
      {/* Layer 1: Background Atmosphere & Audio-Reactive FX Canvas */}
      <AnimatePresence>
        {hasBgCanvasEffect && (
          <motion.div
            key="bg-fx-canvas"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="fixed inset-0 z-[5] pointer-events-none overflow-hidden"
            aria-hidden="true"
          >
            <canvas ref={bgCanvasRef} className="w-full h-full block" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Layer 2: Oversized Holographic Clock HUD */}
      <AnimatePresence>
        {effects.clock && (
          <motion.div
            key="holographic-clock"
            initial={{ opacity: 0, y: -20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.95 }}
            className="fixed top-[64px] sm:top-[72px] left-1/2 -translate-x-1/2 z-[12] pointer-events-none flex flex-col items-center text-center select-none w-full max-w-[92vw] px-2"
          >
            <div
              className={`px-5 sm:px-6 py-2 sm:py-2.5 rounded-2xl border backdrop-blur-md ${
                colorMode === "dark"
                  ? "bg-cyan-950/25 border-cyan-400/35 text-cyan-200 shadow-[0_0_32px_rgba(6,182,212,0.22)]"
                  : "bg-white/75 border-cyan-500/40 text-cyan-900 shadow-lg"
              }`}
            >
              <div className="font-mono tabular-nums text-2xl sm:text-5xl font-bold tracking-wider leading-none">
                {timeString}
              </div>
              <div className="mt-1 text-[11px] sm:text-sm font-medium opacity-80 tracking-wide">
                {dateString}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Layer 3: Hologram Mode Scanlines & Corner Targeting Brackets */}
      <AnimatePresence>
        {effects.hologram && (
          <motion.div
            key="hologram-hud-frame"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[25] pointer-events-none overflow-hidden"
            aria-hidden="true"
          >
            <div className="absolute inset-0 maya-hologram-scanlines opacity-75" />
            <div className="absolute inset-3 sm:inset-5 border border-cyan-400/25 rounded-2xl shadow-[inset_0_0_50px_rgba(6,182,212,0.12)]" />
            {/* 4 Corner HUD Brackets */}
            <div className="absolute top-4 left-4 sm:top-6 sm:left-6 w-8 h-8 border-t-2 border-l-2 border-cyan-400/80 rounded-tl-md" />
            <div className="absolute top-4 right-4 sm:top-6 sm:right-6 w-8 h-8 border-t-2 border-r-2 border-cyan-400/80 rounded-tr-md" />
            <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 w-8 h-8 border-b-2 border-l-2 border-cyan-400/80 rounded-bl-md" />
            <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 w-8 h-8 border-b-2 border-r-2 border-cyan-400/80 rounded-br-md" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Layer 4: Laser Biometric Radar Scan Sweep */}
      <AnimatePresence>
        {laserActive && (
          <motion.div
            key={`laser-scan-${effects.laserScanId}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[35] pointer-events-none overflow-hidden"
            aria-hidden="true"
          >
            {/* Subtle holographic biometric radar grid */}
            <div
              className="absolute inset-0 opacity-35"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(34,211,238,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.22) 1px, transparent 1px)",
                backgroundSize: "48px 48px",
              }}
            />
            {/* Sweeping Laser Beam */}
            <motion.div
              initial={{ top: "-8%" }}
              animate={{ top: ["0%", "100%", "0%"] }}
              transition={{ duration: 4.8, ease: "easeInOut" }}
              className="absolute inset-x-0 h-1 bg-cyan-300 shadow-[0_0_24px_6px_rgba(34,211,238,0.9)]"
            >
              <div className="absolute -top-10 inset-x-0 h-10 bg-gradient-to-t from-cyan-400/35 to-transparent" />
              <div className="absolute top-1 inset-x-0 h-10 bg-gradient-to-b from-cyan-400/35 to-transparent" />
              <div className="absolute right-4 sm:right-6 -top-7 font-mono text-[10px] sm:text-[11px] font-semibold tracking-wider text-cyan-200 bg-cyan-950/70 px-2.5 py-0.5 rounded border border-cyan-400/40">
                BIOMETRIC RADAR SCANNING
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Layer 5: Full-Screen Celebration Bursts (Smile, Clap, Fireworks, Confetti) */}
      <AnimatePresence>
        {effects.burstEffect && (
          <motion.div
            key={`burst-${effects.burstEffect}-${effects.burstTriggerId}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[40] pointer-events-none overflow-hidden"
            aria-hidden="true"
          >
            <canvas ref={burstCanvasRef} className="w-full h-full block" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Layer 6: Red Alert / Self-Destruct Prank Overlay */}
      <AnimatePresence>
        {redAlertStage !== "idle" && (
          <motion.div
            key={`red-alert-${effects.redAlertId}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`fixed inset-0 z-[45] pointer-events-none flex items-center justify-center px-4 ${
              redAlertStage === "countdown" ? "maya-red-alert-frame bg-rose-950/25" : "bg-transparent"
            }`}
          >
            {redAlertStage === "countdown" ? (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-full max-w-xs sm:max-w-sm px-6 sm:px-8 py-5 sm:py-6 rounded-2xl border-2 border-rose-500/80 bg-zinc-950/88 backdrop-blur-xl text-center shadow-[0_0_60px_rgba(239,68,68,0.6)]"
              >
                <div className="text-[11px] sm:text-xs font-mono font-bold tracking-[0.22em] text-rose-400">
                  RED ALERT · SELF-DESTRUCT PRANK
                </div>
                <div className="mt-2 font-mono tabular-nums text-6xl sm:text-7xl font-extrabold text-rose-500 leading-none">
                  0{redAlertSec}
                </div>
                <div className="mt-2 text-xs text-rose-200/80">
                  Brace yourself, darling...
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1.05, opacity: 1 }}
                exit={{ scale: 1.2, opacity: 0 }}
                className="w-full max-w-xs sm:max-w-sm px-6 sm:px-8 py-5 rounded-2xl border border-pink-400/70 bg-zinc-950/90 backdrop-blur-xl text-center shadow-[0_0_50px_rgba(236,72,153,0.55)]"
              >
                <div className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
                  Just kidding! 😉
                </div>
                <div className="mt-1 text-xs sm:text-sm text-pink-300">
                  Maya would never blow up your screen.
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export const ScreenEffectsOverlay = React.memo(ScreenEffectsOverlayInner);

"use client";

import { useState, useEffect, useRef } from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { type GuavaAnalysisResult } from "@/lib/guava";

export type GuavaAnalysisState =
  | "EMPTY"
  | "IMAGE_SELECTED"
  | "VALIDATING"
  | "UPLOADING"
  | "ANALYZING"
  | "RESULT"
  | "ERROR";

type StoryPhase =
  | "guava_solo"
  | "banana_enter"
  | "banana_push"
  | "banana_solo"
  | "guava_enter"
  | "guava_push";

type Emotion = "happy_jump" | "happy_push" | "sad_cry";

interface AnimatedGuavaProps {
  state: GuavaAnalysisState;
  result?: GuavaAnalysisResult | null;
}

const PHASE_DURATIONS: Record<StoryPhase, number> = {
  guava_solo: 1000,
  banana_enter: 650,
  banana_push: 2000,
  banana_solo: 1000,
  guava_enter: 650,
  guava_push: 2000,
};

const NEXT_PHASE: Record<StoryPhase, StoryPhase> = {
  guava_solo: "banana_enter",
  banana_enter: "banana_push",
  banana_push: "banana_solo",
  banana_solo: "guava_enter",
  guava_enter: "guava_push",
  guava_push: "guava_solo",
};

function CryingTears({
  leftX,
  rightX,
  startY,
}: {
  leftX: number;
  rightX: number;
  startY: number;
}) {
  return (
    <g>
      {/* Rolling tears down cheeks + outward splash drops */}
      {[0, 0.55].map((delay, idx) => (
        <g key={idx}>
          {/* Left cheek rolling tear */}
          <motion.g
            initial={{ y: 0, x: 0, opacity: 0.95, scale: 0.7 }}
            animate={{
              y: [0, 14, 34],
              x: [0, -3, -6],
              opacity: [0.95, 1, 0],
              scale: [0.75, 1.1, 0.9],
            }}
            transition={{
              duration: 0.88,
              delay,
              repeat: Infinity,
              ease: "easeIn",
            }}
          >
            <path
              d={`M${leftX} ${startY} C${leftX - 4.5} ${startY + 8}, ${leftX - 5.5} ${startY + 14}, ${leftX} ${startY + 15.5} C${leftX + 5.5} ${startY + 14}, ${leftX + 4.5} ${startY + 8}, ${leftX} ${startY} Z`}
              fill="#38bdf8"
            />
            <circle cx={leftX - 1.2} cy={startY + 9.5} r="1.4" fill="#e0f2fe" />
          </motion.g>

          {/* Right cheek rolling tear */}
          <motion.g
            initial={{ y: 0, x: 0, opacity: 0.95, scale: 0.7 }}
            animate={{
              y: [0, 14, 34],
              x: [0, 3, 6],
              opacity: [0.95, 1, 0],
              scale: [0.75, 1.1, 0.9],
            }}
            transition={{
              duration: 0.88,
              delay: delay + 0.22,
              repeat: Infinity,
              ease: "easeIn",
            }}
          >
            <path
              d={`M${rightX} ${startY} C${rightX - 4.5} ${startY + 8}, ${rightX - 5.5} ${startY + 14}, ${rightX} ${startY + 15.5} C${rightX + 5.5} ${startY + 14}, ${rightX + 4.5} ${startY + 8}, ${rightX} ${startY} Z`}
              fill="#38bdf8"
            />
            <circle cx={rightX - 1.2} cy={startY + 9.5} r="1.4" fill="#e0f2fe" />
          </motion.g>

          {/* Side splash droplets */}
          <motion.circle
            cx={leftX - 10}
            cy={startY + 2}
            r="2.4"
            fill="#7dd3fc"
            animate={{
              x: [0, -14],
              y: [0, -6, 12],
              opacity: [0, 0.9, 0],
            }}
            transition={{
              duration: 0.72,
              delay: delay + 0.12,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
          <motion.circle
            cx={rightX + 10}
            cy={startY + 2}
            r="2.4"
            fill="#7dd3fc"
            animate={{
              x: [0, 14],
              y: [0, -6, 12],
              opacity: [0, 0.9, 0],
            }}
            transition={{
              duration: 0.72,
              delay: delay + 0.3,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
        </g>
      ))}
    </g>
  );
}

export function AnimatedGuava({ state, result }: AnimatedGuavaProps) {
  const [phase, setPhase] = useState<StoryPhase>("guava_solo");
  const [pokeBurst, setPokeBurst] = useState(0);
  const [stageHovered, setStageHovered] = useState(false);
  const [cursorSpot, setCursorSpot] = useState({ x: 50, y: 50 });
  const stageRef = useRef<HTMLDivElement>(null);

  const rawGazeX = useMotionValue(0);
  const rawGazeY = useMotionValue(0);
  const rawBGazeX = useMotionValue(0);
  const rawBGazeY = useMotionValue(0);
  const rawLeanX = useMotionValue(0);
  const rawLeanY = useMotionValue(0);

  const gazeX = useSpring(rawGazeX, { stiffness: 320, damping: 24 });
  const gazeY = useSpring(rawGazeY, { stiffness: 320, damping: 24 });
  const bGazeX = useSpring(rawBGazeX, { stiffness: 320, damping: 24 });
  const bGazeY = useSpring(rawBGazeY, { stiffness: 320, damping: 24 });
  const leanX = useSpring(rawLeanX, { stiffness: 200, damping: 20 });
  const leanY = useSpring(rawLeanY, { stiffness: 200, damping: 20 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const factor = Math.min(1, dist / 260);

      rawGazeX.set((dx / dist) * 5.2 * factor);
      rawGazeY.set((dy / dist) * 5.2 * factor);
      rawBGazeX.set((dx / dist) * 3.6 * factor);
      rawBGazeY.set((dy / dist) * 3.6 * factor);
      rawLeanX.set((dx / dist) * 8 * factor);
      rawLeanY.set((dy / dist) * 5 * factor);
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [rawGazeX, rawGazeY, rawBGazeX, rawBGazeY, rawLeanX, rawLeanY]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPhase((prev) => NEXT_PHASE[prev]);
    }, PHASE_DURATIONS[phase]);
    return () => clearTimeout(timer);
  }, [phase]);

  const isScanning =
    state === "VALIDATING" || state === "UPLOADING" || state === "ANALYZING";
  const grade = state === "RESULT" && result ? result.grade : null;

  const guavaEmotion: Emotion =
    phase === "banana_push"
      ? "sad_cry"
      : phase === "guava_push" || phase === "guava_enter"
      ? "happy_push"
      : "happy_jump";

  const bananaEmotion: Emotion =
    phase === "guava_push"
      ? "sad_cry"
      : phase === "banana_push" || phase === "banana_enter"
      ? "happy_push"
      : "happy_jump";

  const guavaVisible = phase !== "banana_solo";
  const bananaVisible = phase !== "guava_solo";

  const auraColor =
    state === "ERROR"
      ? "from-rose-500/20 via-red-500/10 to-transparent"
      : grade === "A"
      ? "from-emerald-500/25 via-lime-400/15 to-transparent"
      : grade === "B"
      ? "from-amber-500/25 via-yellow-400/15 to-transparent"
      : grade === "C"
      ? "from-rose-500/25 via-orange-500/15 to-transparent"
      : isScanning
      ? "from-primary/30 via-emerald-400/20 to-transparent"
      : phase === "banana_solo" || phase === "banana_push"
      ? "from-yellow-400/25 via-amber-300/15 to-transparent"
      : "from-lime-500/25 via-emerald-400/15 to-transparent";

  const isPushingImpact = phase === "banana_push" || phase === "guava_push";
  const isJumpingSolo = phase === "guava_solo" || phase === "banana_solo";

  // Guava horizontal & vertical motion per story phase (slower, smoother pacing)
  const guavaMotion = (() => {
    switch (phase) {
      case "guava_solo":
        return {
          x: 0,
          y: [0, -34, 0],
          rotate: [-1.5, 1.5, -1.5],
          scaleX: [1.07, 0.94, 1.07],
          scaleY: [0.92, 1.07, 0.92],
          opacity: 1,
        };
      case "banana_enter":
        return {
          x: 0,
          y: [0, -10, 0],
          rotate: 0,
          scaleX: 1,
          scaleY: 1,
          opacity: 1,
        };
      case "banana_push":
        return {
          x: [0, -98, -340],
          y: [0, -5, 4, -4, 8],
          rotate: [0, -12, -22],
          scaleX: [1, 0.93, 0.95],
          scaleY: [1, 1.05, 1],
          opacity: [1, 1, 0],
        };
      case "banana_solo":
        return {
          x: -360,
          y: 0,
          rotate: -20,
          scaleX: 1,
          scaleY: 1,
          opacity: 0,
        };
      case "guava_enter":
        return {
          x: [-340, -118],
          y: [0, -12, 0],
          rotate: [0, 7],
          scaleX: 1,
          scaleY: 1,
          opacity: [0, 1],
        };
      case "guava_push":
        return {
          x: [-118, -26, 0],
          y: [0, -10, 0],
          rotate: [8, 5, 0],
          scaleX: [1.02, 1.04, 1],
          scaleY: [0.98, 0.96, 1],
          opacity: 1,
        };
    }
  })();

  const guavaTransition = (() => {
    switch (phase) {
      case "guava_solo":
        return {
          x: { duration: 0.38 },
          opacity: { duration: 0.22 },
          y: { duration: 0.85, repeat: Infinity, ease: "easeInOut" as const },
          rotate: { duration: 1.7, repeat: Infinity, ease: "easeInOut" as const },
          scaleX: { duration: 0.85, repeat: Infinity, ease: "easeInOut" as const },
          scaleY: { duration: 0.85, repeat: Infinity, ease: "easeInOut" as const },
        };
      case "banana_enter":
        return {
          duration: 0.6,
          ease: "easeOut" as const,
        };
      case "banana_push":
        return {
          duration: 1.85,
          times: [0, 0.4, 1],
          ease: "easeInOut" as const,
        };
      case "banana_solo":
        return { duration: 0.22 };
      case "guava_enter":
        return { duration: 0.6, ease: "easeOut" as const };
      case "guava_push":
        return {
          duration: 1.85,
          times: [0, 0.45, 1],
          ease: "easeInOut" as const,
        };
    }
  })();

  // Banana horizontal & vertical motion per story phase
  const bananaMotion = (() => {
    switch (phase) {
      case "guava_solo":
        return {
          x: 360,
          y: 0,
          rotate: 20,
          scaleX: 1,
          scaleY: 1,
          opacity: 0,
        };
      case "banana_enter":
        return {
          x: [340, 116],
          y: [0, -12, 0],
          rotate: [0, -8],
          scaleX: 1,
          scaleY: 1,
          opacity: [0, 1],
        };
      case "banana_push":
        return {
          x: [116, 26, 0],
          y: [0, -10, 0],
          rotate: [-9, -5, 0],
          scaleX: [1.02, 1.04, 1],
          scaleY: [0.98, 0.96, 1],
          opacity: 1,
        };
      case "banana_solo":
        return {
          x: 0,
          y: [0, -32, 0],
          rotate: [2, -2, 2],
          scaleX: [1.06, 0.94, 1.06],
          scaleY: [0.93, 1.06, 0.93],
          opacity: 1,
        };
      case "guava_enter":
        return {
          x: 0,
          y: [0, -10, 0],
          rotate: 0,
          scaleX: 1,
          scaleY: 1,
          opacity: 1,
        };
      case "guava_push":
        return {
          x: [0, 98, 340],
          y: [0, -5, 4, -4, 8],
          rotate: [0, 12, 22],
          scaleX: [1, 0.93, 0.95],
          scaleY: [1, 1.05, 1],
          opacity: [1, 1, 0],
        };
    }
  })();

  const bananaTransition = (() => {
    switch (phase) {
      case "guava_solo":
        return { duration: 0.22 };
      case "banana_enter":
        return { duration: 0.6, ease: "easeOut" as const };
      case "banana_push":
        return {
          duration: 1.85,
          times: [0, 0.45, 1],
          ease: "easeInOut" as const,
        };
      case "banana_solo":
        return {
          x: { duration: 0.38 },
          opacity: { duration: 0.22 },
          y: { duration: 0.85, repeat: Infinity, ease: "easeInOut" as const },
          rotate: { duration: 1.7, repeat: Infinity, ease: "easeInOut" as const },
          scaleX: { duration: 0.85, repeat: Infinity, ease: "easeInOut" as const },
          scaleY: { duration: 0.85, repeat: Infinity, ease: "easeInOut" as const },
        };
      case "guava_enter":
        return { duration: 0.6, ease: "easeOut" as const };
      case "guava_push":
        return {
          duration: 1.85,
          times: [0, 0.4, 1],
          ease: "easeInOut" as const,
        };
    }
  })();

  return (
    <div
      ref={stageRef}
      onMouseEnter={() => setStageHovered(true)}
      onMouseLeave={() => setStageHovered(false)}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setCursorSpot({
          x: ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100,
          y: ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100,
        });
      }}
      className="relative rounded-3xl border bg-gradient-to-br from-emerald-50/75 via-background to-yellow-50/70 dark:from-emerald-950/25 dark:via-background dark:to-amber-950/20 p-6 md:p-8 flex flex-col items-center justify-center overflow-hidden min-h-[440px] shadow-sm transition-shadow duration-300 hover:shadow-lg hover:border-primary/40"
    >
      {/* Interactive Cursor Spotlight */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300 z-0"
        style={{
          opacity: stageHovered ? 1 : 0,
          background: `radial-gradient(180px circle at ${cursorSpot.x}% ${cursorSpot.y}%, rgba(74, 222, 128, 0.22), transparent 75%)`,
        }}
      />

      {/* Interactive Cursor Status Pill */}
      <AnimatePresence>
        {stageHovered && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="pointer-events-none absolute top-4 right-4 z-30 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-background/85 backdrop-blur-sm px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 shadow-xs"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>👀 Eyes tracking cursor • Click to spin!</span>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Ambient radial glow */}
      <motion.div
        className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,var(--tw-gradient-stops))] ${auraColor} opacity-80`}
        animate={{
          scale: isScanning ? [1, 1.07, 1] : [1, 1.03, 1],
          opacity: isScanning ? [0.65, 1, 0.65] : [0.55, 0.8, 0.55],
        }}
        transition={{
          duration: isScanning ? 1.3 : 3.0,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Soft Meadow Ground Curve */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-emerald-500/14 via-lime-500/6 to-transparent rounded-t-[100%]" />

      {/* Grass tufts */}
      <svg
        viewBox="0 0 400 40"
        className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-[90%] h-8 opacity-45"
        fill="none"
      >
        <path
          d="M42 36 Q46 22 40 16 M46 36 Q52 20 56 18 M122 38 Q125 26 120 20 M126 38 Q131 24 134 22 M286 38 Q289 24 284 18 M290 38 Q295 22 299 20 M350 36 Q354 22 349 16 M355 36 Q360 20 365 18"
          stroke="#22c55e"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>

      {/* Joyful sparkles & music notes when jumping */}
      <AnimatePresence>
        {isJumpingSolo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0"
          >
            {[
              { char: "✦", x: -125, y: -115, delay: 0, color: "text-emerald-500" },
              { char: "♪", x: 120, y: -105, delay: 0.45, color: "text-amber-500" },
              { char: "♫", x: -135, y: 15, delay: 0.9, color: "text-lime-500" },
              { char: "✦", x: 130, y: 10, delay: 1.35, color: "text-yellow-500" },
            ].map((item, idx) => (
              <motion.span
                key={idx}
                aria-hidden="true"
                className={`absolute text-lg font-bold select-none ${item.color}`}
                style={{
                  left: `calc(50% + ${item.x}px)`,
                  top: `calc(50% + ${item.y}px)`,
                }}
                animate={{
                  y: [0, -16, 0],
                  scale: [0.85, 1.2, 0.85],
                  opacity: [0.35, 1, 0.35],
                }}
                transition={{
                  duration: 1.65,
                  delay: item.delay * 0.72,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                {item.char}
              </motion.span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Push Puff Clouds & Speed Lines during pushing */}
      <AnimatePresence>
        {isPushingImpact && (
          <motion.div
            key={`impact-${phase}`}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: [0, 0.95, 0], scale: [0.75, 1.25, 1.4] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.95, repeat: Infinity }}
            className="pointer-events-none absolute z-30 flex items-center justify-center"
          >
            <svg width="96" height="72" viewBox="0 0 96 72" fill="none">
              <circle cx="38" cy="36" r="14" fill="#ffffff" opacity="0.65" />
              <circle cx="54" cy="30" r="12" fill="#ffffff" opacity="0.6" />
              <circle cx="50" cy="44" r="10" fill="#e2e8f0" opacity="0.55" />
              <path
                d="M10 26 L22 26 M8 36 L19 36 M12 46 L23 46"
                stroke="#94a3b8"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Stage */}
      <motion.div
        style={{ x: leanX, y: leanY }}
        className="relative z-10 w-full h-72 flex items-center justify-center"
      >
        {/* Landing Dust Puffs for Happy Jumps */}
        {isJumpingSolo && (
          <motion.div
            key={`dust-${phase}`}
            className="pointer-events-none absolute bottom-3 flex items-center justify-between w-44"
            animate={{
              opacity: [0.8, 0, 0.8],
              scaleX: [1.15, 0.75, 1.15],
            }}
            transition={{
              duration: 0.85,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <span className="w-6 h-3 rounded-full bg-emerald-200/70 dark:bg-emerald-700/40 blur-[1px]" />
            <span className="w-6 h-3 rounded-full bg-emerald-200/70 dark:bg-emerald-700/40 blur-[1px]" />
          </motion.div>
        )}

        {/* CHUBBY REALISTIC GUAVA */}
        <motion.div
          className="absolute flex flex-col items-center justify-center"
          animate={guavaMotion}
          transition={guavaTransition}
          style={{ pointerEvents: guavaVisible ? "auto" : "none" }}
        >
          {/* Guava Ground Shadow */}
          <motion.div
            className="absolute -bottom-1 w-36 h-5 rounded-full bg-emerald-950/22 dark:bg-black/45 blur-sm"
            animate={
              phase === "guava_solo"
                ? { scaleX: [1.12, 0.68, 1.12], opacity: [0.6, 0.22, 0.6] }
                : { scaleX: 1, opacity: 0.45 }
            }
            transition={{
              duration: 0.85,
              repeat: phase === "guava_solo" ? Infinity : 0,
              ease: "easeInOut",
            }}
          />

          <motion.button
            type="button"
            aria-label="Animated chubby guava"
            onClick={() => setPokeBurst((c) => c + 1)}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.92 }}
            animate={
              guavaEmotion === "sad_cry"
                ? { x: [-1.5, 1.5, -1.5, 1.5, 0] }
                : { x: 0 }
            }
            transition={
              guavaEmotion === "sad_cry"
                ? { duration: 0.35, repeat: Infinity }
                : { duration: 0.2 }
            }
            className="relative z-10 cursor-pointer focus:outline-none select-none"
          >
            <svg
              viewBox="0 0 260 260"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-56 h-56 sm:w-64 sm:h-64 drop-shadow-[0_14px_24px_rgba(21,128,61,0.24)]"
            >
              <defs>
                {/* 3D Botanical Guava Skin Shading */}
                <radialGradient id="realGuavaSkin" cx="34%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#f7fee7" />
                  <stop offset="16%" stopColor="#bef264" />
                  <stop offset="48%" stopColor="#4ade80" />
                  <stop offset="78%" stopColor="#16a34a" />
                  <stop offset="100%" stopColor="#14532d" />
                </radialGradient>
                {/* Warm Sunlight Ripeness Tint */}
                <radialGradient id="realGuavaWarmth" cx="62%" cy="72%" r="48%">
                  <stop offset="0%" stopColor="#fde047" stopOpacity="0.45" />
                  <stop offset="65%" stopColor="#a3e635" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
                </radialGradient>
                {/* Bottom-Right Ambient Rim Shadow */}
                <radialGradient id="realGuavaRim" cx="38%" cy="38%" r="65%">
                  <stop offset="68%" stopColor="#052e16" stopOpacity="0" />
                  <stop offset="100%" stopColor="#052e16" stopOpacity="0.28" />
                </radialGradient>
                <linearGradient id="realLeafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#86efac" />
                  <stop offset="50%" stopColor="#22c55e" />
                  <stop offset="100%" stopColor="#14532d" />
                </linearGradient>
                <linearGradient id="realStemGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#78350f" />
                  <stop offset="50%" stopColor="#92400e" />
                  <stop offset="100%" stopColor="#451a03" />
                </linearGradient>
              </defs>

              {/* CONNECTED FEET */}
              <motion.g
                animate={
                  guavaEmotion === "happy_jump"
                    ? { y: [0, -7, 0], rotate: [0, -5, 0] }
                    : guavaEmotion === "happy_push"
                    ? { rotate: [-10, 10, -10] }
                    : { rotate: [0, 6, -6, 0] }
                }
                transition={{ duration: 0.48, repeat: Infinity, ease: "easeInOut" }}
                style={{ originX: "106px", originY: "204px" }}
              >
                <path
                  d="M108 202 L102 228 C100 236, 84 236, 84 227 C84 220, 93 219, 98 220"
                  stroke="#15803d"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="#15803d"
                />
                <ellipse cx="92" cy="229" rx="12" ry="6.5" fill="#14532d" />
              </motion.g>

              <motion.g
                animate={
                  guavaEmotion === "happy_jump"
                    ? { y: [0, -7, 0], rotate: [0, 5, 0] }
                    : guavaEmotion === "happy_push"
                    ? { rotate: [10, -10, 10] }
                    : { rotate: [0, -6, 6, 0] }
                }
                transition={{ duration: 0.48, repeat: Infinity, ease: "easeInOut" }}
                style={{ originX: "154px", originY: "204px" }}
              >
                <path
                  d="M152 202 L158 228 C160 236, 176 236, 176 227 C176 220, 167 219, 162 220"
                  stroke="#15803d"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="#15803d"
                />
                <ellipse cx="168" cy="229" rx="12" ry="6.5" fill="#14532d" />
              </motion.g>

              {/* CONNECTED LEFT ARM */}
              <motion.g
                style={{ originX: "56px", originY: "142px" }}
                animate={
                  guavaEmotion === "happy_jump"
                    ? { rotate: [-24, 18, -24] }
                    : guavaEmotion === "happy_push"
                    ? { rotate: [-5, 8, -5] }
                    : { rotate: [16, 30, 16] }
                }
                transition={{ duration: 0.56, repeat: Infinity, ease: "easeInOut" }}
              >
                {guavaEmotion === "happy_push" ? (
                  <>
                    <path
                      d="M56 142 C42 156, 30 154, 24 142"
                      stroke="#16a34a"
                      strokeWidth="12"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <circle cx="24" cy="140" r="8" fill="#4ade80" />
                  </>
                ) : (
                  <>
                    <path
                      d="M56 142 C36 132, 22 114, 26 98"
                      stroke="#16a34a"
                      strokeWidth="12"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <circle cx="26" cy="96" r="8.5" fill="#4ade80" />
                  </>
                )}
              </motion.g>

              {/* CONNECTED RIGHT ARM */}
              <motion.g
                style={{ originX: "204px", originY: "142px" }}
                animate={
                  guavaEmotion === "happy_jump"
                    ? { rotate: [24, -18, 24] }
                    : guavaEmotion === "happy_push"
                    ? { x: [0, 6, 0], rotate: [-4, 5, -4] }
                    : { rotate: [-16, -30, -16] }
                }
                transition={{ duration: 0.56, repeat: Infinity, ease: "easeInOut" }}
              >
                {guavaEmotion === "happy_push" ? (
                  <>
                    <path
                      d="M204 142 C222 138, 236 134, 244 130"
                      stroke="#16a34a"
                      strokeWidth="12"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <circle cx="246" cy="130" r="8.5" fill="#4ade80" />
                  </>
                ) : (
                  <>
                    <path
                      d="M204 142 C224 132, 238 114, 234 98"
                      stroke="#16a34a"
                      strokeWidth="12"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <circle cx="234" cy="96" r="8.5" fill="#4ade80" />
                  </>
                )}
              </motion.g>

              {/* Right Leaf with Lateral Veins */}
              <motion.g
                style={{ originX: "133px", originY: "52px" }}
                animate={
                  guavaEmotion === "sad_cry"
                    ? { rotate: 24 }
                    : { rotate: [-5, 12, -5] }
                }
                transition={{ duration: 0.85, repeat: Infinity, ease: "easeInOut" }}
              >
                <path
                  d="M133 52 C156 23, 198 27, 204 54 C183 72, 151 67, 133 52 Z"
                  fill="url(#realLeafGrad)"
                />
                <path
                  d="M137 52 C159 46, 180 48, 196 53 M156 47 L166 37 M171 48 L180 40 M158 49 L167 59"
                  stroke="#dcfce7"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  opacity="0.7"
                />
              </motion.g>

              {/* Left Leaf with Lateral Veins */}
              <motion.g
                style={{ originX: "127px", originY: "52px" }}
                animate={
                  guavaEmotion === "sad_cry"
                    ? { rotate: -24 }
                    : { rotate: [5, -12, 5] }
                }
                transition={{ duration: 0.85, repeat: Infinity, ease: "easeInOut" }}
              >
                <path
                  d="M127 52 C104 21, 62 25, 56 52 C77 71, 109 66, 127 52 Z"
                  fill="url(#realLeafGrad)"
                />
                <path
                  d="M123 52 C101 45, 80 47, 64 51 M102 47 L93 36 M88 48 L79 39 M100 49 L91 59"
                  stroke="#dcfce7"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  opacity="0.7"
                />
              </motion.g>

              {/* Woody Stem + Base Collar */}
              <path
                d="M125 62 C124 46, 128 32, 135 25 C139 22, 144 26, 140 31 C135 38, 134 49, 135 62 Z"
                fill="url(#realStemGrad)"
              />
              <ellipse cx="130" cy="58" rx="9" ry="3.2" fill="#365314" opacity="0.55" />

              {/* Big Chubby Plump Guava Body */}
              <path
                d="M130 56 C176 56, 218 88, 220 138 C222 186, 186 218, 130 220 C74 218, 38 186, 40 138 C42 88, 84 56, 130 56 Z"
                fill="url(#realGuavaSkin)"
              />
              <path
                d="M130 56 C176 56, 218 88, 220 138 C222 186, 186 218, 130 220 C74 218, 38 186, 40 138 C42 88, 84 56, 130 56 Z"
                fill="url(#realGuavaWarmth)"
              />
              <path
                d="M130 56 C176 56, 218 88, 220 138 C222 186, 186 218, 130 220 C74 218, 38 186, 40 138 C42 88, 84 56, 130 56 Z"
                fill="url(#realGuavaRim)"
              />

              {/* Realistic Specular & Secondary Highlights */}
              <ellipse
                cx="85"
                cy="102"
                rx="17"
                ry="32"
                transform="rotate(-22 85 102)"
                fill="#ffffff"
                opacity="0.32"
              />
              <ellipse
                cx="78"
                cy="86"
                rx="7"
                ry="12"
                transform="rotate(-22 78 86)"
                fill="#ffffff"
                opacity="0.38"
              />
              <circle cx="69" cy="145" r="5" fill="#ffffff" opacity="0.22" />

              {/* Natural Guava Lenticel Pores & Dimples */}
              <circle cx="176" cy="110" r="2" fill="#14532d" opacity="0.24" />
              <circle cx="188" cy="148" r="1.8" fill="#14532d" opacity="0.2" />
              <circle cx="94" cy="186" r="2" fill="#14532d" opacity="0.2" />
              <circle cx="162" cy="192" r="1.7" fill="#14532d" opacity="0.22" />
              <circle cx="195" cy="128" r="1.5" fill="#14532d" opacity="0.18" />
              <circle cx="66" cy="170" r="1.6" fill="#14532d" opacity="0.18" />
              <circle cx="132" cy="198" r="1.4" fill="#14532d" opacity="0.18" />

              {/* EMOTIONS FOR GUAVA */}
              {guavaEmotion === "sad_cry" ? (
                <g>
                  {/* Realistic Crying Facial Flush under eyes & cheeks */}
                  <ellipse cx="96" cy="142" rx="14" ry="8" fill="#fb7185" opacity="0.45" />
                  <ellipse cx="164" cy="142" rx="14" ry="8" fill="#fb7185" opacity="0.45" />
                  <ellipse cx="130" cy="137" rx="8" ry="4" fill="#fda4af" opacity="0.35" />

                  {/* Furrowed Sad Eyebrows */}
                  <path
                    d="M88 115 Q102 108 114 117"
                    stroke="#052e16"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M172 115 Q158 108 146 117"
                    stroke="#052e16"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                    fill="none"
                  />

                  {/* Swollen Watery Eyes */}
                  <ellipse cx="104" cy="129" rx="8" ry="7.2" fill="#052e16" />
                  <ellipse cx="156" cy="129" rx="8" ry="7.2" fill="#052e16" />
                  {/* Double glossy highlights in eyes */}
                  <circle cx="101" cy="126" r="2.8" fill="#ffffff" />
                  <circle cx="107" cy="131" r="1.4" fill="#e0f2fe" />
                  <circle cx="153" cy="126" r="2.8" fill="#ffffff" />
                  <circle cx="159" cy="131" r="1.4" fill="#e0f2fe" />

                  {/* Glistening Welled-Up Lower Eyelid Tear Pool */}
                  <motion.ellipse
                    cx="104"
                    cy="135.5"
                    rx="7.8"
                    ry="3.2"
                    fill="#7dd3fc"
                    animate={{ scaleX: [0.95, 1.08, 0.95] }}
                    transition={{ duration: 0.6, repeat: Infinity }}
                  />
                  <motion.ellipse
                    cx="156"
                    cy="135.5"
                    rx="7.8"
                    ry="3.2"
                    fill="#7dd3fc"
                    animate={{ scaleX: [0.95, 1.08, 0.95] }}
                    transition={{ duration: 0.6, repeat: Infinity }}
                  />

                  <CryingTears leftX={98} rightX={162} startY={137} />

                  {/* Trembling Open Sobbing Mouth */}
                  <motion.g
                    animate={{ y: [0, 1.2, -0.5, 1, 0], scaleY: [1, 1.12, 0.94, 1.08, 1] }}
                    transition={{ duration: 0.35, repeat: Infinity }}
                    style={{ originX: "130px", originY: "154px" }}
                  >
                    <path
                      d="M113 159 Q130 140 147 159 Q130 155 113 159 Z"
                      fill="#052e16"
                    />
                    <path
                      d="M122 156 Q130 150 138 156"
                      stroke="#fda4af"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </motion.g>

                  {/* Quiver / Sob lines & sweat droplet */}
                  <path
                    d="M64 96 C60 103, 60 109, 65 110 C70 109, 70 103, 64 96 Z"
                    fill="#7dd3fc"
                    opacity="0.9"
                  />
                  <path
                    d="M52 124 Q48 130 52 136 M208 124 Q212 130 208 136"
                    stroke="#052e16"
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.35"
                  />
                </g>
              ) : guavaEmotion === "happy_push" ? (
                <g>
                  <path
                    d="M94 128 Q104 115 114 128"
                    stroke="#052e16"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M146 128 Q156 115 166 128"
                    stroke="#052e16"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <ellipse cx="86" cy="140" rx="9.5" ry="5.2" fill="#fb7185" opacity="0.6" />
                  <ellipse cx="174" cy="140" rx="9.5" ry="5.2" fill="#fb7185" opacity="0.6" />
                  <path d="M113 141 Q130 162 147 141 Z" fill="#14532d" />
                  <path
                    d="M121 151 Q130 158 139 151"
                    stroke="#fda4af"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>
              ) : (
                <g>
                  {stageHovered && (
                    <>
                      <path d="M90 105 Q104 95 118 105" stroke="#052e16" strokeWidth="3.6" strokeLinecap="round" fill="none" />
                      <path d="M142 105 Q156 95 170 105" stroke="#052e16" strokeWidth="3.6" strokeLinecap="round" fill="none" />
                    </>
                  )}
                  {[104, 156].map((ex, idx) => (
                    <motion.g
                      key={ex}
                      style={{ originX: `${ex}px`, originY: "126px" }}
                      animate={{ scaleY: [1, 1, 1, 0.08, 1] }}
                      transition={{
                        duration: 3.6,
                        delay: idx * 0.02,
                        times: [0, 0.88, 0.92, 0.96, 1],
                        repeat: Infinity,
                      }}
                    >
                      <ellipse
                        cx={ex}
                        cy={126}
                        rx={stageHovered ? 12.5 : 10.5}
                        ry={stageHovered ? 13 : 11}
                        fill="#ffffff"
                        stroke="#052e16"
                        strokeWidth="2.2"
                      />
                      <motion.g style={{ x: gazeX, y: gazeY }}>
                        <circle cx={ex} cy={126} r="6.2" fill="#14532d" />
                        <circle cx={ex} cy={126} r="3.6" fill="#052e16" />
                        <circle cx={ex - 2} cy={123.5} r="2.1" fill="#ffffff" />
                        <circle cx={ex + 1.8} cy={128} r="1" fill="#dcfce7" />
                      </motion.g>
                    </motion.g>
                  ))}
                  <ellipse cx="86" cy="142" rx="9.5" ry="5.2" fill="#fb7185" opacity={stageHovered ? 0.68 : 0.5} />
                  <ellipse cx="174" cy="142" rx="9.5" ry="5.2" fill="#fb7185" opacity={stageHovered ? 0.68 : 0.5} />
                  <path d="M113 143 Q130 164 147 143 Z" fill="#14532d" />
                  <path
                    d="M121 153 Q130 160 139 153"
                    stroke="#fda4af"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>
              )}

              {/* Bottom Realistic Sepal Calyx Crown */}
              <path
                d="M119 217 L125 226 L130 219 L135 226 L141 217"
                stroke="#365314"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="#4d7c0f"
              />

              {/* Click Sparkle Burst */}
              {pokeBurst > 0 && (
                <motion.circle
                  key={`g-burst-${pokeBurst}`}
                  cx="130"
                  cy="135"
                  r="64"
                  stroke="#4ade80"
                  strokeWidth="3"
                  fill="none"
                  initial={{ scale: 0.6, opacity: 0.9 }}
                  animate={{ scale: 1.5, opacity: 0 }}
                  transition={{ duration: 0.65, ease: "easeOut" }}
                />
              )}
            </svg>
          </motion.button>
        </motion.div>

        {/* REALISTIC BANANA BUDDY */}
        <motion.div
          className="absolute flex flex-col items-center justify-center"
          animate={bananaMotion}
          transition={bananaTransition}
          style={{ pointerEvents: bananaVisible ? "auto" : "none" }}
        >
          {/* Banana Ground Shadow */}
          <motion.div
            className="absolute -bottom-1 w-24 h-4 rounded-full bg-amber-950/22 dark:bg-black/45 blur-sm"
            animate={
              phase === "banana_solo"
                ? { scaleX: [1.1, 0.68, 1.1], opacity: [0.55, 0.22, 0.55] }
                : { scaleX: 1, opacity: 0.42 }
            }
            transition={{
              duration: 0.85,
              repeat: phase === "banana_solo" ? Infinity : 0,
              ease: "easeInOut",
            }}
          />

          <motion.button
            type="button"
            aria-label="Animated banana"
            onClick={() => setPokeBurst((c) => c + 1)}
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.92 }}
            animate={
              bananaEmotion === "sad_cry"
                ? { x: [-1.5, 1.5, -1.5, 1.5, 0] }
                : { x: 0 }
            }
            transition={
              bananaEmotion === "sad_cry"
                ? { duration: 0.35, repeat: Infinity }
                : { duration: 0.2 }
            }
            className="relative z-10 cursor-pointer focus:outline-none select-none"
          >
            <svg
              viewBox="0 0 180 220"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-40 h-48 sm:w-44 sm:h-52 drop-shadow-[0_14px_22px_rgba(202,138,4,0.26)]"
            >
              <defs>
                {/* 3D Banana Peel Facet Shading */}
                <linearGradient id="realBananaGrad" x1="15%" y1="10%" x2="90%" y2="90%">
                  <stop offset="0%" stopColor="#fef9c3" />
                  <stop offset="28%" stopColor="#fde047" />
                  <stop offset="68%" stopColor="#facc15" />
                  <stop offset="92%" stopColor="#eab308" />
                  <stop offset="100%" stopColor="#a16207" />
                </linearGradient>
                <linearGradient id="realBananaUnderside" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#a16207" stopOpacity="0.28" />
                  <stop offset="40%" stopColor="#a16207" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="realBananaStemGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#92400e" />
                  <stop offset="100%" stopColor="#451a03" />
                </linearGradient>
              </defs>

              {/* CONNECTED FEET */}
              <motion.g
                animate={
                  bananaEmotion === "happy_jump"
                    ? { y: [0, -7, 0], rotate: [0, -5, 0] }
                    : bananaEmotion === "happy_push"
                    ? { rotate: [-11, 11, -11] }
                    : { rotate: [0, 6, -6, 0] }
                }
                transition={{ duration: 0.48, repeat: Infinity, ease: "easeInOut" }}
                style={{ originX: "68px", originY: "174px" }}
              >
                <path
                  d="M70 172 L64 198 C62 204, 48 204, 48 197 C48 191, 56 190, 60 191"
                  stroke="#ca8a04"
                  strokeWidth="9.5"
                  strokeLinecap="round"
                  fill="#ca8a04"
                />
                <ellipse cx="55" cy="199" rx="10" ry="5" fill="#854d0e" />
              </motion.g>

              <motion.g
                animate={
                  bananaEmotion === "happy_jump"
                    ? { y: [0, -7, 0], rotate: [0, 5, 0] }
                    : bananaEmotion === "happy_push"
                    ? { rotate: [11, -11, 11] }
                    : { rotate: [0, -6, 6, 0] }
                }
                transition={{ duration: 0.48, repeat: Infinity, ease: "easeInOut" }}
                style={{ originX: "98px", originY: "162px" }}
              >
                <path
                  d="M96 160 L96 196 C96 204, 110 204, 110 197 C110 191, 102 190, 99 191"
                  stroke="#ca8a04"
                  strokeWidth="9.5"
                  strokeLinecap="round"
                  fill="#ca8a04"
                />
                <ellipse cx="104" cy="199" rx="10" ry="5" fill="#854d0e" />
              </motion.g>

              {/* CONNECTED LEFT ARM */}
              <motion.g
                style={{ originX: "90px", originY: "114px" }}
                animate={
                  bananaEmotion === "happy_jump"
                    ? { rotate: [-24, 18, -24] }
                    : bananaEmotion === "happy_push"
                    ? { x: [0, -6, 0], rotate: [4, -5, 4] }
                    : { rotate: [16, 30, 16] }
                }
                transition={{ duration: 0.56, repeat: Infinity, ease: "easeInOut" }}
              >
                {bananaEmotion === "happy_push" ? (
                  <>
                    <path
                      d="M90 114 C64 112, 46 110, 34 108"
                      stroke="#eab308"
                      strokeWidth="9"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <circle cx="32" cy="108" r="6.5" fill="#fde047" />
                  </>
                ) : (
                  <>
                    <path
                      d="M90 114 C68 106, 54 90, 56 76"
                      stroke="#eab308"
                      strokeWidth="9"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <circle cx="56" cy="74" r="6.5" fill="#fde047" />
                  </>
                )}
              </motion.g>

              {/* CONNECTED RIGHT ARM */}
              <motion.g
                style={{ originX: "118px", originY: "116px" }}
                animate={
                  bananaEmotion === "happy_jump"
                    ? { rotate: [24, -18, 24] }
                    : bananaEmotion === "happy_push"
                    ? { rotate: [5, -8, 5] }
                    : { rotate: [-16, -30, -16] }
                }
                transition={{ duration: 0.56, repeat: Infinity, ease: "easeInOut" }}
              >
                {bananaEmotion === "happy_push" ? (
                  <>
                    <path
                      d="M118 116 C132 126, 142 124, 146 114"
                      stroke="#eab308"
                      strokeWidth="9"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <circle cx="147" cy="112" r="6" fill="#fde047" />
                  </>
                ) : (
                  <>
                    <path
                      d="M118 116 C138 108, 150 92, 146 78"
                      stroke="#eab308"
                      strokeWidth="9"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <circle cx="146" cy="76" r="6.5" fill="#fde047" />
                  </>
                )}
              </motion.g>

              {/* Woody Banana Stem + Collar */}
              <path
                d="M100 32 C104 20, 113 15, 119 19 C121 23, 114 31, 110 38 Z"
                fill="url(#realBananaStemGrad)"
              />
              <path
                d="M95 36 Q102 33 108 38"
                stroke="#65a30d"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.65"
              />

              {/* Curved Banana Body with 3D Ridge */}
              <path
                d="M106 34 C132 58, 138 110, 114 154 C96 184, 58 194, 34 180 C26 175, 29 164, 38 160 C62 150, 82 126, 86 92 C89 66, 88 46, 94 35 C98 31, 102 31, 106 34 Z"
                fill="url(#realBananaGrad)"
              />
              <path
                d="M106 34 C132 58, 138 110, 114 154 C96 184, 58 194, 34 180 C26 175, 29 164, 38 160 C62 150, 82 126, 86 92 C89 66, 88 46, 94 35 C98 31, 102 31, 106 34 Z"
                fill="url(#realBananaUnderside)"
              />

              {/* Glossy Peel Ridge Highlight + Secondary Ridge */}
              <path
                d="M105 42 C121 70, 119 116, 97 150 C83 168, 61 176, 43 174"
                stroke="#fef9c3"
                strokeWidth="4.2"
                strokeLinecap="round"
                opacity="0.72"
                fill="none"
              />
              <path
                d="M94 46 C100 76, 96 112, 78 142 C66 158, 49 166, 36 166"
                stroke="#ca8a04"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.25"
                fill="none"
              />

              {/* Tiny Natural Sugar Specks */}
              <circle cx="118" cy="126" r="1.6" fill="#78350f" opacity="0.28" />
              <circle cx="88" cy="164" r="1.4" fill="#78350f" opacity="0.25" />
              <circle cx="122" cy="88" r="1.3" fill="#78350f" opacity="0.22" />

              {/* Bottom Tip */}
              <circle cx="32" cy="176" r="5" fill="#78350f" />

              {/* EMOTIONS FOR BANANA */}
              {bananaEmotion === "sad_cry" ? (
                <g>
                  {/* Realistic Crying Facial Flush */}
                  <ellipse cx="86" cy="112" rx="10" ry="5.5" fill="#fb7185" opacity="0.45" />
                  <ellipse cx="120" cy="112" rx="10" ry="5.5" fill="#fb7185" opacity="0.45" />

                  {/* Furrowed Sad Brows */}
                  <path
                    d="M82 90 Q91 85 98 92"
                    stroke="#422006"
                    strokeWidth="3"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M124 90 Q115 85 108 92"
                    stroke="#422006"
                    strokeWidth="3"
                    strokeLinecap="round"
                    fill="none"
                  />

                  {/* Swollen Watery Eyes */}
                  <ellipse cx="92" cy="102" rx="6" ry="5.5" fill="#422006" />
                  <ellipse cx="114" cy="102" rx="6" ry="5.5" fill="#422006" />
                  <circle cx="89.5" cy="99.8" r="2.2" fill="#ffffff" />
                  <circle cx="94" cy="103.5" r="1.1" fill="#e0f2fe" />
                  <circle cx="111.5" cy="99.8" r="2.2" fill="#ffffff" />
                  <circle cx="116" cy="103.5" r="1.1" fill="#e0f2fe" />

                  {/* Tear Pool on Lower Eyelids */}
                  <motion.ellipse
                    cx="92"
                    cy="107.5"
                    rx="5.8"
                    ry="2.4"
                    fill="#7dd3fc"
                    animate={{ scaleX: [0.95, 1.08, 0.95] }}
                    transition={{ duration: 0.6, repeat: Infinity }}
                  />
                  <motion.ellipse
                    cx="114"
                    cy="107.5"
                    rx="5.8"
                    ry="2.4"
                    fill="#7dd3fc"
                    animate={{ scaleX: [0.95, 1.08, 0.95] }}
                    transition={{ duration: 0.6, repeat: Infinity }}
                  />

                  <CryingTears leftX={88} rightX={118} startY={108} />

                  {/* Trembling Open Sobbing Mouth */}
                  <motion.g
                    animate={{ y: [0, 1.1, -0.4, 0.9, 0], scaleY: [1, 1.12, 0.94, 1.08, 1] }}
                    transition={{ duration: 0.35, repeat: Infinity }}
                    style={{ originX: "103px", originY: "122px" }}
                  >
                    <path
                      d="M93 125 Q103 111 113 125 Q103 122 93 125 Z"
                      fill="#422006"
                    />
                    <path
                      d="M98 123 Q103 118 108 123"
                      stroke="#fda4af"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </motion.g>

                  {/* Sweat / Shock Droplet */}
                  <path
                    d="M72 74 C69 79, 69 83, 73 84 C77 83, 77 79, 72 74 Z"
                    fill="#7dd3fc"
                    opacity="0.9"
                  />
                </g>
              ) : bananaEmotion === "happy_push" ? (
                <g>
                  <path
                    d="M86 102 Q92 92 98 102"
                    stroke="#422006"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M108 102 Q114 92 120 102"
                    stroke="#422006"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <ellipse cx="83" cy="110" rx="6.2" ry="3.6" fill="#fb7185" opacity="0.6" />
                  <ellipse cx="122" cy="110" rx="6.2" ry="3.6" fill="#fb7185" opacity="0.6" />
                  <path d="M94 112 Q103 126 113 112 Z" fill="#422006" />
                  <path
                    d="M98 118 Q103 123 108 118"
                    stroke="#fda4af"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>
              ) : (
                <g>
                  {stageHovered && (
                    <>
                      <path d="M84 85 Q92 78 100 85" stroke="#422006" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                      <path d="M106 85 Q114 78 122 85" stroke="#422006" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                    </>
                  )}
                  {[92, 114].map((ex, idx) => (
                    <motion.g
                      key={ex}
                      style={{ originX: `${ex}px`, originY: "99px" }}
                      animate={{ scaleY: [1, 1, 1, 0.08, 1] }}
                      transition={{
                        duration: 3.4,
                        delay: idx * 0.02,
                        times: [0, 0.87, 0.92, 0.96, 1],
                        repeat: Infinity,
                      }}
                    >
                      <ellipse
                        cx={ex}
                        cy={99}
                        rx={stageHovered ? 7.8 : 6.8}
                        ry={stageHovered ? 8.4 : 7.4}
                        fill="#ffffff"
                        stroke="#422006"
                        strokeWidth="1.9"
                      />
                      <motion.g style={{ x: bGazeX, y: bGazeY }}>
                        <circle cx={ex} cy={99} r="4.2" fill="#713f12" />
                        <circle cx={ex} cy={99} r="2.5" fill="#090d16" />
                        <circle cx={ex - 1.5} cy={97.2} r="1.4" fill="#ffffff" />
                      </motion.g>
                    </motion.g>
                  ))}
                  <ellipse cx="83" cy="110" rx="6" ry="3.5" fill="#fb7185" opacity={stageHovered ? 0.65 : 0.5} />
                  <ellipse cx="122" cy="110" rx="6" ry="3.5" fill="#fb7185" opacity={stageHovered ? 0.65 : 0.5} />
                  <path d="M94 113 Q103 127 113 113 Z" fill="#422006" />
                  <path
                    d="M98 119 Q103 124 108 119"
                    stroke="#fda4af"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>
              )}

              {pokeBurst > 0 && (
                <motion.circle
                  key={`b-burst-${pokeBurst}`}
                  cx="96"
                  cy="112"
                  r="48"
                  stroke="#facc15"
                  strokeWidth="3"
                  fill="none"
                  initial={{ scale: 0.6, opacity: 0.9 }}
                  animate={{ scale: 1.5, opacity: 0 }}
                  transition={{ duration: 0.65, ease: "easeOut" }}
                />
              )}
            </svg>
          </motion.button>
        </motion.div>
      </motion.div>

      {/* Active Scan Beam when analyzing */}
      {isScanning && (
        <motion.div
          className="pointer-events-none absolute left-8 right-8 h-1 rounded-full bg-primary shadow-[0_0_18px_4px_rgba(34,197,94,0.8)] opacity-90 z-20"
          animate={{ y: [-140, 140, -140] }}
          transition={{
            duration: 1.15,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      )}
    </div>
  );
}

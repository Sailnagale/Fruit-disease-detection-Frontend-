"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  AnimatePresence,
} from "framer-motion";

interface InteractiveFruitCompanionProps {
  variant: "guava" | "banana";
  size?: "sm" | "md" | "lg";
  label?: string;
  hoverMessage?: string;
}

export function InteractiveFruitCompanion({
  variant,
  size = "md",
  label,
  hoverMessage,
}: InteractiveFruitCompanionProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [spinCount, setSpinCount] = useState(0);
  const [localSpot, setLocalSpot] = useState({ x: 50, y: 50 });

  // High-frequency motion values for zero-rerender 60fps cursor tracking
  const rawGazeX = useMotionValue(0);
  const rawGazeY = useMotionValue(0);
  const rawLeanX = useMotionValue(0);
  const rawLeanY = useMotionValue(0);

  const gazeX = useSpring(rawGazeX, { stiffness: 320, damping: 24 });
  const gazeY = useSpring(rawGazeY, { stiffness: 320, damping: 24 });
  const leanX = useSpring(rawLeanX, { stiffness: 200, damping: 20 });
  const leanY = useSpring(rawLeanY, { stiffness: 200, damping: 20 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;
      const dist = Math.hypot(dx, dy) || 1;

      // Smoothly clamp eye pupil travel within sclera bounds
      const maxEye = variant === "guava" ? 5.2 : 3.6;
      const factor = Math.min(1, dist / 240);
      rawGazeX.set((dx / dist) * maxEye * factor);
      rawGazeY.set((dy / dist) * maxEye * factor);

      // Subtle magnetic body lean toward cursor
      const maxLean = 4.5;
      rawLeanX.set((dx / dist) * maxLean * factor);
      rawLeanY.set((dy / dist) * (maxLean * 0.6) * factor);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [variant, rawGazeX, rawGazeY, rawLeanX, rawLeanY]);

  const handleLocalMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
    const py = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
    setLocalSpot({ x: px, y: py });
  };

  const isGuava = variant === "guava";
  const boxSizeClass =
    size === "sm"
      ? "w-24 h-24 sm:w-28 sm:h-28"
      : size === "lg"
      ? "w-32 h-32 sm:w-36 sm:h-36"
      : "w-28 h-28 sm:w-32 sm:h-32";

  const bubbleText =
    hoverMessage ||
    (isGuava ? "Guava Scanner Ready!" : "Peeling great today!");

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseMove={handleLocalMove}
      onClick={() => setSpinCount((c) => c + 1)}
      role="button"
      tabIndex={0}
      aria-label={
        label ||
        (isGuava
          ? "Interactive Guava mascot — hover or click"
          : "Interactive Banana mascot — hover or click")
      }
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setSpinCount((c) => c + 1);
        }
      }}
      className={`relative ${boxSizeClass} rounded-2xl border flex items-center justify-center cursor-pointer select-none overflow-visible transition-colors duration-300 ${
        isGuava
          ? hovered
            ? "bg-emerald-500/15 border-emerald-500/50 shadow-lg shadow-emerald-500/20"
            : "bg-gradient-to-br from-emerald-500/10 to-lime-400/10 border-emerald-500/25 shadow-sm"
          : hovered
          ? "bg-yellow-400/20 border-amber-500/55 shadow-lg shadow-amber-500/20"
          : "bg-gradient-to-br from-yellow-400/15 to-amber-400/10 border-amber-400/35 shadow-sm"
      }`}
    >
      {/* Dynamic Cursor Spotlight inside container */}
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
        style={{
          opacity: hovered ? 1 : 0,
          background: isGuava
            ? `radial-gradient(105px circle at ${localSpot.x}% ${localSpot.y}%, rgba(74, 222, 128, 0.35), transparent 80%)`
            : `radial-gradient(105px circle at ${localSpot.x}% ${localSpot.y}%, rgba(250, 204, 21, 0.38), transparent 80%)`,
        }}
      />

      {/* Hover Orbital Scanner / Sparkle Ring */}
      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0, scale: 0.75 }}
            animate={{ opacity: 1, scale: 1, rotate: 360 }}
            exit={{ opacity: 0, scale: 0.75 }}
            transition={{
              rotate: { duration: 7, repeat: Infinity, ease: "linear" },
              opacity: { duration: 0.2 },
              scale: { type: "spring", stiffness: 320, damping: 20 },
            }}
            className={`pointer-events-none absolute -inset-1.5 rounded-[20px] border-2 border-dashed ${
              isGuava ? "border-emerald-400/60" : "border-amber-400/70"
            }`}
          />
        )}
      </AnimatePresence>

      {/* Hover Micro-Tooltip Bubble */}
      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.85 }}
            animate={{ opacity: 1, y: -4, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.85 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            className={`pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-30 rounded-full px-2.5 py-0.5 text-[10px] font-bold whitespace-nowrap shadow-md border ${
              isGuava
                ? "bg-emerald-600 text-white border-emerald-400"
                : "bg-yellow-400 text-slate-950 border-amber-500"
            }`}
          >
            {bubbleText}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Orbiting Floating Particles on Hover */}
      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0"
          >
            {[
              { char: isGuava ? "✦" : "⚡", x: "-10%", y: "8%", delay: 0 },
              { char: isGuava ? "🍃" : "✦", x: "90%", y: "12%", delay: 0.2 },
              { char: "★", x: "86%", y: "84%", delay: 0.35 },
            ].map((p, idx) => (
              <motion.span
                key={idx}
                aria-hidden="true"
                className={`absolute text-xs font-bold ${
                  isGuava ? "text-emerald-500" : "text-amber-500"
                }`}
                style={{ left: p.x, top: p.y }}
                animate={{
                  y: [0, -8, 0],
                  scale: [0.8, 1.25, 0.8],
                  opacity: [0.5, 1, 0.5],
                }}
                transition={{
                  duration: 1.1,
                  delay: p.delay,
                  repeat: Infinity,
                }}
              >
                {p.char}
              </motion.span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Magnetic Lean + Click 360 Spin-Jump Wrapper */}
      <motion.div
        style={{ x: leanX, y: leanY }}
        className="relative z-10 w-full h-full flex items-center justify-center"
      >
        <motion.div
          key={spinCount}
          initial={spinCount > 0 ? { rotate: 0, scale: 1, y: 0 } : false}
          animate={
            spinCount > 0
              ? {
                  rotate: [0, -18, 360],
                  scale: [1, 1.18, 0.92, 1.04, 1],
                  y: [0, -18, 2, 0],
                }
              : hovered
              ? {
                  y: [0, -6, 0],
                  scale: [1, 1.07, 1.04],
                  rotate: isGuava ? [-3, 3, -3] : [-5, 5, -5],
                }
              : {
                  y: [0, -3, 0],
                  scale: 1,
                  rotate: [-1.5, 1.5, -1.5],
                }
          }
          transition={
            spinCount > 0
              ? { duration: 0.65, ease: "easeOut" }
              : hovered
              ? {
                  y: { duration: 0.65, repeat: Infinity, ease: "easeInOut" },
                  rotate: { duration: 0.8, repeat: Infinity, ease: "easeInOut" },
                  scale: { duration: 0.25 },
                }
              : {
                  y: { duration: 2.4, repeat: Infinity, ease: "easeInOut" },
                  rotate: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
                }
          }
          className="w-[94%] h-[94%] flex items-center justify-center"
        >
          {isGuava ? (
            <GuavaBuddySVG hovered={hovered} gazeX={gazeX} gazeY={gazeY} spinCount={spinCount} />
          ) : (
            <BananaBuddySVG hovered={hovered} gazeX={gazeX} gazeY={gazeY} spinCount={spinCount} />
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}

function GuavaBuddySVG({
  hovered,
  gazeX,
  gazeY,
  spinCount,
}: {
  hovered: boolean;
  gazeX: ReturnType<typeof useSpring>;
  gazeY: ReturnType<typeof useSpring>;
  spinCount: number;
}) {
  return (
    <svg viewBox="0 0 260 260" className="w-full h-full drop-shadow-[0_6px_10px_rgba(21,128,61,0.24)]">
      <defs>
        <radialGradient id="buddyGuavaSkin" cx="34%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#f7fee7" />
          <stop offset="16%" stopColor="#bef264" />
          <stop offset="48%" stopColor="#4ade80" />
          <stop offset="78%" stopColor="#16a34a" />
          <stop offset="100%" stopColor="#14532d" />
        </radialGradient>
        <linearGradient id="buddyLeafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#86efac" />
          <stop offset="50%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#14532d" />
        </linearGradient>
      </defs>

      {/* Feet */}
      <motion.g
        animate={hovered ? { y: [0, -6, 0] } : { y: 0 }}
        transition={{ duration: 0.42, repeat: Infinity }}
      >
        <path d="M108 202 L102 228 C100 236, 84 236, 84 227" stroke="#15803d" strokeWidth="12" strokeLinecap="round" fill="none" />
        <ellipse cx="92" cy="229" rx="12" ry="6.5" fill="#14532d" />
        <path d="M152 202 L158 228 C160 236, 176 236, 176 227" stroke="#15803d" strokeWidth="12" strokeLinecap="round" fill="none" />
        <ellipse cx="168" cy="229" rx="12" ry="6.5" fill="#14532d" />
      </motion.g>

      {/* Fluttering Leaves + Stem */}
      <motion.path
        animate={hovered ? { rotate: [-12, 18, -12] } : { rotate: [-4, 5, -4] }}
        transition={{ duration: hovered ? 0.5 : 2.2, repeat: Infinity, ease: "easeInOut" }}
        style={{ originX: "133px", originY: "52px" }}
        d="M133 52 C156 23, 198 27, 204 54 C183 72, 151 67, 133 52 Z"
        fill="url(#buddyLeafGrad)"
      />
      <motion.path
        animate={hovered ? { rotate: [12, -18, 12] } : { rotate: [4, -5, 4] }}
        transition={{ duration: hovered ? 0.5 : 2.2, repeat: Infinity, ease: "easeInOut" }}
        style={{ originX: "127px", originY: "52px" }}
        d="M127 52 C104 21, 62 25, 56 52 C77 71, 109 66, 127 52 Z"
        fill="url(#buddyLeafGrad)"
      />
      <path d="M125 62 C124 46, 128 32, 135 25 C139 22, 144 26, 140 31 C135 38, 134 49, 135 62 Z" fill="#78350f" />

      {/* Chubby Guava Body */}
      <path
        d="M130 56 C176 56, 218 88, 220 138 C222 186, 186 218, 130 220 C74 218, 38 186, 40 138 C42 88, 84 56, 130 56 Z"
        fill="url(#buddyGuavaSkin)"
      />
      <ellipse cx="85" cy="102" rx="17" ry="30" transform="rotate(-22 85 102)" fill="#ffffff" opacity="0.32" />
      <path d="M119 217 L125 226 L130 219 L135 226 L141 217" stroke="#365314" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="#4d7c0f" />

      {/* Happy Eyebrows on Hover */}
      {hovered && (
        <>
          <path d="M88 103 Q102 94 116 103" stroke="#052e16" strokeWidth="3.8" strokeLinecap="round" fill="none" />
          <path d="M144 103 Q158 94 172 103" stroke="#052e16" strokeWidth="3.8" strokeLinecap="round" fill="none" />
        </>
      )}

      {/* Mouse-Tracking Eyes + Natural Blink */}
      {[102, 158].map((ex, idx) => (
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
            rx={hovered ? 13 : 11.5}
            ry={hovered ? 13.5 : 12}
            fill="#ffffff"
            stroke="#052e16"
            strokeWidth="2.2"
          />
          <motion.g style={{ x: gazeX, y: gazeY }}>
            <circle cx={ex} cy={126} r="6.6" fill="#14532d" />
            <circle cx={ex} cy={126} r="3.8" fill="#052e16" />
            <circle cx={ex - 2.3} cy={123.5} r="2.2" fill="#ffffff" />
            <circle cx={ex + 2} cy={128} r="1.1" fill="#dcfce7" />
          </motion.g>
        </motion.g>
      ))}

      {/* Cheeks & Mouth */}
      <ellipse cx="83" cy="143" rx="9.5" ry="5.2" fill="#fb7185" opacity={hovered ? 0.68 : 0.42} />
      <ellipse cx="177" cy="143" rx="9.5" ry="5.2" fill="#fb7185" opacity={hovered ? 0.68 : 0.42} />
      {hovered ? (
        <g>
          <path d="M111 144 Q130 168 149 144 Z" fill="#14532d" />
          <path d="M120 155 Q130 162 140 155" stroke="#fda4af" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </g>
      ) : (
        <path d="M116 147 Q130 158 144 147" stroke="#052e16" strokeWidth="4" strokeLinecap="round" fill="none" />
      )}

      {/* Connected Arms (fixed shoulders x=52,208 y=142; wave excitedly on hover!) */}
      <motion.path
        d="M52 142 Q26 154, 30 172"
        animate={
          hovered
            ? {
                d: [
                  "M52 142 Q20 108, 28 74",
                  "M52 142 Q32 98, 46 66",
                  "M52 142 Q20 108, 28 74",
                ],
              }
            : {
                d: [
                  "M52 142 Q24 154, 30 172",
                  "M52 142 Q18 136, 26 152",
                  "M52 142 Q24 154, 30 172",
                ],
              }
        }
        transition={{
          duration: hovered ? 0.45 : 2.6,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        stroke="#16a34a"
        strokeWidth="12"
        strokeLinecap="round"
        fill="none"
      />
      <motion.circle
        r="9"
        fill="#4ade80"
        stroke="#15803d"
        strokeWidth="2"
        animate={
          hovered
            ? { cx: [28, 46, 28], cy: [74, 66, 74] }
            : { cx: [30, 26, 30], cy: [172, 152, 172] }
        }
        transition={{
          duration: hovered ? 0.45 : 2.6,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      <motion.path
        d="M208 142 Q234 154, 230 172"
        animate={
          hovered
            ? {
                d: [
                  "M208 142 Q240 108, 232 74",
                  "M208 142 Q228 98, 214 66",
                  "M208 142 Q240 108, 232 74",
                ],
              }
            : {
                d: [
                  "M208 142 Q236 154, 230 172",
                  "M208 142 Q242 136, 234 152",
                  "M208 142 Q236 154, 230 172",
                ],
              }
        }
        transition={{
          duration: hovered ? 0.45 : 2.6,
          delay: 0.12,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        stroke="#16a34a"
        strokeWidth="12"
        strokeLinecap="round"
        fill="none"
      />
      <motion.circle
        r="9"
        fill="#4ade80"
        stroke="#15803d"
        strokeWidth="2"
        animate={
          hovered
            ? { cx: [232, 214, 232], cy: [74, 66, 74] }
            : { cx: [230, 234, 230], cy: [172, 152, 172] }
        }
        transition={{
          duration: hovered ? 0.45 : 2.6,
          delay: 0.12,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Click shockwave */}
      {spinCount > 0 && (
        <motion.circle
          key={`g-ring-${spinCount}`}
          cx="130"
          cy="135"
          r="56"
          stroke="#4ade80"
          strokeWidth="4"
          fill="none"
          initial={{ scale: 0.65, opacity: 0.95 }}
          animate={{ scale: 1.6, opacity: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
        />
      )}
    </svg>
  );
}

function BananaBuddySVG({
  hovered,
  gazeX,
  gazeY,
  spinCount,
}: {
  hovered: boolean;
  gazeX: ReturnType<typeof useSpring>;
  gazeY: ReturnType<typeof useSpring>;
  spinCount: number;
}) {
  return (
    <svg viewBox="0 0 180 220" className="w-full h-full drop-shadow-[0_6px_10px_rgba(202,138,4,0.28)]">
      <defs>
        <linearGradient id="buddyBananaGrad" x1="15%" y1="10%" x2="90%" y2="90%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="28%" stopColor="#fde047" />
          <stop offset="68%" stopColor="#facc15" />
          <stop offset="92%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#a16207" />
        </linearGradient>
      </defs>

      {/* Feet */}
      <motion.g
        animate={hovered ? { y: [0, -6, 0] } : { y: 0 }}
        transition={{ duration: 0.42, repeat: Infinity }}
      >
        <path d="M70 172 L64 198 C62 204, 48 204, 48 197" stroke="#ca8a04" strokeWidth="9" strokeLinecap="round" fill="none" />
        <ellipse cx="55" cy="199" rx="9" ry="4.5" fill="#854d0e" />
        <path d="M96 160 L96 196 C96 204, 110 204, 110 197" stroke="#ca8a04" strokeWidth="9" strokeLinecap="round" fill="none" />
        <ellipse cx="104" cy="199" rx="9" ry="4.5" fill="#854d0e" />
      </motion.g>

      {/* Woody Stem */}
      <path d="M100 32 C104 20, 113 15, 119 19 C121 23, 114 31, 110 38 Z" fill="#78350f" />

      {/* Banana Body */}
      <path
        d="M106 34 C132 58, 138 110, 114 154 C96 184, 58 194, 34 180 C26 175, 29 164, 38 160 C62 150, 82 126, 86 92 C89 66, 88 46, 94 35 C98 31, 102 31, 106 34 Z"
        fill="url(#buddyBananaGrad)"
      />
      <path
        d="M105 42 C121 70, 119 116, 97 150 C83 168, 61 176, 43 174"
        stroke="#fef9c3"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.7"
        fill="none"
      />
      <circle cx="32" cy="176" r="4.8" fill="#78350f" />

      {/* Happy Eyebrows on Hover */}
      {hovered && (
        <>
          <path d="M82 84 Q90 77 98 84" stroke="#422006" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M106 84 Q114 77 122 84" stroke="#422006" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </>
      )}

      {/* Mouse-Tracking Eyes + Natural Blink */}
      {[90, 114].map((ex, idx) => (
        <motion.g
          key={ex}
          style={{ originX: `${ex}px`, originY: "98px" }}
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
            cy={98}
            rx={hovered ? 8.2 : 7.2}
            ry={hovered ? 8.8 : 7.8}
            fill="#ffffff"
            stroke="#422006"
            strokeWidth="1.9"
          />
          <motion.g style={{ x: gazeX, y: gazeY }}>
            <circle cx={ex} cy={98} r="4.4" fill="#713f12" />
            <circle cx={ex} cy={98} r="2.6" fill="#090d16" />
            <circle cx={ex - 1.6} cy={96.2} r="1.5" fill="#ffffff" />
            <circle cx={ex + 1.4} cy={99.6} r="0.8" fill="#fef9c3" />
          </motion.g>
        </motion.g>
      ))}

      {/* Cheeks & Mouth */}
      <ellipse cx="80" cy="109" rx="5.8" ry="3.4" fill="#fb7185" opacity={hovered ? 0.65 : 0.42} />
      <ellipse cx="123" cy="109" rx="5.8" ry="3.4" fill="#fb7185" opacity={hovered ? 0.65 : 0.42} />
      {hovered ? (
        <g>
          <path d="M91 112 Q102 128 113 112 Z" fill="#422006" />
          <path d="M97 119 Q102 124 107 119" stroke="#fda4af" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </g>
      ) : (
        <path d="M94 114 Q102 121 110 114" stroke="#422006" strokeWidth="2.8" strokeLinecap="round" fill="none" />
      )}

      {/* Connected Arms (fixed shoulders x=84,124 y=118) */}
      <motion.path
        d="M84 118 Q62 124, 58 140"
        animate={
          hovered
            ? {
                d: [
                  "M84 118 Q54 94, 56 68",
                  "M84 118 Q62 84, 68 60",
                  "M84 118 Q54 94, 56 68",
                ],
              }
            : {
                d: [
                  "M84 118 Q62 124, 58 140",
                  "M84 118 Q58 110, 56 126",
                  "M84 118 Q62 124, 58 140",
                ],
              }
        }
        transition={{
          duration: hovered ? 0.45 : 2.6,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        stroke="#eab308"
        strokeWidth="8.5"
        strokeLinecap="round"
        fill="none"
      />
      <motion.circle
        r="7"
        fill="#fde047"
        stroke="#ca8a04"
        strokeWidth="1.8"
        animate={
          hovered
            ? { cx: [56, 68, 56], cy: [68, 60, 68] }
            : { cx: [58, 56, 58], cy: [140, 126, 140] }
        }
        transition={{
          duration: hovered ? 0.45 : 2.6,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      <motion.path
        d="M124 118 Q146 124, 146 140"
        animate={
          hovered
            ? {
                d: [
                  "M124 118 Q150 94, 148 68",
                  "M124 118 Q142 84, 136 60",
                  "M124 118 Q150 94, 148 68",
                ],
              }
            : {
                d: [
                  "M124 118 Q146 124, 146 140",
                  "M124 118 Q150 110, 148 126",
                  "M124 118 Q146 124, 146 140",
                ],
              }
        }
        transition={{
          duration: hovered ? 0.45 : 2.6,
          delay: 0.12,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        stroke="#eab308"
        strokeWidth="8.5"
        strokeLinecap="round"
        fill="none"
      />
      <motion.circle
        r="7"
        fill="#fde047"
        stroke="#ca8a04"
        strokeWidth="1.8"
        animate={
          hovered
            ? { cx: [148, 136, 148], cy: [68, 60, 68] }
            : { cx: [146, 148, 146], cy: [140, 126, 140] }
        }
        transition={{
          duration: hovered ? 0.45 : 2.6,
          delay: 0.12,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Click shockwave */}
      {spinCount > 0 && (
        <motion.circle
          key={`b-ring-${spinCount}`}
          cx="96"
          cy="112"
          r="46"
          stroke="#facc15"
          strokeWidth="3.5"
          fill="none"
          initial={{ scale: 0.65, opacity: 0.95 }}
          animate={{ scale: 1.6, opacity: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
        />
      )}
    </svg>
  );
}

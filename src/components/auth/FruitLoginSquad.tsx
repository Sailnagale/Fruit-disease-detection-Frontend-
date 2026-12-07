"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  type MotionValue,
} from "framer-motion";

export type FruitMood =
  | "idle"
  | "typing_username"
  | "typing_password"
  | "error"
  | "success";

interface FruitLoginSquadProps {
  mood: FruitMood;
  showPassword?: boolean;
  keystrokeTick?: number;
  usernameLength?: number;
}

const MOOD_COPY: Record<FruitMood, { badge: string; caption: string }> = {
  idle: {
    badge: "Fruit Squad Online",
    caption: "Go ahead and sign in — the fruit crew is keeping an eye out!",
  },
  typing_username: {
    badge: "So Excited!",
    caption: "Yay! They love seeing who's logging in today!",
  },
  typing_password: {
    badge: "No Peeking... Mostly",
    caption: "Everyone's covering their eyes — except Guava sneaking a peek!",
  },
  error: {
    badge: "Oh no!",
    caption: "Wrong password — you made the fruit squad cry!",
  },
  success: {
    badge: "Woohoo!",
    caption: "Login successful! Everyone is celebrating!",
  },
};

/* Realistic Rolling Tears & Splash Droplets */
function TearsOverlay({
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
      {[0, 0.48].map((delay, idx) => (
        <g key={idx}>
          <motion.g
            animate={{
              y: [0, 14, 34],
              x: [0, -3, -6],
              opacity: [0.95, 1, 0],
              scale: [0.75, 1.1, 0.85],
            }}
            transition={{
              duration: 1.1,
              delay,
              repeat: Infinity,
              ease: "easeIn",
            }}
          >
            <path
              d={`M${leftX} ${startY} C${leftX - 4.2} ${startY + 7}, ${leftX - 5} ${startY + 12.5}, ${leftX} ${startY + 14} C${leftX + 5} ${startY + 12.5}, ${leftX + 4.2} ${startY + 7}, ${leftX} ${startY} Z`}
              fill="#38bdf8"
            />
            <circle cx={leftX - 1.1} cy={startY + 9} r="1.3" fill="#e0f2fe" />
          </motion.g>

          <motion.g
            animate={{
              y: [0, 14, 34],
              x: [0, 3, 6],
              opacity: [0.95, 1, 0],
              scale: [0.75, 1.1, 0.85],
            }}
            transition={{
              duration: 1.1,
              delay: delay + 0.24,
              repeat: Infinity,
              ease: "easeIn",
            }}
          >
            <path
              d={`M${rightX} ${startY} C${rightX - 4.2} ${startY + 7}, ${rightX - 5} ${startY + 12.5}, ${rightX} ${startY + 14} C${rightX + 5} ${startY + 12.5}, ${rightX + 4.2} ${startY + 7}, ${rightX} ${startY} Z`}
              fill="#38bdf8"
            />
            <circle cx={rightX - 1.1} cy={startY + 9} r="1.3" fill="#e0f2fe" />
          </motion.g>
        </g>
      ))}
    </g>
  );
}

/* Unified Connected Arm (FIXED shoulder inside body; never remounts across mood transitions) */
function ConnectedArm({
  paths,
  xs,
  ys,
  duration,
  delay = 0,
  repeat = false,
  strokeWidth,
  armColor,
  handFill,
  handStroke,
  handRadius,
  flip = false,
  coverStyle = false,
  peeking = false,
}: {
  paths: string | string[];
  xs: number | number[];
  ys: number | number[];
  duration: number;
  delay?: number;
  repeat?: boolean;
  strokeWidth: number;
  armColor: string;
  handFill: string;
  handStroke: string;
  handRadius: number;
  flip?: boolean;
  coverStyle?: boolean;
  peeking?: boolean;
}) {
  const dir = flip ? -1 : 1;
  const rx = coverStyle ? handRadius * 1.32 : handRadius * 1.12;
  const ry = coverStyle ? handRadius * 1.12 : handRadius * 0.94;

  const transition = repeat
    ? { duration, delay, repeat: Infinity, ease: "easeInOut" as const }
    : { type: "spring" as const, stiffness: 260, damping: 20 };

  return (
    <g>
      <motion.path
        animate={{ d: paths }}
        transition={transition}
        stroke={armColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        fill="none"
      />
      <motion.g animate={{ x: xs, y: ys }} transition={transition}>
        <ellipse
          cx={0}
          cy={0}
          rx={rx}
          ry={ry}
          fill={handFill}
          stroke={handStroke}
          strokeWidth="2"
        />
        {peeking ? (
          <>
            <ellipse cx={-handRadius * 0.48} cy={-handRadius * 0.78} rx={handRadius * 0.28} ry={handRadius * 0.52} fill={handFill} stroke={handStroke} strokeWidth="1.4" />
            <ellipse cx={0} cy={-handRadius * 0.92} rx={handRadius * 0.28} ry={handRadius * 0.56} fill={handFill} stroke={handStroke} strokeWidth="1.4" />
            <ellipse cx={handRadius * 0.5} cy={-handRadius * 0.72} rx={handRadius * 0.28} ry={handRadius * 0.48} fill={handFill} stroke={handStroke} strokeWidth="1.4" />
          </>
        ) : (
          <ellipse
            cx={dir * rx * 0.72}
            cy={ry * 0.12}
            rx={handRadius * 0.42}
            ry={handRadius * 0.3}
            fill={handFill}
            stroke={handStroke}
            strokeWidth="1.5"
          />
        )}
      </motion.g>
    </g>
  );
}

/* Helper to build smooth arm motion from fixed shoulder (sx, sy) */
function makeArmPose(
  sx: number,
  sy: number,
  mood: FruitMood,
  side: "left" | "right",
  poses: {
    idleA: [number, number, number, number]; // [cx, cy, hx, hy]
    idleB: [number, number, number, number];
    waveA: [number, number, number, number];
    waveB: [number, number, number, number];
    cover: [number, number, number, number];
    sadA: [number, number, number, number];
    sadB: [number, number, number, number];
  },
  delay: number
) {
  const fmt = (p: [number, number, number, number]) =>
    `M${sx} ${sy} Q${p[0]} ${p[1]}, ${p[2]} ${p[3]}`;

  if (mood === "typing_username" || mood === "success") {
    return {
      paths: [fmt(poses.waveA), fmt(poses.waveB), fmt(poses.waveA)],
      xs: [poses.waveA[2], poses.waveB[2], poses.waveA[2]],
      ys: [poses.waveA[3], poses.waveB[3], poses.waveA[3]],
      duration: mood === "success" ? 0.36 : 0.44,
      delay,
      repeat: true,
      coverStyle: false,
    };
  }
  if (mood === "typing_password") {
    return {
      paths: fmt(poses.cover),
      xs: poses.cover[2],
      ys: poses.cover[3],
      duration: 0.35,
      delay: 0,
      repeat: false,
      coverStyle: true,
    };
  }
  if (mood === "error") {
    return {
      paths: [fmt(poses.sadA), fmt(poses.sadB), fmt(poses.sadA)],
      xs: [poses.sadA[2], poses.sadB[2], poses.sadA[2]],
      ys: [poses.sadA[3], poses.sadB[3], poses.sadA[3]],
      duration: 0.9,
      delay: side === "left" ? 0 : 0.15,
      repeat: true,
      coverStyle: false,
    };
  }
  // Organic swaying idle arms
  return {
    paths: [fmt(poses.idleA), fmt(poses.idleB), fmt(poses.idleA)],
    xs: [poses.idleA[2], poses.idleB[2], poses.idleA[2]],
    ys: [poses.idleA[3], poses.idleB[3], poses.idleA[3]],
    duration: 2.8,
    delay,
    repeat: true,
    coverStyle: false,
  };
}

/* Realistic Expressive Eye with Sclera, Iris, Pupil Gaze, Catchlights & Natural Blinking */
function ExpressiveEye({
  cx,
  cy,
  rx = 8,
  ry = 8.5,
  irisColor = "#1e293b",
  gazeX = 0,
  gazeY = 0,
  cursorGazeX,
  cursorGazeY,
  useCursorGaze = false,
  blinkDelay = 0,
  sad = false,
  excited = false,
  happyClosed = false,
  shyClosed = false,
}: {
  cx: number;
  cy: number;
  rx?: number;
  ry?: number;
  irisColor?: string;
  gazeX?: number;
  gazeY?: number;
  cursorGazeX?: MotionValue<number>;
  cursorGazeY?: MotionValue<number>;
  useCursorGaze?: boolean;
  blinkDelay?: number;
  sad?: boolean;
  excited?: boolean;
  happyClosed?: boolean;
  shyClosed?: boolean;
}) {
  if (happyClosed) {
    return (
      <path
        d={`M${cx - rx} ${cy + 2} Q${cx} ${cy - ry * 1.15} ${cx + rx} ${cy + 2}`}
        stroke={irisColor}
        strokeWidth="3.6"
        strokeLinecap="round"
        fill="none"
      />
    );
  }

  if (shyClosed) {
    return (
      <path
        d={`M${cx - rx} ${cy} Q${cx} ${cy + ry * 0.72} ${cx + rx} ${cy}`}
        stroke={irisColor}
        strokeWidth="3.4"
        strokeLinecap="round"
        fill="none"
      />
    );
  }

  const targetRy = excited ? ry * 1.08 : sad ? ry * 0.88 : ry;

  return (
    <motion.g
      style={{ originX: `${cx}px`, originY: `${cy}px` }}
      animate={{
        scaleY: [1, 1, 1, 0.08, 1],
      }}
      transition={{
        duration: 3.6,
        delay: blinkDelay,
        times: [0, 0.87, 0.92, 0.96, 1],
        repeat: Infinity,
        ease: "easeInOut",
      }}
    >
      {/* White Sclera */}
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={targetRy}
        fill="#ffffff"
        stroke={irisColor}
        strokeWidth="1.9"
      />

      {/* Iris + Pupil tracking (cursor in idle, mood gaze otherwise) */}
      <motion.g
        style={
          useCursorGaze && cursorGazeX && cursorGazeY
            ? { x: cursorGazeX, y: cursorGazeY }
            : undefined
        }
      >
        <motion.g
          animate={{ x: gazeX, y: gazeY }}
          transition={{ type: "spring", stiffness: 250, damping: 22 }}
        >
          <circle cx={cx} cy={cy} r={rx * 0.58} fill={irisColor} />
          <circle cx={cx} cy={cy} r={rx * 0.34} fill="#090d16" />
          {/* Dual specular catchlights */}
          <circle cx={cx - rx * 0.22} cy={cy - rx * 0.22} r={rx * 0.21} fill="#ffffff" />
          <circle cx={cx + rx * 0.18} cy={cy + rx * 0.18} r={rx * 0.11} fill="#e0f2fe" />
        </motion.g>
      </motion.g>

      {/* Watery lower tear pool when sad */}
      {sad && (
        <motion.ellipse
          cx={cx}
          cy={cy + targetRy * 0.68}
          rx={rx * 0.82}
          ry={targetRy * 0.28}
          fill="#7dd3fc"
          opacity="0.92"
          animate={{ scaleX: [0.95, 1.08, 0.95] }}
          transition={{ duration: 0.7, repeat: Infinity }}
        />
      )}
    </motion.g>
  );
}

/* Organic Physics Motion (Squash & Stretch + Natural Breathing + Dynamic Shadow) */
function getPhysicsProps(mood: FruitMood, index: number) {
  const delay = index * 0.18;
  switch (mood) {
    case "typing_username":
      return {
        bodyAnimate: {
          y: [0, -16, 2, -10, 0],
          rotate: [-2.8, 2.8, -2.8],
          scaleX: [1.06, 0.94, 1.05, 0.96, 1.06],
          scaleY: [0.94, 1.07, 0.95, 1.05, 0.94],
        },
        bodyTransition: {
          duration: 0.78,
          delay,
          repeat: Infinity,
          ease: "easeInOut" as const,
        },
        shadowAnimate: {
          scaleX: [1.08, 0.76, 1.06, 0.84, 1.08],
          opacity: [0.55, 0.25, 0.52, 0.32, 0.55],
        },
      };
    case "typing_password":
      return {
        bodyAnimate: {
          y: [0, 3, 0],
          rotate: index === 3 ? [1.5, 4.2, 1.5] : [-1.8, 0.4, -1.8],
          scaleX: [1, 1.02, 1],
          scaleY: [1, 0.97, 1],
        },
        bodyTransition: {
          duration: 1.8,
          delay,
          repeat: Infinity,
          ease: "easeInOut" as const,
        },
        shadowAnimate: {
          scaleX: [1, 1.04, 1],
          opacity: [0.48, 0.54, 0.48],
        },
      };
    case "error":
      return {
        bodyAnimate: {
          x: [-1.8, 1.8, -1.5, 1.5, 0],
          y: [6, 8, 6],
          rotate: index % 2 === 0 ? [-3.5, -2.2, -3.5] : [3.5, 2.2, 3.5],
          scaleX: 1.05,
          scaleY: 0.93,
        },
        bodyTransition: {
          x: { duration: 0.38, repeat: Infinity },
          y: { duration: 1.1, repeat: Infinity, ease: "easeInOut" as const },
          rotate: { duration: 1.1, repeat: Infinity, ease: "easeInOut" as const },
        },
        shadowAnimate: {
          scaleX: 1.08,
          opacity: 0.58,
        },
      };
    case "success":
      return {
        bodyAnimate: {
          y: [2, -28, 3, -18, 2],
          rotate: [-5, 5, -4, 4, -5],
          scaleX: [1.1, 0.9, 1.08, 0.93, 1.1],
          scaleY: [0.89, 1.12, 0.92, 1.08, 0.89],
        },
        bodyTransition: {
          duration: 0.92,
          delay,
          repeat: Infinity,
          ease: "easeInOut" as const,
        },
        shadowAnimate: {
          scaleX: [1.14, 0.62, 1.1, 0.74, 1.14],
          opacity: [0.6, 0.18, 0.55, 0.25, 0.6],
        },
      };
    case "idle":
    default:
      return {
        bodyAnimate: {
          y: [0, -8, 1, 0],
          rotate: [-2.4, 2.4, -2.4],
          scaleX: [1.03, 0.97, 1.02, 1.03],
          scaleY: [0.97, 1.035, 0.98, 0.97],
        },
        bodyTransition: {
          duration: 2.8,
          delay,
          repeat: Infinity,
          ease: "easeInOut" as const,
        },
        shadowAnimate: {
          scaleX: [1.04, 0.86, 1.02, 1.04],
          opacity: [0.5, 0.32, 0.46, 0.5],
        },
      };
  }
}

/* 1. POMEGRANATE (Leftmost) */
function PomegranateCharacter({
  mood,
  gazeX,
  gazeY,
  cursorGazeX,
  cursorGazeY,
}: {
  mood: FruitMood;
  gazeX: number;
  gazeY: number;
  cursorGazeX?: MotionValue<number>;
  cursorGazeY?: MotionValue<number>;
}) {
  const phys = getPhysicsProps(mood, 0);
  const coverEyes = mood === "typing_password";
  const excited = mood === "typing_username" || mood === "success";
  const sad = mood === "error";
  const useCursorGaze = mood === "idle";

  // Fixed shoulders firmly inside body: Left (36, 122), Right (144, 122)
  // Eyes: Left (70, 102), Right (110, 102)
  const leftArmProps = makeArmPose(
    36,
    122,
    mood,
    "left",
    {
      idleA: [16, 130, 20, 146],
      idleB: [12, 114, 18, 128],
      waveA: [14, 96, 20, 68],
      waveB: [22, 88, 36, 62],
      cover: [24, 92, 68, 102],
      sadA: [22, 142, 34, 158],
      sadB: [20, 146, 38, 154],
    },
    0
  );

  const rightArmProps = makeArmPose(
    144,
    122,
    mood,
    "right",
    {
      idleA: [164, 130, 160, 146],
      idleB: [168, 114, 162, 128],
      waveA: [166, 96, 160, 68],
      waveB: [158, 88, 144, 62],
      cover: [156, 92, 112, 102],
      sadA: [158, 142, 146, 158],
      sadB: [160, 146, 142, 154],
    },
    0.1
  );

  return (
    <div className="relative flex flex-col items-center select-none">
      <motion.div
        animate={phys.bodyAnimate}
        transition={phys.bodyTransition}
        style={{ transformOrigin: "50% 88%" }}
      >
        <svg viewBox="0 0 180 210" className="w-28 h-32 sm:w-32 sm:h-36 md:w-36 md:h-40 drop-shadow-[0_10px_16px_rgba(159,18,57,0.22)]">
          <defs>
            <radialGradient id="pomSkin" cx="35%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#fda4af" />
              <stop offset="22%" stopColor="#f43f5e" />
              <stop offset="60%" stopColor="#be123c" />
              <stop offset="100%" stopColor="#6b0f26" />
            </radialGradient>
            <radialGradient id="pomRim" cx="40%" cy="38%" r="65%">
              <stop offset="65%" stopColor="#4c0519" stopOpacity="0" />
              <stop offset="100%" stopColor="#4c0519" stopOpacity="0.35" />
            </radialGradient>
          </defs>

          {/* Feet */}
          <motion.g
            animate={excited ? { y: [0, -6, 0] } : { y: 0 }}
            transition={{ duration: 0.42, repeat: Infinity }}
          >
            <path d="M72 162 L67 186 C65 192, 53 192, 53 186" stroke="#881337" strokeWidth="9.5" strokeLinecap="round" fill="none" />
            <ellipse cx="59" cy="188" rx="9.5" ry="4.8" fill="#4c0519" />
            <path d="M108 162 L113 186 C115 192, 127 192, 127 186" stroke="#881337" strokeWidth="9.5" strokeLinecap="round" fill="none" />
            <ellipse cx="121" cy="188" rx="9.5" ry="4.8" fill="#4c0519" />
          </motion.g>

          {/* Crown Calyx */}
          <motion.path
            animate={sad ? { rotate: -6, y: 2 } : excited ? { scaleY: 1.06 } : { rotate: 0, y: 0 }}
            style={{ originX: "90px", originY: "48px" }}
            d="M73 50 L68 30 L81 38 L90 25 L99 38 L112 30 L107 50 Z"
            fill="#9f1239"
            stroke="#4c0519"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Body */}
          <path
            d="M90 45 C132 45, 155 76, 153 116 C151 154, 126 174, 90 174 C54 174, 29 154, 27 116 C25 76, 48 45, 90 45 Z"
            fill="url(#pomSkin)"
          />
          <path
            d="M90 45 C132 45, 155 76, 153 116 C151 154, 126 174, 90 174 C54 174, 29 154, 27 116 C25 76, 48 45, 90 45 Z"
            fill="url(#pomRim)"
          />
          <ellipse cx="58" cy="82" rx="12" ry="22" transform="rotate(-22 58 82)" fill="#ffffff" opacity="0.28" />

          {/* Expressive Eyebrows */}
          {sad ? (
            <>
              <path d="M57 93 Q67 89 76 83" stroke="#3b0714" strokeWidth="3.2" strokeLinecap="round" fill="none" />
              <path d="M123 93 Q113 89 104 83" stroke="#3b0714" strokeWidth="3.2" strokeLinecap="round" fill="none" />
            </>
          ) : excited ? (
            <>
              <path d="M60 85 Q70 78 79 85" stroke="#3b0714" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M101 85 Q110 78 120 85" stroke="#3b0714" strokeWidth="3" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <path d="M61 88 Q70 84 78 87" stroke="#3b0714" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.7" />
              <path d="M102 87 Q110 84 119 88" stroke="#3b0714" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.7" />
            </>
          )}

          {/* Expressive Eyes */}
          <ExpressiveEye
            cx={70}
            cy={102}
            rx={8.5}
            ry={9}
            irisColor="#4c0519"
            gazeX={gazeX}
            gazeY={gazeY}
            cursorGazeX={cursorGazeX}
            cursorGazeY={cursorGazeY}
            useCursorGaze={useCursorGaze}
            blinkDelay={0.2}
            sad={sad}
            excited={mood === "typing_username"}
            happyClosed={mood === "success"}
            shyClosed={coverEyes}
          />
          <ExpressiveEye
            cx={110}
            cy={102}
            rx={8.5}
            ry={9}
            irisColor="#4c0519"
            gazeX={gazeX}
            gazeY={gazeY}
            cursorGazeX={cursorGazeX}
            cursorGazeY={cursorGazeY}
            useCursorGaze={useCursorGaze}
            blinkDelay={0.2}
            sad={sad}
            excited={mood === "typing_username"}
            happyClosed={mood === "success"}
            shyClosed={coverEyes}
          />

          {/* Cheeks */}
          <ellipse cx="55" cy="116" rx="7.5" ry="4" fill="#fecdd3" opacity={excited ? 0.68 : 0.42} />
          <ellipse cx="125" cy="116" rx="7.5" ry="4" fill="#fecdd3" opacity={excited ? 0.68 : 0.42} />

          {/* Tears when Sad */}
          {sad && <TearsOverlay leftX={64} rightX={116} startY={110} />}

          {/* Mouth */}
          {sad ? (
            <motion.path
              animate={{ scaleY: [1, 1.15, 0.95, 1] }}
              transition={{ duration: 0.45, repeat: Infinity }}
              style={{ originX: "90px", originY: "129px" }}
              d="M75 133 Q90 119 105 133 Q90 128 75 133 Z"
              fill="#2d0610"
            />
          ) : excited ? (
            <g>
              <path d="M75 120 Q90 140 105 120 Z" fill="#2d0610" />
              <path d="M82 128 Q90 135 98 128" stroke="#fda4af" strokeWidth="3.2" strokeLinecap="round" fill="none" />
            </g>
          ) : coverEyes ? (
            <ellipse cx="90" cy="126" rx="4.5" ry="5" fill="#2d0610" />
          ) : (
            <path d="M79 122 Q90 131 101 122" stroke="#2d0610" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          )}

          {/* Connected Arms (fixed shoulders x=36,144 y=122) */}
          <ConnectedArm
            {...leftArmProps}
            strokeWidth={10}
            armColor="#9f1239"
            handFill="#fb7185"
            handStroke="#881337"
            handRadius={8}
            flip
          />
          <ConnectedArm
            {...rightArmProps}
            strokeWidth={10}
            armColor="#9f1239"
            handFill="#fb7185"
            handStroke="#881337"
            handRadius={8}
          />
        </svg>
      </motion.div>

      {/* Dynamic Ground Shadow */}
      <motion.div
        animate={phys.shadowAnimate}
        transition={phys.bodyTransition}
        className="-mt-2 h-3 w-20 rounded-full bg-rose-950/25 dark:bg-black/45 blur-[2px]"
      />
    </div>
  );
}

/* 2. GRAPES (Second from left) */
function GrapesCharacter({
  mood,
  gazeX,
  gazeY,
  cursorGazeX,
  cursorGazeY,
}: {
  mood: FruitMood;
  gazeX: number;
  gazeY: number;
  cursorGazeX?: MotionValue<number>;
  cursorGazeY?: MotionValue<number>;
}) {
  const phys = getPhysicsProps(mood, 1);
  const coverEyes = mood === "typing_password";
  const excited = mood === "typing_username" || mood === "success";
  const sad = mood === "error";
  const useCursorGaze = mood === "idle";

  const berries = [
    { cx: 70, cy: 76, r: 22 },
    { cx: 110, cy: 76, r: 22 },
    { cx: 56, cy: 102, r: 22 },
    { cx: 90, cy: 98, r: 24 },
    { cx: 124, cy: 102, r: 22 },
    { cx: 68, cy: 130, r: 21 },
    { cx: 112, cy: 130, r: 21 },
    { cx: 90, cy: 152, r: 20 },
  ];

  // Fixed shoulders firmly inside outer berries: (44, 118) & (136, 118)
  // Eyes: (73, 98) & (107, 98)
  const leftArmProps = makeArmPose(
    44,
    118,
    mood,
    "left",
    {
      idleA: [22, 126, 26, 142],
      idleB: [18, 110, 24, 124],
      waveA: [22, 92, 28, 66],
      waveB: [30, 86, 42, 60],
      cover: [30, 88, 72, 98],
      sadA: [28, 138, 40, 154],
      sadB: [26, 142, 44, 150],
    },
    0.15
  );

  const rightArmProps = makeArmPose(
    136,
    118,
    mood,
    "right",
    {
      idleA: [158, 126, 154, 142],
      idleB: [162, 110, 156, 124],
      waveA: [158, 92, 152, 66],
      waveB: [150, 86, 138, 60],
      cover: [150, 88, 108, 98],
      sadA: [152, 138, 140, 154],
      sadB: [154, 142, 136, 150],
    },
    0.25
  );

  return (
    <div className="relative flex flex-col items-center select-none">
      <motion.div
        animate={phys.bodyAnimate}
        transition={phys.bodyTransition}
        style={{ transformOrigin: "50% 88%" }}
      >
        <svg viewBox="0 0 180 210" className="w-28 h-32 sm:w-32 sm:h-36 md:w-36 md:h-40 drop-shadow-[0_10px_16px_rgba(107,33,168,0.22)]">
          <defs>
            <radialGradient id="grapeBerry" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#e9d5ff" />
              <stop offset="26%" stopColor="#a855f7" />
              <stop offset="72%" stopColor="#6b21a8" />
              <stop offset="100%" stopColor="#3b0764" />
            </radialGradient>
          </defs>

          {/* Feet */}
          <motion.g
            animate={excited ? { y: [0, -6, 0] } : { y: 0 }}
            transition={{ duration: 0.42, delay: 0.08, repeat: Infinity }}
          >
            <path d="M76 164 L71 187 C69 192, 58 192, 58 187" stroke="#581c87" strokeWidth="9" strokeLinecap="round" fill="none" />
            <ellipse cx="64" cy="189" rx="9" ry="4.6" fill="#3b0764" />
            <path d="M104 164 L109 187 C111 192, 122 192, 122 187" stroke="#581c87" strokeWidth="9" strokeLinecap="round" fill="none" />
            <ellipse cx="116" cy="189" rx="9" ry="4.6" fill="#3b0764" />
          </motion.g>

          {/* Stem & Leaf */}
          <path d="M90 54 C90 38, 95 26, 102 22" stroke="#78350f" strokeWidth="5" strokeLinecap="round" fill="none" />
          <motion.path
            animate={sad ? { rotate: -14 } : excited ? { rotate: [-6, 8, -6] } : { rotate: [-3, 3, -3] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            style={{ originX: "92px", originY: "38px" }}
            d="M94 34 C76 22, 62 32, 70 42 C76 48, 86 44, 92 38"
            fill="#22c55e"
            stroke="#15803d"
            strokeWidth="1.8"
          />
          <path d="M98 30 C110 22, 118 32, 110 38" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" fill="none" />

          {/* Grape Cluster */}
          {berries.map((b, i) => (
            <g key={i}>
              <circle cx={b.cx} cy={b.cy} r={b.r} fill="url(#grapeBerry)" stroke="#4c1d95" strokeWidth="1.2" />
              <ellipse
                cx={b.cx - b.r * 0.32}
                cy={b.cy - b.r * 0.32}
                rx={b.r * 0.24}
                ry={b.r * 0.16}
                transform={`rotate(-25 ${b.cx - b.r * 0.32} ${b.cy - b.r * 0.32})`}
                fill="#ffffff"
                opacity="0.34"
              />
            </g>
          ))}

          {/* Brows */}
          {sad ? (
            <>
              <path d="M61 89 Q70 85 78 79" stroke="#2e1065" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M119 89 Q110 85 102 79" stroke="#2e1065" strokeWidth="3" strokeLinecap="round" fill="none" />
            </>
          ) : excited ? (
            <>
              <path d="M64 83 Q73 76 81 83" stroke="#2e1065" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M99 83 Q107 76 116 83" stroke="#2e1065" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : null}

          {/* Expressive Eyes */}
          <ExpressiveEye
            cx={73}
            cy={98}
            rx={7.5}
            ry={8}
            irisColor="#2e1065"
            gazeX={gazeX}
            gazeY={gazeY}
            cursorGazeX={cursorGazeX}
            cursorGazeY={cursorGazeY}
            useCursorGaze={useCursorGaze}
            blinkDelay={1.1}
            sad={sad}
            excited={mood === "typing_username"}
            happyClosed={mood === "success"}
            shyClosed={coverEyes}
          />
          <ExpressiveEye
            cx={107}
            cy={98}
            rx={7.5}
            ry={8}
            irisColor="#2e1065"
            gazeX={gazeX}
            gazeY={gazeY}
            cursorGazeX={cursorGazeX}
            cursorGazeY={cursorGazeY}
            useCursorGaze={useCursorGaze}
            blinkDelay={1.1}
            sad={sad}
            excited={mood === "typing_username"}
            happyClosed={mood === "success"}
            shyClosed={coverEyes}
          />

          {/* Cheeks */}
          <ellipse cx="60" cy="111" rx="6.5" ry="3.5" fill="#f9a8d4" opacity={excited ? 0.68 : 0.42} />
          <ellipse cx="120" cy="111" rx="6.5" ry="3.5" fill="#f9a8d4" opacity={excited ? 0.68 : 0.42} />

          {/* Tears when Sad */}
          {sad && <TearsOverlay leftX={68} rightX={112} startY={106} />}

          {/* Mouth */}
          {sad ? (
            <motion.path
              animate={{ scaleY: [1, 1.15, 0.95, 1] }}
              transition={{ duration: 0.45, repeat: Infinity }}
              style={{ originX: "90px", originY: "123px" }}
              d="M77 127 Q90 114 103 127 Q90 122 77 127 Z"
              fill="#1e0836"
            />
          ) : excited ? (
            <g>
              <path d="M77 114 Q90 132 103 114 Z" fill="#1e0836" />
              <path d="M83 121 Q90 127 97 121" stroke="#f9a8d4" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </g>
          ) : coverEyes ? (
            <ellipse cx="90" cy="120" rx="4" ry="4.5" fill="#1e0836" />
          ) : (
            <path d="M80 116 Q90 124 100 116" stroke="#1e0836" strokeWidth="3" strokeLinecap="round" fill="none" />
          )}

          {/* Connected Arms */}
          <ConnectedArm
            {...leftArmProps}
            strokeWidth={9.5}
            armColor="#7e22ce"
            handFill="#c084fc"
            handStroke="#581c87"
            handRadius={7.5}
            flip
          />
          <ConnectedArm
            {...rightArmProps}
            strokeWidth={9.5}
            armColor="#7e22ce"
            handFill="#c084fc"
            handStroke="#581c87"
            handRadius={7.5}
          />
        </svg>
      </motion.div>

      <motion.div
        animate={phys.shadowAnimate}
        transition={phys.bodyTransition}
        className="-mt-2 h-3 w-20 rounded-full bg-purple-950/25 dark:bg-black/45 blur-[2px]"
      />
    </div>
  );
}

/* 3. BANANA (Third from left) */
function BananaCharacter({
  mood,
  gazeX,
  gazeY,
  cursorGazeX,
  cursorGazeY,
}: {
  mood: FruitMood;
  gazeX: number;
  gazeY: number;
  cursorGazeX?: MotionValue<number>;
  cursorGazeY?: MotionValue<number>;
}) {
  const phys = getPhysicsProps(mood, 2);
  const coverEyes = mood === "typing_password";
  const excited = mood === "typing_username" || mood === "success";
  const sad = mood === "error";
  const useCursorGaze = mood === "idle";

  // Fixed shoulders firmly inside banana body: (84, 118) & (124, 118)
  // Eyes: (90, 98) & (114, 98)
  const leftArmProps = makeArmPose(
    84,
    118,
    mood,
    "left",
    {
      idleA: [62, 124, 58, 140],
      idleB: [58, 110, 56, 126],
      waveA: [56, 94, 56, 70],
      waveB: [64, 86, 68, 62],
      cover: [62, 92, 89, 98],
      sadA: [64, 136, 72, 152],
      sadB: [62, 140, 76, 148],
    },
    0.25
  );

  const rightArmProps = makeArmPose(
    124,
    118,
    mood,
    "right",
    {
      idleA: [146, 124, 146, 140],
      idleB: [150, 110, 148, 126],
      waveA: [148, 94, 148, 70],
      waveB: [140, 86, 136, 62],
      cover: [144, 92, 115, 98],
      sadA: [142, 136, 134, 152],
      sadB: [144, 140, 130, 148],
    },
    0.35
  );

  return (
    <div className="relative flex flex-col items-center select-none">
      <motion.div
        animate={phys.bodyAnimate}
        transition={phys.bodyTransition}
        style={{ transformOrigin: "50% 88%" }}
      >
        <svg viewBox="0 0 180 220" className="w-28 h-32 sm:w-32 sm:h-36 md:w-36 md:h-40 drop-shadow-[0_10px_16px_rgba(202,138,4,0.24)]">
          <defs>
            <linearGradient id="squadBananaGrad" x1="15%" y1="10%" x2="90%" y2="90%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="28%" stopColor="#fde047" />
              <stop offset="68%" stopColor="#facc15" />
              <stop offset="92%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#a16207" />
            </linearGradient>
          </defs>

          {/* Feet */}
          <motion.g
            animate={excited ? { y: [0, -6, 0] } : { y: 0 }}
            transition={{ duration: 0.42, delay: 0.14, repeat: Infinity }}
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
            fill="url(#squadBananaGrad)"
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

          {/* Brows */}
          {sad ? (
            <>
              <path d="M81 90 Q89 86 95 81" stroke="#422006" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M123 90 Q115 86 109 81" stroke="#422006" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : excited ? (
            <>
              <path d="M84 85 Q90 79 96 85" stroke="#422006" strokeWidth="2.6" strokeLinecap="round" fill="none" />
              <path d="M108 85 Q114 79 120 85" stroke="#422006" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            </>
          ) : null}

          {/* Expressive Eyes */}
          <ExpressiveEye
            cx={90}
            cy={98}
            rx={6.6}
            ry={7.2}
            irisColor="#422006"
            gazeX={gazeX * 0.8}
            gazeY={gazeY * 0.8}
            cursorGazeX={cursorGazeX}
            cursorGazeY={cursorGazeY}
            useCursorGaze={useCursorGaze}
            blinkDelay={2.0}
            sad={sad}
            excited={mood === "typing_username"}
            happyClosed={mood === "success"}
            shyClosed={coverEyes}
          />
          <ExpressiveEye
            cx={114}
            cy={98}
            rx={6.6}
            ry={7.2}
            irisColor="#422006"
            gazeX={gazeX * 0.8}
            gazeY={gazeY * 0.8}
            cursorGazeX={cursorGazeX}
            cursorGazeY={cursorGazeY}
            useCursorGaze={useCursorGaze}
            blinkDelay={2.0}
            sad={sad}
            excited={mood === "typing_username"}
            happyClosed={mood === "success"}
            shyClosed={coverEyes}
          />

          {/* Cheeks */}
          <ellipse cx="81" cy="109" rx="5.5" ry="3.2" fill="#fb7185" opacity={excited ? 0.62 : 0.4} />
          <ellipse cx="122" cy="109" rx="5.5" ry="3.2" fill="#fb7185" opacity={excited ? 0.62 : 0.4} />

          {/* Tears when Sad */}
          {sad && <TearsOverlay leftX={85} rightX={119} startY={105} />}

          {/* Mouth */}
          {sad ? (
            <motion.path
              animate={{ scaleY: [1, 1.14, 0.95, 1] }}
              transition={{ duration: 0.45, repeat: Infinity }}
              style={{ originX: "102px", originY: "120px" }}
              d="M91 124 Q102 112 113 124 Q102 120 91 124 Z"
              fill="#422006"
            />
          ) : excited ? (
            <g>
              <path d="M92 112 Q102 128 112 112 Z" fill="#422006" />
              <path d="M97 119 Q102 124 107 119" stroke="#fda4af" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            </g>
          ) : coverEyes ? (
            <ellipse cx="102" cy="118" rx="3.5" ry="4" fill="#422006" />
          ) : (
            <path d="M94 114 Q102 121 110 114" stroke="#422006" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          )}

          {/* Connected Arms (fixed shoulders x=84,124 y=118) */}
          <ConnectedArm
            {...leftArmProps}
            strokeWidth={8.5}
            armColor="#eab308"
            handFill="#fde047"
            handStroke="#ca8a04"
            handRadius={7}
            flip
          />
          <ConnectedArm
            {...rightArmProps}
            strokeWidth={8.5}
            armColor="#eab308"
            handFill="#fde047"
            handStroke="#ca8a04"
            handRadius={7}
          />
        </svg>
      </motion.div>

      <motion.div
        animate={phys.shadowAnimate}
        transition={phys.bodyTransition}
        className="-mt-2 h-3 w-16 rounded-full bg-amber-950/25 dark:bg-black/45 blur-[2px]"
      />
    </div>
  );
}

/* 4. GUAVA (Rightmost — secretly peeks with his right eye during password typing!) */
function GuavaCharacter({
  mood,
  showPassword,
  gazeX,
  gazeY,
  cursorGazeX,
  cursorGazeY,
}: {
  mood: FruitMood;
  showPassword?: boolean;
  gazeX: number;
  gazeY: number;
  cursorGazeX?: MotionValue<number>;
  cursorGazeY?: MotionValue<number>;
}) {
  const phys = getPhysicsProps(mood, 3);
  const peeking = mood === "typing_password";
  const excited = mood === "typing_username" || mood === "success";
  const sad = mood === "error";
  const useCursorGaze = mood === "idle";

  // Fixed shoulders firmly inside Guava body rim: (52, 142) & (208, 142)
  // Left eye (102, 126), Right eye (158, 126)
  const leftArmProps = makeArmPose(
    52,
    142,
    mood,
    "left",
    {
      idleA: [24, 154, 30, 174],
      idleB: [18, 134, 28, 152],
      waveA: [22, 110, 30, 76],
      waveB: [34, 102, 48, 68],
      cover: [32, 104, 100, 125],
      sadA: [32, 168, 48, 192],
      sadB: [28, 172, 52, 186],
    },
    0.3
  );

  // Right arm: during peeking, lowers slightly below/beside right eye so his right eye peeks over!
  const rightArmProps = makeArmPose(
    208,
    142,
    mood,
    "right",
    {
      idleA: [236, 154, 230, 174],
      idleB: [242, 134, 232, 152],
      waveA: [238, 110, 230, 76],
      waveB: [226, 102, 212, 68],
      cover: [224, 132, 172, 146],
      sadA: [228, 168, 212, 192],
      sadB: [232, 172, 208, 186],
    },
    0.4
  );

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Sneaky badge when Guava peeks */}
      <AnimatePresence>
        {peeking && (
          <motion.div
            initial={{ opacity: 0, scale: 0.7, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.7 }}
            className="absolute -top-5 right-0 z-20 rounded-full bg-amber-400 text-slate-950 px-2.5 py-0.5 text-[10px] font-extrabold shadow-md border border-amber-500 whitespace-nowrap"
          >
            👀 peeking!
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        animate={phys.bodyAnimate}
        transition={phys.bodyTransition}
        style={{ transformOrigin: "50% 88%" }}
      >
        <svg viewBox="0 0 260 260" className="w-32 h-32 sm:w-36 sm:h-36 md:w-40 md:h-40 drop-shadow-[0_12px_18px_rgba(21,128,61,0.24)]">
          <defs>
            <radialGradient id="squadGuavaSkin" cx="34%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#f7fee7" />
              <stop offset="16%" stopColor="#bef264" />
              <stop offset="48%" stopColor="#4ade80" />
              <stop offset="78%" stopColor="#16a34a" />
              <stop offset="100%" stopColor="#14532d" />
            </radialGradient>
            <linearGradient id="squadLeafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="50%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="#14532d" />
            </linearGradient>
          </defs>

          {/* Feet */}
          <motion.g
            animate={excited ? { y: [0, -7, 0] } : { y: 0 }}
            transition={{ duration: 0.42, delay: 0.2, repeat: Infinity }}
          >
            <path d="M108 202 L102 228 C100 236, 84 236, 84 227" stroke="#15803d" strokeWidth="12" strokeLinecap="round" fill="none" />
            <ellipse cx="92" cy="229" rx="12" ry="6.5" fill="#14532d" />
            <path d="M152 202 L158 228 C160 236, 176 236, 176 227" stroke="#15803d" strokeWidth="12" strokeLinecap="round" fill="none" />
            <ellipse cx="168" cy="229" rx="12" ry="6.5" fill="#14532d" />
          </motion.g>

          {/* Twin Leaves + Stem */}
          <motion.path
            animate={sad ? { rotate: 18 } : excited ? { rotate: [-6, 10, -6] } : { rotate: [-3, 4, -3] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            style={{ originX: "133px", originY: "52px" }}
            d="M133 52 C156 23, 198 27, 204 54 C183 72, 151 67, 133 52 Z"
            fill="url(#squadLeafGrad)"
          />
          <motion.path
            animate={sad ? { rotate: -18 } : excited ? { rotate: [6, -10, 6] } : { rotate: [3, -4, 3] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            style={{ originX: "127px", originY: "52px" }}
            d="M127 52 C104 21, 62 25, 56 52 C77 71, 109 66, 127 52 Z"
            fill="url(#squadLeafGrad)"
          />
          <path d="M125 62 C124 46, 128 32, 135 25 C139 22, 144 26, 140 31 C135 38, 134 49, 135 62 Z" fill="#78350f" />

          {/* Chubby Guava Body */}
          <path
            d="M130 56 C176 56, 218 88, 220 138 C222 186, 186 218, 130 220 C74 218, 38 186, 40 138 C42 88, 84 56, 130 56 Z"
            fill="url(#squadGuavaSkin)"
          />
          <ellipse cx="85" cy="102" rx="17" ry="30" transform="rotate(-22 85 102)" fill="#ffffff" opacity="0.3" />
          <path d="M119 217 L125 226 L130 219 L135 226 L141 217" stroke="#365314" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="#4d7c0f" />

          {/* Brows */}
          {peeking ? (
            <path d="M142 106 Q158 98 174 108" stroke="#052e16" strokeWidth="4" strokeLinecap="round" fill="none" />
          ) : sad ? (
            <>
              <path d="M84 114 Q98 109 111 101" stroke="#052e16" strokeWidth="3.8" strokeLinecap="round" fill="none" />
              <path d="M176 114 Q162 109 149 101" stroke="#052e16" strokeWidth="3.8" strokeLinecap="round" fill="none" />
            </>
          ) : excited ? (
            <>
              <path d="M90 105 Q102 97 114 105" stroke="#052e16" strokeWidth="3.6" strokeLinecap="round" fill="none" />
              <path d="M146 105 Q158 97 170 105" stroke="#052e16" strokeWidth="3.6" strokeLinecap="round" fill="none" />
            </>
          ) : null}

          {/* Eyes */}
          <ExpressiveEye
            cx={102}
            cy={126}
            rx={10.5}
            ry={11}
            irisColor="#052e16"
            gazeX={gazeX}
            gazeY={gazeY}
            cursorGazeX={cursorGazeX}
            cursorGazeY={cursorGazeY}
            useCursorGaze={useCursorGaze}
            blinkDelay={0.6}
            sad={sad}
            excited={mood === "typing_username"}
            happyClosed={mood === "success"}
            shyClosed={peeking}
          />

          {peeking ? (
            /* RIGHT EYE: wide open, pupil darting RIGHT toward password input! */
            <motion.g
              animate={{ scale: showPassword ? [1.05, 1.15, 1.08] : [1, 1.06, 1] }}
              transition={{ duration: 0.9, repeat: Infinity }}
              style={{ originX: "158px", originY: "126px" }}
            >
              <ellipse cx="158" cy="126" rx="13" ry="12.5" fill="#ffffff" stroke="#052e16" strokeWidth="2.4" />
              <motion.g
                animate={{ x: [4.2, 5.8, 4.2] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
              >
                <circle cx="158" cy="126" r="6.2" fill="#14532d" />
                <circle cx="158" cy="126" r="3.6" fill="#052e16" />
                <circle cx="156" cy="123.5" r="2.2" fill="#ffffff" />
              </motion.g>
            </motion.g>
          ) : (
            <ExpressiveEye
              cx={158}
              cy={126}
              rx={10.5}
              ry={11}
              irisColor="#052e16"
              gazeX={gazeX}
              gazeY={gazeY}
              cursorGazeX={cursorGazeX}
              cursorGazeY={cursorGazeY}
              useCursorGaze={useCursorGaze}
              blinkDelay={0.6}
              sad={sad}
              excited={mood === "typing_username"}
              happyClosed={mood === "success"}
            />
          )}

          {/* Cheeks */}
          <ellipse cx="84" cy="142" rx="9" ry="5" fill="#fb7185" opacity={excited ? 0.62 : 0.42} />
          <ellipse cx="176" cy="142" rx="9" ry="5" fill="#fb7185" opacity={excited ? 0.62 : 0.42} />

          {/* Tears when Sad */}
          {sad && <TearsOverlay leftX={96} rightX={164} startY={135} />}

          {/* Mouth */}
          {peeking ? (
            <path d="M116 149 Q135 157 152 143" stroke="#052e16" strokeWidth="3.8" strokeLinecap="round" fill="none" />
          ) : sad ? (
            <motion.path
              animate={{ scaleY: [1, 1.15, 0.94, 1] }}
              transition={{ duration: 0.45, repeat: Infinity }}
              style={{ originX: "130px", originY: "156px" }}
              d="M112 162 Q130 143 148 162 Q130 156 112 162 Z"
              fill="#052e16"
            />
          ) : excited ? (
            <g>
              <path d="M112 144 Q130 166 148 144 Z" fill="#14532d" />
              <path d="M120 154 Q130 161 140 154" stroke="#fda4af" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            </g>
          ) : (
            <path d="M116 146 Q130 157 144 146" stroke="#052e16" strokeWidth="4" strokeLinecap="round" fill="none" />
          )}

          {/* Connected Arms (fixed shoulders x=52,208 y=142) */}
          <ConnectedArm
            {...leftArmProps}
            strokeWidth={12}
            armColor="#16a34a"
            handFill="#4ade80"
            handStroke="#15803d"
            handRadius={9}
            flip
          />
          <ConnectedArm
            {...rightArmProps}
            strokeWidth={12}
            armColor="#16a34a"
            handFill="#4ade80"
            handStroke="#15803d"
            handRadius={9}
            coverStyle={false}
            peeking={peeking}
          />
        </svg>
      </motion.div>

      <motion.div
        animate={phys.shadowAnimate}
        transition={phys.bodyTransition}
        className="-mt-2 h-3.5 w-24 rounded-full bg-emerald-950/25 dark:bg-black/45 blur-[2px]"
      />
    </div>
  );
}

type FruitKind = "pomegranate" | "grapes" | "banana" | "guava";

const FRUIT_SLOT_CONFIG: Record<
  FruitKind,
  {
    badge: string;
    badgeClass: string;
    ringClass: string;
    sparks: string[];
    sparkClass: string;
    spotRgb: string;
  }
> = {
  pomegranate: {
    badge: "Ruby Salute! 👑",
    badgeClass: "bg-rose-600 text-white border-rose-400",
    ringClass: "border-rose-400/70",
    sparks: ["👑", "♦", "✦"],
    sparkClass: "text-rose-500",
    spotRgb: "rgba(244, 63, 94, 0.24)",
  },
  grapes: {
    badge: "Grape Groove! 🍇",
    badgeClass: "bg-purple-600 text-white border-purple-400",
    ringClass: "border-purple-400/70",
    sparks: ["🍇", "♪", "♫"],
    sparkClass: "text-purple-500",
    spotRgb: "rgba(168, 85, 247, 0.24)",
  },
  banana: {
    badge: "Banana Flip! 🍌",
    badgeClass: "bg-yellow-400 text-slate-950 border-amber-500",
    ringClass: "border-amber-400/80",
    sparks: ["⚡", "★", "✨"],
    sparkClass: "text-amber-500",
    spotRgb: "rgba(250, 204, 21, 0.26)",
  },
  guava: {
    badge: "Guava Scan! 🌿",
    badgeClass: "bg-emerald-600 text-white border-emerald-400",
    ringClass: "border-emerald-400/75",
    sparks: ["🍃", "✦", "★"],
    sparkClass: "text-emerald-500",
    spotRgb: "rgba(74, 222, 128, 0.25)",
  },
};

function InteractiveFruitSlot({
  kind,
  mood,
  isHovered,
  onHoverChange,
  children,
}: {
  kind: FruitKind;
  mood: FruitMood;
  isHovered: boolean;
  onHoverChange: (kind: FruitKind | null) => void;
  children: React.ReactNode;
}) {
  const [clickCount, setClickCount] = useState(0);
  const cfg = FRUIT_SLOT_CONFIG[kind];
  const hideExtraBadge = kind === "guava" && mood === "typing_password";

  // Unique hover animation per fruit
  const hoverAnimate = (() => {
    switch (kind) {
      case "pomegranate":
        return { scale: 1.09, y: -8, rotate: [-5, 5, -5] };
      case "grapes":
        return {
          y: [0, -10, 0],
          scaleX: [1, 1.1, 0.92, 1.06, 1],
          scaleY: [1, 0.9, 1.1, 0.95, 1],
        };
      case "banana":
        return { y: [0, -9, 0], rotate: [-10, 10, -10], scale: 1.08 };
      case "guava":
        return { y: [0, -8, 0], scale: [1, 1.08, 1.03], rotate: [-3, 3, -3] };
    }
  })();

  // Unique click animation per fruit
  const clickAnimate = (() => {
    switch (kind) {
      case "pomegranate":
        return { rotate: [0, -18, 360], y: [0, -24, 0], scale: [1, 1.16, 1] };
      case "grapes":
        return {
          y: [0, -26, 0, -12, 0],
          scaleX: [1, 1.22, 0.86, 1.1, 1],
          scaleY: [1, 0.84, 1.2, 0.92, 1],
        };
      case "banana":
        return { rotate: [0, 20, -360], y: [0, -28, 0], scale: [1, 1.15, 1] };
      case "guava":
        return { rotate: [0, 16, 360], scale: [1, 1.15, 0.9, 1], y: [0, -20, 0] };
    }
  })();

  return (
    <div
      onMouseEnter={() => onHoverChange(kind)}
      onMouseLeave={() => onHoverChange(null)}
      onClick={() => setClickCount((c) => c + 1)}
      role="button"
      tabIndex={0}
      aria-label={`Interactive ${kind} character`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setClickCount((c) => c + 1);
        }
      }}
      className="relative flex flex-col items-center cursor-pointer focus:outline-none"
    >
      {/* Unique Hover Badge */}
      <AnimatePresence>
        {isHovered && !hideExtraBadge && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.8 }}
            animate={{ opacity: 1, y: -4, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.8 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            className={`pointer-events-none absolute -top-7 z-30 rounded-full px-2.5 py-0.5 text-[10px] font-bold whitespace-nowrap shadow-md border ${cfg.badgeClass}`}
          >
            {cfg.badge}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Guava-specific Radar Scan Laser on Hover */}
      <AnimatePresence>
        {isHovered && kind === "guava" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, y: [-36, 36, -36] }}
            exit={{ opacity: 0 }}
            transition={{
              y: { duration: 1.0, repeat: Infinity, ease: "easeInOut" },
              opacity: { duration: 0.2 },
            }}
            className="pointer-events-none absolute top-1/2 left-1 right-1 h-0.5 rounded-full bg-emerald-400 shadow-[0_0_12px_3px_rgba(74,222,128,0.8)] z-20"
          />
        )}
      </AnimatePresence>

      {/* Per-Fruit Orbiting Particles on Hover */}
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute -inset-2 z-20"
          >
            {cfg.sparks.map((sp, i) => (
              <motion.span
                key={i}
                aria-hidden="true"
                className={`absolute text-xs font-bold ${cfg.sparkClass}`}
                style={{
                  left: i === 0 ? "6%" : i === 1 ? "84%" : "48%",
                  top: i === 0 ? "12%" : i === 1 ? "18%" : "-4%",
                }}
                animate={{
                  y: [0, -10, 0],
                  scale: [0.85, 1.3, 0.85],
                  rotate: [0, 14, -14, 0],
                }}
                transition={{ duration: 0.95, delay: i * 0.16, repeat: Infinity }}
              >
                {sp}
              </motion.span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hover & Click Motion Wrapper */}
      <motion.div
        key={clickCount}
        initial={clickCount > 0 ? { rotate: 0, scale: 1, y: 0 } : false}
        animate={
          clickCount > 0
            ? clickAnimate
            : isHovered
            ? hoverAnimate
            : { rotate: 0, scale: 1, scaleX: 1, scaleY: 1, y: 0 }
        }
        transition={
          clickCount > 0
            ? { duration: 0.65, ease: "easeOut" }
            : isHovered
            ? {
                duration: kind === "grapes" ? 0.65 : 0.75,
                repeat: Infinity,
                ease: "easeInOut",
              }
            : { type: "spring", stiffness: 280, damping: 20 }
        }
        className="relative z-10"
      >
        {children}
      </motion.div>

      {/* Click Expanding Shockwave Ring */}
      {clickCount > 0 && (
        <motion.div
          key={`ring-${kind}-${clickCount}`}
          initial={{ scale: 0.65, opacity: 0.9 }}
          animate={{ scale: 1.55, opacity: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className={`pointer-events-none absolute inset-2 rounded-full border-2 ${cfg.ringClass}`}
        />
      )}
    </div>
  );
}

export function FruitLoginSquad({
  mood,
  showPassword = false,
  keystrokeTick = 0,
  usernameLength = 0,
}: FruitLoginSquadProps) {
  const copy = MOOD_COPY[mood];
  const stageRef = useRef<HTMLDivElement>(null);
  const [hoveredFruit, setHoveredFruit] = useState<FruitKind | null>(null);
  const [stageSpot, setStageSpot] = useState({ x: 50, y: 50, active: false });

  // Smooth cursor eye tracking in idle state
  const rawCursorGazeX = useMotionValue(0);
  const rawCursorGazeY = useMotionValue(0);
  const cursorGazeX = useSpring(rawCursorGazeX, { stiffness: 320, damping: 24 });
  const cursorGazeY = useSpring(rawCursorGazeY, { stiffness: 320, damping: 24 });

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
      const factor = Math.min(1, dist / 240);
      rawCursorGazeX.set((dx / dist) * 3.8 * factor);
      rawCursorGazeY.set((dy / dist) * 3.8 * factor);
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [rawCursorGazeX, rawCursorGazeY]);

  // Mood-specific eye gaze (preserved!)
  const gazeX =
    mood === "typing_username"
      ? Math.min(3.6, 0.8 + (usernameLength % 14) * 0.22)
      : mood === "error"
      ? 0
      : 0;
  const gazeY =
    mood === "typing_username"
      ? -0.4
      : mood === "error"
      ? 1.4
      : 0;

  const spotColor = hoveredFruit
    ? FRUIT_SLOT_CONFIG[hoveredFruit].spotRgb
    : "rgba(74, 222, 128, 0.14)";

  const bgGradient =
    mood === "error"
      ? "from-rose-500/15 via-background to-red-500/10 border-rose-500/30"
      : mood === "success"
      ? "from-emerald-500/20 via-lime-400/10 to-yellow-400/20 border-emerald-500/40"
      : mood === "typing_password"
      ? "from-amber-500/15 via-background to-emerald-500/15 border-amber-500/35"
      : mood === "typing_username"
      ? "from-lime-500/15 via-background to-purple-500/15 border-primary/35"
      : "from-emerald-500/12 via-background to-amber-500/12 border-border";

  return (
    <div
      ref={stageRef}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setStageSpot({
          x: ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100,
          y: ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100,
          active: true,
        });
      }}
      onMouseLeave={() => {
        setStageSpot((s) => ({ ...s, active: false }));
        setHoveredFruit(null);
      }}
      className={`relative rounded-3xl border bg-gradient-to-br ${bgGradient} p-6 sm:p-8 flex flex-col justify-between overflow-hidden min-h-[430px] lg:min-h-[540px] shadow-sm transition-colors duration-500`}
    >
      {/* Interactive Cursor Spotlight across Stage */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300 z-0"
        style={{
          opacity: stageSpot.active ? 1 : 0,
          background: `radial-gradient(200px circle at ${stageSpot.x}% ${stageSpot.y}%, ${spotColor}, transparent 75%)`,
        }}
      />

      {/* Top Status Pill */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <motion.div
          key={`${mood}-${keystrokeTick > 0 ? "pulse" : "base"}`}
          initial={{ scale: 0.96, opacity: 0.85 }}
          animate={{ scale: 1, opacity: 1 }}
          className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold border ${
            mood === "error"
              ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30"
              : mood === "success"
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
              : mood === "typing_password"
              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
              : "bg-primary/10 text-primary border-primary/25"
          }`}
        >
          <span className="h-2 w-2 rounded-full bg-current animate-pulse" />
          <span>{copy.badge}</span>
        </motion.div>

        <span className="text-[11px] font-medium text-muted-foreground hidden sm:inline">
          Hover or click any fruit!
        </span>
      </div>

      {/* Sparkles & Confetti during Excited / Celebration */}
      <AnimatePresence>
        {(mood === "typing_username" || mood === "success") && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            {[
              { char: "✦", left: "12%", top: "20%", color: "text-rose-500", delay: 0 },
              { char: "♪", left: "34%", top: "14%", color: "text-purple-500", delay: 0.2 },
              { char: "★", left: "58%", top: "18%", color: "text-amber-500", delay: 0.35 },
              { char: "✦", left: "82%", top: "15%", color: "text-emerald-500", delay: 0.15 },
              { char: "🎉", left: "22%", top: "28%", color: "text-yellow-500", delay: 0.45 },
              { char: "✨", left: "74%", top: "26%", color: "text-lime-500", delay: 0.3 },
            ].map((item, i) => (
              <motion.span
                key={i}
                aria-hidden="true"
                className={`absolute text-lg font-bold ${item.color}`}
                style={{ left: item.left, top: item.top }}
                animate={{
                  y: [0, -18, 0],
                  scale: [0.8, 1.25, 0.8],
                  rotate: [0, 15, -15, 0],
                  opacity: [0.5, 1, 0.5],
                }}
                transition={{
                  duration: mood === "success" ? 1.1 : 1.6,
                  delay: item.delay,
                  repeat: Infinity,
                }}
              >
                {item.char}
              </motion.span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Stage: 4 Fruit Characters (Guava positioned on the RIGHT!) */}
      <div className="relative z-10 my-auto pt-8 pb-4">
        <div className="grid grid-cols-4 items-end justify-items-center gap-1 sm:gap-2">
          <InteractiveFruitSlot
            kind="pomegranate"
            mood={mood}
            isHovered={hoveredFruit === "pomegranate"}
            onHoverChange={setHoveredFruit}
          >
            <PomegranateCharacter
              mood={mood}
              gazeX={gazeX}
              gazeY={gazeY}
              cursorGazeX={cursorGazeX}
              cursorGazeY={cursorGazeY}
            />
          </InteractiveFruitSlot>

          <InteractiveFruitSlot
            kind="grapes"
            mood={mood}
            isHovered={hoveredFruit === "grapes"}
            onHoverChange={setHoveredFruit}
          >
            <GrapesCharacter
              mood={mood}
              gazeX={gazeX}
              gazeY={gazeY}
              cursorGazeX={cursorGazeX}
              cursorGazeY={cursorGazeY}
            />
          </InteractiveFruitSlot>

          <InteractiveFruitSlot
            kind="banana"
            mood={mood}
            isHovered={hoveredFruit === "banana"}
            onHoverChange={setHoveredFruit}
          >
            <BananaCharacter
              mood={mood}
              gazeX={gazeX}
              gazeY={gazeY}
              cursorGazeX={cursorGazeX}
              cursorGazeY={cursorGazeY}
            />
          </InteractiveFruitSlot>

          <InteractiveFruitSlot
            kind="guava"
            mood={mood}
            isHovered={hoveredFruit === "guava"}
            onHoverChange={setHoveredFruit}
          >
            <GuavaCharacter
              mood={mood}
              showPassword={showPassword}
              gazeX={gazeX}
              gazeY={gazeY}
              cursorGazeX={cursorGazeX}
              cursorGazeY={cursorGazeY}
            />
          </InteractiveFruitSlot>
        </div>
      </div>

      {/* Bottom Interactive Caption */}
      <div className="relative z-10 rounded-2xl border bg-background/80 backdrop-blur-sm px-4 py-3 text-center shadow-xs">
        <p className="text-xs sm:text-sm font-medium text-foreground">
          {copy.caption}
        </p>
      </div>
    </div>
  );
}

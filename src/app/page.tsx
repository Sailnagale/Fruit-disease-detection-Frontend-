"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  CheckCircle2,
  LogIn,
  Play,
  Pause,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Video,
  Zap,
  Settings,
} from "lucide-react";
import { useAuthSession } from "@/lib/auth";

export default function Home() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const { mounted, user } = useAuthSession();

  const togglePlayback = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
      setIsPlaying(true);
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div className="flex flex-col flex-1">
      {/* Split Hero Section: Left Text & Login Buttons | Right Fruit Processing Video */}
      <section className="relative w-full py-12 md:py-20 lg:py-24 bg-gradient-to-br from-primary/8 via-background to-amber-500/8 overflow-hidden">
        <div className="container mx-auto px-4 md:px-6 max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* LEFT SIDE: Text + Login & Action Buttons */}
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="lg:col-span-6 flex flex-col items-start space-y-6 text-left"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                <span>YOLO11n Computer Vision • Guava & Banana Grading</span>
              </div>

              <div className="space-y-4">
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.25rem] leading-[1.1] text-foreground">
                  AI-powered fruit defect detection &{" "}
                  <span className="text-primary">automated grading</span>
                </h1>
                <p className="max-w-xl text-muted-foreground text-base md:text-lg leading-relaxed">
                  Real-time YOLO11n bounding-box inspection for Fruit Rot,
                  Mechanical Damage, and Ripeness—built for instant Class A, B,
                  and C conveyor sorting, batch audits, and live video streams.
                </p>
              </div>

              {/* Login + Primary CTA Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {mounted && user ? (
                  <>
                    <Link href="/analyze">
                      <Button
                        size="lg"
                        className="group h-12 px-7 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-full shadow-md shadow-primary/20"
                      >
                        <span>Analyze Fruit</span>
                        <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                      </Button>
                    </Link>
                    <Link href="/settings">
                      <Button
                        size="lg"
                        variant="outline"
                        className="h-12 px-6 rounded-full font-semibold"
                      >
                        <Settings className="mr-2 h-4 w-4" />
                        <span>Settings & Billing</span>
                      </Button>
                    </Link>
                    <Link href="/auth">
                      <Button
                        size="lg"
                        variant="ghost"
                        className="h-12 px-5 rounded-full font-semibold"
                      >
                        <LogIn className="mr-2 h-4 w-4" />
                        <span>Switch Account</span>
                      </Button>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/auth">
                      <Button
                        size="lg"
                        className="group h-12 px-7 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-full shadow-md shadow-primary/20"
                      >
                        <LogIn className="mr-2 h-4 w-4" />
                        <span>Login</span>
                        <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                      </Button>
                    </Link>
                    <Link href="/auth?mode=register">
                      <Button
                        size="lg"
                        variant="outline"
                        className="h-12 px-6 rounded-full font-semibold border-primary/35 hover:bg-primary/5"
                      >
                        <UserPlus className="mr-2 h-4 w-4 text-primary" />
                        <span>Create Account</span>
                      </Button>
                    </Link>
                    <Link href="/analyze">
                      <Button
                        size="lg"
                        variant="secondary"
                        className="h-12 px-6 rounded-full font-semibold"
                      >
                        <span>Try Guava Analyzer</span>
                      </Button>
                    </Link>
                  </>
                )}
              </div>

              {/* Quick Feature Highlights */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/70 w-full max-w-lg">
                <div>
                  <div className="text-xl font-bold text-foreground">640×640</div>
                  <div className="text-xs text-muted-foreground">YOLO11n Resolution</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-foreground">3 Classes</div>
                  <div className="text-xs text-muted-foreground">A / B / C Auto Sort</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-foreground">Live Video</div>
                  <div className="text-xs text-muted-foreground">ByteTrack Conveyor</div>
                </div>
              </div>
            </motion.div>

            {/* RIGHT SIDE: Fruit Processing Video */}
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: "easeOut" }}
              className="lg:col-span-6"
            >
              <div className="relative rounded-3xl border border-border/80 bg-slate-950 p-3 shadow-2xl shadow-primary/10">
                {/* Top Video Chrome */}
                <div className="flex items-center justify-between px-2 pb-2.5 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="font-semibold tracking-wide">
                      LIVE FRUIT PROCESSING LINE
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                      YOLO11n Active
                    </span>
                    <button
                      type="button"
                      onClick={togglePlayback}
                      aria-label={isPlaying ? "Pause video" : "Play video"}
                      className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-medium text-white transition-colors cursor-pointer"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="h-3 w-3" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3" />
                          <span>Play</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Video Player */}
                <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900 aspect-[16/10]">
                  <video
                    ref={videoRef}
                    src="/videos/fruit-processing.webm"
                    autoPlay
                    loop
                    muted
                    playsInline
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* Bottom Action Strip */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-2 text-xs text-slate-300">
                  <span className="text-slate-400">
                    Automated conveyor defect detection & multi-class routing
                  </span>
                  <div className="flex items-center gap-3">
                    <Link
                      href="/factory"
                      className="inline-flex items-center gap-1 font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
                    >
                      <Video className="h-3.5 w-3.5" />
                      <span>Open Factory Demo</span>
                    </Link>
                    <Link
                      href="/banana"
                      className="inline-flex items-center gap-1 font-semibold text-amber-300 hover:text-amber-200 transition-colors"
                    >
                      <span>🍌 BananaAI</span>
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Capabilities Section */}
      <section className="w-full py-12 md:py-20 bg-background">
        <div className="container mx-auto px-4 md:px-6 max-w-6xl">
          <div className="mx-auto grid items-center gap-6 py-6 lg:grid-cols-3 lg:gap-10">
            <div className="flex flex-col items-center justify-center space-y-4 text-center p-6 rounded-2xl border bg-card/50">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                <Zap className="h-7 w-7 text-primary" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold">YOLO11n Bounding Boxes</h3>
                <p className="text-muted-foreground text-sm">
                  Powered by Ultralytics YOLO11n at 640×640 resolution to
                  localize Fruit Rot and Mechanical Damage with visual bounding
                  boxes.
                </p>
              </div>
            </div>
            <div className="flex flex-col items-center justify-center space-y-4 text-center p-6 rounded-2xl border bg-card/50">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                <CheckCircle2 className="h-7 w-7 text-primary" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold">3-Class Grading</h3>
                <p className="text-muted-foreground text-sm">
                  Class A for healthy fruit (0 defects), Class B for 1–3 small
                  fruit rot spots, and Class C for severe or mechanical damage.
                </p>
              </div>
            </div>
            <div className="flex flex-col items-center justify-center space-y-4 text-center p-6 rounded-2xl border bg-card/50">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                <ShieldCheck className="h-7 w-7 text-primary" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold">Conveyor Automation</h3>
                <p className="text-muted-foreground text-sm">
                  Real-time 3-lane factory conveyor sorting routes each fruit
                  into Class A, B, or C bins with bounding-box inspection.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full border-t py-6 md:py-8 flex items-center justify-center mt-auto">
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} GUAVA AI. Built for modern agriculture.
        </p>
      </footer>
    </div>
  );
}

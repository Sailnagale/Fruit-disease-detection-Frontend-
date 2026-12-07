"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Play,
  Pause,
  Trash2,
  Package,
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { InteractiveFruitCompanion } from "@/components/InteractiveFruitCompanion";
import {
  GRADE_META,
  type GuavaAnalysisResult,
  type GuavaGrade,
} from "@/lib/guava";

type QueueItem = {
  id: string;
  file: File;
  preview: string;
};

type ProcessedItem = QueueItem & {
  result: GuavaAnalysisResult;
  grade: GuavaGrade;
};

type AnimationState = "idle" | "entering" | "scanning" | "exiting";

export default function FactoryDemoPage() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [history, setHistory] = useState<ProcessedItem[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);

  const [currentItem, setCurrentItem] = useState<QueueItem | null>(null);
  const [animationState, setAnimationState] = useState<AnimationState>("idle");
  const [currentResult, setCurrentResult] =
    useState<GuavaAnalysisResult | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [inspectedItem, setInspectedItem] = useState<ProcessedItem | null>(
    null
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  // 3-class stats
  const totalClassA = history.filter((h) => h.grade === "A").length;
  const totalClassB = history.filter((h) => h.grade === "B").length;
  const totalClassC = history.filter((h) => h.grade === "C").length;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const validFiles = Array.from(e.target.files).filter((f) =>
        ["image/jpeg", "image/png", "image/webp"].includes(f.type)
      );
      const newItems = validFiles.map((file) => ({
        id: Math.random().toString(36).substring(2, 9),
        file,
        preview: URL.createObjectURL(file),
      }));
      setQueue((prev) => [...prev, ...newItems]);
      setApiError(null);
      e.target.value = "";
    }
  };

  const clearData = () => {
    setQueue([]);
    setHistory([]);
    setCurrentItem(null);
    setAnimationState("idle");
    setCurrentResult(null);
    setApiError(null);
    setInspectedItem(null);
    setIsPlaying(false);
  };

  // Pick next item from queue
  useEffect(() => {
    if (!isPlaying) return;

    if (animationState === "idle" && queue.length > 0) {
      const nextItem = queue[0];
      setQueue((prev) => prev.slice(1));
      setCurrentItem(nextItem);
      setAnimationState("entering");
      setCurrentResult(null);
    } else if (animationState === "idle" && queue.length === 0 && !currentItem) {
      setIsPlaying(false);
    }
  }, [isPlaying, animationState, queue, currentItem]);

  // Entering -> Scanning
  useEffect(() => {
    if (animationState === "entering" && currentItem) {
      const timer = setTimeout(() => {
        setAnimationState("scanning");
      }, 1100);
      return () => clearTimeout(timer);
    }
  }, [animationState, currentItem]);

  // Scanning -> API /predict -> Exiting
  useEffect(() => {
    if (animationState === "scanning" && currentItem) {
      let isSubscribed = true;
      const analyze = async () => {
        const formData = new FormData();
        formData.append("file", currentItem.file);

        try {
          const API_URL =
            process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
          const res = await fetch(`${API_URL}/predict`, {
            method: "POST",
            body: formData,
          });

          if (!res.ok) {
            const errBody = await res.json().catch(() => ({}));
            throw new Error(errBody.detail || `API Error (${res.status})`);
          }
          const data: GuavaAnalysisResult = await res.json();
          if (isSubscribed) {
            setCurrentResult(data);
            setApiError(null);
            // Pause briefly inside scanner so user sees bounding boxes before diverting
            setTimeout(() => {
              if (isSubscribed) setAnimationState("exiting");
            }, 1100);
          }
        } catch (err) {
          console.error(err);
          if (isSubscribed) {
            setApiError(
              err instanceof Error
                ? err.message
                : "Could not reach backend /predict endpoint."
            );
            setIsPlaying(false);
            setQueue((prev) => [currentItem, ...prev]);
            setCurrentItem(null);
            setCurrentResult(null);
            setAnimationState("idle");
          }
        }
      };

      analyze();
      return () => {
        isSubscribed = false;
      };
    }
  }, [animationState, currentItem]);

  // Exiting -> Sound + Save to History + Idle
  useEffect(() => {
    if (animationState === "exiting" && currentItem && currentResult) {
      const grade: GuavaGrade = currentResult.grade || "C";

      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          if (grade === "A") {
            osc.type = "sine";
            osc.frequency.setValueAtTime(640, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(
              1280,
              ctx.currentTime + 0.12
            );
            gain.gain.setValueAtTime(0.18, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(
              0.01,
              ctx.currentTime + 0.22
            );
            osc.start();
            osc.stop(ctx.currentTime + 0.22);
          } else if (grade === "B") {
            osc.type = "triangle";
            osc.frequency.setValueAtTime(420, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(
              520,
              ctx.currentTime + 0.16
            );
            gain.gain.setValueAtTime(0.2, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(
              0.01,
              ctx.currentTime + 0.25
            );
            osc.start();
            osc.stop(ctx.currentTime + 0.25);
          } else {
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(160, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(
              60,
              ctx.currentTime + 0.28
            );
            gain.gain.setValueAtTime(0.25, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(
              0.01,
              ctx.currentTime + 0.3
            );
            osc.start();
            osc.stop(ctx.currentTime + 0.3);
          }

          osc.connect(gain);
          gain.connect(ctx.destination);
        }
      } catch (e) {
        console.error("Audio playback failed", e);
      }

      const timer = setTimeout(() => {
        setHistory((prev) => [
          {
            ...currentItem,
            result: currentResult,
            grade,
          },
          ...prev,
        ]);

        setCurrentItem(null);
        setCurrentResult(null);
        setAnimationState("idle");
      }, 1250);
      return () => clearTimeout(timer);
    }
  }, [animationState, currentItem, currentResult]);

  const activeGrade: GuavaGrade | null = currentResult?.grade ?? null;

  const getExitAnimation = () => {
    if (activeGrade === "A") {
      return { x: 260, y: -150, scale: 0.52, opacity: 0, rotate: 8 };
    }
    if (activeGrade === "B") {
      return { x: 260, y: 0, scale: 0.52, opacity: 0, rotate: 0 };
    }
    return { x: 260, y: 150, scale: 0.52, opacity: 0, rotate: -8 };
  };

  return (
    <div className="container max-w-7xl mx-auto py-8 px-4 flex flex-col min-h-[calc(100vh-4rem)]">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div className="flex items-center gap-4">
          <InteractiveFruitCompanion
            variant="guava"
            size="lg"
            hoverMessage="Conveyor Chief Guava! 🌿"
          />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Factory Conveyor Sorting
            </h1>
            <p className="text-muted-foreground">
              3-Class automated guava sorting with YOLO11n defect bounding boxes
              (Class A Healthy, Class B Minor Rot, Class C Damaged).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            accept="image/jpeg, image/png, image/webp"
            multiple
          />
          <input
            type="file"
            ref={folderInputRef}
            onChange={handleFileChange}
            className="hidden"
            accept="image/jpeg, image/png, image/webp"
            {...({ webkitdirectory: "true", directory: "true" } as Record<
              string,
              string
            >)}
          />
          <Button
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadCloud className="mr-2 h-4 w-4" />
            Add Images
          </Button>
          <Button
            variant="outline"
            onClick={() => folderInputRef.current?.click()}
          >
            <UploadCloud className="mr-2 h-4 w-4" />
            Upload Folder
          </Button>
          <Button
            variant={isPlaying ? "secondary" : "default"}
            onClick={() => {
              setApiError(null);
              setIsPlaying(!isPlaying);
            }}
            disabled={
              queue.length === 0 && animationState === "idle" && !currentItem
            }
          >
            {isPlaying ? (
              <Pause className="mr-2 h-4 w-4" />
            ) : (
              <Play className="mr-2 h-4 w-4" />
            )}
            {isPlaying ? "Pause System" : "Start System"}
          </Button>
          <Button variant="destructive" onClick={clearData}>
            <Trash2 className="mr-2 h-4 w-4" />
            Clear Data
          </Button>
        </div>
      </div>

      {apiError && (
        <div className="mb-4 p-3 rounded-lg border border-destructive/40 bg-destructive/10 text-destructive text-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{apiError}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setApiError(null)}
            className="h-7 px-2"
          >
            Dismiss
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1">
        {/* Main 3-Class Conveyor Area */}
        <Card className="lg:col-span-3 flex flex-col bg-slate-900 border-slate-800 text-slate-100 overflow-hidden relative min-h-[540px]">
          <CardHeader className="border-b border-slate-800 bg-slate-950/60 pb-4 z-40">
            <CardTitle className="flex justify-between items-center text-lg font-medium flex-wrap gap-2">
              <span className="flex items-center gap-2">
                <span
                  className={`h-3 w-3 rounded-full ${
                    isPlaying ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                  }`}
                />
                3-Lane Sorting Conveyor (YOLO11n)
              </span>
              <div className="flex items-center gap-4 text-xs font-normal text-slate-400">
                <span>Queue: {queue.length} items</span>
                <span>Processed: {history.length}</span>
              </div>
            </CardTitle>
          </CardHeader>

          <CardContent className="flex-1 relative p-0 flex items-center justify-center overflow-hidden min-h-[480px]">
            {/* Incoming Main Belt (Left to Center Scanner) */}
            <div className="absolute left-0 right-[58%] top-1/2 -mt-14 h-28 bg-slate-800 border-y-4 border-slate-700 flex overflow-hidden">
              <motion.div
                className="flex w-[200%]"
                animate={{ x: isPlaying ? ["-50%", "0%"] : 0 }}
                transition={{ repeat: Infinity, ease: "linear", duration: 1.8 }}
              >
                {Array.from({ length: 24 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-full w-4 bg-slate-900/50 mx-6 shrink-0"
                  />
                ))}
              </motion.div>
            </div>

            {/* 3 Diverter Lanes SVG from Scanner (42%, 50%) to 3 Output Bins */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none z-10"
              viewBox="0 0 1000 500"
              preserveAspectRatio="none"
            >
              {/* Class A Lane (Top Right) */}
              <path
                d="M 420 250 C 560 250, 620 90, 770 90"
                fill="none"
                stroke={
                  animationState === "exiting" && activeGrade === "A"
                    ? "#10b981"
                    : "#1e293b"
                }
                strokeWidth={
                  animationState === "exiting" && activeGrade === "A" ? 10 : 6
                }
                strokeDasharray="14 10"
              />
              {/* Class B Lane (Middle Right) */}
              <path
                d="M 420 250 L 770 250"
                fill="none"
                stroke={
                  animationState === "exiting" && activeGrade === "B"
                    ? "#f59e0b"
                    : "#1e293b"
                }
                strokeWidth={
                  animationState === "exiting" && activeGrade === "B" ? 10 : 6
                }
                strokeDasharray="14 10"
              />
              {/* Class C Lane (Bottom Right) */}
              <path
                d="M 420 250 C 560 250, 620 410, 770 410"
                fill="none"
                stroke={
                  animationState === "exiting" && activeGrade === "C"
                    ? "#f43f5e"
                    : "#1e293b"
                }
                strokeWidth={
                  animationState === "exiting" && activeGrade === "C" ? 10 : 6
                }
                strokeDasharray="14 10"
              />
            </svg>

            {/* Bin 1: Class A (Healthy) - Top Right */}
            <div
              className={`absolute right-6 top-6 h-32 w-44 rounded-xl border-2 flex flex-col items-center justify-center p-3 z-10 transition-all ${
                animationState === "exiting" && activeGrade === "A"
                  ? "bg-emerald-900/70 border-emerald-400 scale-105 shadow-[0_0_24px_rgba(16,185,129,0.45)]"
                  : "bg-emerald-950/50 border-emerald-700/70"
              }`}
            >
              <Package className="h-7 w-7 text-emerald-400 mb-1" />
              <span className="text-emerald-400 font-bold tracking-wider uppercase text-sm">
                Class A
              </span>
              <span className="text-[11px] text-emerald-200/80 text-center">
                Healthy (0 defects)
              </span>
              <span className="mt-1 text-xs font-mono bg-emerald-900/80 px-2 py-0.5 rounded text-emerald-300">
                Count: {totalClassA}
              </span>
            </div>

            {/* Bin 2: Class B (Minor Fruit Rot) - Middle Right */}
            <div
              className={`absolute right-6 top-1/2 -mt-16 h-32 w-44 rounded-xl border-2 flex flex-col items-center justify-center p-3 z-10 transition-all ${
                animationState === "exiting" && activeGrade === "B"
                  ? "bg-amber-900/70 border-amber-400 scale-105 shadow-[0_0_24px_rgba(245,158,11,0.45)]"
                  : "bg-amber-950/50 border-amber-700/70"
              }`}
            >
              <AlertTriangle className="h-7 w-7 text-amber-400 mb-1" />
              <span className="text-amber-400 font-bold tracking-wider uppercase text-sm">
                Class B
              </span>
              <span className="text-[11px] text-amber-200/80 text-center">
                1–3 Small Rot Spots
              </span>
              <span className="mt-1 text-xs font-mono bg-amber-900/80 px-2 py-0.5 rounded text-amber-300">
                Count: {totalClassB}
              </span>
            </div>

            {/* Bin 3: Class C (Damaged / Reject) - Bottom Right */}
            <div
              className={`absolute right-6 bottom-6 h-32 w-44 rounded-xl border-2 flex flex-col items-center justify-center p-3 z-10 transition-all ${
                animationState === "exiting" && activeGrade === "C"
                  ? "bg-rose-900/70 border-rose-400 scale-105 shadow-[0_0_24px_rgba(244,63,94,0.45)]"
                  : "bg-rose-950/50 border-rose-700/70"
              }`}
            >
              <Trash2 className="h-7 w-7 text-rose-400 mb-1" />
              <span className="text-rose-400 font-bold tracking-wider uppercase text-sm">
                Class C
              </span>
              <span className="text-[11px] text-rose-200/80 text-center">
                Mech. / Severe Damage
              </span>
              <span className="mt-1 text-xs font-mono bg-rose-900/80 px-2 py-0.5 rounded text-rose-300">
                Count: {totalClassC}
              </span>
            </div>

            {/* AI Scanner Frame at 42% horizontal, 50% vertical */}
            <div className="absolute left-[42%] top-1/2 -ml-24 -mt-24 w-48 h-48 border-2 border-blue-500/60 rounded-xl z-20 pointer-events-none flex items-center justify-center bg-slate-950/30">
              {animationState === "scanning" && !currentResult && (
                <motion.div
                  className="w-full h-1 bg-blue-400 shadow-[0_0_15px_3px_rgba(59,130,246,0.8)]"
                  initial={{ y: -90 }}
                  animate={{ y: 90 }}
                  transition={{
                    repeat: Infinity,
                    duration: 0.75,
                    ease: "linear",
                    repeatType: "reverse",
                  }}
                />
              )}
              <div className="absolute -top-8 bg-slate-900/90 px-3 py-1 rounded text-xs font-mono text-blue-400 border border-blue-500/40 whitespace-nowrap">
                YOLO11n SCANNER
              </div>

              {currentResult && (
                <div
                  className={`absolute -bottom-9 px-3 py-1 rounded-full text-xs font-bold border shadow-lg whitespace-nowrap ${
                    currentResult.grade === "A"
                      ? "bg-emerald-950 text-emerald-300 border-emerald-500/60"
                      : currentResult.grade === "B"
                      ? "bg-amber-950 text-amber-300 border-amber-500/60"
                      : "bg-rose-950 text-rose-300 border-rose-500/60"
                  }`}
                >
                  {currentResult.class} • {currentResult.summary.total_detections}{" "}
                  box{currentResult.summary.total_detections === 1 ? "" : "es"}
                </div>
              )}
            </div>

            {/* Active Item on Belt */}
            <AnimatePresence>
              {currentItem && (
                <motion.div
                  key={currentItem.id}
                  className="absolute left-[42%] top-1/2 -ml-20 -mt-20 w-40 h-40 bg-slate-950 rounded-lg shadow-2xl p-1.5 z-30 border border-slate-700"
                  initial={{ x: -420, y: 0, rotate: -6, opacity: 0 }}
                  animate={
                    animationState === "entering"
                      ? { x: 0, y: 0, rotate: 0, opacity: 1 }
                      : animationState === "scanning"
                      ? { x: 0, y: 0, rotate: 0, opacity: 1 }
                      : animationState === "exiting"
                      ? getExitAnimation()
                      : {}
                  }
                  transition={{
                    duration: animationState === "scanning" ? 0.2 : 1.05,
                    ease: "easeInOut",
                  }}
                >
                  <img
                    src={
                      currentResult?.annotated_image_base64
                        ? `data:image/jpeg;base64,${currentResult.annotated_image_base64}`
                        : currentItem.preview
                    }
                    alt="Active Guava"
                    className="w-full h-full object-contain rounded bg-black"
                  />

                  {currentResult && (
                    <div
                      className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[11px] font-bold shadow ${
                        currentResult.grade === "A"
                          ? "bg-emerald-600 text-white"
                          : currentResult.grade === "B"
                          ? "bg-amber-500 text-slate-950"
                          : "bg-rose-600 text-white"
                      }`}
                    >
                      {currentResult.class}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        {/* Dashboard Sidebar */}
        <Card className="flex flex-col h-[580px]">
          <CardHeader>
            <CardTitle className="text-lg">Batch Summary</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col gap-5 overflow-hidden">
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-emerald-50 dark:bg-emerald-950/30 p-3 rounded-lg border border-emerald-200 dark:border-emerald-900 flex flex-col items-center text-center">
                <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {totalClassA}
                </span>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold uppercase">
                  Class A
                </span>
              </div>
              <div className="bg-amber-50 dark:bg-amber-950/30 p-3 rounded-lg border border-amber-200 dark:border-amber-900 flex flex-col items-center text-center">
                <span className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {totalClassB}
                </span>
                <span className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold uppercase">
                  Class B
                </span>
              </div>
              <div className="bg-rose-50 dark:bg-rose-950/30 p-3 rounded-lg border border-rose-200 dark:border-rose-900 flex flex-col items-center text-center">
                <span className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                  {totalClassC}
                </span>
                <span className="text-[11px] text-rose-700 dark:text-rose-300 font-semibold uppercase">
                  Class C
                </span>
              </div>
            </div>

            <div className="flex flex-col flex-1 overflow-hidden">
              <h3 className="text-sm font-semibold mb-3 flex items-center justify-between">
                <span className="flex items-center">
                  <FileText className="mr-2 h-4 w-4" /> Recent Processing
                </span>
                {history.length > 0 && (
                  <span className="text-[11px] font-normal text-muted-foreground">
                    Click to inspect boxes
                  </span>
                )}
              </h3>
              <div className="flex-1 overflow-y-auto pr-1 space-y-2.5">
                {history.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    Upload guava images and click Start System.
                  </p>
                ) : (
                  history.map((item) => {
                    const meta = GRADE_META[item.grade];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setInspectedItem(item)}
                        className="w-full text-left flex items-center gap-3 p-2 border rounded-md bg-muted/30 hover:bg-muted/60 transition-colors"
                      >
                        <img
                          src={
                            item.result.annotated_image_base64
                              ? `data:image/jpeg;base64,${item.result.annotated_image_base64}`
                              : item.preview
                          }
                          className="h-12 w-12 rounded object-cover border bg-black shrink-0"
                          alt="Sorted guava"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[11px] font-bold px-1.5 py-0.5 rounded border ${meta.badgeClass}`}
                            >
                              {item.result.class}
                            </span>
                            <span className="text-xs font-medium truncate">
                              {item.result.label}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-1 truncate">
                            {item.result.summary.total_detections} boxes • Conf{" "}
                            {(item.result.confidence * 100).toFixed(0)}%
                          </p>
                        </div>
                        <div className="shrink-0">
                          {item.grade === "A" ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                          ) : item.grade === "B" ? (
                            <AlertTriangle className="h-5 w-5 text-amber-500" />
                          ) : (
                            <AlertCircle className="h-5 w-5 text-rose-500" />
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bounding Box Inspection Modal */}
      {inspectedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setInspectedItem(null)}
        >
          <Card
            className="w-full max-w-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b">
              <div>
                <CardTitle className="text-lg">
                  {inspectedItem.result.class} — {inspectedItem.result.label}
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {inspectedItem.result.reason}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setInspectedItem(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="rounded-lg overflow-hidden bg-slate-950 flex justify-center">
                <img
                  src={`data:image/jpeg;base64,${inspectedItem.result.annotated_image_base64}`}
                  alt="Bounding Box Preview"
                  className="max-h-[360px] w-auto object-contain"
                />
              </div>
              {inspectedItem.result.detections.length > 0 && (
                <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto">
                  {inspectedItem.result.detections.map((d) => (
                    <div
                      key={d.id}
                      className="text-xs p-2 rounded border bg-muted/40 flex justify-between"
                    >
                      <span className="font-medium">
                        #{d.id} {d.display_name}
                      </span>
                      <span className="text-muted-foreground">
                        {(d.confidence * 100).toFixed(0)}% ({d.area_percent}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

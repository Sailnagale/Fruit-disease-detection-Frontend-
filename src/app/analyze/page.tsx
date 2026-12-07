"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { AnimatedGuava, type GuavaAnalysisState } from "@/components/AnimatedGuava";
import { InteractiveFruitCompanion } from "@/components/InteractiveFruitCompanion";
import {
  UploadCloud,
  Image as ImageIcon,
  X,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Eye,
  Download,
  Box,
  Sparkles,
} from "lucide-react";
import {
  GRADE_META,
  type GuavaAnalysisResult,
  type GuavaHistoryItem,
} from "@/lib/guava";

export default function AnalyzePage() {
  const [state, setState] = useState<GuavaAnalysisState>("EMPTY");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<GuavaAnalysisResult | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [progress, setProgress] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      processSelectedFile(selectedFile);
    }
  };

  const processSelectedFile = (selectedFile: File) => {
    setState("VALIDATING");

    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(selectedFile.type)) {
      setErrorMsg(
        "Unsupported file format. Please upload a JPG, PNG, or WEBP image."
      );
      setState("ERROR");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setErrorMsg("Image exceeds the 10 MB limit.");
      setState("ERROR");
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreview(objectUrl);
    setFile(selectedFile);
    setShowOriginal(false);
    setState("IMAGE_SELECTED");
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (state !== "EMPTY" && state !== "ERROR") return;

    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      processSelectedFile(droppedFile);
    }
  };

  const analyzeImage = async () => {
    if (!file) return;

    setState("UPLOADING");
    setProgress(10);

    const formData = new FormData();
    formData.append("file", file);

    try {
      setTimeout(() => setProgress(40), 260);

      const API_URL =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const response = await fetch(`${API_URL}/predict`, {
        method: "POST",
        body: formData,
      });

      setState("ANALYZING");
      setProgress(75);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({
          detail:
            "Analysis service is temporarily unavailable. Please try again.",
        }));
        throw new Error(errorData.detail || "Failed to analyze image");
      }

      const data: GuavaAnalysisResult = await response.json();
      setProgress(100);
      setResult(data);
      setShowOriginal(false);

      const historyItem: GuavaHistoryItem = {
        id: Date.now().toString(),
        result: data.class,
        grade: data.grade,
        label: data.label,
        reason: data.reason,
        detections_count: data.summary?.total_detections ?? data.detections.length,
        confidence: data.confidence,
        date: new Date().toISOString(),
        preview,
      };

      try {
        const existingHistory = JSON.parse(
          localStorage.getItem("guava_history") || "[]"
        );
        localStorage.setItem(
          "guava_history",
          JSON.stringify([historyItem, ...existingHistory].slice(0, 50))
        );
      } catch (e) {
        console.error("Could not save to localStorage", e);
      }

      setTimeout(() => setState("RESULT"), 240);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "An unexpected error occurred."
      );
      setState("ERROR");
    }
  };

  const resetState = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setErrorMsg(null);
    setShowOriginal(false);
    setProgress(0);
    setState("EMPTY");
  };

  const downloadAnnotated = () => {
    if (!result?.annotated_image_base64) return;
    const link = document.createElement("a");
    link.href = `data:image/jpeg;base64,${result.annotated_image_base64}`;
    link.download = `guava_${result.grade}_annotated.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const gradeMeta = result ? GRADE_META[result.grade] : null;

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4 flex-1 flex flex-col">
      <div className="mb-8 flex items-center gap-4">
        <InteractiveFruitCompanion
          variant="guava"
          size="lg"
          hoverMessage="Guava Vision Ready! Click to spin"
        />
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-1">
            Analysis Workspace
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base">
            Upload a guava image for YOLO11n defect detection (Fruit Rot &
            Mechanical Damage) and Class A / B / C grading.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start flex-1">
        {/* LEFT: Analysis Panel */}
        <div className="lg:col-span-7 flex flex-col justify-center min-h-[440px]">
          <AnimatePresence mode="wait">
            {/* EMPTY STATE */}
            {state === "EMPTY" && (
              <motion.div
                key="state-empty"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.18 }}
                className="w-full"
              >
                <Card
                  className="w-full border-dashed border-2 bg-muted/30 hover:bg-muted/50 hover:border-primary/50 transition-all duration-300 cursor-pointer group"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                >
                  <CardContent className="flex flex-col items-center justify-center py-20 text-center">
                    <motion.div
                      className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary/15 transition-colors"
                      whileHover={{ scale: 1.08, y: -3 }}
                      transition={{ type: "spring", stiffness: 360, damping: 18 }}
                    >
                      <UploadCloud className="h-10 w-10 text-primary" />
                    </motion.div>
                    <h3 className="text-xl font-semibold mb-2">
                      Drag & Drop Guava Image
                    </h3>
                    <p className="text-muted-foreground mb-5 text-sm">
                      or click below to browse from your device
                    </p>
                    <Button
                      type="button"
                      size="lg"
                      className="mb-5 rounded-full px-6"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                    >
                      <UploadCloud className="mr-2 h-4 w-4" />
                      Browse Image
                    </Button>
                    <div className="flex items-center text-xs text-muted-foreground bg-background px-3 py-1 rounded-full border">
                      <ImageIcon className="h-3 w-3 mr-2" />
                      JPG / PNG / WEBP up to 10 MB
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* IMAGE SELECTED STATE */}
            {state === "IMAGE_SELECTED" && preview && (
              <motion.div
                key="state-selected"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.18 }}
                className="w-full space-y-5"
              >
                <div className="relative rounded-2xl overflow-hidden border bg-black/5 aspect-video flex items-center justify-center shadow-sm">
                  <img
                    src={preview}
                    alt="Selected Guava"
                    className="max-h-full max-w-full object-contain"
                  />
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-4 right-4 rounded-full shadow-md"
                    onClick={resetState}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={resetState}>
                    Cancel
                  </Button>
                  <Button size="lg" onClick={analyzeImage} className="px-8">
                    <Sparkles className="mr-2 h-4 w-4" />
                    Analyze Image
                  </Button>
                </div>
              </motion.div>
            )}

            {/* LOADING STATES */}
            {(state === "VALIDATING" ||
              state === "UPLOADING" ||
              state === "ANALYZING") && (
              <motion.div
                key="state-loading"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.18 }}
                className="w-full"
              >
                <Card className="w-full shadow-lg">
                  <CardContent className="py-12 px-8 flex flex-col items-center text-center space-y-8">
                    <div className="relative flex items-center justify-center w-24 h-24">
                      <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
                      <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                      <RefreshCw className="h-8 w-8 text-primary animate-pulse" />
                    </div>

                    <div className="space-y-4 w-full">
                      <h3 className="text-xl font-semibold">
                        {state === "VALIDATING" && "Validating image..."}
                        {state === "UPLOADING" && "Uploading to server..."}
                        {state === "ANALYZING" && "Running YOLO11n detection..."}
                      </h3>

                      <Progress value={progress} className="h-2 w-full" />

                      <div className="text-sm text-muted-foreground flex flex-col items-start space-y-2 max-w-[220px] mx-auto">
                        <div className="flex items-center w-full justify-between">
                          <span>Preparing 640×640 input</span>
                          {state === "UPLOADING" || state === "ANALYZING" ? (
                            <CheckCircle2 className="h-4 w-4 text-primary" />
                          ) : (
                            <span className="w-4 h-4 rounded-full border-2 border-muted-foreground"></span>
                          )}
                        </div>
                        <div className="flex items-center w-full justify-between">
                          <span>Detecting defect boxes</span>
                          {state === "ANALYZING" ? (
                            <div className="w-4 h-4 rounded-full bg-primary animate-pulse"></div>
                          ) : (
                            <span className="w-4 h-4 rounded-full border-2 border-muted-foreground"></span>
                          )}
                        </div>
                        <div className="flex items-center w-full justify-between text-muted-foreground/50">
                          <span>Assigning Grade A / B / C</span>
                          <span className="w-4 h-4 rounded-full border-2 border-muted-foreground/50"></span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* RESULT STATE */}
            {state === "RESULT" && result && preview && gradeMeta && (
              <motion.div
                key="state-result"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.2 }}
                className="w-full space-y-6"
              >
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-bold text-primary tracking-widest uppercase">
                      Detection Complete
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${gradeMeta.badgeClass}`}
                    >
                      Grade {result.grade}
                    </span>
                  </div>
                  <h2 className="text-3xl font-extrabold mb-1">
                    {result.class} — {result.label}
                  </h2>
                  <p className="text-muted-foreground text-sm">{result.reason}</p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                      <Box className="h-4 w-4 text-primary" />
                      {showOriginal ? "Original Image" : "YOLO11n Bounding Boxes"}
                    </h3>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowOriginal((prev) => !prev)}
                      >
                        <Eye className="h-3.5 w-3.5 mr-1.5" />
                        {showOriginal ? "Show Boxes" : "Original"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={downloadAnnotated}
                      >
                        <Download className="h-3.5 w-3.5 mr-1.5" />
                        Save
                      </Button>
                    </div>
                  </div>

                  <div className="rounded-xl overflow-hidden border bg-slate-950/90 flex items-center justify-center p-2 min-h-[260px]">
                    <img
                      src={
                        showOriginal
                          ? preview
                          : `data:image/jpeg;base64,${result.annotated_image_base64}`
                      }
                      alt="Analyzed Guava with Bounding Boxes"
                      className="max-h-[380px] w-auto rounded-lg object-contain"
                    />
                  </div>

                  <div className="flex items-center gap-4 text-xs text-muted-foreground px-1">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-amber-500 inline-block" />
                      fruit_rot (0)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-rose-600 inline-block" />
                      mechanical_damage (1)
                    </span>
                    <span className="ml-auto">{result.architecture}</span>
                  </div>
                </div>

                <Card className={`shadow-sm ${gradeMeta.borderClass}`}>
                  <CardContent className="p-6 space-y-5">
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="font-medium text-sm">
                          {result.detections.length === 0
                            ? "Healthy Score (0 Defects)"
                            : "Peak Detection Confidence"}
                        </span>
                        <span className="font-bold">
                          {(result.confidence * 100).toFixed(1)}%
                        </span>
                      </div>
                      <Progress value={result.confidence * 100} className="h-2.5" />
                    </div>

                    <div className="grid grid-cols-3 gap-3 pt-3 border-t text-center">
                      <div className="rounded-lg bg-muted/50 p-3">
                        <div className="text-xl font-bold">
                          {result.summary.total_detections}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          Total Boxes
                        </div>
                      </div>
                      <div className="rounded-lg bg-amber-500/10 p-3">
                        <div className="text-xl font-bold text-amber-600 dark:text-amber-400">
                          {result.summary.fruit_rot_count}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          Fruit Rot
                        </div>
                      </div>
                      <div className="rounded-lg bg-rose-500/10 p-3">
                        <div className="text-xl font-bold text-rose-600 dark:text-rose-400">
                          {result.summary.mechanical_damage_count}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          Mech. Damage
                        </div>
                      </div>
                    </div>

                    {result.detections.length > 0 ? (
                      <div className="space-y-2 pt-3 border-t max-h-48 overflow-y-auto pr-1">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Detected Bounding Boxes
                        </p>
                        {result.detections.map((det) => (
                          <div
                            key={det.id}
                            className="flex items-center justify-between text-xs p-2 rounded-md bg-muted/40 border"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-2.5 w-2.5 rounded-full ${
                                  det.class_name === "fruit_rot"
                                    ? "bg-amber-500"
                                    : "bg-rose-600"
                                }`}
                              />
                              <span className="font-medium">
                                #{det.id} {det.display_name}
                              </span>
                              {det.class_name === "fruit_rot" && (
                                <span className="px-1.5 py-0.5 rounded bg-background border text-[10px] text-muted-foreground">
                                  {det.is_small ? "Small" : "Large"}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 text-muted-foreground">
                              <span>{det.area_percent.toFixed(2)}% area</span>
                              <span className="font-semibold text-foreground">
                                {(det.confidence * 100).toFixed(1)}%
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="pt-3 border-t text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>
                          0 defect detections found — classified as Class A
                          (Healthy).
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <div className="flex gap-4 pt-1">
                  <Button onClick={resetState} size="lg" className="flex-1">
                    Analyze Another
                  </Button>
                </div>
              </motion.div>
            )}

            {/* ERROR STATE */}
            {state === "ERROR" && (
              <motion.div
                key="state-error"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                className="w-full"
              >
                <Card className="w-full border-destructive/50 shadow-md">
                  <CardContent className="py-10 px-6 flex flex-col items-center text-center space-y-6">
                    <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
                      <AlertCircle className="h-8 w-8" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-bold">Analysis Failed</h3>
                      <p className="text-muted-foreground">{errorMsg}</p>
                    </div>
                    <Button onClick={resetState} variant="outline" className="mt-2">
                      Try Again
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* RIGHT: Animated Guava Showcase */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <AnimatedGuava state={state} result={result} />
        </div>
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/jpeg, image/png, image/webp"
      />
    </div>
  );
}

"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import {
  Video,
  Camera,
  Play,
  Pause,
  Square,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { GRADE_META, type GuavaDetection, type GuavaGrade } from "@/lib/guava";
import { InteractiveFruitCompanion } from "@/components/InteractiveFruitCompanion";

type GuavaLiveFrameResult = {
  class: string;
  grade: GuavaGrade;
  label: string;
  reason?: string;
  confidence: number;
  detections: GuavaDetection[];
  summary: {
    total_detections: number;
    fruit_rot_count: number;
    mechanical_damage_count: number;
    total_defect_area_percent: number;
  };
  image_size?: { width: number; height: number };
};

type GuavaTimelineFrame = {
  frame_index: number;
  time_sec: number;
  grade: GuavaGrade;
  class: string;
  label: string;
  summary: {
    total_detections: number;
    fruit_rot_count: number;
    mechanical_damage_count: number;
    total_defect_area_percent: number;
  };
  confidence: number;
  detections: GuavaDetection[];
};

type GuavaVideoInspectResult = {
  filename: string;
  architecture: string;
  total_frames_processed: number;
  sampled_frames_count: number;
  fps?: number;
  video_size?: { width: number; height: number };
  overall_grade: GuavaGrade;
  grades_summary: { A: number; B: number; C: number };
  total_fruit_rot_detections: number;
  total_mechanical_damage_detections: number;
  frame_timeline: GuavaTimelineFrame[];
  sampled_frames: Array<{
    frame_index: number;
    time_sec: number;
    grade: GuavaGrade;
    class: string;
    label: string;
    total_detections: number;
    fruit_rot_count: number;
    mechanical_damage_count: number;
    confidence: number;
  }>;
  annotated_frames_base64: string[];
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function drawGuavaBoxes(
  canvas: HTMLCanvasElement | null,
  detections: GuavaDetection[] | undefined,
  w: number,
  h: number
) {
  if (!canvas || w <= 0 || h <= 0) return;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);
  if (!detections || detections.length === 0) return;

  const lineWidth = Math.max(2, Math.round(Math.max(w, h) / 240));
  const fontSize = Math.max(12, Math.min(20, Math.round(Math.max(w, h) / 42)));

  detections.forEach((d) => {
    const [x1, y1, x2, y2] = d.box;
    const bw = x2 - x1;
    const bh = y2 - y1;

    const color = d.class_name === "fruit_rot" ? "#f59e0b" : "#ef4444";
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(x1, y1, bw, bh);

    ctx.font = `bold ${fontSize}px sans-serif`;
    const text = `${d.display_name} ${(d.confidence * 100).toFixed(0)}%`;
    const textWidth = ctx.measureText(text).width;
    const labelH = fontSize + 8;
    const labelY = y1 - labelH >= 0 ? y1 - labelH : y1;

    ctx.fillStyle = color;
    ctx.fillRect(x1, labelY, textWidth + 10, labelH);

    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, x1 + 5, labelY + fontSize);
  });
}

function getSyncedGuavaFrame(
  timeline: GuavaTimelineFrame[],
  t: number,
  vidW: number,
  vidH: number
): { frame: GuavaTimelineFrame; index: number; detections: GuavaDetection[] } | null {
  if (!timeline || timeline.length === 0) return null;

  if (t <= timeline[0].time_sec || timeline.length === 1) {
    return { frame: timeline[0], index: 0, detections: timeline[0].detections };
  }
  const lastIdx = timeline.length - 1;
  if (t >= timeline[lastIdx].time_sec) {
    return {
      frame: timeline[lastIdx],
      index: lastIdx,
      detections: timeline[lastIdx].detections,
    };
  }

  // Binary search for surrounding frames [lo, lo + 1]
  let lo = 0;
  let hi = lastIdx;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (timeline[mid].time_sec <= t) lo = mid;
    else hi = mid;
  }

  const f0 = timeline[lo];
  const f1 = timeline[lo + 1];
  const span = f1.time_sec - f0.time_sec;
  const alpha = span > 0 ? Math.max(0, Math.min(1, (t - f0.time_sec) / span)) : 0;
  const nearestIdx = alpha < 0.5 ? lo : lo + 1;

  if (span > 0.6) {
    return {
      frame: timeline[nearestIdx],
      index: nearestIdx,
      detections: timeline[nearestIdx].detections,
    };
  }

  // Interpolate by stabilized temporal track_id first, then same-class proximity
  const byTrack1 = new Map<number, number>();
  f1.detections.forEach((d, idx) => {
    if (d.track_id !== undefined && d.track_id !== null) {
      byTrack1.set(d.track_id, idx);
    }
  });

  const maxDist = Math.hypot(vidW, vidH) * 0.16;
  const usedNext = new Set<number>();
  const interpolated: GuavaDetection[] = [];

  for (const d0 of f0.detections) {
    let bestIdx = -1;
    if (d0.track_id !== undefined && d0.track_id !== null) {
      const tidIdx = byTrack1.get(d0.track_id);
      if (tidIdx !== undefined && !usedNext.has(tidIdx)) {
        bestIdx = tidIdx;
      }
    }

    if (bestIdx < 0) {
      const c0x = (d0.box[0] + d0.box[2]) * 0.5;
      const c0y = (d0.box[1] + d0.box[3]) * 0.5;
      let bestDist = maxDist;

      for (let j = 0; j < f1.detections.length; j++) {
        if (usedNext.has(j)) continue;
        const d1 = f1.detections[j];
        if (d1.class_name !== d0.class_name) continue;
        const c1x = (d1.box[0] + d1.box[2]) * 0.5;
        const c1y = (d1.box[1] + d1.box[3]) * 0.5;
        const dist = Math.hypot(c1x - c0x, c1y - c0y);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = j;
        }
      }
    }

    if (bestIdx >= 0) {
      usedNext.add(bestIdx);
      const d1 = f1.detections[bestIdx];
      interpolated.push({
        ...(alpha < 0.5 ? d0 : d1),
        box: [
          d0.box[0] + (d1.box[0] - d0.box[0]) * alpha,
          d0.box[1] + (d1.box[1] - d0.box[1]) * alpha,
          d0.box[2] + (d1.box[2] - d0.box[2]) * alpha,
          d0.box[3] + (d1.box[3] - d0.box[3]) * alpha,
        ],
      });
    } else if (alpha < 0.5) {
      interpolated.push(d0);
    }
  }

  if (alpha >= 0.5) {
    for (let j = 0; j < f1.detections.length; j++) {
      if (!usedNext.has(j)) {
        interpolated.push(f1.detections[j]);
      }
    }
  }

  return {
    frame: timeline[nearestIdx],
    index: nearestIdx,
    detections: interpolated,
  };
}

export default function GuavaVideoPage() {
  const [subTab, setSubTab] = useState<"video" | "camera">("video");

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoIsPlaying, setVideoIsPlaying] = useState(false);
  const [videoPlaybackError, setVideoPlaybackError] = useState(false);
  const [videoLiveStats, setVideoLiveStats] =
    useState<GuavaTimelineFrame | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoResult, setVideoResult] =
    useState<GuavaVideoInspectResult | null>(null);

  // Fallback frame player state
  const [fallbackFrameIdx, setFallbackFrameIdx] = useState(0);
  const [fallbackPlaying, setFallbackPlaying] = useState(true);

  const videoInputRef = useRef<HTMLInputElement>(null);
  const uploadedVideoRef = useRef<HTMLVideoElement>(null);
  const uploadedCanvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimelineIdxRef = useRef<number>(-1);

  // Live webcam state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraStats, setCameraStats] = useState<GuavaLiveFrameResult | null>(
    null
  );
  const camVideoRef = useRef<HTMLVideoElement>(null);
  const camCanvasRef = useRef<HTMLCanvasElement>(null);
  const camOffscreenRef = useRef<HTMLCanvasElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const camLoopRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const camActiveRef = useRef(false);
  const camInFlightRef = useRef(false);

  const renderSyncedFrame = useCallback(() => {
    const video = uploadedVideoRef.current;
    const canvas = uploadedCanvasRef.current;
    if (!video || !canvas || !videoResult?.frame_timeline?.length) return;

    const w = video.videoWidth || videoResult.video_size?.width || 0;
    const h = video.videoHeight || videoResult.video_size?.height || 0;
    if (w <= 0 || h <= 0) return;

    const synced = getSyncedGuavaFrame(
      videoResult.frame_timeline,
      video.currentTime,
      w,
      h
    );
    if (!synced) return;

    const srcW = videoResult.video_size?.width || w;
    const srcH = videoResult.video_size?.height || h;
    const scaleX = srcW > 0 ? w / srcW : 1;
    const scaleY = srcH > 0 ? h / srcH : 1;

    const scaledDetections =
      scaleX === 1 && scaleY === 1
        ? synced.detections
        : synced.detections.map((d) => ({
            ...d,
            box: [
              d.box[0] * scaleX,
              d.box[1] * scaleY,
              d.box[2] * scaleX,
              d.box[3] * scaleY,
            ] as [number, number, number, number],
          }));

    drawGuavaBoxes(canvas, scaledDetections, w, h);

    if (lastTimelineIdxRef.current !== synced.index) {
      lastTimelineIdxRef.current = synced.index;
      setVideoLiveStats(synced.frame);
    }
  }, [videoResult]);

  const stopSyncRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  // Exact 60fps requestAnimationFrame loop locked to video.currentTime
  useEffect(() => {
    if (!videoResult?.frame_timeline?.length || videoPlaybackError) {
      stopSyncRaf();
      return;
    }

    lastTimelineIdxRef.current = -1;
    renderSyncedFrame();

    // Auto-start playback once timeline is ready so boxes are 100% locked
    const video = uploadedVideoRef.current;
    if (video && video.paused) {
      video.play().catch(() => {});
    }

    let active = true;
    const tick = () => {
      if (!active) return;
      renderSyncedFrame();
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      active = false;
      stopSyncRaf();
    };
  }, [videoResult, videoPlaybackError, renderSyncedFrame, stopSyncRaf]);

  const captureWebcamFrame = useCallback(async () => {
    const video = camVideoRef.current;
    if (!video || !camActiveRef.current || camInFlightRef.current) return;
    if (video.videoWidth === 0 || video.videoHeight === 0) return;

    if (!camOffscreenRef.current) {
      camOffscreenRef.current = document.createElement("canvas");
    }
    const offscreen = camOffscreenRef.current;
    offscreen.width = video.videoWidth;
    offscreen.height = video.videoHeight;
    const ctx = offscreen.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, offscreen.width, offscreen.height);
    camInFlightRef.current = true;

    offscreen.toBlob(
      async (blob) => {
        if (!blob || !camActiveRef.current) {
          camInFlightRef.current = false;
          return;
        }
        const formData = new FormData();
        formData.append("file", blob, "guava_cam_frame.jpg");
        try {
          const res = await fetch(`${API_URL}/guava-video/live-frame`, {
            method: "POST",
            body: formData,
          });
          if (res.ok && camActiveRef.current) {
            const data: GuavaLiveFrameResult = await res.json();
            setCameraStats(data);
            drawGuavaBoxes(
              camCanvasRef.current,
              data.detections,
              offscreen.width,
              offscreen.height
            );
          }
        } catch {
          // Soft fail
        } finally {
          camInFlightRef.current = false;
        }
      },
      "image/jpeg",
      0.75
    );
  }, []);

  const stopCamera = useCallback(() => {
    camActiveRef.current = false;
    camInFlightRef.current = false;
    if (camLoopRef.current) {
      clearInterval(camLoopRef.current);
      camLoopRef.current = null;
    }
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    if (camVideoRef.current) {
      camVideoRef.current.srcObject = null;
    }
    if (camCanvasRef.current) {
      const ctx = camCanvasRef.current.getContext("2d");
      ctx?.clearRect(
        0,
        0,
        camCanvasRef.current.width,
        camCanvasRef.current.height
      );
    }
    setCameraActive(false);
    setCameraStats(null);
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "environment" },
      });
      camStreamRef.current = stream;
      if (camVideoRef.current) {
        camVideoRef.current.srcObject = stream;
        await camVideoRef.current.play();
      }
      camActiveRef.current = true;
      setCameraActive(true);
      camLoopRef.current = setInterval(captureWebcamFrame, 300);
    } catch (err) {
      const e = err as Error;
      setCameraError(`Camera error: ${e.message}`);
      setCameraActive(false);
      camActiveRef.current = false;
    }
  };

  useEffect(() => {
    const frames = videoResult?.annotated_frames_base64;
    if (!videoPlaybackError || !frames || frames.length <= 1 || !fallbackPlaying) {
      return;
    }
    const timer = setInterval(() => {
      setFallbackFrameIdx((prev) => (prev + 1) % frames.length);
    }, 330);
    return () => clearInterval(timer);
  }, [videoPlaybackError, videoResult, fallbackPlaying]);

  useEffect(() => {
    return () => {
      stopSyncRaf();
      stopCamera();
    };
  }, [stopSyncRaf, stopCamera]);

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
    };
  }, [videoPreviewUrl]);

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    stopSyncRaf();
    if (uploadedCanvasRef.current) {
      const ctx = uploadedCanvasRef.current.getContext("2d");
      ctx?.clearRect(
        0,
        0,
        uploadedCanvasRef.current.width,
        uploadedCanvasRef.current.height
      );
    }

    const previewUrl = URL.createObjectURL(file);
    setVideoFile(file);
    setVideoPreviewUrl(previewUrl);
    setVideoPlaybackError(false);
    setVideoIsPlaying(false);
    setVideoLiveStats(null);
    setVideoResult(null);
    setFallbackFrameIdx(0);
    setFallbackPlaying(true);
    setVideoLoading(true);
    setVideoError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_URL}/guava-video/inspect`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Server error ${res.status}`);
      }
      const data: GuavaVideoInspectResult = await res.json();
      setVideoResult(data);
    } catch (err) {
      setVideoError(
        err instanceof Error ? err.message : "Guava video inspection failed"
      );
    } finally {
      setVideoLoading(false);
    }
  };

  const liveGradeMeta = videoLiveStats ? GRADE_META[videoLiveStats.grade] : null;
  const camGradeMeta = cameraStats ? GRADE_META[cameraStats.grade] : null;

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4 flex-1 flex flex-col space-y-6">
      <div className="flex items-center gap-4">
        <InteractiveFruitCompanion
          variant="guava"
          size="lg"
          hoverMessage="Live Camera Guava! 🎥"
        />
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-3xl font-bold tracking-tight">
              Guava Live Video Detection
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-semibold border border-primary/20">
              Experimental Tab
            </span>
          </div>
          <p className="text-muted-foreground text-sm">
            Isolated YOLO11n frame-synced video & webcam detection for Guava Fruit
            Rot and Mechanical Damage with Class A / B / C grading.
          </p>
        </div>
      </div>

      <div className="flex border-b border-border gap-1">
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            stopCamera();
            setSubTab("video");
          }}
          className={`relative px-4 py-2.5 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
            subTab === "video"
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Video className="w-4 h-4" />
          Upload Video (Frame-Synced)
          {subTab === "video" && (
            <motion.span
              layoutId="guava-video-tab-indicator"
              className="absolute inset-x-0 -bottom-px h-0.5 bg-primary rounded-full"
              transition={{ type: "spring", stiffness: 500, damping: 32 }}
            />
          )}
        </motion.button>
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            stopSyncRaf();
            setSubTab("camera");
          }}
          className={`relative px-4 py-2.5 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
            subTab === "camera"
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Camera className="w-4 h-4" />
          Live Webcam
          {subTab === "camera" && (
            <motion.span
              layoutId="guava-video-tab-indicator"
              className="absolute inset-x-0 -bottom-px h-0.5 bg-primary rounded-full"
              transition={{ type: "spring", stiffness: 500, damping: 32 }}
            />
          )}
        </motion.button>
      </div>

      {subTab === "video" && (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <div
                onClick={() => videoInputRef.current?.click()}
                className="border-2 border-dashed border-border hover:border-primary/70 rounded-xl p-8 text-center cursor-pointer bg-muted/30 transition-colors"
              >
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/mov,video/avi,video/quicktime,video/webm"
                  className="hidden"
                  onChange={handleVideoUpload}
                />
                <Video className="w-10 h-10 text-primary/80 mx-auto mb-2" />
                <p className="text-sm font-semibold text-foreground">
                  {videoFile
                    ? videoFile.name
                    : "Upload Guava Conveyor Video (MP4 / MOV / WEBM)"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Detects & locks YOLO11n bounding boxes directly to each video
                  timestamp
                </p>
              </div>

              {videoError && (
                <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{videoError}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {videoPreviewUrl && (
            <Card>
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        videoIsPlaying ||
                        (videoPlaybackError && fallbackPlaying)
                          ? "bg-emerald-500 animate-pulse"
                          : "bg-slate-400"
                      }`}
                    />
                    <h3 className="text-sm font-bold">
                      Frame-Synced Guava Detection
                    </h3>
                    {videoLoading && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        Syncing YOLO11n bounding boxes...
                      </span>
                    )}
                  </div>

                  {liveGradeMeta && videoLiveStats && !videoPlaybackError && (
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${liveGradeMeta.badgeClass}`}
                    >
                      {videoLiveStats.class} — {videoLiveStats.label}
                    </span>
                  )}
                </div>

                {!videoPlaybackError ? (
                  <div className="relative flex justify-center bg-slate-950 rounded-xl overflow-hidden p-2">
                    <div className="relative inline-block max-w-full">
                      <video
                        ref={uploadedVideoRef}
                        src={videoPreviewUrl}
                        controls
                        muted
                        loop
                        playsInline
                        onPlay={() => setVideoIsPlaying(true)}
                        onPause={() => setVideoIsPlaying(false)}
                        onEnded={() => setVideoIsPlaying(false)}
                        onSeeked={renderSyncedFrame}
                        onTimeUpdate={renderSyncedFrame}
                        onError={() => {
                          stopSyncRaf();
                          setVideoPlaybackError(true);
                        }}
                        className="max-h-[460px] w-auto block rounded-lg"
                      />
                      <canvas
                        ref={uploadedCanvasRef}
                        className="absolute inset-0 w-full h-full pointer-events-none"
                      />
                    </div>

                    {videoLoading && (
                      <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 text-white text-xs">
                        <RefreshCw className="w-7 h-7 animate-spin text-primary" />
                        <span className="font-semibold">
                          Syncing YOLO11n bounding boxes to video timeline...
                        </span>
                      </div>
                    )}
                  </div>
                ) : videoResult?.annotated_frames_base64 &&
                  videoResult.annotated_frames_base64.length > 0 ? (
                  <div className="space-y-3">
                    <div className="flex justify-center bg-slate-950 rounded-xl overflow-hidden p-2">
                      <img
                        src={`data:image/jpeg;base64,${
                          videoResult.annotated_frames_base64[
                            fallbackFrameIdx %
                              videoResult.annotated_frames_base64.length
                          ]
                        }`}
                        alt="Annotated Guava Frame"
                        className="max-h-[440px] w-auto object-contain rounded-lg"
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.04, y: -1 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setFallbackPlaying((p) => !p)}
                        className="px-3 py-1.5 text-xs rounded-lg bg-primary text-primary-foreground font-semibold flex items-center gap-1.5 cursor-pointer transition-shadow hover:shadow-md hover:shadow-primary/25"
                      >
                        {fallbackPlaying ? (
                          <>
                            <Pause className="w-3.5 h-3.5" />
                            Pause
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            Play
                          </>
                        )}
                      </motion.button>
                      <input
                        type="range"
                        min={0}
                        max={videoResult.annotated_frames_base64.length - 1}
                        value={
                          fallbackFrameIdx %
                          videoResult.annotated_frames_base64.length
                        }
                        onChange={(e) => {
                          setFallbackPlaying(false);
                          setFallbackFrameIdx(Number(e.target.value));
                        }}
                        className="flex-1"
                      />
                      <span className="text-xs font-mono text-muted-foreground">
                        Frame{" "}
                        {(fallbackFrameIdx %
                          videoResult.annotated_frames_base64.length) +
                          1}
                        /{videoResult.annotated_frames_base64.length}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-muted-foreground bg-muted/30 rounded-xl space-y-2">
                    <RefreshCw className="w-6 h-6 text-primary animate-spin mx-auto" />
                    <p>
                      Browser cannot decode this video codec natively —
                      rendering annotated frames...
                    </p>
                  </div>
                )}

                {videoLiveStats && !videoPlaybackError && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-muted/50 p-3 rounded-xl text-center">
                      <span className="text-[11px] text-muted-foreground">
                        Synced Frame Grade
                      </span>
                      <div className="text-xl font-bold">
                        {videoLiveStats.class}
                      </div>
                    </div>
                    <div className="bg-muted/50 p-3 rounded-xl text-center">
                      <span className="text-[11px] text-muted-foreground">
                        Total Boxes
                      </span>
                      <div className="text-xl font-bold">
                        {videoLiveStats.summary.total_detections}
                      </div>
                    </div>
                    <div className="bg-muted/50 p-3 rounded-xl text-center">
                      <span className="text-[11px] text-amber-600 font-medium">
                        Fruit Rot
                      </span>
                      <div className="text-xl font-bold text-amber-600">
                        {videoLiveStats.summary.fruit_rot_count}
                      </div>
                    </div>
                    <div className="bg-muted/50 p-3 rounded-xl text-center">
                      <span className="text-[11px] text-rose-600 font-medium">
                        Mech. Damage
                      </span>
                      <div className="text-xl font-bold text-rose-600">
                        {videoLiveStats.summary.mechanical_damage_count}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {videoResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <span className="text-xs text-muted-foreground">
                      Sampled Frames
                    </span>
                    <div className="text-2xl font-bold mt-1">
                      {videoResult.sampled_frames_count}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <span className="text-xs text-emerald-600 font-medium">
                      Class A Frames
                    </span>
                    <div className="text-2xl font-bold text-emerald-600 mt-1">
                      {videoResult.grades_summary.A}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <span className="text-xs text-amber-600 font-medium">
                      Class B Frames
                    </span>
                    <div className="text-2xl font-bold text-amber-600 mt-1">
                      {videoResult.grades_summary.B}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <span className="text-xs text-rose-600 font-medium">
                      Class C Frames
                    </span>
                    <div className="text-2xl font-bold text-rose-600 mt-1">
                      {videoResult.grades_summary.C}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardContent className="p-5 overflow-x-auto">
                  <h4 className="text-sm font-bold mb-3">
                    Sampled Frame Detections ({videoResult.sampled_frames.length})
                  </h4>
                  <table className="w-full text-left text-xs">
                    <thead className="text-[11px] uppercase tracking-wider text-muted-foreground border-b">
                      <tr>
                        <th className="py-2 px-3">Time</th>
                        <th className="py-2 px-3">Frame</th>
                        <th className="py-2 px-3">Grade</th>
                        <th className="py-2 px-3">Fruit Rot</th>
                        <th className="py-2 px-3">Mech. Damage</th>
                        <th className="py-2 px-3">Confidence</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {videoResult.sampled_frames.map((sf) => (
                        <tr key={sf.frame_index} className="hover:bg-muted/30">
                          <td className="py-2 px-3 font-mono">
                            {sf.time_sec.toFixed(2)}s
                          </td>
                          <td className="py-2 px-3 font-mono text-muted-foreground">
                            #{sf.frame_index}
                          </td>
                          <td className="py-2 px-3">
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                                GRADE_META[sf.grade].badgeClass
                              }`}
                            >
                              {sf.class}
                            </span>
                          </td>
                          <td className="py-2 px-3">{sf.fruit_rot_count}</td>
                          <td className="py-2 px-3">
                            {sf.mechanical_damage_count}
                          </td>
                          <td className="py-2 px-3 font-mono">
                            {(sf.confidence * 100).toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {subTab === "camera" && (
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3 border-b pb-4">
              <div>
                <h3 className="text-sm font-bold">Live Guava Webcam Feed</h3>
                <p className="text-xs text-muted-foreground">
                  Streams webcam frames (~3 FPS) to YOLO11n for live defect
                  bounding boxes.
                </p>
              </div>
              {!cameraActive ? (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04, y: -1 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={startCamera}
                  className="px-4 py-2 text-xs rounded-lg bg-primary text-primary-foreground font-bold flex items-center gap-1.5 cursor-pointer transition-shadow hover:shadow-md hover:shadow-primary/25"
                >
                  <Play className="w-3.5 h-3.5" />
                  Start Camera
                </motion.button>
              ) : (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04, y: -1 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={stopCamera}
                  className="px-4 py-2 text-xs rounded-lg bg-rose-500 text-white font-bold flex items-center gap-1.5 cursor-pointer transition-shadow hover:shadow-md hover:shadow-rose-500/25"
                >
                  <Square className="w-3.5 h-3.5" />
                  Stop Camera
                </motion.button>
              )}
            </div>

            {cameraError && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{cameraError}</span>
              </div>
            )}

            <div className="w-full max-w-2xl mx-auto rounded-xl overflow-hidden bg-slate-950 min-h-[340px] flex items-center justify-center">
              <div
                className={`relative inline-block max-w-full ${
                  cameraActive ? "block" : "hidden"
                }`}
              >
                <video
                  ref={camVideoRef}
                  playsInline
                  muted
                  className="max-h-[440px] w-auto block"
                />
                <canvas
                  ref={camCanvasRef}
                  className="absolute inset-0 w-full h-full pointer-events-none"
                />
              </div>

              {!cameraActive && (
                <div className="text-center p-8 text-slate-400 space-y-2">
                  <Camera className="w-12 h-12 mx-auto text-slate-600" />
                  <p className="text-xs">
                    Camera is offline. Click &ldquo;Start Camera&rdquo; above.
                  </p>
                </div>
              )}
            </div>

            {cameraActive && cameraStats && camGradeMeta && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-muted/50 p-3 rounded-xl text-center">
                  <span className="text-[11px] text-muted-foreground">
                    Live Grade
                  </span>
                  <div className={`text-xl font-bold ${camGradeMeta.textClass}`}>
                    {cameraStats.class}
                  </div>
                </div>
                <div className="bg-muted/50 p-3 rounded-xl text-center">
                  <span className="text-[11px] text-muted-foreground">
                    Total Boxes
                  </span>
                  <div className="text-xl font-bold">
                    {cameraStats.summary.total_detections}
                  </div>
                </div>
                <div className="bg-muted/50 p-3 rounded-xl text-center">
                  <span className="text-[11px] text-amber-600 font-medium">
                    Fruit Rot
                  </span>
                  <div className="text-xl font-bold text-amber-600">
                    {cameraStats.summary.fruit_rot_count}
                  </div>
                </div>
                <div className="bg-muted/50 p-3 rounded-xl text-center">
                  <span className="text-[11px] text-rose-600 font-medium">
                    Mech. Damage
                  </span>
                  <div className="text-xl font-bold text-rose-600">
                    {cameraStats.summary.mechanical_damage_count}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

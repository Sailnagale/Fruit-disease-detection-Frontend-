"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Camera,
  Video,
  Play,
  Pause,
  Square,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import { bananaApiUrl } from "./api";
import type {
  LiveFrameResult,
  VideoResult,
  VideoTimelineDetection,
  VideoTimelineFrame,
} from "./types";

function drawBoxesOnCanvas(
  canvas: HTMLCanvasElement | null,
  detections: Array<{
    banana_id: number;
    box: number[];
    grade: string;
    ripeness: string;
  }> | undefined,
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

    const ripeness = (d.ripeness || "").toLowerCase();
    const color =
      ripeness === "unripe"
        ? "#22c55e"
        : ripeness === "ripe"
        ? "#facc15"
        : "#ef4444";
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(x1, y1, bw, bh);

    ctx.font = `bold ${fontSize}px sans-serif`;
    const text = `#${d.banana_id} Grade ${d.grade} (${d.ripeness})`;
    const textWidth = ctx.measureText(text).width;
    const labelH = fontSize + 8;
    const labelY = y1 - labelH >= 0 ? y1 - labelH : y1;

    ctx.fillStyle = color;
    ctx.fillRect(x1, labelY, textWidth + 10, labelH);

    ctx.fillStyle = "#000000";
    ctx.fillText(text, x1 + 5, labelY + fontSize);
  });
}

function getSyncedBananaFrame(
  timeline: VideoTimelineFrame[],
  t: number
): { frame: VideoTimelineFrame; index: number; detections: VideoTimelineDetection[] } | null {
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

  // Interpolate boxes by persistent ByteTrack track_id for 60fps smooth tracking
  const byTrack1 = new Map<number, VideoTimelineDetection>();
  f1.detections.forEach((d) => {
    if (d.track_id !== undefined && d.track_id !== null) {
      byTrack1.set(d.track_id, d);
    }
  });

  const usedTracks = new Set<number>();
  const interpolated: VideoTimelineDetection[] = [];

  for (const d0 of f0.detections) {
    const tid = d0.track_id;
    const d1 = tid !== undefined && tid !== null ? byTrack1.get(tid) : undefined;
    if (d1 && tid !== undefined && tid !== null) {
      usedTracks.add(tid);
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
    for (const d1 of f1.detections) {
      if (d1.track_id === undefined || d1.track_id === null || !usedTracks.has(d1.track_id)) {
        interpolated.push(d1);
      }
    }
  }

  return {
    frame: timeline[nearestIdx],
    index: nearestIdx,
    detections: interpolated,
  };
}

export default function LiveCameraInspector() {
  const [subTab, setSubTab] = useState<"camera" | "video">("camera");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [liveStats, setLiveStats] = useState<LiveFrameResult | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cameraActiveRef = useRef(false);
  const cameraInFlightRef = useRef(false);

  // Uploaded video frame-synced detection state
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoIsPlaying, setVideoIsPlaying] = useState(false);
  const [videoPlaybackError, setVideoPlaybackError] = useState(false);
  const [videoLiveStats, setVideoLiveStats] =
    useState<VideoTimelineFrame | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoResult, setVideoResult] = useState<VideoResult | null>(null);

  // Fallback frame player state (for codecs browsers can't play natively like AVI/FMP4)
  const [fallbackFrameIdx, setFallbackFrameIdx] = useState(0);
  const [fallbackPlaying, setFallbackPlaying] = useState(true);

  const videoInputRef = useRef<HTMLInputElement>(null);
  const uploadedVideoRef = useRef<HTMLVideoElement>(null);
  const uploadedCanvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimelineIdxRef = useRef<number>(-1);

  const captureAndSendFrame = useCallback(async () => {
    if (!videoRef.current || !cameraActiveRef.current || cameraInFlightRef.current) return;
    const video = videoRef.current;
    if (video.videoWidth === 0 || video.videoHeight === 0) return;

    if (!captureCanvasRef.current) {
      captureCanvasRef.current = document.createElement("canvas");
    }
    const offscreen = captureCanvasRef.current;
    offscreen.width = video.videoWidth;
    offscreen.height = video.videoHeight;
    const ctx = offscreen.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, offscreen.width, offscreen.height);

    cameraInFlightRef.current = true;
    offscreen.toBlob(
      async (blob) => {
        if (!blob || !cameraActiveRef.current) {
          cameraInFlightRef.current = false;
          return;
        }
        const formData = new FormData();
        formData.append("file", blob, "webcam_frame.jpg");

        try {
          const res = await fetch(bananaApiUrl("/api/inspect/live-frame"), {
            method: "POST",
            body: formData,
          });
          if (res.ok && cameraActiveRef.current) {
            const data: LiveFrameResult = await res.json();
            setLiveStats(data);
            drawBoxesOnCanvas(
              canvasRef.current,
              data.detections,
              offscreen.width,
              offscreen.height
            );
          }
        } catch {
          // Soft fail on single frame
        } finally {
          cameraInFlightRef.current = false;
        }
      },
      "image/jpeg",
      0.7
    );
  }, []);

  const stopCamera = useCallback(() => {
    cameraActiveRef.current = false;
    cameraInFlightRef.current = false;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    setCameraActive(false);
    setLiveStats(null);
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      cameraActiveRef.current = true;
      setCameraActive(true);
      intervalRef.current = setInterval(() => {
        captureAndSendFrame();
      }, 300);
    } catch (err) {
      const e = err as Error;
      if (e.name === "NotAllowedError" || e.name === "PermissionDeniedError") {
        setCameraError(
          "Camera permission was denied. Please allow camera access in your browser settings."
        );
      } else if (e.name === "NotFoundError" || e.name === "DevicesNotFoundError") {
        setCameraError("No webcam or video capture device found on this system.");
      } else {
        setCameraError(`Camera error: ${e.message}`);
      }
      setCameraActive(false);
      cameraActiveRef.current = false;
    }
  };

  const renderSyncedVideoFrame = useCallback(() => {
    const video = uploadedVideoRef.current;
    const canvas = uploadedCanvasRef.current;
    if (!video || !canvas || !videoResult?.frame_timeline?.length) return;

    const w = video.videoWidth || videoResult.video_size?.width || 0;
    const h = video.videoHeight || videoResult.video_size?.height || 0;
    if (w <= 0 || h <= 0) return;

    const synced = getSyncedBananaFrame(
      videoResult.frame_timeline,
      video.currentTime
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
            ],
          }));

    drawBoxesOnCanvas(canvas, scaledDetections, w, h);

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
    renderSyncedVideoFrame();

    const video = uploadedVideoRef.current;
    if (video && video.paused) {
      video.play().catch(() => {});
    }

    let active = true;
    const tick = () => {
      if (!active) return;
      renderSyncedVideoFrame();
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      active = false;
      stopSyncRaf();
    };
  }, [videoResult, videoPlaybackError, renderSyncedVideoFrame, stopSyncRaf]);

  // Fallback animated frame player when browser cannot decode uploaded video codec natively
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
      stopCamera();
      stopSyncRaf();
    };
  }, [stopCamera, stopSyncRaf]);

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
      const res = await fetch(bananaApiUrl("/api/inspect/video"), {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Server error ${res.status}`);
      }

      const data: VideoResult = await res.json();
      setVideoResult(data);
    } catch (err) {
      setVideoError(
        err instanceof Error ? err.message : "Video inspection failed"
      );
    } finally {
      setVideoLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex border-b border-border">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            setSubTab("camera");
          }}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
            subTab === "camera"
              ? "border-yellow-500 text-yellow-600 dark:text-yellow-400"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Camera className="w-4 h-4" />
          Live Webcam Stream (3-5 FPS)
        </button>
        <button
          type="button"
          onClick={() => {
            stopCamera();
            setSubTab("video");
          }}
          className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
            subTab === "video"
              ? "border-yellow-500 text-yellow-600 dark:text-yellow-400"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Video className="w-4 h-4" />
          Conveyor Video & ByteTrack Deduplication
        </button>
      </div>

      {subTab === "camera" && (
        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-border flex-wrap gap-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Live Camera Feed
              </h3>
              <p className="text-xs text-muted-foreground">
                Real-time fruit counter & quality grading from your connected
                webcam.
              </p>
            </div>

            <div>
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-4 py-2 text-xs rounded-lg bg-yellow-400 hover:bg-yellow-500 text-slate-950 font-bold flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  Start Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-4 py-2 text-xs rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-bold flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  <Square className="w-3.5 h-3.5" />
                  Stop Camera
                </button>
              )}
            </div>
          </div>

          {cameraError && (
            <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{cameraError}</span>
            </div>
          )}

          <div className="mt-5 w-full max-w-2xl mx-auto rounded-xl overflow-hidden bg-slate-950 min-h-[360px] flex items-center justify-center">
            <div className={`relative inline-block max-w-full ${cameraActive ? "block" : "hidden"}`}>
              <video
                ref={videoRef}
                playsInline
                muted
                className="max-h-[460px] w-auto block"
              />
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
              />
            </div>

            {!cameraActive && (
              <div className="text-center p-8 text-slate-400 space-y-2">
                <Camera className="w-12 h-12 mx-auto text-slate-600" />
                <p className="text-xs">
                  Camera is offline. Click &ldquo;Start Camera&rdquo; above to
                  begin.
                </p>
              </div>
            )}
          </div>

          {cameraActive && liveStats && (
            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-muted/50 p-3 rounded-xl text-center">
                <span className="text-[11px] text-muted-foreground">
                  Live Bananas
                </span>
                <div className="text-xl font-bold text-foreground">
                  {liveStats.banana_count}
                </div>
              </div>
              <div className="bg-muted/50 p-3 rounded-xl text-center">
                <span className="text-[11px] text-emerald-600 font-medium">
                  Grade A
                </span>
                <div className="text-xl font-bold text-emerald-600">
                  {liveStats.grades_summary.A || 0}
                </div>
              </div>
              <div className="bg-muted/50 p-3 rounded-xl text-center">
                <span className="text-[11px] text-amber-500 font-medium">
                  Grade B
                </span>
                <div className="text-xl font-bold text-amber-500">
                  {liveStats.grades_summary.B || 0}
                </div>
              </div>
              <div className="bg-muted/50 p-3 rounded-xl text-center">
                <span className="text-[11px] text-rose-500 font-medium">
                  Grade C
                </span>
                <div className="text-xl font-bold text-rose-500">
                  {liveStats.grades_summary.C || 0}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === "video" && (
        <div className="space-y-6">
          <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-foreground">
              Conveyor Video Frame-Synced Tracking & Counting
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Powered by <strong>Ultralytics ByteTrack</strong>. Syncs bounding
              boxes directly to video timestamps for zero-lag playback while
              eliminating double-counting.
            </p>

            <div
              onClick={() => videoInputRef.current?.click()}
              className="mt-5 border-2 border-dashed border-border hover:border-yellow-400/80 rounded-xl p-8 text-center cursor-pointer bg-muted/30 transition-colors"
            >
              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/mov,video/avi,video/quicktime,video/webm"
                className="hidden"
                onChange={handleVideoUpload}
              />
              <Video className="w-10 h-10 text-yellow-500/80 mx-auto mb-2" />
              <p className="text-sm font-semibold text-foreground">
                {videoFile
                  ? videoFile.name
                  : "Upload MP4 / MOV / WEBM Conveyor Video"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Click to browse video file
              </p>
            </div>

            {videoError && (
              <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{videoError}</span>
              </div>
            )}
          </div>

          {/* Frame-Synced Video Player + ByteTrack Interpolated Overlay */}
          {videoPreviewUrl && (
            <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      videoIsPlaying || (videoPlaybackError && fallbackPlaying)
                        ? "bg-emerald-500 animate-pulse"
                        : "bg-slate-400"
                    }`}
                  />
                  <h4 className="text-sm font-bold text-foreground">
                    Frame-Synced Video Detection
                  </h4>
                  {videoLoading && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-yellow-400/20 text-amber-700 dark:text-yellow-300 flex items-center gap-1">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      Syncing ByteTrack boxes to video...
                    </span>
                  )}
                </div>

                {!videoPlaybackError && videoResult && (
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    Synced to video timestamps (60 FPS interpolation)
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
                      onSeeked={renderSyncedVideoFrame}
                      onTimeUpdate={renderSyncedVideoFrame}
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
                      <RefreshCw className="w-7 h-7 animate-spin text-yellow-400" />
                      <span className="font-semibold">
                        Syncing ByteTrack bounding boxes to video timeline...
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
                      alt="Tracked Video Frame"
                      className="max-h-[440px] w-auto object-contain rounded-lg"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setFallbackPlaying((p) => !p)}
                      className="px-3 py-1.5 text-xs rounded-lg bg-yellow-400 hover:bg-yellow-500 text-slate-950 font-semibold flex items-center gap-1.5"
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
                    </button>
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
                  <RefreshCw className="w-6 h-6 text-yellow-500 animate-spin mx-auto" />
                  <p>
                    Browser cannot decode this video codec directly — rendering
                    annotated ByteTrack frames...
                  </p>
                </div>
              )}

              {videoLiveStats && !videoPlaybackError && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-muted/50 p-3 rounded-xl text-center">
                    <span className="text-[11px] text-muted-foreground">
                      Synced Frame Bananas
                    </span>
                    <div className="text-xl font-bold text-foreground">
                      {videoLiveStats.banana_count}
                    </div>
                  </div>
                  <div className="bg-muted/50 p-3 rounded-xl text-center">
                    <span className="text-[11px] text-emerald-600 font-medium">
                      Grade A
                    </span>
                    <div className="text-xl font-bold text-emerald-600">
                      {videoLiveStats.grades_summary.A || 0}
                    </div>
                  </div>
                  <div className="bg-muted/50 p-3 rounded-xl text-center">
                    <span className="text-[11px] text-amber-500 font-medium">
                      Grade B
                    </span>
                    <div className="text-xl font-bold text-amber-500">
                      {videoLiveStats.grades_summary.B || 0}
                    </div>
                  </div>
                  <div className="bg-muted/50 p-3 rounded-xl text-center">
                    <span className="text-[11px] text-rose-500 font-medium">
                      Grade C
                    </span>
                    <div className="text-xl font-bold text-rose-500">
                      {videoLiveStats.grades_summary.C || 0}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {videoResult && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-card border border-border rounded-xl p-4 shadow-sm border-l-4 border-l-yellow-400">
                  <span className="text-xs text-muted-foreground font-medium">
                    Unique Bananas Counted
                  </span>
                  <div className="text-3xl font-extrabold text-foreground mt-1">
                    {videoResult.unique_banana_count}
                  </div>
                  <div className="text-[11px] text-emerald-600 font-medium mt-1 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    No double-counting
                  </div>
                </div>

                <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
                  <span className="text-xs text-muted-foreground font-medium">
                    Grade A (Premium)
                  </span>
                  <div className="text-3xl font-extrabold text-emerald-600 mt-1">
                    {videoResult.grades_summary.A}
                  </div>
                </div>

                <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
                  <span className="text-xs text-muted-foreground font-medium">
                    Grade B (Commercial)
                  </span>
                  <div className="text-3xl font-extrabold text-amber-500 mt-1">
                    {videoResult.grades_summary.B}
                  </div>
                </div>

                <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
                  <span className="text-xs text-muted-foreground font-medium">
                    Grade C (Reject)
                  </span>
                  <div className="text-3xl font-extrabold text-rose-500 mt-1">
                    {videoResult.grades_summary.C}
                  </div>
                </div>
              </div>

              <div className="bg-card border border-border rounded-2xl p-6 shadow-sm overflow-x-auto">
                <h4 className="text-sm font-bold text-foreground mb-4">
                  Deduplicated Tracked Fruits (
                  {videoResult.tracked_bananas.length})
                </h4>
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border">
                    <tr>
                      <th className="py-2.5 px-3">Track ID</th>
                      <th className="py-2.5 px-3">Frames Range</th>
                      <th className="py-2.5 px-3">Grade</th>
                      <th className="py-2.5 px-3">Ripeness</th>
                      <th className="py-2.5 px-3">Quality</th>
                      <th className="py-2.5 px-3">Confidence</th>
                      <th className="py-2.5 px-3">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {videoResult.tracked_bananas.map((tb) => (
                      <tr key={tb.track_id} className="hover:bg-muted/30">
                        <td className="py-2.5 px-3 font-mono font-bold text-yellow-600 dark:text-yellow-400">
                          #{tb.track_id}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-muted-foreground">
                          {tb.first_frame} - {tb.last_frame}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              tb.grade === "A"
                                ? "bg-emerald-100 text-emerald-800"
                                : tb.grade === "B"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            Grade {tb.grade}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 capitalize">{tb.ripeness}</td>
                        <td className="py-2.5 px-3 capitalize">{tb.quality}</td>
                        <td className="py-2.5 px-3 font-mono">
                          {(tb.best_confidence * 100).toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-muted-foreground max-w-xs truncate">
                          {tb.grade_reason}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

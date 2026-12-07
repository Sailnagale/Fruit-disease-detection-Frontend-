"use client";

import { useState, useRef } from "react";
import {
  UploadCloud,
  Download,
  RefreshCw,
  AlertCircle,
  Eye,
} from "lucide-react";
import BananaCard from "./BananaCard";
import { bananaApiUrl } from "./api";
import type { InspectionResult } from "./types";

export default function ImageInspector() {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InspectionResult | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const processSelectedFile = (selectedFile: File) => {
    const validTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
    if (!validTypes.includes(selectedFile.type)) {
      setError("Unsupported file type. Please upload a JPG, PNG, or WEBP image.");
      return;
    }
    if (selectedFile.size > 15 * 1024 * 1024) {
      setError("File size exceeds the 15MB limit.");
      return;
    }

    setError(null);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    inspectImageFile(selectedFile);
  };

  const inspectImageFile = async (imageFile: File) => {
    setLoading(true);
    setError(null);
    const formData = new FormData();
    formData.append("file", imageFile);

    try {
      const response = await fetch(bananaApiUrl("/api/inspect/image"), {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || `Server error: ${response.status}`);
      }

      const data: InspectionResult = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Inspection failed");
    } finally {
      setLoading(false);
    }
  };

  const loadSample = async (sampleName: string) => {
    try {
      setLoading(true);
      setError(null);

      let imgRes = await fetch(`/samples/${sampleName}`);
      if (!imgRes.ok) {
        imgRes = await fetch(bananaApiUrl(`/samples/${sampleName}`));
      }

      let blob: Blob;
      if (imgRes.ok) {
        blob = await imgRes.blob();
      } else {
        const canvas = document.createElement("canvas");
        canvas.width = 500;
        canvas.height = 350;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#fef08a";
          ctx.fillRect(0, 0, 500, 350);
          ctx.beginPath();
          ctx.ellipse(250, 175, 140, 45, -0.2, 0, Math.PI * 2);
          ctx.fillStyle = sampleName.includes("green")
            ? "#84cc16"
            : sampleName.includes("overripe")
            ? "#b45309"
            : "#eab308";
          ctx.fill();
        }
        blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error("Canvas fallback failed"))),
            "image/jpeg"
          )
        );
      }

      const sampleFile = new File([blob], sampleName, { type: "image/jpeg" });
      processSelectedFile(sampleFile);
    } catch (err) {
      setError(
        `Failed to load sample: ${err instanceof Error ? err.message : "Unknown error"}`
      );
      setLoading(false);
    }
  };

  const downloadAnnotatedImage = () => {
    if (!result?.annotated_image_base64) return;
    const link = document.createElement("a");
    link.href = `data:image/jpeg;base64,${result.annotated_image_base64}`;
    link.download = `banana_inspection_${result.filename || "annotated"}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-border">
          <div>
            <h2 className="text-lg font-bold text-foreground">
              Single Image Inspection
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Upload a banana bunch or single fruit to detect, count, grade, and evaluate defects.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-medium text-muted-foreground">
              Quick Samples:
            </span>
            <button
              type="button"
              onClick={() => loadSample("sample_ripe_banana.jpg")}
              className="px-2.5 py-1 text-xs rounded-lg bg-yellow-100 hover:bg-yellow-200 text-yellow-800 dark:bg-yellow-950/50 dark:hover:bg-yellow-900/60 dark:text-yellow-300 font-medium transition-colors"
            >
              🍌 Ripe
            </button>
            <button
              type="button"
              onClick={() => loadSample("sample_green_banana.jpg")}
              className="px-2.5 py-1 text-xs rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 dark:text-emerald-300 font-medium transition-colors"
            >
              🌱 Green
            </button>
            <button
              type="button"
              onClick={() => loadSample("sample_overripe_banana.jpg")}
              className="px-2.5 py-1 text-xs rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 dark:text-amber-300 font-medium transition-colors"
            >
              🍂 Overripe
            </button>
          </div>
        </div>

        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`mt-5 border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer relative ${
            dragActive
              ? "border-yellow-500 bg-yellow-50/50 dark:bg-yellow-950/20"
              : "border-border hover:border-yellow-400/80 bg-muted/30"
          }`}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/jpg,image/webp"
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="flex flex-col items-center justify-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-yellow-400/20 text-yellow-600 dark:text-yellow-400 flex items-center justify-center shadow-inner">
              <UploadCloud className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Click to browse or drag and drop banana image
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                JPEG, JPG, PNG, WEBP up to 15MB
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {loading && (
        <div className="bg-card border border-border rounded-2xl p-12 text-center shadow-sm">
          <div className="flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-yellow-500 animate-spin" />
            <p className="text-sm font-semibold text-foreground">
              Running Computer Vision Pipeline...
            </p>
            <p className="text-xs text-muted-foreground">
              Ultralytics YOLO11n detection → Color/Texture heuristic analysis → Config-driven grading
            </p>
          </div>
        </div>
      )}

      {result && !loading && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
              <span className="text-xs text-muted-foreground font-medium">Bananas Detected</span>
              <div className="text-2xl font-bold text-foreground mt-1">
                {result.banana_count}
              </div>
              <div className="text-[11px] text-muted-foreground mt-1">
                Avg Conf: {(result.average_confidence * 100).toFixed(1)}%
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
              <span className="text-xs text-muted-foreground font-medium">Grade A (Premium)</span>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                {result.grades_summary.A || 0}
              </div>
              <div className="text-[11px] text-muted-foreground mt-1">
                {result.banana_count > 0
                  ? (((result.grades_summary.A || 0) / result.banana_count) * 100).toFixed(0)
                  : 0}
                % of bunch
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
              <span className="text-xs text-muted-foreground font-medium">Grade B (Commercial)</span>
              <div className="text-2xl font-bold text-amber-500 dark:text-amber-400 mt-1">
                {result.grades_summary.B || 0}
              </div>
              <div className="text-[11px] text-muted-foreground mt-1">
                {result.banana_count > 0
                  ? (((result.grades_summary.B || 0) / result.banana_count) * 100).toFixed(0)
                  : 0}
                % of bunch
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
              <span className="text-xs text-muted-foreground font-medium">Grade C (Reject)</span>
              <div className="text-2xl font-bold text-rose-500 dark:text-rose-400 mt-1">
                {result.grades_summary.C || 0}
              </div>
              <div className="text-[11px] text-muted-foreground mt-1">
                {result.banana_count > 0
                  ? (((result.grades_summary.C || 0) / result.banana_count) * 100).toFixed(0)
                  : 0}
                % of bunch
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-border flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-foreground">
                  Annotated Vision Overlay
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                  {result.filename}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowOriginal(!showOriginal)}
                  className="px-3 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground hover:bg-muted font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  {showOriginal ? "Show Bounding Boxes" : "Show Original"}
                </button>
                <button
                  type="button"
                  onClick={downloadAnnotatedImage}
                  className="px-3 py-1.5 text-xs rounded-lg bg-yellow-400 hover:bg-yellow-500 text-slate-950 font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Image
                </button>
              </div>
            </div>

            <div className="mt-4 flex justify-center bg-slate-950/90 rounded-xl overflow-hidden max-h-[500px]">
              <img
                src={
                  showOriginal && previewUrl
                    ? previewUrl
                    : `data:image/jpeg;base64,${result.annotated_image_base64}`
                }
                alt="Inspected Bananas"
                className="max-h-[500px] w-auto object-contain"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">
                Individual Fruit Analysis ({result.detections.length})
              </h3>
              <span className="text-xs text-muted-foreground">Sorted by banana ID</span>
            </div>

            {result.detections.length === 0 ? (
              <div className="bg-card border border-border rounded-xl p-8 text-center text-muted-foreground">
                No bananas detected in this image. Try another angle or closer crop.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {result.detections.map((banana) => (
                  <BananaCard key={banana.banana_id} banana={banana} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

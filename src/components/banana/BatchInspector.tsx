"use client";

import { useState, useRef } from "react";
import { UploadCloud, Layers, XCircle, RefreshCw, Sparkles } from "lucide-react";
import { bananaApiUrl } from "./api";
import type { BatchResult } from "./types";

export default function BatchInspector() {
  const [files, setFiles] = useState<File[]>([]);
  const [batchName, setBatchName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [batchResult, setBatchResult] = useState<BatchResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleRunBatch = async () => {
    if (files.length === 0) {
      setError("Please select at least one banana image.");
      return;
    }

    setLoading(true);
    setError(null);
    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));

    const query = batchName ? `?batch_name=${encodeURIComponent(batchName)}` : "";

    try {
      const res = await fetch(bananaApiUrl(`/api/inspect/batch${query}`), {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Server error ${res.status}`);
      }

      const data: BatchResult = await res.json();
      setBatchResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Batch inspection failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-border">
          <div>
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Layers className="w-5 h-5 text-yellow-500" />
              Multi-Image Batch Inspection
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Analyze multi-photo harvests, pallet shipments, or wholesale batches in a single run.
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <input
              type="text"
              placeholder="Batch Name / Lot # (optional)"
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-border bg-muted/40 text-foreground focus:outline-none focus:ring-2 focus:ring-yellow-400"
            />
            <button
              type="button"
              onClick={handleRunBatch}
              disabled={loading || files.length === 0}
              className="px-4 py-2 text-xs rounded-lg bg-yellow-400 hover:bg-yellow-500 disabled:opacity-50 text-slate-950 font-bold flex items-center gap-1.5 shadow-sm transition-all"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Processing Batch...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Inspect {files.length} Images
                </>
              )}
            </button>
          </div>
        </div>

        <div
          onClick={() => fileInputRef.current?.click()}
          className="mt-5 border-2 border-dashed border-border hover:border-yellow-400/80 rounded-xl p-8 text-center cursor-pointer bg-muted/30 transition-colors"
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/jpg,image/webp"
            className="hidden"
            onChange={handleFilesSelect}
          />
          <UploadCloud className="w-10 h-10 text-yellow-500/80 mx-auto mb-2" />
          <p className="text-sm font-semibold text-foreground">
            {files.length > 0
              ? `${files.length} images selected`
              : "Select multiple images for batch inspection"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Click to choose multiple files (JPG, PNG, WEBP)
          </p>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <XCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {batchResult && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
              <span className="text-xs text-muted-foreground font-medium">
                Batch Quality Score
              </span>
              <div className="text-3xl font-extrabold text-yellow-500 mt-1">
                {batchResult.quality_score}%
              </div>
              <div className="text-[11px] text-muted-foreground mt-1">
                Weighted commercial score
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
              <span className="text-xs text-muted-foreground font-medium">Total Bananas</span>
              <div className="text-3xl font-extrabold text-foreground mt-1">
                {batchResult.total_bananas}
              </div>
              <div className="text-[11px] text-muted-foreground mt-1">
                Across {batchResult.total_images} photos
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
              <span className="text-xs text-muted-foreground font-medium">
                Grade A (Premium)
              </span>
              <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                {batchResult.grades_summary.A}
              </div>
              <div className="text-[11px] text-muted-foreground mt-1">
                {batchResult.total_bananas > 0
                  ? ((batchResult.grades_summary.A / batchResult.total_bananas) * 100).toFixed(0)
                  : 0}
                % of lot
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
              <span className="text-xs text-muted-foreground font-medium">
                Defect / Reject (Grade C)
              </span>
              <div className="text-3xl font-extrabold text-rose-500 mt-1">
                {batchResult.grades_summary.C}
              </div>
              <div className="text-[11px] text-muted-foreground mt-1">
                {batchResult.total_bananas > 0
                  ? ((batchResult.grades_summary.C / batchResult.total_bananas) * 100).toFixed(0)
                  : 0}
                % of lot
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-foreground mb-4">
              Batch Items ({batchResult.inspections.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {batchResult.inspections.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="border border-border rounded-xl p-3 bg-muted/30 flex gap-3"
                >
                  {item.annotated_image_base64 && (
                    <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                      <img
                        src={`data:image/jpeg;base64,${item.annotated_image_base64}`}
                        alt={item.filename}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex-1 space-y-1 text-xs min-w-0">
                    <div
                      className="font-semibold text-foreground truncate"
                      title={item.filename}
                    >
                      {item.filename}
                    </div>
                    <div className="text-muted-foreground">
                      Bananas: <strong>{item.banana_count}</strong>
                    </div>
                    <div className="flex gap-1 pt-1">
                      <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-medium text-[10px]">
                        A: {item.grades.A || 0}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-medium text-[10px]">
                        B: {item.grades.B || 0}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-medium text-[10px]">
                        C: {item.grades.C || 0}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

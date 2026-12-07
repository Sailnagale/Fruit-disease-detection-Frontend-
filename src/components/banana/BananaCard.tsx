"use client";

import { AlertTriangle, Info } from "lucide-react";
import type { BananaDetection } from "./types";

interface BananaCardProps {
  banana: BananaDetection;
}

export default function BananaCard({ banana }: BananaCardProps) {
  const gradeStyles: Record<string, string> = {
    A: "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
    B: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
    C: "bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
  };

  const ripenessStyles: Record<string, string> = {
    unripe: "bg-lime-100 text-lime-800 dark:bg-lime-950/50 dark:text-lime-300",
    ripe: "bg-yellow-100 text-yellow-800 dark:bg-yellow-950/50 dark:text-yellow-300",
    overripe: "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200",
  };

  const qualityStyles: Record<string, string> = {
    good: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
    damaged: "bg-orange-100 text-orange-800 dark:bg-orange-950/50 dark:text-orange-300",
    rotten: "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300",
  };

  return (
    <div className="bg-card border border-border rounded-xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <span className="font-bold text-foreground text-sm">
              #{banana.banana_id}
            </span>
            {banana.track_id !== null && banana.track_id !== undefined && (
              <span className="text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground font-mono">
                Track #{banana.track_id}
              </span>
            )}
          </div>
          <span
            className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
              gradeStyles[banana.grade] || gradeStyles.B
            }`}
          >
            Grade {banana.grade}
          </span>
        </div>

        <div className="mt-3 flex gap-3">
          {banana.crop_base64 && (
            <div className="w-20 h-20 rounded-lg overflow-hidden border border-border flex-shrink-0 bg-muted">
              <img
                src={`data:image/jpeg;base64,${banana.crop_base64}`}
                alt={`Banana #${banana.banana_id}`}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="flex-1 space-y-1.5 text-xs">
            <div className="flex flex-wrap gap-1.5">
              <span
                className={`px-2 py-0.5 rounded font-medium ${
                  ripenessStyles[banana.ripeness] || ripenessStyles.ripe
                }`}
              >
                {banana.ripeness.toUpperCase()} ({(banana.ripeness_confidence * 100).toFixed(0)}%)
              </span>
              <span
                className={`px-2 py-0.5 rounded font-medium ${
                  qualityStyles[banana.quality] || qualityStyles.good
                }`}
              >
                {banana.quality.toUpperCase()}
              </span>
            </div>
            <div className="text-muted-foreground">
              Detector Conf: <strong>{(banana.confidence * 100).toFixed(1)}%</strong>
            </div>
            <div className="text-muted-foreground font-mono text-[10px]">
              Box: [{banana.box.join(", ")}]
            </div>
          </div>
        </div>

        <div className="mt-3 p-2 rounded-lg bg-muted/60 text-xs text-muted-foreground flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 text-blue-500 mt-0.5 flex-shrink-0" />
          <p className="leading-snug">{banana.grade_reason}</p>
        </div>

        {banana.defects && banana.defects.length > 0 && (
          <div className="mt-3 pt-2.5 border-t border-border space-y-1">
            <div className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 text-amber-500" />
              Detected Defects ({banana.defects.length})
            </div>
            <div className="space-y-1">
              {banana.defects.map((defect, i) => (
                <div
                  key={i}
                  className="text-[11px] flex items-center justify-between text-muted-foreground bg-muted/40 px-2 py-1 rounded"
                >
                  <span className="capitalize font-medium text-foreground">
                    {defect.type.replace("_", " ")}
                  </span>
                  <span className="font-mono">
                    {defect.severity} ({defect.area_percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

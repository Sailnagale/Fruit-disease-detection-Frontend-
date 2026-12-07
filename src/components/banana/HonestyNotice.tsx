"use client";

import { AlertCircle, Cpu, Eye } from "lucide-react";

interface HonestyNoticeProps {
  detector?: string;
  classifierMode?: string;
}

export default function HonestyNotice({
  detector = "Ultralytics YOLO11n (COCO pretrained)",
  classifierMode = "Heuristic (demo mode)",
}: HonestyNoticeProps) {
  return (
    <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl p-4 text-sm text-amber-900 dark:text-amber-200 shadow-sm transition-colors">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
        <div className="space-y-1">
          <div className="font-semibold flex items-center gap-2 flex-wrap">
            <span>Model Transparency & Demo Notice</span>
            <span className="px-2 py-0.5 text-xs rounded-full font-medium bg-amber-200 dark:bg-amber-900 text-amber-800 dark:text-amber-200">
              Demo Mode
            </span>
          </div>
          <div className="text-xs leading-relaxed text-amber-800/90 dark:text-amber-300/90 flex flex-col md:flex-row md:items-center gap-2 md:gap-4 mt-1">
            <span className="flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" />
              <strong>Object Detector:</strong> {detector}
            </span>
            <span className="hidden md:inline text-amber-400 dark:text-amber-700">•</span>
            <span className="flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" />
              <strong>Classifier & Defects:</strong> {classifierMode} (OpenCV color/texture rules)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

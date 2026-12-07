export type GuavaGrade = "A" | "B" | "C";

export type GuavaDetection = {
  id: number;
  track_id?: number | null;
  class_id: number;
  class_name: "fruit_rot" | "mechanical_damage" | string;
  display_name: string;
  confidence: number;
  box: [number, number, number, number];
  box_normalized: [number, number, number, number];
  area_percent: number;
  is_small: boolean;
};

export type GuavaAnalysisSummary = {
  total_detections: number;
  fruit_rot_count: number;
  mechanical_damage_count: number;
  total_defect_area_percent: number;
};

export type GuavaAnalysisResult = {
  class: string; // "Class A" | "Class B" | "Class C"
  grade: GuavaGrade;
  label: string;
  reason: string;
  confidence: number;
  detections: GuavaDetection[];
  summary: GuavaAnalysisSummary;
  image_size: { width: number; height: number };
  annotated_image_base64: string;
  model_version: string;
  architecture: string;
};

export type GuavaHistoryItem = {
  id: string;
  result: string;
  grade?: GuavaGrade;
  label?: string;
  reason?: string;
  detections_count?: number;
  confidence: number;
  date: string;
  preview: string | null;
};

export function resolveGrade(item: {
  grade?: string;
  result?: string;
  class?: string;
}): GuavaGrade {
  const g = (item.grade || "").toUpperCase();
  if (g === "A" || g === "B" || g === "C") return g;

  const text = (item.class || item.result || "").toLowerCase();
  if (text.includes("class a") || text === "healthy" || text === "healthy_guava") {
    return "A";
  }
  if (text.includes("class b")) {
    return "B";
  }
  return "C";
}

export const GRADE_META: Record<
  GuavaGrade,
  {
    title: string;
    shortLabel: string;
    badgeClass: string;
    textClass: string;
    borderClass: string;
    bgSoftClass: string;
  }
> = {
  A: {
    title: "Class A (Healthy)",
    shortLabel: "Healthy",
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    textClass: "text-emerald-600 dark:text-emerald-400",
    borderClass: "border-emerald-500/40",
    bgSoftClass: "bg-emerald-50 dark:bg-emerald-950/30",
  },
  B: {
    title: "Class B (Minor Fruit Rot)",
    shortLabel: "Minor Fruit Rot",
    badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    textClass: "text-amber-600 dark:text-amber-400",
    borderClass: "border-amber-500/40",
    bgSoftClass: "bg-amber-50 dark:bg-amber-950/30",
  },
  C: {
    title: "Class C (Damaged)",
    shortLabel: "Severe / Mechanical Damage",
    badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
    textClass: "text-rose-600 dark:text-rose-400",
    borderClass: "border-rose-500/40",
    bgSoftClass: "bg-rose-50 dark:bg-rose-950/30",
  },
};

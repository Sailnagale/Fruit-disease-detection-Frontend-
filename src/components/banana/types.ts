export interface DefectItem {
  type: string;
  severity: string;
  area_percentage: number;
  description?: string | null;
}

export interface BananaDetection {
  banana_id: number;
  track_id?: number | null;
  box: number[];
  confidence: number;
  ripeness: string;
  ripeness_confidence: number;
  quality: string;
  quality_confidence: number;
  grade: string;
  grade_reason: string;
  defects: DefectItem[];
  crop_base64?: string | null;
}

export interface GradesSummary {
  A: number;
  B: number;
  C: number;
  [key: string]: number;
}

export interface RipenessSummary {
  unripe: number;
  ripe: number;
  overripe: number;
  [key: string]: number;
}

export interface QualitySummary {
  good: number;
  damaged: number;
  rotten: number;
  [key: string]: number;
}

export interface InspectionResult {
  id?: string | null;
  filename: string;
  created_at?: string;
  banana_count: number;
  detector_model: string;
  classifier_mode: string;
  grades_summary: GradesSummary;
  ripeness_summary: RipenessSummary;
  quality_summary: QualitySummary;
  average_confidence: number;
  detections: BananaDetection[];
  annotated_image_base64?: string | null;
  batch_id?: string | null;
}

export interface BatchInspectionItem {
  id: string;
  filename: string;
  banana_count: number;
  grades: GradesSummary;
  ripeness: RipenessSummary;
  quality: QualitySummary;
  average_confidence: number;
  annotated_image_base64?: string | null;
}

export interface BatchResult {
  batch_id: string;
  batch_name: string;
  total_images: number;
  total_bananas: number;
  quality_score: number;
  detector_model: string;
  classifier_mode: string;
  grades_summary: GradesSummary;
  ripeness_summary: RipenessSummary;
  quality_summary: QualitySummary;
  inspections: BatchInspectionItem[];
}

export interface LiveFrameResult {
  banana_count: number;
  detector_model: string;
  classifier_mode: string;
  grades_summary: GradesSummary;
  ripeness_summary: RipenessSummary;
  quality_summary: QualitySummary;
  detections: Array<{
    banana_id: number;
    box: number[];
    confidence: number;
    grade: string;
    ripeness: string;
    quality: string;
    grade_reason: string;
  }>;
}

export interface VideoTrackedBanana {
  track_id: number;
  banana_id: number;
  first_frame: number;
  last_frame: number;
  best_confidence: number;
  box: number[];
  ripeness: string;
  quality: string;
  grade: string;
  grade_reason: string;
}

export interface VideoTimelineDetection {
  banana_id: number;
  track_id?: number | null;
  box: number[];
  confidence: number;
  grade: string;
  ripeness: string;
  quality: string;
}

export interface VideoTimelineFrame {
  frame_index: number;
  time_sec: number;
  banana_count: number;
  grades_summary: GradesSummary;
  detections: VideoTimelineDetection[];
}

export interface VideoResult {
  inspection_id: string;
  filename: string;
  total_frames_processed: number;
  video_size?: { width: number; height: number };
  unique_banana_count: number;
  tracking_algorithm: string;
  detector_model: string;
  classifier_mode: string;
  grades_summary: GradesSummary;
  ripeness_summary: RipenessSummary;
  quality_summary: QualitySummary;
  tracked_bananas: VideoTrackedBanana[];
  frame_timeline?: VideoTimelineFrame[];
  sample_preview_base64?: string | null;
  annotated_frames_base64?: string[];
}

export interface DashboardStats {
  totals: {
    inspections: number;
    bananas: number;
  };
  grades: {
    A: number;
    B: number;
    C: number;
    distribution: {
      A_pct: number;
      B_pct: number;
      C_pct: number;
    };
  };
  quality: {
    good: number;
    damaged: number;
    rotten: number;
  };
  ripeness: {
    unripe: number;
    ripe: number;
    overripe: number;
  };
  recent_history: Array<{
    id: string;
    filename: string;
    source_type: string;
    banana_count: number;
    grades: GradesSummary;
    quality: QualitySummary;
    average_confidence: number;
    created_at: string | null;
  }>;
}

export interface DefectFrequencyItem {
  defect: string;
  count: number;
  avg_area: number;
}

export interface InspectionListItem {
  id: string;
  filename: string;
  source_type: string;
  banana_count: number;
  grades_summary: GradesSummary;
  created_at: string | null;
}

export interface BananaUser {
  email: string;
  role: string;
  full_name?: string | null;
}

export interface AdminUserItem {
  id: number;
  email: string;
  full_name?: string | null;
  role: string;
  created_at?: string | null;
}

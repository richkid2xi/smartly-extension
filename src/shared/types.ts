export type EvaluationTier = 'Excellent' | 'Good' | 'Average' | 'Fair' | 'Poor';

export type LecturerFillStatus = 'Not Started' | 'Filled' | 'Filled (needs review)' | 'Submitted';

export interface LecturerEntry {
  courseCode: string;
  courseTitle: string;
  lecturerName: string;
  rowIndex: number;
  status?: LecturerFillStatus;
}

export interface SkippedSummaryItem {
  questionLabel: string;
  reason: string;
}

export interface FillResultSnapshot {
  total: number;
  filled: number;
  skipped: SkippedSummaryItem[];
}

export interface CourseLecturer {
  id: string;
  courseCode: string;
  courseTitle: string;
  lecturerName: string;
  hashId: string;
  rowIndex?: number;
  status: LecturerFillStatus;
  selectedTier?: EvaluationTier;
  lastFillResult?: FillResultSnapshot;
}

export interface TierPreset {
  tier: EvaluationTier;
  preferredLabels: string[];
  yesNoPreference: 'Yes' | 'No';
  commentPresets: string[]; // Exactly 6 strings
}

export interface StorageData {
  courses: CourseLecturer[];
  activeTierAll?: EvaluationTier;
  tierPresets: Record<EvaluationTier, TierPreset>;
  lastUpdated: number;
  themeMode: 'light' | 'dark' | 'system';
  cacheVersion: number;
  autoSubmitEnabled: boolean;
  activeCourseCode?: string | null;
}

export const DEFAULT_STORAGE: StorageData = {
  courses: [],
  tierPresets: {} as any,
  lastUpdated: 0,
  themeMode: 'system',
  cacheVersion: 1,
  autoSubmitEnabled: false,
};

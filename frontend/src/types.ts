export const EMOTIONS = ["Angry", "Fearful", "Happy", "Neutral", "Sad"] as const;

export type Emotion = (typeof EMOTIONS)[number];

export interface Prediction {
  id: number;
  created_at: string;
  filename: string;
  source_type: "upload" | "mic";
  predicted_emotion: Emotion;
  actual_emotion: Emotion | null;
  is_correct: number | null;
  notes: string;
}

export interface AnalyticsSummary {
  total_predictions: number;
  reviewed_count: number;
  correct_count: number;
  by_emotion: { emotion: string; count: number }[];
  by_day: { day: string; count: number }[];
  by_source: { source: string; count: number }[];
}

export interface ModelEvalResult {
  model: string;
  accuracy: number;
  macro_f1: number;
  classes: string[];
  confusion_matrix: number[][];
}

export interface LosoBenchmark {
  accuracy: number;
  macro_f1: number;
  folds: { actor: number; clips: number; correct: number }[];
}

export interface EvaluationData {
  baseline?: ModelEvalResult;
  wavlm_fixed?: ModelEvalResult;
  wavlm_loso?: LosoBenchmark;
}

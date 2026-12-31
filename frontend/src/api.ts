import type {
  AnalyticsSummary,
  Emotion,
  EvaluationData,
  Prediction,
} from "./types";

// Empty in local dev (uses Vite proxy). On Vercel, set VITE_API_URL to your Render URL.
export const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

async function checkResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function analyzeAudio(
  file: File,
  sourceType: "upload" | "mic" = "upload",
): Promise<Prediction> {
  const form = new FormData();
  form.append("file", file);
  form.append("source_type", sourceType);
  const res = await fetch(`${API_BASE}/api/analyze`, { method: "POST", body: form });
  return checkResponse<Prediction>(res);
}

export async function getPredictions(
  emotion = "",
  search = "",
): Promise<Prediction[]> {
  const params = new URLSearchParams();
  if (emotion) params.set("emotion", emotion);
  if (search) params.set("search", search);
  const query = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${API_BASE}/api/predictions${query}`);
  return checkResponse<Prediction[]>(res);
}

export async function updatePrediction(
  id: number,
  data: { actual_emotion?: Emotion; notes?: string },
): Promise<Prediction> {
  const res = await fetch(`${API_BASE}/api/predictions/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return checkResponse<Prediction>(res);
}

export async function deletePrediction(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/api/predictions/${id}`, { method: "DELETE" });
  if (!res.ok) {
    throw new Error("Could not delete prediction.");
  }
}

export async function getAnalyticsSummary(): Promise<AnalyticsSummary> {
  const res = await fetch(`${API_BASE}/api/analytics/summary`);
  return checkResponse<AnalyticsSummary>(res);
}

export async function getEvaluationData(): Promise<EvaluationData> {
  const res = await fetch(`${API_BASE}/api/analytics/evaluation`);
  return checkResponse<EvaluationData>(res);
}

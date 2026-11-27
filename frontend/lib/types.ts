// §4.1 数据契约 —— 逐字冻结，禁止重命名任何字段。

export type Stance = "支持" | "反对" | "中立" | "视情况而定";
export type JobStatus = "queued" | "fetching" | "extracting" | "clustering" | "done" | "failed";

export interface AnswerCard {
  answer_id: string; author: string; upvotes: number;
  key_quote: string; content_preview: string; original_url: string;
}
export interface Cluster {
  cluster_id: string; label: string; stance: Stance;
  answer_count: number; total_upvotes: number; avg_emotion: number;
  is_gap: boolean; x: number; y: number; answers: AnswerCard[];
}
export interface AnalyzeResult {
  clusters: Cluster[];
  meta: { total_answers: number; valid_answers: number; elapsed_ms: number;
          from_cache: boolean;
          timings: { pull_ms: number; extract_ms: number; cluster_ms: number } };
}
export interface JobProgress { stage: string; done: number; total: number; message: string; }
export interface JobState {
  job_id: string; status: JobStatus;
  progress: JobProgress | null; result: AnalyzeResult | null; error_code: string | null;
}
export interface SeedItem { id: string; question: string; }

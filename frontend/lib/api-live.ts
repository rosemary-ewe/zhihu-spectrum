// 真实后端传输层：对应 §5 的五个端点，只在设置了 NEXT_PUBLIC_API_BASE 时启用。
// 未设置时 lib/api.ts 走内置 mock，预览行为完全不变。

import type { AnalyzeResult, JobProgress, SeedItem } from "@/lib/types";
import { PreviewError } from "@/lib/errors";

const BASE = (process.env.NEXT_PUBLIC_API_BASE ?? "").replace(/\/+$/, "");
const POLL_MS = 1500;
const JOB_TIMEOUT_MS = 120_000;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const liveEnabled = BASE.length > 0;

type Json = Record<string, unknown>;

async function readJson(response: Response): Promise<Json | null> {
  try {
    return (await response.json()) as Json;
  } catch {
    return null;
  }
}

export async function analyzeLive(
  question: string,
  onProgress: (progress: JobProgress) => void,
): Promise<AnalyzeResult> {
  const created = await fetch(`${BASE}/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });

  if (created.status === 429) throw new PreviewError("RATE_LIMITED");
  if (created.status === 422) throw new PreviewError("INVALID_QUESTION");
  if (created.status !== 202) throw new PreviewError("INTERNAL_ERROR");

  const createdBody = await readJson(created);
  const jobId = typeof createdBody?.job_id === "string" ? createdBody.job_id : "";
  if (!jobId) throw new PreviewError("INTERNAL_ERROR");

  onProgress({ stage: "fetching", done: 0, total: 0, message: "正在拉取回答" });

  const deadline = Date.now() + JOB_TIMEOUT_MS;
  while (Date.now() < deadline) {
    await sleep(POLL_MS);

    let state: Json | null = null;
    try {
      state = await readJson(await fetch(`${BASE}/analyze/${jobId}`));
    } catch {
      continue;
    }
    if (!state) continue;

    const progress = state.progress as JobProgress | null;
    if (progress && typeof progress.stage === "string") onProgress(progress);

    if (state.status === "done" && state.result) {
      return state.result as unknown as AnalyzeResult;
    }
    if (state.status === "failed") {
      const code = typeof state.error_code === "string" ? state.error_code : "INTERNAL_ERROR";
      throw new PreviewError(code);
    }
  }

  throw new PreviewError("JOB_TIMEOUT");
}

export async function fetchSeedsLive(): Promise<SeedItem[]> {
  try {
    const response = await fetch(`${BASE}/seeds`);
    if (!response.ok) return [];
    const body = (await response.json()) as SeedItem[];
    return Array.isArray(body) ? body : [];
  } catch {
    return [];
  }
}

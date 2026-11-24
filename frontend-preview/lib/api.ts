// 传输层：设置了 NEXT_PUBLIC_API_BASE 时打真实后端，否则走内置 mock。
// 预览页的行为在未配置环境变量时完全不变。

import type { AnalyzeResult, JobProgress } from "@/lib/types";
import { SEEDS, resultFor } from "@/lib/mock";
import { analyzeLive, liveEnabled } from "@/lib/api-live";
import { PreviewError } from "@/lib/errors";

export { PreviewError } from "@/lib/errors";
export { liveEnabled } from "@/lib/api-live";

export type PreviewScenario = "normal" | "empty" | "rate_limited" | "error" | "slow";

/** 仅供预览页的「状态演示」使用：下一次 analyze 消费一次后自动复位。 */
let pendingScenario: PreviewScenario = "normal";

export function setPreviewScenario(scenario: PreviewScenario) {
  pendingScenario = scenario;
}

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

const resultCache = new Map<string, AnalyzeResult>();

export function seedList() {
  return SEEDS;
}

export async function analyze(
  question: string,
  onProgress: (progress: JobProgress) => void,
): Promise<AnalyzeResult> {
  if (liveEnabled) return analyzeLive(question, onProgress);

  const scenario = pendingScenario;
  pendingScenario = "normal";
  const t0 = Date.now();

  // 模拟服务冷启动：POST /analyze 迟迟不返回 202
  await sleep(scenario === "slow" ? 9000 : 320);

  if (scenario === "rate_limited") throw new PreviewError("RATE_LIMITED");

  // 结果缓存命中：全程零计算
  const cached = resultCache.get(question);
  if (cached) {
    onProgress({ stage: "clustering", done: 0, total: 0, message: "命中结果缓存" });
    await sleep(520);
    return { ...cached, meta: { ...cached.meta, from_cache: true, elapsed_ms: 240 } };
  }

  onProgress({ stage: "fetching", done: 0, total: 0, message: "正在拉取知乎回答" });
  await sleep(820);
  if (scenario === "empty") throw new PreviewError("TOO_FEW_ANSWERS");

  const total = 18 + Math.floor(Math.random() * 8);
  for (let done = 0; done <= total; done += 1) {
    onProgress({ stage: "extracting", done, total, message: "正在抽取各方观点" });
    await sleep(55);
  }
  if (scenario === "error") throw new PreviewError("INTERNAL_ERROR");

  onProgress({ stage: "clustering", done: 0, total: 0, message: "正在生成观点光谱" });
  await sleep(900);

  const base = resultFor(question);
  const result: AnalyzeResult = {
    ...base,
    meta: {
      ...base.meta,
      elapsed_ms: Date.now() - t0,
      from_cache: false,
      timings: { pull_ms: 820, extract_ms: total * 55, cluster_ms: 900 },
    },
  };

  resultCache.set(question, result);
  return result;
}

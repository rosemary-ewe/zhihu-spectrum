// 预览版传输层 —— 全部为本地模拟，不发起任何网络请求。
// 接真实后端时，只需把 analyze() 换成 §5 的 fetch 调用，hook 与组件零改动。

import type { AnalyzeResult, JobProgress } from "@/lib/types";
import { SEEDS, resultFor } from "@/lib/mock";

export type PreviewScenario = "normal" | "empty" | "rate_limited" | "error" | "slow";

/** 仅供预览页的「状态演示」使用：下一次 analyze 消费一次后自动复位。 */
let pendingScenario: PreviewScenario = "normal";

export function setPreviewScenario(scenario: PreviewScenario) {
  pendingScenario = scenario;
}

export class PreviewError extends Error {
  errorCode: string;

  constructor(errorCode: string) {
    super(errorCode);
    this.name = "PreviewError";
    this.errorCode = errorCode;
  }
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

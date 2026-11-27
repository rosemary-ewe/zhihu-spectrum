"use client";

import { useCallback, useRef, useState } from "react";
import type { AnalyzeResult, JobProgress } from "@/lib/types";
import { PreviewError, analyze } from "@/lib/api";
import { COPY } from "@/lib/copy";

/** 接真实后端时：GET /analyze/{job_id} 的轮询间隔（预览版为本地模拟，不使用）。 */
const POLL_MS = 1500;
/** 8s 未收到 202 → 显示唤醒提示，但不中断请求。 */
const WAKE_NOTICE_MS = 8000;

export type AnalyzeState = "idle" | "submitting" | "running" | "done" | "failed";

export interface UseAnalyze {
  state: AnalyzeState;
  result: AnalyzeResult | null;
  progress: JobProgress | null;
  errorCode: string | null;
  notice: string | null;
  submit: (question: string) => void;
  reset: () => void;
}

export function useAnalyze(): UseAnalyze {
  const [state, setState] = useState<AnalyzeState>("idle");
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [progress, setProgress] = useState<JobProgress | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const runToken = useRef(0);
  const busy = useRef(false);

  const reset = useCallback(() => {
    runToken.current += 1;
    busy.current = false;
    setState("idle");
    setResult(null);
    setProgress(null);
    setErrorCode(null);
    setNotice(null);
  }, []);

  const submit = useCallback((question: string) => {
    const q = question.trim();
    // 非 idle/done/failed 时忽略调用（去抖）
    if (!q || busy.current) return;

    busy.current = true;
    const token = runToken.current + 1;
    runToken.current = token;

    setResult(null);
    setErrorCode(null);
    setNotice(null);
    setProgress({ stage: "queued", done: 0, total: 0, message: "任务已提交" });
    setState("submitting");

    const wakeTimer = setTimeout(() => {
      if (token === runToken.current) setNotice(COPY.notice.wake);
    }, WAKE_NOTICE_MS);

    analyze(q, (p) => {
      if (token !== runToken.current) return;
      setNotice(null);
      setProgress(p);
      setState("running");
    })
      .then((res) => {
        if (token !== runToken.current) return;
        setResult(res);
        setProgress({ stage: "done", done: 0, total: 0, message: "分析完成" });
        setState("done");
      })
      .catch((err: unknown) => {
        if (token !== runToken.current) return;
        setErrorCode(err instanceof PreviewError ? err.errorCode : "INTERNAL_ERROR");
        setState("failed");
      })
      .finally(() => {
        clearTimeout(wakeTimer);
        if (token === runToken.current) {
          setNotice(null);
          busy.current = false;
        }
      });
  }, []);

  return { state, result, progress, errorCode, notice, submit, reset };
}

export { POLL_MS };

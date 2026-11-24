"use client";

import { COPY } from "@/lib/copy";
import type { AnalyzeState } from "@/hooks/useAnalyze";
import type { JobProgress } from "@/lib/types";

const STEPS = [
  { key: "fetching", text: COPY.stage.fetching },
  { key: "extracting", text: COPY.stage.extracting },
  { key: "clustering", text: COPY.stage.clustering },
];

interface StageProgressProps {
  state: AnalyzeState;
  progress: JobProgress | null;
  notice: string | null;
}

export default function StageProgress({ state, progress, notice }: StageProgressProps) {
  const found = STEPS.findIndex((step) => step.key === (progress?.stage ?? ""));
  const current = found < 0 ? 0 : found;

  const inner =
    progress?.stage === "extracting" && (progress.total ?? 0) > 0
      ? progress.done / progress.total
      : 0;

  const percent = Math.min(100, Math.round(((current + inner) / STEPS.length) * 100));
  const running = state === "running" || state === "submitting";

  return (
    <div className="mt-5 rounded-2xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-100">
        <div
          className="h-full rounded-full bg-zinc-900 transition-[width] duration-500 ease-out"
          style={{ width: `${Math.max(percent, 6)}%` }}
        />
      </div>

      <ul className="mt-4 space-y-3">
        {STEPS.map((step, index) => {
          const active = running && index === current;
          const done = !running || index < current;
          const suffix =
            step.key === "extracting" && (progress?.total ?? 0) > 0
              ? `（${progress?.done ?? 0}/${progress?.total ?? 0}）`
              : "";

          return (
            <li key={step.key} className="flex items-center gap-2.5 text-sm">
              <span className="flex h-4 w-4 items-center justify-center">
                {active ? (
                  <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-900" />
                ) : done ? (
                  <span className="text-[13px] leading-none text-emerald-600">✓</span>
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />
                )}
              </span>
              <span
                className={
                  active
                    ? "font-medium text-zinc-900"
                    : done
                      ? "text-zinc-400"
                      : "text-zinc-400"
                }
              >
                {step.text}
                {suffix}
              </span>
            </li>
          );
        })}
      </ul>

      {notice ? (
        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">{notice}</p>
      ) : null}
    </div>
  );
}

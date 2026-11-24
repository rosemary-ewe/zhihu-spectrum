"use client";

import { COPY, errorText } from "@/lib/copy";
import { SEEDS } from "@/lib/mock";

interface ErrorStateProps {
  errorCode: string | null;
  onRetry: () => void;
  onPickSeed?: (question: string) => void;
}

export default function ErrorState({ errorCode, onRetry, onPickSeed }: ErrorStateProps) {
  return (
    <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50/60 px-6 py-9 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-100 text-rose-500">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 8v5" strokeLinecap="round" />
          <circle cx="12" cy="16.4" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="8.2" />
        </svg>
      </div>

      <p className="mt-3 text-sm text-rose-700">{errorText(errorCode)}</p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-700"
      >
        {COPY.error.action.retry}
      </button>

      {onPickSeed ? (
        <div className="mt-5 border-t border-rose-200/70 pt-4">
          <p className="text-[11px] text-zinc-500">{COPY.empty.body}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {SEEDS.map((seed) => (
              <button
                key={seed.id}
                type="button"
                onClick={() => onPickSeed(seed.question)}
                className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs text-zinc-600 transition hover:border-zinc-400 hover:text-zinc-900"
              >
                {seed.question}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

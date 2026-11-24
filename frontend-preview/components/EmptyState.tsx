"use client";

import { useState } from "react";
import { COPY } from "@/lib/copy";
import { SEEDS } from "@/lib/mock";

interface EmptyStateProps {
  onPickSeed: (question: string) => void;
}

export default function EmptyState({ onPickSeed }: EmptyStateProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-10 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.6-3.6" strokeLinecap="round" />
        </svg>
      </div>

      <h3 className="mt-4 text-base font-semibold text-zinc-900">{COPY.empty.title}</h3>
      <p className="mt-1.5 text-sm text-zinc-500">{COPY.empty.body}</p>

      {expanded ? (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {SEEDS.map((seed) => (
            <button
              key={seed.id}
              type="button"
              onClick={() => onPickSeed(seed.question)}
              className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-900"
            >
              {seed.question}
            </button>
          ))}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-4 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-900"
        >
          {COPY.empty.action}
        </button>
      )}
    </div>
  );
}

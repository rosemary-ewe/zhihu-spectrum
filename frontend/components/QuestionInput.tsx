"use client";

import { COPY } from "@/lib/copy";
import { SEEDS } from "@/lib/mock";

interface QuestionInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  busy: boolean;
  onPickSeed: (question: string) => void;
}

export default function QuestionInput({
  value,
  onChange,
  onSubmit,
  busy,
  onPickSeed,
}: QuestionInputProps) {
  const length = value.trim().length;
  const ready = length >= 5 && length <= 100;

  return (
    <div>
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition focus-within:border-zinc-400 focus-within:shadow-[0_4px_20px_rgba(0,0,0,0.06)]">
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (ready && !busy) onSubmit();
            }
          }}
          rows={2}
          maxLength={100}
          placeholder={COPY.input.placeholder}
          className="block w-full resize-none rounded-t-2xl bg-transparent px-4 pb-2 pt-4 text-[15px] leading-6 text-zinc-900 outline-none placeholder:text-zinc-400"
        />
        <div className="flex items-center justify-between gap-3 border-t border-zinc-100 px-3 py-2.5">
          <span className="min-w-0 truncate pl-1 text-[11px] text-zinc-400">
            5–100 字 · Enter 提交 · 演示模式，无需联网
          </span>
          <button
            type="button"
            onClick={onSubmit}
            disabled={!ready || busy}
            className="shrink-0 whitespace-nowrap rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition enabled:hover:bg-zinc-700 disabled:cursor-not-allowed disabled:bg-zinc-300"
          >
            {COPY.button.submit}
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-[11px] text-zinc-400">示例问题</span>
        {SEEDS.map((seed) => (
          <button
            key={seed.id}
            type="button"
            onClick={() => onPickSeed(seed.question)}
            disabled={busy}
            className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs text-zinc-600 transition enabled:hover:border-zinc-400 enabled:hover:text-zinc-900 disabled:opacity-50"
          >
            {seed.question}
          </button>
        ))}
      </div>
    </div>
  );
}

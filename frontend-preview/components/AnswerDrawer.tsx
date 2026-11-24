"use client";

import { useEffect, useRef } from "react";
import type { Cluster } from "@/lib/types";
import { COPY } from "@/lib/copy";
import { STANCE_COLOR } from "@/lib/mock";

interface AnswerDrawerProps {
  cluster: Cluster | null;
  onClose: () => void;
}

export default function AnswerDrawer({ cluster, onClose }: AnswerDrawerProps) {
  const open = cluster !== null;
  // 关闭时保留上一簇内容，让滑出动画期间抽屉里不是空白
  const lastRef = useRef<Cluster | null>(null);
  if (cluster) lastRef.current = cluster;
  const shown = cluster ?? lastRef.current;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className={`fixed inset-0 z-40 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div
        className={`absolute inset-0 bg-zinc-900/30 transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={COPY.drawer.title}
        className={`absolute right-0 top-0 flex h-full w-full flex-col bg-white shadow-[-12px_0_40px_rgba(24,24,27,0.12)] transition-transform duration-300 ease-out sm:w-[420px] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {shown ? (
          <>
            <div className="flex items-start justify-between gap-3 border-b border-zinc-100 px-5 py-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: STANCE_COLOR[shown.stance] }}
                  />
                  <h3 className="truncate text-[15px] font-semibold text-zinc-900">{shown.label}</h3>
                  {shown.is_gap ? (
                    <span className="shrink-0 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-500">
                      {COPY.gap.tag}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-[11px] text-zinc-400">
                  {COPY.drawer.title} · {shown.stance} · {shown.answer_count} 条回答 ·{" "}
                  {shown.total_upvotes} 赞同
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="关闭"
                className="shrink-0 rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <ul className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {shown.answers.map((answer) => (
                <li key={answer.answer_id} className="relative pl-3.5">
                  <span
                    className="absolute left-0 top-1 h-[calc(100%-10px)] w-[3px] rounded-full"
                    style={{ background: STANCE_COLOR[shown.stance] }}
                  />
                  <div className="flex items-baseline justify-between gap-2 text-xs text-zinc-500">
                    <span className="truncate font-medium text-zinc-700">{answer.author}</span>
                    <span className="shrink-0">{answer.upvotes} 赞同</span>
                  </div>
                  <p className="mt-1.5 text-[15px] font-semibold leading-6 text-zinc-900">
                    {answer.key_quote}
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-zinc-600">
                    {answer.content_preview}
                  </p>
                  <a
                    href={answer.original_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-block text-xs text-blue-600 hover:underline"
                  >
                    {COPY.drawer.link} ↗
                  </a>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </aside>
    </div>
  );
}

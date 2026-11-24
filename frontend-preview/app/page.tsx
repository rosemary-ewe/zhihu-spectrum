"use client";

import { useEffect, useRef, useState } from "react";
import QuestionInput from "@/components/QuestionInput";
import StageProgress from "@/components/StageProgress";
import SpectrumChart from "@/components/SpectrumChart";
import AnswerDrawer from "@/components/AnswerDrawer";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { useAnalyze } from "@/hooks/useAnalyze";
import { COPY } from "@/lib/copy";
import { SEEDS, STANCE_COLOR } from "@/lib/mock";
import { liveEnabled, setPreviewScenario, type PreviewScenario } from "@/lib/api";

const SCENARIOS: { key: PreviewScenario; label: string }[] = [
  { key: "empty", label: "回答太少" },
  { key: "rate_limited", label: "请求限流" },
  { key: "error", label: "内部错误" },
  { key: "slow", label: "唤醒延迟" },
];

export default function Page() {
  const [question, setQuestion] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { state, result, progress, errorCode, notice, submit, reset } = useAnalyze();

  const busy = state === "submitting" || state === "running";
  const selected = result?.clusters.find((cluster) => cluster.cluster_id === selectedId) ?? null;

  const run = (next: string) => {
    setSelectedId(null);
    setQuestion(next);
    submit(next);
  };

  const runScenario = (scenario: PreviewScenario) => {
    setPreviewScenario(scenario);
    run(question.trim() || SEEDS[0].question);
  };

  const retry = () => {
    if (question.trim()) run(question.trim());
  };

  // 预览便利：带上 ?q=问题 打开即可直接出图（便于截图与分享链接）
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    const preset = new URLSearchParams(window.location.search).get("q");
    if (preset && preset.trim().length >= 5) run(preset.trim());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen">
      <div className="w-full px-4 py-10 sm:px-8 sm:py-12 lg:px-12">
        <header className="max-w-3xl">
          <div className="flex items-center gap-2">
            <h1 className="text-[26px] font-bold tracking-tight text-zinc-900 sm:text-3xl">
              知乎观点光谱
            </h1>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
              {COPY.demo.badge}
            </span>
          </div>
          <p className="mt-2 text-sm leading-6 text-zinc-500">
            用一句话提出一个争议问题，回答会被拆成观点、聚成立场，最后散成一张可以点击的坐标。
          </p>
        </header>

        <section className="mt-6">
          <QuestionInput
            value={question}
            onChange={setQuestion}
            onSubmit={() => run(question)}
            busy={busy}
            onPickSeed={run}
          />
        </section>

        {liveEnabled ? null : (
        <section className="mt-4 rounded-xl border border-dashed border-zinc-300 bg-white/70 px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <span className="text-[11px] font-medium tracking-wide text-zinc-400">
              预览状态（仅本 Demo）
            </span>
            {SCENARIOS.map((scenario) => (
              <button
                key={scenario.key}
                type="button"
                onClick={() => runScenario(scenario.key)}
                disabled={busy}
                className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-[11px] text-zinc-600 transition enabled:hover:border-zinc-400 enabled:hover:text-zinc-900 disabled:opacity-50"
              >
                {scenario.label}
              </button>
            ))}
            <button
              type="button"
              onClick={reset}
              className="rounded-md px-2 py-1 text-[11px] text-zinc-400 transition hover:text-zinc-700"
            >
              重置
            </button>
          </div>
        </section>
        )}

        {busy ? <StageProgress state={state} progress={progress} notice={notice} /> : null}

        {state === "failed" && errorCode === "TOO_FEW_ANSWERS" ? (
          <EmptyState onPickSeed={run} />
        ) : null}

        {state === "failed" && errorCode !== "TOO_FEW_ANSWERS" ? (
          <ErrorState errorCode={errorCode} onRetry={retry} onPickSeed={run} />
        ) : null}

        {state === "done" && result ? (
          <SpectrumChart
            question={question.trim()}
            clusters={result.clusters}
            meta={result.meta}
            onSelectCluster={setSelectedId}
          />
        ) : null}

        {state === "idle" ? <IdleGuide /> : null}

        <footer className="mt-12 border-t border-zinc-200 pt-5 text-center">
          <p className="text-xs text-zinc-400">{COPY.footer.disclaimer}</p>
          <p className="mt-1 text-[11px] text-zinc-300">
            {liveEnabled
              ? "已连接后端 API，回答与观点来自真实分析结果。"
              : "当前为纯前端预览：数据内置于 lib/mock.ts，不发任何网络请求，无需后端。"}
          </p>
        </footer>
      </div>

      <AnswerDrawer cluster={selected} onClose={() => setSelectedId(null)} />
    </div>
  );
}

function IdleGuide() {
  const items = [
    {
      title: "横轴是立场",
      body: "左侧反对、右侧支持，中立与「视情况而定」落在中间偏右的过渡带。",
    },
    {
      title: "气泡是一群人的共同论点",
      body: "面积越大代表回答越多，纵轴位置由这一群人的总赞同数决定。",
    },
    {
      title: "空心气泡是观点缺口",
      body: "只有一两条回答的少数派立场会被标出来，它们往往是最有意思的部分。",
    },
  ];

  return (
    <div className="mt-6 rounded-2xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-900">这张图怎么看</h2>
        <div className="flex items-center gap-2.5">
          {(["支持", "反对", "中立", "视情况而定"] as const).map((stance) => (
            <span key={stance} className="flex items-center gap-1 text-[11px] text-zinc-400">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: STANCE_COLOR[stance] }}
              />
              {stance}
            </span>
          ))}
        </div>
      </div>

      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {items.map((item) => (
          <li key={item.title} className="rounded-xl bg-zinc-50 p-3">
            <p className="text-xs font-medium text-zinc-800">{item.title}</p>
            <p className="mt-1 text-[11px] leading-5 text-zinc-500">{item.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

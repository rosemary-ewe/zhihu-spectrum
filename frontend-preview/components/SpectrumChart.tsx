"use client";

import dynamic from "next/dynamic";
import { Component, useMemo, useRef, type ReactNode } from "react";
import type { EChartsOption } from "echarts";
import type { Cluster, Stance } from "@/lib/types";
import { COPY } from "@/lib/copy";
import { STANCE_COLOR, STANCE_ORDER } from "@/lib/mock";

const ReactECharts = dynamic(() => import("echarts-for-react"), {
  ssr: false,
  loading: () => <ChartSkeleton />,
});

/** §6.6 X_BASE 的展示刻度（与坐标公式同源）。 */
const AXIS_MARKS: { stance: Stance; at: number }[] = [
  { stance: "反对", at: -1.0 },
  { stance: "中立", at: 0.0 },
  { stance: "视情况而定", at: 0.35 },
  { stance: "支持", at: 1.0 },
];

interface ChartDatum {
  value: [number, number];
  name: string;
  cluster_label: string;
  cluster_id: string;
  answer_count: number;
  total_upvotes: number;
  is_gap: boolean;
  symbolSize: number;
  itemStyle: Record<string, string | number>;
  label: Record<string, string | number | boolean>;
}

function toDatum(cluster: Cluster): ChartDatum {
  const color = STANCE_COLOR[cluster.stance];
  return {
    value: [cluster.x, cluster.y],
    name: cluster.label,
    cluster_label: cluster.label,
    cluster_id: cluster.cluster_id,
    answer_count: cluster.answer_count,
    total_upvotes: cluster.total_upvotes,
    is_gap: cluster.is_gap,
    // §8.3 公式原样保留：30 + sqrt(answer_count) * 18。
    // 注意：ECharts 5 的 series.symbolSize 回调第一个参数是 value 数组而非数据项，
    // 写成 d => d.answer_count 会恒取到 undefined（所有气泡都变成 48px），所以按项预计算。
    symbolSize: 30 + Math.sqrt(cluster.answer_count) * 18,
    itemStyle: cluster.is_gap
      ? { color: "transparent", borderColor: "#a1a1aa", borderWidth: 2 }
      : {
          color,
          borderColor: "#ffffff",
          borderWidth: 2,
          shadowBlur: 10,
          shadowColor: "rgba(24,24,27,0.10)",
          shadowOffsetY: 2,
        },
    label: {
      show: true,
      // 标签放在气泡外侧：气泡内文字会与图形叠色且放不下 4–5 字标签
      position: cluster.is_gap ? "top" : "right",
      distance: 8,
      fontSize: 13,
      fontWeight: 700,
      color: cluster.is_gap ? "#52525B" : "#27272A",
      formatter: cluster.label,
    },
  };
}

function ChartSkeleton() {
  return (
    <div className="flex h-[420px] w-full animate-pulse items-center justify-center">
      <span className="text-xs text-zinc-300">图表加载中…</span>
    </div>
  );
}

class ChartBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

interface FallbackListProps {
  clusters: Cluster[];
  onSelectCluster: (clusterId: string) => void;
}

function FallbackList({ clusters, onSelectCluster }: FallbackListProps) {
  return (
    <ul className="divide-y divide-zinc-100">
      {clusters.map((cluster) => (
        <li key={cluster.cluster_id}>
          <button
            type="button"
            onClick={() => onSelectCluster(cluster.cluster_id)}
            className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition hover:bg-zinc-50"
          >
            <span className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: STANCE_COLOR[cluster.stance] }}
              />
              <span className="text-sm font-medium text-zinc-900">{cluster.label}</span>
              {cluster.is_gap ? (
                <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-500">
                  {COPY.gap.tag}
                </span>
              ) : null}
            </span>
            <span className="shrink-0 text-xs text-zinc-400">
              {cluster.answer_count} 条 · {cluster.total_upvotes} 赞同
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

interface SpectrumChartProps {
  question: string;
  clusters: Cluster[];
  meta: {
    total_answers: number;
    valid_answers: number;
    elapsed_ms: number;
    from_cache: boolean;
    timings: { pull_ms: number; extract_ms: number; cluster_ms: number };
  };
  onSelectCluster: (clusterId: string) => void;
}

export default function SpectrumChart({
  question,
  clusters,
  meta,
  onSelectCluster,
}: SpectrumChartProps) {
  const chartRef = useRef<{
    getDataURL: (opts: { type: string; pixelRatio: number; backgroundColor: string }) => string;
  } | null>(null);

  const option: EChartsOption = useMemo(() => {
    const data = clusters.map(toDatum);
    const maxY = clusters.reduce((max, cluster) => Math.max(max, cluster.y), 0);

    return {
      animation: true,
      animationDuration: 640,
      animationEasing: "cubicOut",
      grid: { left: 28, right: 28, top: 46, bottom: 24, containLabel: false },
      xAxis: { type: "value", min: -1.6, max: 1.6, show: false },
      yAxis: { type: "value", inverse: true, show: false, min: -0.85, max: maxY + 0.85 },
      tooltip: {
        trigger: "item",
        borderWidth: 0,
        backgroundColor: "rgba(24,24,27,0.94)",
        padding: [8, 12],
        extraCssText: "border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,0.18);",
        textStyle: { color: "#ffffff", fontSize: 12 },
        formatter: (params: unknown) => {
          const datum = (params as { data: ChartDatum }).data;
          return `${datum.cluster_label} · ${datum.answer_count} 条回答 · ${datum.total_upvotes} 赞同`;
        },
      },
      series: [
        {
          type: "scatter",
          data: data as unknown as (number | string)[],
          // 气泡靠近时标签纵向避让，避免叠字
          labelLayout: { moveOverlap: "shiftY" },
          emphasis: {
            itemStyle: { shadowBlur: 18, shadowColor: "rgba(24,24,27,0.25)" },
          },
          z: 3,
        },
      ],
    };
  }, [clusters]);

  const handleExport = () => {
    const instance = chartRef.current;
    if (!instance) return;
    const url = instance.getDataURL({ type: "png", pixelRatio: 2, backgroundColor: "#ffffff" });
    const link = document.createElement("a");
    link.href = url;
    link.download = `知乎观点光谱-${Date.now()}.png`;
    link.click();
  };

  const handleClick = (params: unknown) => {
    const clusterId = (params as { data?: { cluster_id?: string } })?.data?.cluster_id;
    if (clusterId) onSelectCluster(clusterId);
  };

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-zinc-900">{question}</h2>
          <p className="mt-1 text-[11px] text-zinc-400">
            共 {meta.total_answers} 条回答 · 有效 {meta.valid_answers} 条 · 用时{" "}
            {(meta.elapsed_ms / 1000).toFixed(1)}s · {meta.from_cache ? "缓存命中" : "实时分析"}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2.5 sm:flex">
            {STANCE_ORDER.map((stance) => (
              <span key={stance} className="flex items-center gap-1 text-[11px] text-zinc-500">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: STANCE_COLOR[stance] }}
                />
                {stance}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="shrink-0 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-[11px] text-zinc-600 transition hover:border-zinc-400 hover:text-zinc-900"
          >
            导出图片
          </button>
        </div>
      </div>

      <div className="relative">
        <ChartBoundary
          fallback={<FallbackList clusters={clusters} onSelectCluster={onSelectCluster} />}
        >
          <ReactECharts
            option={option}
            style={{ height: "clamp(420px, 52vh, 680px)", width: "100%" }}
            notMerge
            lazyUpdate
            onChartReady={(instance: unknown) => {
              chartRef.current = instance as typeof chartRef.current;
              // 仅开发环境暴露实例，便于本地自动化点击验证；生产构建不执行
              if (process.env.NODE_ENV !== "production") {
                (window as unknown as { __spectrumChart?: unknown }).__spectrumChart = instance;
              }
            }}
            onEvents={{ click: handleClick }}
          />
        </ChartBoundary>
      </div>

      <div className="mx-7 mb-2 mt-1">
        <div className="relative h-9">
          <div className="absolute inset-x-0 top-[7px] h-px bg-gradient-to-r from-rose-200 via-zinc-200 to-emerald-200" />
          {AXIS_MARKS.map((mark) => {
            const left = ((mark.at + 1.6) / 3.2) * 100;
            return (
              <div
                key={mark.stance}
                className="absolute top-0 -translate-x-1/2 text-center"
                style={{ left: `${left}%` }}
              >
                <span
                  className="mx-auto block h-[7px] w-[7px] rounded-full border border-white"
                  style={{ background: STANCE_COLOR[mark.stance] }}
                />
                <span className="mt-1 block whitespace-nowrap text-[10px] text-zinc-400">
                  {mark.stance}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="border-t border-zinc-100 px-5 py-3 text-[11px] text-zinc-400">
        点击气泡查看该立场下的代表回答 · 空心气泡为{COPY.gap.tag}（≤2 条回答）· 纵轴按总赞同数排序
      </div>
    </div>
  );
}

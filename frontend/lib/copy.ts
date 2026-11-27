// §8.5 UI 文案 —— 逐字冻结，禁止改动。

export const COPY = {
  input: {
    placeholder: "输入一个有争议的问题，如：该不该裸辞？",
  },
  button: {
    submit: "生成观点光谱",
  },
  stage: {
    fetching: "正在拉取知乎回答…",
    extracting: "正在抽取各方观点…",
    clustering: "正在生成观点光谱…",
  },
  notice: {
    wake: "服务唤醒中，约 30 秒…",
  },
  empty: {
    title: "该问题下有效回答较少",
    body: "换个问题试试，或从示例问题开始：",
    action: "查看示例",
  },
  error: {
    generic: "分析失败，请重试",
    JOB_TIMEOUT: "分析超时了，试试示例问题",
    TOO_FEW_ANSWERS: "该问题下有效回答较少，换个问题试试",
    RATE_LIMITED: "请求太频繁了，休息一下再试试",
    SOURCE_ALL_FAILED: "这个问题暂时拿不到回答，演示版请先从示例问题开始",
    action: { retry: "重试" },
  },
  drawer: {
    title: "该立场下的回答",
    link: "查看原文",
  },
  demo: {
    badge: "演示数据",
  },
  footer: {
    disclaimer: "观点由 AI 自动抽取，可能存在偏差，请以知乎原文为准",
  },
  gap: {
    tag: "观点缺口",
  },
} as const;

const ERROR_MAP: Record<string, string> = {
  JOB_TIMEOUT: COPY.error.JOB_TIMEOUT,
  TOO_FEW_ANSWERS: COPY.error.TOO_FEW_ANSWERS,
  RATE_LIMITED: COPY.error.RATE_LIMITED,
  SOURCE_ALL_FAILED: COPY.error.SOURCE_ALL_FAILED,
};

/** error_code 未映射时一律 error.generic。 */
export function errorText(code: string | null): string {
  if (!code) return COPY.error.generic;
  return ERROR_MAP[code] ?? COPY.error.generic;
}

# 知乎观点光谱 · 前端预览（frontend-preview）

这是**纯前端预览版**：只有界面，没有后端、没有网络请求。目的是先把最终目标的观感、交互和状态流转
做出来，确认方向后再进入正式构建。

- 数据全部内置在 `lib/mock.ts`（5 个示例问题 + 任意问题的通用骨架）
- 传输层 `lib/api.ts` 只是本地模拟（延迟、进度、缓存、错误码都是模拟出来的）
- 组件、文案、配色、坐标公式严格遵循 BUILD SPEC 的 §4.1 / §6.6 / §8.x，后续可直接搬进正式 `frontend/`

## 本地运行

```bash
cd zhihu-spectrum/frontend-preview
npm install --cache .\.npm-cache      # Windows 下把缓存放在工作区内，避免权限问题
npm run dev                           # http://localhost:3000
npm run build                         # 零 TS 错误即通过
```

## 现在能看到的交互

1. 输入问题（5–100 字）或点示例问题 → 三个阶段依次推进：拉取回答 → 抽取观点（带 done/total）→ 生成光谱
2. 出图后点任意气泡 → 右侧抽屉滑出该立场的代表回答，点「查看原文」新窗口打开
3. 图表右上「导出图片」→ 下载 PNG
4. 页面上的「预览状态（仅本 Demo）」一行可以强制触发四种状态：回答太少（空态）、请求限流、
   内部错误、服务唤醒延迟（8 秒后出现唤醒提示）

## 目录

```
frontend-preview/
├── app/
│   ├── layout.tsx            # lang="zh-CN"，title 知乎观点光谱
│   ├── page.tsx              # 单列 max-w-3xl 居中布局 + 预览控制条
│   └── globals.css
├── components/
│   ├── QuestionInput.tsx     # 输入框 + 示例问题
│   ├── StageProgress.tsx     # 三阶段进度
│   ├── SpectrumChart.tsx     # ECharts 气泡图（含文字列表降级）
│   ├── AnswerDrawer.tsx      # 右侧抽屉
│   ├── EmptyState.tsx
│   └── ErrorState.tsx
├── hooks/useAnalyze.ts       # idle|submitting|running|done|failed 状态机
└── lib/
    ├── types.ts              # §4.1 数据契约（逐字）
    ├── copy.ts               # §8.5 UI 文案（逐字）
    ├── mock.ts               # 内置演示数据 + 坐标装配
    └── api.ts                # 模拟传输层（接后端时替换这一个文件）
```

## 接真实后端时改哪里

只改 `lib/api.ts` 的 `analyze()`：

- `POST /api/v1/analyze` → `{ job_id }`
- 每 1500 ms 轮询 `GET /api/v1/analyze/{job_id}`，`done | failed` 停止
- 成功返回 `result` 即 `AnalyzeResult`，失败抛带 `error_code` 的错误

`useAnalyze`、全部组件、文案都不用动。同时删掉 `page.tsx` 里的「预览状态」控制条和
`lib/api.ts` 的 `setPreviewScenario`。

## 与正式规格的差异

| 项 | 预览版 | 正式版要求 |
|---|---|---|
| 数据来源 | `lib/mock.ts` | 后端 `/api/v1` |
| 逐条抽取进度 | 定时器模拟 | 后端 `progress` 字段 |
| 预览控制条 | 有 | 删除（§8.2 无此项） |
| 分类标签 | 内置已写好 | LLM 生成 / 离线 `stance·序号` |
| 气泡标签位置 | 气泡右侧、深色 | 规格原文为气泡内、白色 |

### 为什么改了两处规格写法（实测结论）

1. **`symbolSize` 回调取不到数据项**。规格 §8.3 写的是 `symbolSize: d => 30 + Math.sqrt(d.answer_count) * 18`，
   但 ECharts 5 里这个回调的第一个参数是 value 数组（`[x, y]`），不是数据项，`d.answer_count` 恒为
   `undefined`，结果是所有气泡都变成 48px。现在改为在数据项上按同一公式预计算 `symbolSize`，
   公式本身一字未改。**正式版务必照此处理**，否则气泡大小不会随回答数变化。
2. **气泡内标签放不下，且与图形叠色**。4 字标签 56px 已接近气泡直径（3 条回答时约 61px），
   5 字必然溢出；白色文字压在半透明色块上可读性也差。改为气泡右侧深色标签后，任意长度标签都清晰，
   且不影响「点击气泡看回答」的交互。

## 自检方式

```bash
npm run build     # 必须 0 错误
npm run dev
# 浏览器打开：
#   http://localhost:3000                    首屏（空态引导）
#   http://localhost:3000/?q=该不该裸辞？      直接出图，便于截图
```


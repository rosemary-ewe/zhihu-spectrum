# 决策记录（与规格不同的地方及原因）

## 1. symbolSize 回调签名

规格 §8.3 写 `symbolSize: d => 30 + Math.sqrt(d.answer_count) * 18`。ECharts 5 里该回调第一个参数是 value 数组，`d.answer_count` 恒为 `undefined`，所有气泡都变 48px。改为按数据项预计算，公式不变。

## 2. 气泡标签位置

规格要求标签在气泡内、白色、14px。4 字标签 56px 已接近气泡直径（3 条回答约 61px），5 字必溢出；白字压在色块上可读性差。改为气泡右侧深色 13px。

## 3. /analyze/sync 与 smoke 的冲突

§5 规定 `/analyze/sync` 未命中返回 409，但 §10 Phase 2 又要求 sync 首次返回 `from_cache=false`、二次 `true`。两者不能同时成立。处理：smoke 冷启动走异步 `/analyze`，拿到 `from_cache=false`，再调 sync 验证 `true`；缓存已热时只验证缓存路径，不再消耗限流额度。

## 4. 限流只计 POST /analyze

§5 的「10 次/IP/小时」若也计 `/analyze/sync`，Phase 4 要求重跑 smoke 必然撞 429。现在只对创建任务的 `POST /analyze` 计数，`/healthz`、`/seeds`、`/analyze/{id}`、`/analyze/sync` 不计。

## 5. 多一张表 cache_entries

§6.2 只定义 `analysis_jobs`。双层缓存需要落盘表，新增 `cache_entries(cache_key, payload, created_at)`，TTL 在读取时判断。

## 6. 单簇占比阈值 0.8 → 0.5

离线词表分类粗糙，容易出现一个簇吞掉 60% 回答。降到 0.5 触发按立场回退，光谱形状更接近真实分布。

## 7. 簇立场取多数票

原实现取簇内第一条回答的立场，容易被带偏。改为簇内立场多数票。

## 8. 依赖安装走清华镜像

PyPI 直连在本机返回 `from versions: none`（网络不稳定），改用 `https://pypi.tuna.tsinghua.edu.cn/simple`。requirements.txt 未改。

## 9. DeepSeek 作为 LLM 供应商

规格预设 glm/doubao/qwen。按用户要求加 `deepseek`（`https://api.deepseek.com/v1`，`deepseek-chat`）。`LLM_API_KEY` 为空时仍走离线路径。

## 10. 新增 SOURCE_ALL_FAILED 的界面文案

§8.5 的错误文案表只有 4 个错误码，未映射一律走 generic。但「这个问题拿不到回答」是最常见的失败，用「分析失败，请重试」会让用户以为程序坏了、并反复重试同一条死路。新增一句「这个问题暂时拿不到回答，演示版请先从示例问题开始」，并在错误态直接给出示例问题按钮。

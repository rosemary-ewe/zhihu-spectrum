# 知乎观点光谱

把一个争议问题下的知乎回答，压缩成一张可点击的立场坐标：抽取结构化观点 → 聚类 → 气泡图展示，点气泡看该立场下的代表回答与原文链接。

- 前端：Next.js 14 App Router + TypeScript + Tailwind + ECharts
- 后端：FastAPI + Pydantic v2 + SQLAlchemy(SQLite) + scikit-learn
- LLM：OpenAI 兼容接口（默认 DeepSeek；也支持 glm / doubao / qwen）
- 没有 LLM Key 时自动走离线确定性路径（词表抽取 + 哈希嵌入），全链路仍可跑通

## 目录

```
frontend-preview/   前端（预览版，当前数据来自内置 mock）
backend/            FastAPI 服务 + 种子数据 + 验收脚本
PROGRESS.md         开发进度（中断后从这里续跑）
DECISIONS.md        与规格不同的实现选择及原因
```

## 本地运行

后端（Python 3.12，不要用 3.14，numpy/scikit-learn 装不上）：

```bash
cd zhihu-spectrum
py -3.12 -m venv .venv
.venv/Scripts/python -m pip install -r backend/requirements.txt
cd backend
../.venv/Scripts/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

前端：

```bash
cd zhihu-spectrum/frontend-preview
npm install --cache .npm-cache
npm run dev          # http://localhost:3000
```

验收（后端起来后另开一个终端）：

```bash
cd zhihu-spectrum/backend
../.venv/Scripts/python scripts/smoke_test.py   # 打印 SMOKE PASS 即通过
```

`smoke_test.py` 会验证：healthz、5 个种子问题的冷启动出图与缓存命中、簇数量与坐标约束、无效问题返回 422、未知任务返回 404。

## 配置

复制 `backend/.env.example` 为 `backend/.env` 再填。三个关键项：

| 变量 | 作用 |
|---|---|
| `LLM_API_KEY` | 空 → 离线词表模式；填了 → 真实 LLM 抽取 + 标签生成 |
| `ZHIHU_TOKEN` | 空 → 用 `backend/app/data/seeds` 的演示数据 |
| `CORS_ORIGINS` | 必须包含前端域名，否则浏览器拦截请求 |

默认走 DeepSeek：`LLM_BASE_URL=https://api.deepseek.com/v1`、`LLM_MODEL=deepseek-chat`。

## 把前端从 mock 切到真实后端

只改 `frontend-preview/lib/api.ts` 一个文件：把 `analyze()` 换成

```
POST {NEXT_PUBLIC_API_BASE}/analyze          → { job_id }
GET  {NEXT_PUBLIC_API_BASE}/analyze/{job_id} → 每 1500ms 轮询，done/failed 停止
```

`hooks/useAnalyze.ts` 与所有组件不用动。同时删掉 `app/page.tsx` 里的「预览状态」控制条和 `?q=` 直链。

## 部署

### 后端（Render 或任意 Python 主机）

构建：

```bash
pip install -r backend/requirements.txt
```

启动：

```bash
uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1
```

工作目录设为 `backend`，环境变量按 `backend/.env.example` 填。

两个必须注意的点：

1. **SQLite 需要持久盘**。Render 默认磁盘是临时的，容器重启后 `app.db` 会丢（缓存和历史任务丢失，种子数据在镜像里不受影响）。要么挂一个 Disk（例如挂到 `/var/data`，并设 `DB_URL=sqlite:////var/data/app.db`，注意是四个斜杠），要么接受重启即清空。
2. **`--workers 1` 不要改**。限流器与后台任务状态都在进程内存里，多 worker 会各算各的。

### 前端（Vercel）

- Root Directory 选 `frontend-preview`
- Framework 自动识别为 Next.js，构建命令 `npm run build`
- 环境变量 `NEXT_PUBLIC_API_BASE=https://<你的后端域名>/api/v1`

### 部署后的 CORS 回填

前端域名只在上线后才知道，顺序不能反：

1. 先部署后端，`CORS_ORIGINS` 临时填 `http://localhost:3000`
2. 部署前端拿到域名，例如 `https://zhihu-spectrum.vercel.app`
3. 回到后端把 `CORS_ORIGINS` 改成该域名（多个用逗号分隔），重新部署
4. 打开前端验证：出图、点气泡、导出图片

免费实例会休眠，冷启动约 30 秒。前端的「服务唤醒中，约 30 秒…」提示就是给这个场景准备的，不需要额外处理。

## 免责

观点由 AI 自动抽取，可能存在偏差，请以知乎原文为准。演示数据为构造内容，不代表真实回答。

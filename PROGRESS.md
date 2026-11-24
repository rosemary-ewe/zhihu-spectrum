# 进度（上下文丢失后读这个文件即可续跑）

更新时间：2026-11-24 20:50

## 已完成

- `frontend-preview/`：纯前端预览，生产服务跑在 http://localhost:3000
  - 组件、文案、状态机齐备；点击气泡开抽屉、导出 PNG、五种预览状态均验证过
  - `npm run build` 通过
- `backend/`：FastAPI 五个端点 + 离线全链路，`scripts/smoke_test.py` 输出 SMOKE PASS
  - venv 在 `zhihu-spectrum/.venv`（`py -3.12`，Python 3.12.3）
  - 依赖走清华镜像安装（PyPI 直连会失败）
  - 5 份种子数据 `backend/app/data/seeds/`，每份 18 条、全部 ≥55 字
  - 服务验证命令：`cd backend && ..\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000`

## 待办

1. 用户审阅前端后，把 `frontend-preview/lib/api.ts` 的 mock 换成真实 `/api/v1` 调用（只改这一个文件）
2. 用户提供 DeepSeek key → 填 `backend/.env` 的 `LLM_API_KEY` → 抽取从离线词表切到真实 LLM
3. 前端 `?q=` 直链与「预览状态」控制条在接入真实后端后删除

已完成：README（含 Vercel + Render 部署步骤、CORS 回填顺序、SQLite 持久盘要求）、`backend/.env.example`。

## 已验证的行为

- 冷启动：5 个种子问题 `/analyze` → done，`from_cache=false`，二次 `/analyze/sync` → `true`
- 热缓存重跑 smoke 仍 PASS（限流只计 `POST /analyze`，重跑不撞 429）
- 未知问题（不在种子里）→ 任务 `failed` + `SOURCE_ALL_FAILED`，不泄露堆栈
- 短问题 → 422；未知 job → 404 `JOB_NOT_FOUND`
- 第 11 次 `POST /analyze` → 429 `RATE_LIMITED`，同一时刻 `/analyze/sync` 仍返回 200

## 关键路径

- 前端：`zhihu-spectrum/frontend-preview`
- 后端：`zhihu-spectrum/backend`
- 构建规格：`技术路线说明书.txt`（仓库外，工作区根目录）

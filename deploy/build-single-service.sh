#!/usr/bin/env bash
# 把前端导出成静态站点，复制进后端，最终只需跑一个 FastAPI 进程。
# 用法：bash deploy/build-single-service.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FRONT="$ROOT/frontend-preview"
STATIC="$ROOT/backend/app/static"

cd "$FRONT"
echo "==> 构建静态站点（API 走同源相对路径 /api/v1）"
NEXT_OUTPUT=export NEXT_PUBLIC_API_BASE=/api/v1 npm run build

echo "==> 复制到 $STATIC"
rm -rf "$STATIC"
mkdir -p "$STATIC"
cp -r "$FRONT/out/." "$STATIC/"

echo "==> 完成。启动方式："
echo "    cd $ROOT/backend && ../.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1"
echo "    然后用浏览器打开 http://127.0.0.1:8000/ 验证"

import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routes import router
from app.config import settings
from app.core.db import init_db

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s %(message)s")

STATIC_DIR = Path(__file__).resolve().parent / "static"


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    if settings.offline:
        logging.getLogger("spectrum").info("离线抽取/嵌入模式（未配置 LLM_API_KEY）")
    yield


app = FastAPI(title="知乎观点光谱 API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[item.strip() for item in settings.cors_origins.split(",") if item.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)

# 单服务部署：前端静态导出放在 app/static，由同一个进程托管。
# 路由先注册，所以 /api/v1/* 优先命中；其余路径交给静态文件。
if STATIC_DIR.is_dir():
    app.mount("/", StaticFiles(directory=str(STATIC_DIR), html=True), name="static")
    logging.getLogger("spectrum").info("已挂载前端静态目录 %s", STATIC_DIR)

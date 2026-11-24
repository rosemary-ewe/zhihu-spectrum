import hashlib
import json
import threading
import time
import uuid

from fastapi import APIRouter, BackgroundTasks, Request
from fastapi.responses import JSONResponse

from app import errors
from app.core import db
from app.errors import AppError
from app.models.schemas import AnalyzeIn, JobProgress, JobState
from app.services.pipeline import run_pipeline
from app.services.sources import result_cache_key
from app.services.sources import seed_cache

from app.config import settings

router = APIRouter(prefix="/api/v1")

RATE_LIMIT = settings.rate_limit_per_hour
RATE_WINDOW_SECONDS = 3600
_rate_lock = threading.Lock()
_rate_hits: dict[str, list[float]] = {}


def _rate_exceeded(client_host: str) -> bool:
    now = time.monotonic()
    with _rate_lock:
        hits = [stamp for stamp in _rate_hits.get(client_host, []) if now - stamp < RATE_WINDOW_SECONDS]
        if len(hits) >= RATE_LIMIT:
            _rate_hits[client_host] = hits
            return True
        hits.append(now)
        _rate_hits[client_host] = hits
        return False


def _job_state(row: dict) -> JobState:
    progress = None
    if row.get("progress"):
        try:
            progress = JobProgress(**json.loads(row["progress"]))
        except (json.JSONDecodeError, TypeError, ValueError):
            progress = None

    result = None
    if row.get("clusters_json"):
        try:
            result = json.loads(row["clusters_json"])
        except json.JSONDecodeError:
            result = None

    return JobState(
        job_id=row["job_id"],
        status=row["status"],
        progress=progress,
        result=result,
        error_code=row.get("error_code"),
    )


@router.post("/analyze", status_code=202)
async def create_analysis(payload: AnalyzeIn, background: BackgroundTasks, request: Request):
    client_host = request.client.host if request.client else "unknown"
    if _rate_exceeded(client_host):
        return JSONResponse(status_code=429, content={"error_code": errors.RATE_LIMITED})

    question = payload.question.strip()
    job_id = uuid.uuid4().hex
    db.create_job(job_id, question)
    background.add_task(run_pipeline, job_id, question)
    return {"job_id": job_id}


@router.get("/analyze/{job_id}")
async def get_analysis(job_id: str):
    row = db.get_job(job_id)
    if not row:
        return JSONResponse(status_code=404, content={"error_code": errors.JOB_NOT_FOUND})
    return _job_state(row)


@router.post("/analyze/sync")
async def analyze_sync(payload: AnalyzeIn):
    question = payload.question.strip()
    cached = db.cache_get(result_cache_key(question))
    if not cached:
        return JSONResponse(status_code=409, content={"error_code": errors.NOT_CACHED})

    cached["meta"] = {**cached.get("meta", {}), "from_cache": True}
    job_id = "cached-" + hashlib.md5(question.encode("utf-8")).hexdigest()[:12]
    return {
        "job_id": job_id,
        "status": "done",
        "progress": None,
        "result": cached,
        "error_code": None,
    }


@router.get("/seeds")
async def get_seeds():
    return seed_cache.list_seeds()


@router.get("/healthz")
async def healthz():
    return {"status": "ok"}

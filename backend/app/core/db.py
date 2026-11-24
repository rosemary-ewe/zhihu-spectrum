import json
import threading
import time

from sqlalchemy import create_engine, text

from app.config import settings

engine = create_engine(
    settings.db_url,
    connect_args={"check_same_thread": False},
    future=True,
)

_write_lock = threading.Lock()

DDL_JOBS = """
CREATE TABLE IF NOT EXISTS analysis_jobs (
  job_id TEXT PRIMARY KEY, question TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued', stage TEXT, progress TEXT,
  raw_answers_json TEXT, extracted_json TEXT, clusters_json TEXT, error_code TEXT,
  pull_ms INTEGER, extract_ms INTEGER, cluster_ms INTEGER, elapsed_ms INTEGER,
  from_cache INTEGER DEFAULT 0, created_at INTEGER, updated_at INTEGER)
"""

DDL_INDEX = "CREATE INDEX IF NOT EXISTS idx_jobs_created ON analysis_jobs(created_at DESC)"

DDL_CACHE = """
CREATE TABLE IF NOT EXISTS cache_entries (
  cache_key TEXT PRIMARY KEY, payload TEXT NOT NULL, created_at INTEGER NOT NULL)
"""

JOB_FIELDS = {
    "status",
    "stage",
    "progress",
    "raw_answers_json",
    "extracted_json",
    "clusters_json",
    "error_code",
    "pull_ms",
    "extract_ms",
    "cluster_ms",
    "elapsed_ms",
    "from_cache",
}


def init_db() -> None:
    with engine.begin() as conn:
        conn.execute(text(DDL_JOBS))
        conn.execute(text(DDL_INDEX))
        conn.execute(text(DDL_CACHE))


def create_job(job_id: str, question: str) -> None:
    now = int(time.time())
    with _write_lock, engine.begin() as conn:
        conn.execute(
            text(
                "INSERT INTO analysis_jobs (job_id, question, status, created_at, updated_at) "
                "VALUES (:job_id, :question, 'queued', :now, :now)"
            ),
            {"job_id": job_id, "question": question, "now": now},
        )


def update_job(job_id: str, **fields) -> None:
    cols = {k: v for k, v in fields.items() if k in JOB_FIELDS}
    if not cols:
        return
    cols["updated_at"] = int(time.time())
    assignments = ", ".join(f"{k} = :{k}" for k in cols)
    payload = {**cols, "job_id": job_id}
    with _write_lock, engine.begin() as conn:
        conn.execute(
            text(f"UPDATE analysis_jobs SET {assignments} WHERE job_id = :job_id"),
            payload,
        )


def set_progress(job_id: str, stage: str, done: int = 0, total: int = 0, message: str = "") -> None:
    progress = {"stage": stage, "done": done, "total": total, "message": message}
    update_job(job_id, status="running", stage=stage, progress=json.dumps(progress, ensure_ascii=False))


def fail_job(job_id: str, error_code: str) -> None:
    update_job(job_id, status="failed", error_code=error_code, progress=None)


def finish_job(job_id: str, result: dict, from_cache: bool) -> None:
    meta = result.get("meta", {})
    timings = meta.get("timings", {})
    update_job(
        job_id,
        status="done",
        stage="done",
        error_code=None,
        clusters_json=json.dumps(result, ensure_ascii=False),
        from_cache=1 if from_cache else 0,
        elapsed_ms=meta.get("elapsed_ms"),
        pull_ms=timings.get("pull_ms"),
        extract_ms=timings.get("extract_ms"),
        cluster_ms=timings.get("cluster_ms"),
    )


def get_job(job_id: str) -> dict | None:
    with engine.connect() as conn:
        row = conn.execute(
            text(
                "SELECT job_id, question, status, progress, clusters_json, error_code "
                "FROM analysis_jobs WHERE job_id = :job_id"
            ),
            {"job_id": job_id},
        ).first()
    return dict(row._mapping) if row else None


def cache_get(cache_key: str) -> dict | None:
    cutoff = int(time.time()) - settings.cache_ttl_hours * 3600
    with engine.connect() as conn:
        row = conn.execute(
            text(
                "SELECT payload FROM cache_entries "
                "WHERE cache_key = :cache_key AND created_at >= :cutoff"
            ),
            {"cache_key": cache_key, "cutoff": cutoff},
        ).first()
    if not row:
        return None
    try:
        return json.loads(row[0])
    except json.JSONDecodeError:
        return None


def cache_put(cache_key: str, payload: dict) -> None:
    with _write_lock, engine.begin() as conn:
        conn.execute(
            text(
                "INSERT OR REPLACE INTO cache_entries (cache_key, payload, created_at) "
                "VALUES (:cache_key, :payload, :now)"
            ),
            {
                "cache_key": cache_key,
                "payload": json.dumps(payload, ensure_ascii=False),
                "now": int(time.time()),
            },
        )

import logging
import time

from app import errors
from app.config import settings
from app.core import db
from app.errors import AppError
from app.models.schemas import AnalyzeMeta, AnalyzeResult
from app.services import cluster as cluster_service
from app.services import extractor
from app.services.sources import fetch_with_fallback, result_cache_key

logger = logging.getLogger("spectrum.pipeline")

MIN_ANSWERS = 10
MIN_VALID_VIEWS = 3


def _elapsed_ms(start: float) -> int:
    return int((time.monotonic() - start) * 1000)


def _guard_timeout(start: float) -> None:
    if time.monotonic() - start > settings.job_timeout_s:
        raise AppError(errors.JOB_TIMEOUT)


async def run_pipeline(job_id: str, question: str) -> None:
    start = time.monotonic()
    try:
        db.update_job(job_id, status="running")
        db.set_progress(job_id, "fetching", message="正在拉取回答")

        answers, from_cache, total_before_filter = await fetch_with_fallback(question)
        pull_ms = _elapsed_ms(start)
        _guard_timeout(start)

        if len(answers) < MIN_ANSWERS:
            raise AppError(errors.TOO_FEW_ANSWERS)

        def progress_cb(done: int, total: int) -> None:
            db.set_progress(job_id, "extracting", done, total, "正在抽取观点")

        db.set_progress(job_id, "extracting", 0, len(answers), "正在抽取观点")
        views = await extractor.extract_all(question, answers, progress_cb)
        extract_ms = _elapsed_ms(start) - pull_ms
        _guard_timeout(start)

        valid_views = [view for view in views if view is not None]
        if len(valid_views) < MIN_VALID_VIEWS:
            raise AppError(errors.EXTRACT_FAILED)

        db.set_progress(job_id, "clustering", message="正在聚类")
        clusters = cluster_service.cluster_answers(views, answers)
        clusters = await _relabel(clusters, answers, views)

        cluster_ms = _elapsed_ms(start) - pull_ms - extract_ms
        elapsed_ms = _elapsed_ms(start)

        result = AnalyzeResult(
            clusters=clusters,
            meta=AnalyzeMeta(
                total_answers=total_before_filter,
                valid_answers=len(valid_views),
                elapsed_ms=elapsed_ms,
                from_cache=from_cache,
                timings={
                    "pull_ms": pull_ms,
                    "extract_ms": extract_ms,
                    "cluster_ms": cluster_ms,
                },
            ),
        )

        payload = result.model_dump()
        db.cache_put(result_cache_key(question), payload)
        db.finish_job(job_id, payload, from_cache)
    except AppError as exc:
        logger.warning("任务失败 %s: %s", job_id, exc.error_code)
        db.fail_job(job_id, exc.error_code)
    except Exception as exc:  # 任何异常都不向客户端暴露细节
        logger.exception("任务内部错误 %s: %s", job_id, exc)
        db.fail_job(job_id, errors.INTERNAL_ERROR)


async def _relabel(clusters, answers, views):
    """有 Key 时用一次批量 LLM 调用给簇起标签；失败或离线时保留 stance·序号。"""
    if settings.offline:
        return clusters
    argument_by_id = {
        answer.answer_id: view.core_argument
        for answer, view in zip(answers, views)
        if view is not None
    }
    groups = [
        {
            "sample": [
                argument_by_id[card.answer_id]
                for card in cluster.answers
                if card.answer_id in argument_by_id
            ]
        }
        for cluster in clusters
    ]
    labels = await extractor.generate_labels(groups)
    if not labels:
        return clusters
    for index, cluster in enumerate(clusters):
        label = labels.get(index)
        if label:
            cluster.label = label
    return clusters

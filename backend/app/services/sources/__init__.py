import hashlib
import logging

from app.config import settings
from app.core import db
from app.errors import AppError, SOURCE_ALL_FAILED
from app.models.schemas import RawAnswer
from app.services.sources import seed_cache
from app.services.sources.zhihu_api import ZhihuApiSource

logger = logging.getLogger("spectrum.sources")

MIN_CONTENT_LEN = 50
MAX_CONTENT_LEN = 800
MAX_ANSWERS = 50


def _md5(text: str) -> str:
    return hashlib.md5(text.strip().encode("utf-8")).hexdigest()


def raw_cache_key(question: str) -> str:
    return "raw:" + _md5(question)


def result_cache_key(question: str) -> str:
    return "result:" + _md5(question) + "|" + settings.model_version


def filter_junk(answers: list[RawAnswer]) -> list[RawAnswer]:
    kept: list[RawAnswer] = []
    for answer in answers:
        content = answer.content or ""
        if len(content) < MIN_CONTENT_LEN:
            continue
        if content.lstrip().startswith("[图片]"):
            continue
        kept.append(answer.model_copy(update={"content": content[:MAX_CONTENT_LEN]}))
    kept.sort(key=lambda item: item.upvotes, reverse=True)
    return kept[:MAX_ANSWERS]


async def fetch_with_fallback(question: str) -> tuple[list[RawAnswer], bool, int]:
    cached = db.cache_get(raw_cache_key(question))
    if cached:
        return [RawAnswer(**item) for item in cached], True, len(cached)

    if settings.zhihu_token.strip():
        try:
            answers = await ZhihuApiSource().fetch(question)
            if answers:
                filtered = filter_junk(answers)
                db.cache_put(raw_cache_key(question), [a.model_dump() for a in filtered])
                return filtered, False, len(answers)
        except Exception as exc:
            logger.warning("知乎 API 不可用，继续降级: %s", exc)
    else:
        logger.warning("知乎 API 未配置，使用种子数据（演示模式）")

    seeded = seed_cache.get(question)
    if seeded:
        filtered = filter_junk(seeded)
        if filtered:
            db.cache_put(raw_cache_key(question), [a.model_dump() for a in filtered])
            return filtered, False, len(seeded)

    raise AppError(SOURCE_ALL_FAILED)

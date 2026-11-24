"""知乎开放平台数据源。

接入域名 https://developer.zhihu.com，鉴权 Bearer + X-Request-Timestamp（秒级）。
用到两个能力：
  GET /api/v1/content/zhihu_search?Query=&Count=  —— 站内搜索，单次最多 10 条，返回答案正文与赞同数
  GET /api/v1/content/question_answers?QuestionUrl=&Limit= —— 单问题回答列表，只有摘要、没有赞同数

只走官方接口，不抓取 zhihu.com 网页。
"""

import logging
import time
from collections import OrderedDict

import httpx

from app.config import settings
from app.errors import SourceUnavailableError
from app.models.schemas import RawAnswer
from app.services.sources.base import SourceAdapter

logger = logging.getLogger("spectrum.zhihu")

MAX_PER_QUERY = 10
MAX_VARIANTS = 5
REQUEST_TIMEOUT = 20
QUESTION_TITLE_SUFFIX = " - 知乎"

# 单次搜索最多 10 条，用多个查询变体凑量；实测 5 个变体可拿到 30 条左右去重后的回答
VARIANT_SUFFIXES = ["值得吗", "后悔", "看法", "真实经历"]
STRIP_PATTERNS = ["该不该", "要不要", "会不会", "值不值得", "吗", "呢", "吧", "？", "?", "。", "，", ","]


def query_variants(question: str) -> list[str]:
    base = question.strip()
    for pattern in ("？", "?", "。", "！", "!", " "):
        base = base.replace(pattern, "")
    if not base:
        return []

    core = base
    for pattern in STRIP_PATTERNS:
        core = core.replace(pattern, "")
    core = core.strip()

    candidates = [base]
    if core and core != base:
        candidates.append(core)
    if core:
        candidates.extend(f"{core} {suffix}" for suffix in VARIANT_SUFFIXES)

    ordered = list(OrderedDict.fromkeys(candidates))
    return ordered[:MAX_VARIANTS]


def _map_item(item: dict) -> RawAnswer | None:
    if item.get("ContentType") != "Answer":
        return None
    content = (item.get("ContentText") or "").strip()
    if not content:
        return None
    url = (item.get("Url") or "").split("?")[0]
    title = (item.get("Title") or "").replace(QUESTION_TITLE_SUFFIX, "").strip()
    return RawAnswer(
        answer_id=str(item.get("ContentID") or item.get("Url") or ""),
        author=item.get("AuthorName") or "匿名用户",
        content=content,
        upvotes=int(item.get("VoteUpCount") or 0),
        question_title=title,
        original_url=url,
    )


class ZhihuApiSource(SourceAdapter):
    name = "zhihu_api"

    def _headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {settings.zhihu_token.strip()}",
            "X-Request-Timestamp": str(int(time.time())),
            "Content-Type": "application/json",
        }

    async def fetch(self, question: str) -> list[RawAnswer]:
        if not settings.zhihu_token.strip():
            raise SourceUnavailableError("ZHIHU_TOKEN 未配置")

        variants = query_variants(question)
        if not variants:
            raise SourceUnavailableError("问题为空，无法构造查询")

        base = settings.zhihu_api_base.rstrip("/")
        collected: dict[str, RawAnswer] = {}

        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
            for index, query in enumerate(variants):
                if index:
                    await self._pause()
                try:
                    response = await client.get(
                        f"{base}/api/v1/content/zhihu_search",
                        params={"Query": query, "Count": MAX_PER_QUERY},
                        headers=self._headers(),
                    )
                except httpx.HTTPError as exc:
                    logger.warning("知乎搜索请求失败 query=%s: %s", query, exc)
                    continue

                if response.status_code != 200:
                    logger.warning("知乎搜索 HTTP %s query=%s", response.status_code, query)
                    continue

                try:
                    body = response.json()
                except ValueError:
                    continue

                code = body.get("Code")
                if code == 20001:
                    raise SourceUnavailableError("知乎鉴权失败，检查 ZHIHU_TOKEN")
                if code != 0:
                    logger.warning("知乎搜索返回 code=%s msg=%s", code, body.get("Message"))
                    continue

                for item in (body.get("Data") or {}).get("Items") or []:
                    answer = _map_item(item)
                    if answer and answer.answer_id and answer.answer_id not in collected:
                        collected[answer.answer_id] = answer

        if not collected:
            raise SourceUnavailableError("知乎搜索没有返回可用回答")

        answers = list(collected.values())
        # 搜索会带进跑题答案，优先保留标题或正文命中核心词的
        core = variants[1] if len(variants) > 1 else variants[0]
        focused = [
            answer
            for answer in answers
            if core and (core in answer.question_title or core in answer.content)
        ]
        if len(focused) >= 10:
            answers = focused

        logger.info("知乎搜索命中 %d 条回答（查询变体 %d 个）", len(answers), len(variants))
        return answers

    @staticmethod
    async def _pause() -> None:
        import asyncio

        await asyncio.sleep(0.3)

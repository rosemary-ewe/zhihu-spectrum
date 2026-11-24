import asyncio
import json
import logging
from typing import Callable, Optional

from app.config import settings
from app.models.schemas import ExtractedView, RawAnswer
from app.services import offline

logger = logging.getLogger("spectrum.extractor")

PROMPT = """你是观点分析助手。给定一条知乎回答，请抽取结构化字段。
【问题标题】{question_title}
【回答全文】{content}
请严格输出 JSON，不要输出任何其他文字：
{"stance":"支持|反对|中立|视情况而定","core_argument":"30字以内的核心论点","evidence_type":"个人经验|数据|引用权威|推理演绎","emotion_intensity":<1-5整数>,"key_quote":"原文中最能代表该观点的原句，60字以内，必须来自原文"}
判定口径：
1. "支持/反对"针对问题预设的行动或判断（如"该不该裸辞"中，支持=该裸辞）。
2. 回答明确说"要看情况/分情况讨论"→选"视情况而定"；纯陈述无倾向→"中立"。
3. emotion_intensity：1=冷静克制；3=有明显倾向性；5=激烈情绪。
示例1 输出：{"stance":"视情况而定","core_argument":"裸辞前先备足生活缓冲金","evidence_type":"个人经验","emotion_intensity":2,"key_quote":"存了两年钱才走，体验完全不同"}
示例2 输出：{"stance":"反对","core_argument":"应骑驴找马不宜冲动裸辞","evidence_type":"推理演绎","emotion_intensity":4,"key_quote":"忍不了也要骑驴找马"}"""

LABEL_PROMPT = """下面是同一个争议问题下若干观点簇的代表论点。请为每个簇起一个不超过 5 个字的中文标签。
只输出 JSON 数组，形如 [{"id":0,"label":"标签"},{"id":1,"label":"标签"}]
{payload}"""

SEMAPHORE_LIMIT = 5
PER_ANSWER_TIMEOUT = 15


def _client():
    from openai import AsyncOpenAI

    embed_key = settings.embed_api_key or settings.llm_api_key
    return AsyncOpenAI(api_key=settings.llm_api_key or embed_key, base_url=settings.resolved_base_url)


async def _chat_json(client, prompt: str, retry_note: str = "") -> dict | list:
    messages = [{"role": "user", "content": prompt + (("\n" + retry_note) if retry_note else "")}]
    kwargs = {
        "model": settings.resolved_model,
        "messages": messages,
        "temperature": 0.2,
    }
    try:
        response = await client.chat.completions.create(
            response_format={"type": "json_object"}, **kwargs
        )
    except TypeError:
        response = await client.chat.completions.create(**kwargs)
    raw = (response.choices[0].message.content or "").strip()
    return json.loads(raw)


def _clamp_payload(payload: dict) -> dict:
    payload["core_argument"] = str(payload.get("core_argument", ""))[:40]
    payload["key_quote"] = str(payload.get("key_quote", ""))[:80]
    return payload


async def _extract_one(client, sem: asyncio.Semaphore, question: str, answer: RawAnswer):
    # 用 replace 而不是 format：Prompt 里本身含有 JSON 花括号
    prompt = PROMPT.replace("{question_title}", question).replace("{content}", answer.content)
    async with sem:
        for attempt in range(2):
            try:
                payload = await asyncio.wait_for(
                    _chat_json(client, prompt), timeout=PER_ANSWER_TIMEOUT
                )
                if isinstance(payload, dict):
                    return ExtractedView(**_clamp_payload(payload))
            except Exception as exc:  # 单条失败不影响整体
                if attempt == 1:
                    logger.debug("单条抽取失败 id=%s: %s", answer.answer_id, exc)
                    return None
        return None


async def extract_all(
    question: str,
    answers: list[RawAnswer],
    progress_cb: Optional[Callable[[int, int], None]] = None,
) -> list[Optional[ExtractedView]]:
    if settings.offline:
        logger.info("离线抽取/嵌入模式")
        results: list[Optional[ExtractedView]] = []
        total = len(answers)
        for index, answer in enumerate(answers, start=1):
            results.append(offline.extract_offline(question, answer.content))
            if progress_cb:
                progress_cb(index, total)
        return results

    client = _client()
    sem = asyncio.Semaphore(SEMAPHORE_LIMIT)
    total = len(answers)
    done = 0

    async def guarded(answer: RawAnswer):
        nonlocal done
        result = await _extract_one(client, sem, question, answer)
        done += 1
        if progress_cb:
            progress_cb(done, total)
        return result

    return list(await asyncio.gather(*(guarded(a) for a in answers)))


async def generate_labels(groups: list[dict]) -> dict[int, str]:
    """每个簇取 Top5 core_argument 让模型起标签；失败返回空字典，由调用方回退。"""
    if settings.offline or not groups:
        return {}
    payload = json.dumps(
        [
            {"id": index, "arguments": group["sample"][:5]}
            for index, group in enumerate(groups)
        ],
        ensure_ascii=False,
    )
    try:
        client = _client()
        response = await asyncio.wait_for(
            _chat_json(client, LABEL_PROMPT.replace("{payload}", payload)), timeout=20
        )
    except Exception as exc:
        logger.warning("标签生成失败，回退为 stance·序号: %s", exc)
        return {}

    if isinstance(response, dict):
        response = response.get("labels") or response.get("data") or []
    labels: dict[int, str] = {}
    if isinstance(response, list):
        for item in response:
            try:
                key = int(item["id"])
                label = str(item["label"]).strip()[:5]
                if label:
                    labels[key] = label
            except (KeyError, TypeError, ValueError):
                continue
    return labels

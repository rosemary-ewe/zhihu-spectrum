import hashlib
import json
import logging
from pathlib import Path
from typing import Optional

from app.models.schemas import RawAnswer

logger = logging.getLogger("spectrum.seed")

SEED_DIR = Path(__file__).resolve().parent.parent.parent / "data" / "seeds"
INDEX_PATH = SEED_DIR / "index.json"


def _md5(text: str) -> str:
    return hashlib.md5(text.strip().encode("utf-8")).hexdigest()


def _load_index() -> list[dict]:
    if not INDEX_PATH.exists():
        return []
    try:
        return json.loads(INDEX_PATH.read_text(encoding="utf-8")).get("seeds", [])
    except (json.JSONDecodeError, OSError) as exc:
        logger.warning("种子索引读取失败: %s", exc)
        return []


def list_seeds() -> list[dict]:
    return [{"id": item["id"], "question": item["question"]} for item in _load_index()]


def get(question: str) -> Optional[list[RawAnswer]]:
    target = _md5(question)
    for entry in _load_index():
        if _md5(entry["question"]) != target:
            continue
        path = SEED_DIR / entry["file"]
        if not path.exists():
            logger.warning("种子文件缺失: %s", path)
            continue
        try:
            payload = json.loads(path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError) as exc:
            logger.warning("种子文件读取失败 %s: %s", path, exc)
            continue
        return [RawAnswer(**item) for item in payload.get("answers", [])]
    return None

import logging
from typing import Optional

import numpy as np

from app.errors import AppError, CLUSTER_FAILED
from app.models.schemas import AnswerCard, Cluster, ExtractedView, RawAnswer
from app.services import offline

logger = logging.getLogger("spectrum.cluster")

X_BASE = {"支持": 1.0, "中立": 0.0, "视情况而定": 0.35, "反对": -1.0}
STANCE_ORDER = ["支持", "反对", "中立", "视情况而定"]
K_MIN = 3
K_MAX = 8
PREFVIEW_LIMIT = 200
# 单簇占比超过这个值说明嵌入没有把观点分开，直接按立场回退（离线模式尤其常见）
DOMINANT_RATIO = 0.5


def _choose_k(matrix) -> Optional[int]:
    from sklearn.cluster import KMeans
    from sklearn.metrics import silhouette_score

    n_samples = len(matrix)
    if n_samples < 4:
        return None
    # 小语料别切太细，否则大半簇都只有一两条，图上全是「缺口」空心泡
    upper = min(K_MAX, max(K_MIN, n_samples // 4))
    if upper < K_MIN:
        return None
    best_k, best_score = None, -2.0
    for k in range(K_MIN, upper + 1):
        try:
            labels = KMeans(n_clusters=k, n_init=10, random_state=42).fit_predict(matrix)
        except Exception:
            continue
        if len(set(labels)) < 2:
            continue
        try:
            score = float(silhouette_score(matrix, labels))
        except Exception:
            continue
        if score > best_score:
            best_k, best_score = k, score
    return best_k


def _to_card(answer: RawAnswer, view: ExtractedView) -> AnswerCard:
    return AnswerCard(
        answer_id=answer.answer_id,
        author=answer.author,
        upvotes=answer.upvotes,
        key_quote=view.key_quote,
        content_preview=answer.content[:PREFVIEW_LIMIT],
        original_url=answer.original_url,
    )


def _fallback_by_stance(pairs: list[tuple[RawAnswer, ExtractedView]]) -> list[list[tuple[RawAnswer, ExtractedView]]]:
    grouped: dict[str, list[tuple[RawAnswer, ExtractedView]]] = {}
    for answer, view in pairs:
        grouped.setdefault(view.stance, []).append((answer, view))
    ordered = [grouped[stance] for stance in STANCE_ORDER if stance in grouped]
    return [group for group in ordered if group]


def _finalize(
    groups: list[list[tuple[RawAnswer, ExtractedView]]],
    labels: dict[int, str],
) -> list[Cluster]:
    if not groups:
        raise AppError(CLUSTER_FAILED)

    blocks = []
    for group in groups:
        cards = sorted(
            (_to_card(answer, view) for answer, view in group),
            key=lambda card: card.upvotes,
            reverse=True,
        )
        votes: dict[str, int] = {}
        for _, view in group:
            votes[view.stance] = votes.get(view.stance, 0) + 1
        # 簇的立场取多数票，避免被第一条回答带偏
        stance = max(votes.items(), key=lambda item: item[1])[0]
        blocks.append(
            {
                "stance": stance,
                "cards": cards,
                "total_upvotes": sum(card.upvotes for card in cards),
                "avg_emotion": round(
                    sum(view.emotion_intensity for _, view in group) / len(group), 2
                ),
            }
        )

    rank = {
        index: order
        for order, index in enumerate(
            sorted(range(len(blocks)), key=lambda i: blocks[i]["total_upvotes"], reverse=True)
        )
    }

    same_stance_count: dict[str, int] = {}
    for block in blocks:
        same_stance_count[block["stance"]] = same_stance_count.get(block["stance"], 0) + 1

    seen_stance: dict[str, int] = {}
    clusters: list[Cluster] = []
    for index, block in enumerate(blocks):
        stance = block["stance"]
        total_same = same_stance_count[stance]
        position = seen_stance.get(stance, 0)
        seen_stance[stance] = position + 1

        x = X_BASE[stance] * 0.85 + (position - (total_same - 1) / 2) * 0.28
        x = round(min(1.6, max(-1.6, x)), 2)
        label = labels.get(index) or f"{stance}·{index + 1}"

        clusters.append(
            Cluster(
                cluster_id=f"c{index + 1}",
                label=label,
                stance=stance,
                answer_count=len(block["cards"]),
                total_upvotes=block["total_upvotes"],
                avg_emotion=block["avg_emotion"],
                is_gap=len(block["cards"]) <= 2,
                x=x,
                y=rank[index],
                answers=block["cards"],
            )
        )
    return clusters


def _semantic_split(pairs, matrix, fallback):
    """立场退化到只有一组时，用语义聚类保证至少两簇。"""
    from sklearn.cluster import KMeans

    k = min(3, max(2, len(pairs) // 4))
    try:
        assignments = KMeans(n_clusters=k, n_init=10, random_state=42).fit_predict(matrix)
    except Exception as exc:
        logger.warning("语义二次切分失败: %s", exc)
        return fallback

    split: dict[int, list[tuple[RawAnswer, ExtractedView]]] = {}
    for pair, tag in zip(pairs, assignments):
        split.setdefault(int(tag), []).append(pair)
    return list(split.values()) if len(split) >= 2 else fallback


def _label_groups(pairs, matrix, labels) -> list[Cluster]:
    groups = _fallback_by_stance(pairs)
    if len(groups) < 2 and matrix is not None and len(matrix) >= 4:
        groups = _semantic_split(pairs, matrix, groups)
    return _finalize(groups, labels or {})


def cluster_answers(
    views: list[Optional[ExtractedView]],
    answers: list[RawAnswer],
    labels: Optional[dict[int, str]] = None,
) -> list[Cluster]:
    pairs = [
        (answer, view)
        for answer, view in zip(answers, views)
        if view is not None
    ]
    if len(pairs) < 3:
        raise AppError(CLUSTER_FAILED)

    texts = [f"{view.core_argument}{view.key_quote}" for _, view in pairs]
    try:
        matrix = offline.embed_offline(texts)
    except Exception as exc:
        logger.warning("嵌入失败，回退按立场分组: %s", exc)
        return _label_groups(pairs, None, labels)

    if len(matrix) < 4:
        return _label_groups(pairs, matrix, labels)

    k = _choose_k(matrix)
    if k is None:
        return _label_groups(pairs, matrix, labels)

    from sklearn.cluster import KMeans

    try:
        assignments = KMeans(n_clusters=k, n_init=10, random_state=42).fit_predict(matrix)
    except Exception as exc:
        logger.warning("聚类失败，回退按立场分组: %s", exc)
        return _label_groups(pairs, matrix, labels)

    buckets: dict[int, list[tuple[RawAnswer, ExtractedView]]] = {}
    for (answer, view), tag in zip(pairs, assignments):
        buckets.setdefault(int(tag), []).append((answer, view))

    groups: list[list[tuple[RawAnswer, ExtractedView]]] = []
    others: list[tuple[RawAnswer, ExtractedView]] = []
    for members in buckets.values():
        if len(members) < 2:
            others.extend(members)
        else:
            groups.append(members)

    if others:
        if not groups:
            return _label_groups(pairs, matrix, labels)
        groups.append(others)

    if len(groups) < 2:
        return _label_groups(pairs, matrix, labels)

    biggest = max(len(group) for group in groups)
    if biggest / len(pairs) > DOMINANT_RATIO:
        return _label_groups(pairs, matrix, labels)

    return _finalize(groups, labels or {})
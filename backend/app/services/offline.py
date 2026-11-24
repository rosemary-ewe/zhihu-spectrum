"""离线确定性实现：无 LLM Key 时的抽取与嵌入，保证全链路可跑通。"""

import re

from app.models.schemas import ExtractedView

OPPOSE_WORDS = [
    "不该", "不要", "不建议", "反对", "不值得", "谨慎", "没必要", "风险",
    "后悔", "劝退", "不划算", "代价", "忽悠", "劝你别", "别急着", "别把", "别拿", "别被",
]
SUPPORT_WORDS = [
    "应该", "值得", "建议", "支持", "大胆", "该走", "及时止损", "果断",
    "划算", "赞成", "不同意", "有必要",
]
CONDITION_WORDS = ["看情况", "分情况", "取决于", "视情况", "如果", "要看", "分人", "因人而异", "不一定"]
INTENSE_WORDS = ["疯", "滚", "烂", "绝不", "崩溃"]

_MAX_CUE_LEN = max(len(word) for word in OPPOSE_WORDS + SUPPORT_WORDS + CONDITION_WORDS)


def _count_cues(text: str, words: list[str]) -> int:
    """最长匹配计数：避免「不值得」被「值得」二次命中，「别人」被「别」误判。"""
    ordered = sorted(words, key=len, reverse=True)
    pattern = "|".join(re.escape(word) for word in ordered)
    return len(re.findall(pattern, text))


def stance_scores(text: str) -> tuple[int, int, int]:
    """返回 (支持分, 反对分, 情境分)。"""
    return (
        _count_cues(text, SUPPORT_WORDS),
        _count_cues(text, OPPOSE_WORDS),
        _count_cues(text, CONDITION_WORDS),
    )

DATA_WORDS = ["调查", "统计", "数据", "%", "％"]
AUTHORITY_WORDS = ["专家", "研究", "论文"]
PERSONAL_WORDS = ["我", "我们", "自己"]

SENTENCE_SPLIT = re.compile(r"[。？！!?\n]+")


def _count_words(text: str, words: list[str]) -> int:
    return sum(text.count(word) for word in words)


def _sentences(content: str) -> list[str]:
    parts = [part.strip() for part in SENTENCE_SPLIT.split(content)]
    return [part for part in parts if part]


def _stance(content: str) -> str:
    support, oppose, condition = stance_scores(content)
    if condition > oppose and condition > support:
        return "视情况而定"
    if oppose > support:
        return "反对"
    if support > oppose:
        return "支持"
    return "中立"


def _evidence(content: str) -> str:
    if any(word in content for word in DATA_WORDS):
        return "数据"
    if any(word in content for word in AUTHORITY_WORDS):
        return "引用权威"
    if any(word in content for word in PERSONAL_WORDS):
        return "个人经验"
    return "推理演绎"


def _emotion(content: str) -> int:
    marks = content.count("！") + content.count("!")
    return min(5, 1 + marks + _count_words(content, INTENSE_WORDS))


def _core_argument(sentences: list[str], content: str) -> str:
    first = sentences[0] if sentences else content
    return first[:30]


def _key_quote(sentences: list[str], content: str) -> str:
    candidates = [s for s in sentences if len(s) <= 60]
    if candidates:
        return max(candidates, key=len)
    if sentences:
        return sentences[0][:60]
    return content[:60]


def extract_offline(question_title: str, content: str) -> ExtractedView:
    sentences = _sentences(content)
    return ExtractedView(
        stance=_stance(content),
        core_argument=_core_argument(sentences, content),
        evidence_type=_evidence(content),
        emotion_intensity=_emotion(content),
        key_quote=_key_quote(sentences, content),
    )


def embed_offline(texts: list[str]):
    """HashingVectorizer 字符级 n-gram，确定性、无需模型文件。"""
    from sklearn.feature_extraction.text import HashingVectorizer

    vectorizer = HashingVectorizer(
        analyzer="char_wb",
        ngram_range=(1, 2),
        n_features=128,
        norm="l2",
    )
    return vectorizer.transform(texts).toarray()

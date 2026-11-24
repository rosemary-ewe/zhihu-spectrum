from typing import Literal, Optional

from pydantic import BaseModel, Field

Stance = Literal["支持", "反对", "中立", "视情况而定"]
EvidenceType = Literal["个人经验", "数据", "引用权威", "推理演绎"]


class AnalyzeIn(BaseModel):
    question: str = Field(min_length=5, max_length=100)


class RawAnswer(BaseModel):
    answer_id: str
    author: str
    content: str
    upvotes: int = 0
    question_title: str = ""
    original_url: str = ""


class ExtractedView(BaseModel):
    stance: Stance
    core_argument: str = Field(max_length=40)
    evidence_type: EvidenceType
    emotion_intensity: int = Field(ge=1, le=5)
    key_quote: str = Field(max_length=80)


class AnswerCard(BaseModel):
    answer_id: str
    author: str
    upvotes: int
    key_quote: str
    content_preview: str
    original_url: str


class Cluster(BaseModel):
    cluster_id: str
    label: str
    stance: Stance
    answer_count: int
    total_upvotes: int
    avg_emotion: float
    is_gap: bool
    x: float
    y: int
    answers: list[AnswerCard]


class AnalyzeMeta(BaseModel):
    total_answers: int
    valid_answers: int
    elapsed_ms: int
    from_cache: bool
    timings: dict


class AnalyzeResult(BaseModel):
    clusters: list[Cluster]
    meta: AnalyzeMeta


class JobProgress(BaseModel):
    stage: str
    done: int = 0
    total: int = 0
    message: str = ""


class JobState(BaseModel):
    job_id: str
    status: str
    progress: Optional[JobProgress] = None
    result: Optional[AnalyzeResult] = None
    error_code: Optional[str] = None

from abc import ABC, abstractmethod

from app.models.schemas import RawAnswer


class SourceAdapter(ABC):
    name: str = "base"

    @abstractmethod
    async def fetch(self, question: str) -> list[RawAnswer]:
        """拉取某个问题下的原始回答；不可用时抛 SourceUnavailableError。"""

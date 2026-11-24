"""知乎真实数据源占位实现。

TODO(需要人类)：黑客松报名拿到 API 权限后，把真实端点、鉴权头与参数填进 fetch()。
获得的条件：
  1. ZHIHU_TOKEN 非空
  2. 真实端点形如 GET /api/v4/questions/{qid}/answers?include=content,voteup_count
禁止爬取 zhihu.com 网页。
"""

from app.config import settings
from app.errors import SourceUnavailableError
from app.models.schemas import RawAnswer
from app.services.sources.base import SourceAdapter


class ZhihuApiSource(SourceAdapter):
    name = "zhihu_api"

    async def fetch(self, question: str) -> list[RawAnswer]:
        if not settings.zhihu_token.strip():
            raise SourceUnavailableError("ZHIHU_TOKEN 未配置")
        raise SourceUnavailableError("知乎 API 端点尚未实现，等待 API 权限")

from pydantic_settings import BaseSettings, SettingsConfigDict

PROVIDER_BASE_URLS = {
    "glm": "https://open.bigmodel.cn/api/paas/v4",
    "doubao": "https://ark.cn-beijing.volces.com/api/v3",
    "qwen": "https://dashscope.aliyuncs.com/compatible-mode/v1",
    "deepseek": "https://api.deepseek.com/v1",
}

DEFAULT_MODELS = {
    "glm": "glm-4-flash",
    "doubao": "doubao-1-5-lite-32k-250115",
    "qwen": "qwen-plus",
    "deepseek": "deepseek-chat",
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    llm_provider: str = "glm"
    llm_api_key: str = ""
    llm_base_url: str = ""
    llm_model: str = ""
    embed_api_key: str = ""
    embed_base_url: str = ""
    embed_model: str = "embedding-3"
    zhihu_token: str = ""
    zhihu_api_base: str = "https://developer.zhihu.com"
    cors_origins: str = "http://localhost:3000"
    db_url: str = "sqlite:///./app.db"
    cache_ttl_hours: int = 24
    job_timeout_s: int = 90
    # 公网演示时评委容易连续点，默认放宽；需要严格限流时用环境变量压回 10
    rate_limit_per_hour: int = 30

    @property
    def resolved_base_url(self) -> str:
        if self.llm_base_url:
            return self.llm_base_url
        return PROVIDER_BASE_URLS.get(self.llm_provider, PROVIDER_BASE_URLS["glm"])

    @property
    def resolved_model(self) -> str:
        if self.llm_model:
            return self.llm_model
        return DEFAULT_MODELS.get(self.llm_provider, "glm-4-flash")

    @property
    def offline(self) -> bool:
        return not self.llm_api_key.strip()

    @property
    def model_version(self) -> str:
        return "offline" if self.offline else f"{self.llm_provider}:{self.resolved_model}"


settings = Settings()

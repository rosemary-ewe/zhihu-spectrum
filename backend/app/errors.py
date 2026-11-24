SOURCE_ALL_FAILED = "SOURCE_ALL_FAILED"
TOO_FEW_ANSWERS = "TOO_FEW_ANSWERS"
EXTRACT_FAILED = "EXTRACT_FAILED"
CLUSTER_FAILED = "CLUSTER_FAILED"
JOB_TIMEOUT = "JOB_TIMEOUT"
JOB_NOT_FOUND = "JOB_NOT_FOUND"
RATE_LIMITED = "RATE_LIMITED"
NOT_CACHED = "NOT_CACHED"
INTERNAL_ERROR = "INTERNAL_ERROR"

ERROR_CODES = (
    SOURCE_ALL_FAILED,
    TOO_FEW_ANSWERS,
    EXTRACT_FAILED,
    CLUSTER_FAILED,
    JOB_TIMEOUT,
    JOB_NOT_FOUND,
    RATE_LIMITED,
    NOT_CACHED,
    INTERNAL_ERROR,
)


class AppError(Exception):
    """业务错误：只带错误码，堆栈永不外泄。"""

    def __init__(self, error_code: str, message: str = "") -> None:
        self.error_code = error_code if error_code in ERROR_CODES else INTERNAL_ERROR
        self.message = message or self.error_code
        super().__init__(self.message)


class SourceUnavailableError(Exception):
    """单个数据源不可用，交给降级链继续尝试。"""

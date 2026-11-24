"""离线全链路自动验收：跑通即打印 SMOKE PASS，任一失败退出码 1。

用法：
    python scripts/smoke_test.py                     # 默认打 http://127.0.0.1:8000/api/v1
    SPECTRUM_BASE=http://127.0.0.1:8001/api/v1 python scripts/smoke_test.py
"""

import os
import sys
import time

import httpx

BASE = os.environ.get("SPECTRUM_BASE", "http://127.0.0.1:8000/api/v1")
POLL_INTERVAL = 0.4
POLL_TIMEOUT = 120

failures: list[str] = []


def check(condition: bool, message: str) -> None:
    if not condition:
        failures.append(message)
        print(f"  FAIL {message}")


def validate_result(result: dict, question: str, expect_cache: bool) -> None:
    clusters = result.get("clusters") or []
    meta = result.get("meta") or {}

    check(2 <= len(clusters) <= 8, f"{question}: 簇数量 {len(clusters)} 不在 2..8")
    check(meta.get("from_cache") is expect_cache, f"{question}: from_cache 应为 {expect_cache}")
    check(int(meta.get("valid_answers", 0)) >= 3, f"{question}: 有效观点不足 3 条")
    check(int(meta.get("total_answers", 0)) >= 10, f"{question}: 回答总数不足 10")

    for cluster in clusters:
        cid = cluster.get("cluster_id")
        count = int(cluster.get("answer_count", 0))
        x = float(cluster.get("x", 999))
        y = cluster.get("y")
        gap = bool(cluster.get("is_gap"))
        check(count >= 1, f"{question}/{cid}: answer_count 应 >= 1")
        check(-1.6 <= x <= 1.6, f"{question}/{cid}: x={x} 越界")
        check(isinstance(y, int) and y >= 0, f"{question}/{cid}: y={y} 应为非负整数")
        check(gap == (count <= 2), f"{question}/{cid}: is_gap 与 answer_count 不一致")
        check(len(cluster.get("answers") or []) == count, f"{question}/{cid}: answers 长度与计数不符")


def poll_job(client: httpx.Client, job_id: str) -> dict:
    deadline = time.time() + POLL_TIMEOUT
    while time.time() < deadline:
        state = client.get(f"{BASE}/analyze/{job_id}").json()
        status = state.get("status")
        if status in ("done", "failed"):
            return state
        time.sleep(POLL_INTERVAL)
    return {"status": "timeout", "error_code": "JOB_TIMEOUT"}


def main() -> int:
    print(f"目标: {BASE}")
    with httpx.Client(timeout=60) as client:
        health = client.get(f"{BASE}/healthz")
        check(health.status_code == 200, f"/healthz 状态码 {health.status_code}")

        seeds_response = client.get(f"{BASE}/seeds")
        check(seeds_response.status_code == 200, f"/seeds 状态码 {seeds_response.status_code}")
        seeds = seeds_response.json()
        check(len(seeds) == 5, f"/seeds 返回 {len(seeds)} 条，应为 5")

        for seed in seeds:
            question = seed["question"]
            print(f"[{seed['id']}] {question}")

            sync = client.post(f"{BASE}/analyze/sync", json={"question": question})
            if sync.status_code == 200:
                # 缓存已热：本次只能验证缓存路径，命中即返回
                body = sync.json()
                check(body.get("status") == "done", f"{question}: sync 状态应为 done")
                validate_result(body["result"], question, True)
                print("  缓存命中路径 PASS")
                continue

            check(sync.status_code == 409, f"{question}: 冷缓存 sync 应返回 409，实际 {sync.status_code}")
            check(sync.json().get("error_code") == "NOT_CACHED", f"{question}: 冷缓存错误码应为 NOT_CACHED")

            created = client.post(f"{BASE}/analyze", json={"question": question})
            check(created.status_code == 202, f"{question}: /analyze 应返回 202，实际 {created.status_code}")
            if created.status_code != 202:
                continue

            job_id = created.json()["job_id"]
            state = poll_job(client, job_id)
            check(state.get("status") == "done", f"{question}: 任务最终状态 {state.get('status')} {state.get('error_code')}")
            if state.get("status") != "done":
                continue

            validate_result(state["result"], question, False)

            warm = client.post(f"{BASE}/analyze/sync", json={"question": question})
            check(warm.status_code == 200, f"{question}: 二次 sync 应返回 200，实际 {warm.status_code}")
            if warm.status_code == 200:
                validate_result(warm.json()["result"], question, True)
            print("  冷启动 + 缓存生效 PASS")

        invalid = client.post(f"{BASE}/analyze", json={"question": "abc"})
        check(invalid.status_code == 422, f"短问题应返回 422，实际 {invalid.status_code}")

        missing = client.get(f"{BASE}/analyze/not-exist-job")
        check(missing.status_code == 404, f"未知 job 应返回 404，实际 {missing.status_code}")
        check(missing.json().get("error_code") == "JOB_NOT_FOUND", "未知 job 错误码应为 JOB_NOT_FOUND")

    if failures:
        print(f"\n失败 {len(failures)} 项")
        return 1

    print("\nSMOKE PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())

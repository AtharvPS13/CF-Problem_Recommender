import logging
from collections import defaultdict
from threading import Lock
from time import monotonic, perf_counter

import requests
from fastapi import HTTPException

logger = logging.getLogger("uvicorn.error")
CATALOG_TTL = 3600
_catalog_lock = Lock()
_catalog = None
_catalog_expires = 0


def codeforces(method, **params):
    started = perf_counter()
    try:
        response = requests.get(
            f"https://codeforces.com/api/{method}", params=params, timeout=(4, 9)
        )
        data = response.json()
        if data.get("status") == "FAILED":
            comment = data.get("comment", "").lower()
            if method in {"user.info", "user.status"} and "handle" in comment and "not found" in comment:
                raise HTTPException(404, "Codeforces handle not found. Check the spelling or try Atharv_S_13.")
        response.raise_for_status()
        if data.get("status") != "OK" or "result" not in data:
            raise ValueError("Invalid Codeforces response")
        return data["result"]
    except requests.Timeout as exc:
        raise HTTPException(504, "Codeforces took too long to respond. Try again in a moment.") from exc
    except (requests.RequestException, ValueError, AttributeError) as exc:
        raise HTTPException(502, "Codeforces is temporarily unavailable. Try again in a moment.") from exc
    finally:
        logger.info("Codeforces %s took %.0f ms", method, (perf_counter() - started) * 1000)


def get_user(handle):
    users = codeforces("user.info", handles=handle)
    if not users:
        raise HTTPException(404, "Codeforces handle not found. Check the spelling or try Atharv_S_13.")
    return users[0]


def get_user_submissions(handle):
    return codeforces("user.status", handle=handle)


def get_problem_catalog():
    global _catalog, _catalog_expires
    with _catalog_lock:
        if _catalog is not None and monotonic() < _catalog_expires:
            return _catalog
        problems = codeforces("problemset.problems")["problems"]
        tags = {tag for problem in problems for tag in problem.get("tags", [])}
        _catalog = problems, tags
        _catalog_expires = monotonic() + CATALOG_TTL
        return _catalog


def solved_problem_ids(submissions):
    return {
        f"{problem['contestId']}-{problem['index']}"
        for sub in submissions
        if sub.get("verdict") == "OK"
        and (problem := sub.get("problem", {})).get("contestId") is not None
        and problem.get("index")
    }


def label_problems(submissions):
    problem_stats = defaultdict(lambda: {"solved": False, "attempts": 0, "tags": [], "rating": 0})

    for sub in submissions:
        problem = sub.get("problem", {})
        if problem.get("contestId") is None or not problem.get("index"):
            continue
        problem_id = f"{problem['contestId']}-{problem['index']}"
        stats = problem_stats[problem_id]
        if stats["attempts"] == 0:
            stats["tags"] = problem.get("tags", [])
            stats["rating"] = problem.get("rating") or 0
        if sub.get("verdict") == "OK":
            stats["solved"] = True
        stats["attempts"] += 1

    return [
        {
            "tags": stats["tags"],
            "rating": stats["rating"],
            "useful": int(not stats["solved"] or stats["attempts"] > 1),
        }
        for stats in problem_stats.values()
    ]

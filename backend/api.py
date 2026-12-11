import logging
import random
import re
from collections import Counter, defaultdict
from time import perf_counter

from fastapi import FastAPI, HTTPException, Query, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from main import get_problem_catalog, get_user, get_user_submissions, label_problems, solved_problem_ids
from model import extract_features, recommend_problems, submission_stats, train_model

logger = logging.getLogger("uvicorn.error")
app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Server-Timing"],
)


class HandleRequest(BaseModel):
    handle: str


def validate_handle(value):
    handle = value.strip()
    if not re.fullmatch(r"[A-Za-z0-9_.-]{1,24}", handle):
        raise HTTPException(422, "Enter a Codeforces handle using letters, numbers, dots, dashes or underscores.")
    return handle


def recent_submissions(submissions):
    return [sub for sub in submissions[:500] if sub.get("verdict") not in (None, "TESTING", "SKIPPED")]


def format_accuracy(tag_stats, rating_stats):
    def counts(stats):
        accepted, wrong = stats["AC"], stats["WA"]
        return {"accuracy": round(100 * accepted / (accepted + wrong)), "accepted": accepted, "wrong": wrong}

    tags = sorted(tag_stats, key=lambda tag: (-sum(tag_stats[tag].values()), tag))
    return {
        "rating_accuracy": [{"rating": rating, **counts(rating_stats[rating])} for rating in sorted(rating_stats)],
        "tag_accuracy": [
            {"tag": tag, "total": sum(tag_stats[tag].values()), **counts(tag_stats[tag])}
            for tag in tags[:10]
        ],
    }


@app.post("/recommend")
def recommend_endpoint(request: HandleRequest, response: Response):
    handle = validate_handle(request.handle)
    started = perf_counter()
    user = get_user(handle)
    user_rating = user.get("rating")
    if not user_rating:
        raise HTTPException(422, "This handle has no contest rating. Try a rated handle or use Atharv_S_13.")

    submissions = get_user_submissions(handle)
    profile_done = perf_counter()
    recent = recent_submissions(submissions)
    labeled = label_problems(recent)
    if {problem["useful"] for problem in labeled} != {0, 1}:
        raise HTTPException(
            422, "This handle needs more varied submission history. Try Atharv_S_13 for an example."
        )

    problems, catalog_tags = get_problem_catalog()
    catalog_done = perf_counter()
    all_tags = sorted(catalog_tags.union(tag for problem in labeled for tag in problem["tags"]))
    tag_stats, rating_stats = submission_stats(recent)
    analytics = format_accuracy(tag_stats, rating_stats)
    features, labels = extract_features(labeled, user_rating, all_tags, tag_stats, rating_stats)
    solved = solved_problem_ids(submissions)
    unsolved = [
        problem for problem in problems
        if (problem.get("contestId") or 0) > 1350
        and user_rating - 150 <= (problem.get("rating") or 0) <= user_rating + 350
        and f"{problem['contestId']}-{problem['index']}" not in solved
    ]
    data_done = perf_counter()
    model = train_model(features, labels)
    fit_done = perf_counter()
    recommendations = recommend_problems(model, user_rating, unsolved, tag_stats, rating_stats, all_tags)
    score_done = perf_counter()
    timings = {
        "profile": profile_done - started,
        "catalog": catalog_done - profile_done,
        "data": data_done - catalog_done,
        "fit": fit_done - data_done,
        "score": score_done - fit_done,
    }
    response.headers["Server-Timing"] = ", ".join(
        f"{phase};dur={duration * 1000:.1f}" for phase, duration in timings.items()
    )
    logger.info("Recommendation timing: %s", response.headers["Server-Timing"])

    shortlist = random.sample(recommendations, min(12, len(recommendations)))
    shortlist.sort(key=lambda problem: (problem["rating"], -problem["usefulness_score"]))
    return {
        "handle": user.get("handle", handle),
        "current_rating": user_rating,
        "recommendations": shortlist,
        "analytics": analytics,
    }


@app.get("/api/rating-accuracy")
def get_rating_accuracy(handle: str = Query(...)):
    handle = validate_handle(handle)
    submissions = get_user_submissions(handle)
    tag_stats, rating_stats = submission_stats(recent_submissions(submissions))
    return {"handle": handle, **format_accuracy(tag_stats, rating_stats)}


@app.get("/syncproblems")
def solved_problems(handle: str = Query(...)):
    submissions = get_user_submissions(validate_handle(handle))
    return {"solved_pids": sorted(solved_problem_ids(submissions))}


# Bounds are inclusive at the bottom and exclusive at the top.
RATING_BUCKETS = [
    ("0-1000", 0, 1000),
    ("1000-1300", 1000, 1300),
    ("1300-1600", 1300, 1600),
    ("1600-1900", 1600, 1900),
    ("1900-2100", 1900, 2101),
]


@app.get("/api/tag-stats")
def get_tag_statistics(top_n: int = 15):
    problems, _ = get_problem_catalog()
    buckets = defaultdict(Counter)
    for problem in problems:
        rating = problem.get("rating")
        if rating is None:
            continue
        for label, low, high in RATING_BUCKETS:
            if low <= rating < high:
                buckets[label].update(problem.get("tags", []))
                break

    data = {}
    for label, counter in buckets.items():
        most_common = counter.most_common(top_n)
        data[label] = {
            "tags": [tag for tag, _ in most_common],
            "frequencies": [count for _, count in most_common],
        }
    return {"success": True, "data": data, "total_problems": len(problems)}

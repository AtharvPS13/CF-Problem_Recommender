import unittest
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import Mock, patch

import requests
from fastapi.testclient import TestClient

import main
from api import app


def problem(number, rating, tag):
    return {"contestId": number, "index": "A", "rating": rating, "tags": [tag], "name": f"Problem {number}"}


def submission(item, verdict):
    return {"problem": item, "verdict": verdict}


FIRST = problem(1501, 1200, "greedy")
SECOND = problem(1601, 1600, "dp")
OLDER_SOLVE = problem(1901, 1200, "greedy")
CATALOG = [FIRST, SECOND, OLDER_SOLVE, problem(1902, 1200, "greedy"), problem(1903, 1600, "dp")]
USERS = {
    "alpha": (
        1200,
        [
            submission(FIRST, "OK"),
            submission(problem(1701, 1200, "greedy"), "WRONG_ANSWER"),
            *[submission({"tags": []}, "TESTING")] * 498,
            submission(OLDER_SOLVE, "OK"),
        ],
    ),
    "beta": (
        1600,
        [
            submission(SECOND, "OK"),
            submission(problem(1801, 1600, "dp"), "WRONG_ANSWER"),
            submission(problem(1802, 1600, "dp"), "WRONG_ANSWER"),
        ],
    ),
    "newbie": (1200, [submission(FIRST, "OK")]),
    "unrated": (None, []),
}


def codeforces_response(url, *, params, timeout):
    assert timeout == (4, 9)
    method = url.rsplit("/", 1)[-1]
    if method == "problemset.problems":
        return Mock(json=Mock(return_value={"status": "OK", "result": {"problems": CATALOG}}))

    handle = params.get("handles", params.get("handle")).lower()
    if handle not in USERS:
        return Mock(json=Mock(return_value={"status": "FAILED", "comment": "handle: User with handle missing not found"}))
    rating, submissions = USERS[handle]
    result = [{"rating": rating, "handle": handle}] if method == "user.info" else submissions
    return Mock(json=Mock(return_value={"status": "OK", "result": result}))


class RecommendationTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self.cache = patch.multiple(main, _catalog=None, _catalog_expires=0)
        self.cache.start()
        self.addCleanup(self.cache.stop)

    def recommend(self, handle):
        return self.client.post("/recommend", json={"handle": handle})

    @patch("main.requests.get", side_effect=codeforces_response)
    def test_valid_handle_reuses_history_and_catalog(self, upstream):
        response = self.recommend(" alpha ")
        self.assertEqual(response.status_code, 200)
        result = response.json()
        self.assertEqual(result["handle"], "alpha")
        self.assertEqual(result["current_rating"], 1200)
        self.assertIn("score;dur=", response.headers["Server-Timing"])
        self.assertTrue(result["recommendations"])
        self.assertEqual({item["contestId"] for item in result["recommendations"]}, {1902})
        self.assertEqual(result["recommendations"][0]["tags"], ["greedy"])
        self.assertEqual(upstream.call_count, 3)

        self.assertEqual(self.recommend("alpha").status_code, 200)
        self.assertEqual(upstream.call_count, 5)
        stats = self.client.get("/api/tag-stats")
        self.assertEqual(stats.json()["total_problems"], len(CATALOG))
        self.assertEqual(upstream.call_count, 5)

        sync = self.client.get("/syncproblems", params={"handle": "alpha"})
        self.assertEqual(sync.json()["solved_pids"], ["1501-A", "1901-A"])

    @patch("main.requests.get", side_effect=codeforces_response)
    def test_two_handles_keep_independent_analytics(self, _):
        with ThreadPoolExecutor(2) as pool:
            alpha, beta = (response.json() for response in pool.map(self.recommend, ["alpha", "beta"]))
        for result, rating, tag, accuracy in [(alpha, 1200, "greedy", 50), (beta, 1600, "dp", 33)]:
            handle = result["handle"]
            analytics = result["analytics"]
            self.assertEqual(analytics["rating_accuracy"][0]["rating"], rating)
            self.assertEqual(analytics["rating_accuracy"][0]["accuracy"], accuracy)
            self.assertEqual(analytics["tag_accuracy"][0]["tag"], tag)
            response = self.client.get("/api/rating-accuracy", params={"handle": handle})
            self.assertEqual(response.json(), {"handle": handle, **analytics})
        self.assertEqual(self.client.get("/api/rating-accuracy").status_code, 422)

    @patch("main.requests.get", side_effect=codeforces_response)
    def test_invalid_and_insufficient_history(self, upstream):
        self.assertEqual(self.recommend("bad handle").status_code, 422)
        upstream.assert_not_called()
        missing = self.recommend("missing")
        self.assertEqual(missing.status_code, 404)
        self.assertIn("Check the spelling", missing.json()["detail"])
        for handle in ("newbie", "unrated"):
            with self.subTest(handle=handle):
                response = self.recommend(handle)
                self.assertEqual(response.status_code, 422)
                self.assertIn("Atharv_S_13", response.json()["detail"])

    @patch("main.requests.get")
    def test_codeforces_timeout_and_failure(self, upstream):
        for error, status in [(requests.Timeout(), 504), (requests.ConnectionError(), 502), (ValueError(), 502)]:
            with self.subTest(status=status):
                upstream.side_effect = error
                response = self.recommend("alpha")
                self.assertEqual(response.status_code, status)
                self.assertIn("Try again", response.json()["detail"])
        upstream.side_effect = codeforces_response
        self.assertEqual(self.recommend("alpha").status_code, 200)

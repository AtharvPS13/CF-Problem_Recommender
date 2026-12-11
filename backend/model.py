from collections import defaultdict

import pandas as pd
from sklearn.ensemble import RandomForestClassifier


def submission_stats(submissions):
    tag_stats = defaultdict(lambda: {"WA": 0, "AC": 0})
    rating_stats = defaultdict(lambda: {"WA": 0, "AC": 0})
    for sub in submissions:
        problem = sub.get("problem", {})
        outcome = "AC" if sub.get("verdict") == "OK" else "WA"
        for tag in problem.get("tags", []):
            tag_stats[tag][outcome] += 1
        if rating := problem.get("rating"):
            rating_stats[rating][outcome] += 1
    return tag_stats, rating_stats


def tag_features(problem, all_tags, tag_stats):
    features = {}
    problem_tags = set(problem.get("tags", []))
    for tag in all_tags:
        present = tag in problem_tags
        stats = tag_stats.get(tag, {}) if present else {}
        accepted = stats.get("AC", 0)
        wrong = stats.get("WA", 0)
        features[f"tag_{tag}"] = int(present)
        features[f"{tag}_WA_rate"] = wrong / max(1, accepted + wrong) if present else 0.5
        features[f"{tag}_AC_rate"] = accepted / max(1, accepted + wrong) if present else 0.5
    return features


def rating_struggle(rating, rating_stats):
    stats = rating_stats.get(rating, {})
    wrong = stats.get("WA", 0)
    return wrong / max(1, wrong + stats.get("AC", 0))


def extract_features(labeled_problems, user_rating, all_tags, tag_stats, rating_stats):
    features = []
    for problem in labeled_problems:
        rating = problem["rating"]
        features.append({
            "rating": rating,
            **tag_features(problem, all_tags, tag_stats),
            "rating_struggle_score": rating_struggle(rating, rating_stats),
            "rating_distance_penalty": max(0, user_rating - rating, rating - user_rating - 250) / 100 if rating else 0,
        })
    return pd.DataFrame(features), [problem["useful"] for problem in labeled_problems]


def train_model(features, labels):
    model = RandomForestClassifier(n_estimators=60, class_weight={1: 2}, random_state=42)
    model.fit(features, labels)
    return model


def recommend_problems(model, user_rating, unsolved_problems, tag_stats, rating_stats, all_tags):
    if not unsolved_problems:
        return []
    features = []
    for problem in unsolved_problems:
        rating = problem["rating"]
        features.append({
            "rating": rating,
            **tag_features(problem, all_tags, tag_stats),
            "rating_struggle_score": rating_struggle(rating, rating_stats),
            "rating_distance_penalty": max(0, user_rating - 100 - rating, rating - user_rating - 250) / 100,
        })

    probabilities = model.predict_proba(pd.DataFrame(features, columns=model.feature_names_in_))[:, 1]
    recommendations = [
        {
            "problem": problem["name"],
            "contestId": problem["contestId"],
            "index": problem["index"],
            "rating": problem["rating"],
            "tags": problem.get("tags", []),
            "usefulness_score": float(probability),
        }
        for problem, probability in zip(unsolved_problems, probabilities)
        if probability > 0.5
    ]
    return sorted(recommendations, key=lambda item: -item["usefulness_score"])[:50]

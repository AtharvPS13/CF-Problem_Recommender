# Codeforces Problem Recommender

## Try the live demo

Open the [live demo](https://cf-problem-recommender.vercel.app/) and select **Try Atharv_S_13**, or enter your own rated Codeforces handle and select **Get Problems**. Open any recommendation on Codeforces, use **Sync Problems** to check for accepted submissions, or select **Submission accuracy** to see the rating and tag breakdown for that result. **Stats** shows tag frequencies across the Codeforces problemset. **Notes** saves solved and skipped problems and notes in your browser.

## How data flows

1. React sends a handle to FastAPI. The backend fetches the Codeforces profile and submission history and loads the public problem catalog.
2. FastAPI uses up to 500 recent submissions to build features and fit a Random Forest. It filters out accepted problems using the full submission history and scores the remaining candidates in a batch.
3. FastAPI returns a shortlist and its submission accuracy together. React saves the result by handle and renders the accuracy charts with Recharts.

The React/Vite frontend runs on Vercel. The FastAPI backend runs on Render, where an idle instance may take time to wake up.

## Run locally

In the backend directory, use Python 3.10 or newer:

```sh
cd backend
python -m pip install -r requirements.txt
python -m uvicorn api:app --reload
```

In a separate terminal, create `frontend/.env.local` with `VITE_API_BASE_URL=http://127.0.0.1:8000` and start Vite with Node.js 20.19+ or 22.12+:

```sh
cd frontend
npm ci
npm run dev
```

## API

| Method | Endpoint | Response |
| --- | --- | --- |
| POST | `/recommend` | Recommendations and submission accuracy for the JSON body `{"handle":"Atharv_S_13"}` |
| GET | `/api/rating-accuracy?handle=Atharv_S_13` | Current submission accuracy for the requested handle |
| GET | `/syncproblems?handle=Atharv_S_13` | IDs of problems with accepted submissions |
| GET | `/api/tag-stats` | Catalog tag frequencies by rating bucket |

## Verification

Run `npm run build` from `frontend`. For focused backend checks, install `httpx` alongside the backend requirements and run `python -B -m unittest -v` from `backend`. The checks use mocked Codeforces responses.

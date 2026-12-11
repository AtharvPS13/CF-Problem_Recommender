# Codeforces Problem Recommender

Build a Codeforces practice shortlist from the problems you've attempted, the topics you've struggled with, and your current contest rating. The app uses public Codeforces submissions to recommend unsolved problems and show where you could focus your next practice session.

[Open the live demo](https://cf-problem-recommender.vercel.app/) · [Report an issue](https://github.com/AtharvPS13/CF-Problem_Recommender/issues)

## Try it

1. Select **Try Atharv_S_13** or enter your own rated Codeforces handle and select **Get Problems**.
2. Filter the shortlist by rating, tag, or solve status. Use **Show tags** to reveal tags on problem cards when you want a hint.
3. Open a problem on Codeforces. Mark it solved locally or use **Sync Problems** to check for an accepted submission. **Save for review** adds it to the queue in **Notes**.
4. Open **Submission accuracy** to see acceptance rates and submission counts by tag and difficulty. Sort by lowest acceptance to inspect difficult topics, and select a linked tag to filter your current shortlist.

**Stats** shows how frequently tags appear across rating ranges in the Codeforces problemset. Practice progress and notes are saved in the current browser. The first hosted request may take longer while the Render service wakes up.

![Submission accuracy dashboard with the highlighted tag row, acceptance rates, and counts](docs/submission-accuracy.webp)

*Dashboard shown with sample submissions.*

## How recommendations work

1. FastAPI fetches the user's public profile and submission history from the [Codeforces API](https://codeforces.com/apiHelp) and reads the cached problem catalog.
2. The backend uses finalized verdicts from up to 500 recent submissions to calculate tag and rating statistics. It labels attempted problems for training based on whether they were left unsolved or took multiple attempts.
3. A scikit-learn Random Forest scores candidate problems in a batch. The candidate set excludes problems with accepted submissions anywhere in the fetched history and uses a rating window from 150 below to 350 above the user's rating.
4. The API samples up to 12 picks from the highest-scoring candidates and sends the shortlist and submission statistics in one response.

Accuracy is **accepted submissions divided by total counted submissions** in each group. A submission can count toward more than one tag. Recommendations require a rated handle with enough varied submission history to train the model.

## Run locally

**Requirements**

Node.js 20.19+ or 22.12+ with npm, Python 3.10 or newer, and access to the public Codeforces API.

```bash
git clone https://github.com/AtharvPS13/CF-Problem_Recommender.git
cd CF-Problem_Recommender
```

### Start the backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn api:app --reload
```

In Windows PowerShell, activate the environment with `.\.venv\Scripts\Activate.ps1` in place of the `source` command. The API listens on `http://127.0.0.1:8000`. Open [Swagger UI](http://127.0.0.1:8000/docs) to browse the routes.

### Start the frontend

In a second terminal, create `frontend/.env.local` with the following value.

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the frontend with these commands.

```bash
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite, typically `http://localhost:5173`. Restart Vite after changing the environment file.

## API reference

| Method | Route | Result |
| --- | --- | --- |
| POST | `/recommend` | Profile rating, shortlist, and submission statistics. JSON body `{"handle":"Atharv_S_13"}`. |
| GET | `/api/rating-accuracy?handle=Atharv_S_13` | Submission counts and acceptance rates by problem rating and tag. |
| GET | `/syncproblems?handle=Atharv_S_13` | Codeforces problem IDs with an accepted submission. |
| GET | `/api/tag-stats?top_n=15` | Most common tags and their counts by rating range. |

```bash
curl http://127.0.0.1:8000/recommend \
  -H 'Content-Type: application/json' \
  -d '{"handle":"Atharv_S_13"}'
```

## Project structure

| Path | Responsibility |
| --- | --- |
| [frontend/src/pages](frontend/src/pages) | Practice picks, submission accuracy, problemset statistics, and notes. |
| [frontend/src/index.css](frontend/src/index.css) | Shared theme colors, focus styles, controls, and page layout. |
| [frontend/src/components/Charts](frontend/src/components/Charts) | Recharts visualization and shared table styling. |
| [frontend/src/Services/api.js](frontend/src/Services/api.js) | Axios client and API error messages. |
| [backend/api.py](backend/api.py) | FastAPI routes, shortlist construction, and API responses. |
| [backend/main.py](backend/main.py) | Codeforces requests, catalog cache, and submission processing. |
| [backend/model.py](backend/model.py) | pandas feature construction and scikit-learn training and scoring. |

The hosted app uses **React, Vite, React Router, and Recharts** on Vercel, with **FastAPI, pandas, and scikit-learn** on Render. Vercel builds `frontend` with `npm run build` and serves `dist`. The frontend's `VITE_API_BASE_URL` points to the public Render API. The [Vercel rewrites](frontend/vercel.json) let users reload an internal route directly.

## Development checks

Run the frontend checks from `frontend`.

```bash
npm run lint
npm run build
```

Run the backend checks from `backend` with the virtual environment active.

```bash
python -m pip install httpx
python -B -m unittest -v
```

The API tests mock Codeforces responses and cover handle validation, recommendation filtering, analytics for separate users, and upstream failures. Include the affected route and a screenshot when reporting a visual issue.

import { useContext } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AccuracyChart from '../../components/Charts/AccuracyChart';
import TagsAccuracy from '../../components/Charts/TagsAccuracy';
import { ProblemContext } from '../../context/ProblemContext';
import './Stats.css';

export default function Stats() {
  const [params] = useSearchParams();
  const { lastHandle, getResult } = useContext(ProblemContext);
  const handle = (params.get('handle') || lastHandle).trim();
  const result = getResult(handle);
  const ratingData = result?.analytics?.rating_accuracy ?? [];
  const tagData = result?.analytics?.tag_accuracy ?? [];
  const accepted = ratingData.reduce((sum, row) => sum + row.accepted, 0);
  const total = ratingData.reduce((sum, row) => sum + row.accepted + row.wrong, 0);
  const rate = total ? `${Math.round(100 * accepted / total)}%` : '—';
  const picksUrl = handle ? `/?${new URLSearchParams({ handle })}` : '/';
  const practiceTags = new Set(result?.problems.flatMap(problem => problem.tags ?? []));

  return (
    <main className="page">
      <header className="page-heading">
        <Link to={picksUrl}>Back to practice picks</Link>
        <h1>Submission accuracy{handle && ` for ${result?.handle || handle}`}</h1>
        {result?.analytics && <p>Based on finalized verdicts from up to 500 recent submissions.</p>}
      </header>
      {result?.analytics ? (
        <>
          <dl className="accuracy-summary">
            <div><dt>Rated submissions</dt><dd>{total}</dd></div>
            <div><dt>Accepted on rated problems</dt><dd>{accepted}</dd></div>
            <div><dt>Rated acceptance</dt><dd>{rate}</dd></div>
          </dl>
          <div className="accuracy-layout">
            <TagsAccuracy data={tagData} handle={result.handle || handle} practiceTags={practiceTags} />
            <section className="panel accuracy-section" aria-labelledby="rating-accuracy-title">
              <h2 id="rating-accuracy-title">By problem rating</h2>
              <p>Acceptance rate at each difficulty.</p>
              <AccuracyChart data={ratingData} />
            </section>
          </div>
        </>
      ) : (
        <p className="panel"><Link to={picksUrl}>Get recommendations</Link> for this handle to see its submission accuracy.</p>
      )}
    </main>
  );
}

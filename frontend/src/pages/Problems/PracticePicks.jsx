import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProblemContext } from '../../context/ProblemContext';
import { problemId, problemUrl } from '../../problem';

const statuses = [['all', 'All'], ['todo', 'To solve'], ['solved', 'Solved']];

export default function PracticePicks({ result, initialTag, syncing, sync, syncMessage, syncError }) {
  const { toggleSolved, reviewNotes, addNote } = useContext(ProblemContext);
  const [status, setStatus] = useState('all');
  const [rating, setRating] = useState('');
  const [tag, setTag] = useState(initialTag);
  const [showTags, setShowTags] = useState(false);
  const { handle, problems, analytics } = result;

  const accepted = new Set(result.acceptedIds);
  const solved = new Set([...(result.manualSolvedIds ?? []), ...accepted]);
  const reviewIds = new Set(reviewNotes.map(note => note.id.toUpperCase()));
  const solvedCount = problems.filter(problem => solved.has(problemId(problem))).length;
  const ratings = [...new Set(problems.map(problem => problem.rating))].sort((a, b) => a - b);
  const tags = [...new Set(problems.flatMap(problem => problem.tags ?? []))].sort();
  const activeTag = tags.includes(tag) ? tag : '';

  const filtered = problems.filter(problem => {
    if (rating && String(problem.rating) !== rating) return false;
    if (activeTag && !problem.tags?.includes(activeTag)) return false;
    if (status === 'all') return true;
    return solved.has(problemId(problem)) === (status === 'solved');
  });

  return (
    <section className="panel picks" aria-labelledby="picks-title">
      <header className="picks-heading">
        <div>
          <h2 id="picks-title">Practice picks for {handle}</h2>
          <div className="picks-meta">
            {result.rating != null && <span>Codeforces rating <strong>{result.rating}</strong></span>}
            <span>{problems.length} recommendations</span>
          </div>
        </div>
        <div className="picks-actions">
          {analytics && <Link className="button button-quiet" to={`/stats?${new URLSearchParams({ handle })}`}>Submission accuracy</Link>}
          {problems.length > 0 && <button className="button" type="button" disabled={syncing} onClick={sync}>
            {syncing ? 'Syncing…' : 'Sync Problems'}
          </button>}
        </div>
      </header>
      <p className="sync-message muted" role="status">{syncMessage}</p>
      {syncError && <p className="sync-message error-message" role="alert">{syncError}</p>}

      {problems.length > 0 && (
        <>
          <div className="picks-progress">
            <label htmlFor="picks-progress">Practice progress</label>
            <span>{solvedCount} / {problems.length} solved</span>
            <progress id="picks-progress" value={solvedCount} max={problems.length} />
          </div>
          <div className="picks-toolbar">
            <div className="status-filters" role="group" aria-label="Solve status">
              {statuses.map(([value, label]) => (
                <button type="button" key={value} aria-pressed={status === value} onClick={() => setStatus(value)}>{label}</button>
              ))}
            </div>
            <div className="picks-filters">
              <select className="field" aria-label="Problem rating" value={rating} onChange={event => setRating(event.target.value)}>
                <option value="">All ratings</option>
                {ratings.map(value => <option key={value}>{value}</option>)}
              </select>
              {tags.length > 0 && <>
                <select className="field" aria-label="Problem tag" value={activeTag} onChange={event => setTag(event.target.value)}>
                  <option value="">All tags</option>
                  {tags.map(value => <option key={value}>{value}</option>)}
                </select>
                <label className="tag-toggle"><input type="checkbox" checked={showTags}
                  onChange={event => setShowTags(event.target.checked)} /> Show tags</label>
              </>}
            </div>
          </div>
          {!tags.length && problems.every(problem => !Array.isArray(problem.tags)) && (
            <p className="filter-message muted">Get new problems to load tags for this list.</p>
          )}
        </>
      )}
      {problems.length === 0 && <p className="filter-message muted">No problems matched this history. Try the example or check back after more submissions.</p>}
      {problems.length > 0 && filtered.length === 0 && (
        <div className="filter-message muted">
          No picks match these filters.
          <button className="button button-quiet" type="button" onClick={() => {
            setStatus('all');
            setRating('');
            setTag('');
          }}>Reset filters</button>
        </div>
      )}

      <ul className="picks-list">
        {filtered.map(problem => {
          const id = problemId(problem);
          const isSolved = solved.has(id);
          return (
            <li key={id} className="pick" data-solved={isSolved}>
              <div className="pick-title">
                <small>{id}</small>
                <a href={problemUrl(id)} target="_blank" rel="noreferrer">{problem.problem}</a>
                {showTags && Boolean(problem.tags?.length) && <ul className="pick-tags" aria-label="Problem tags">
                  {problem.tags.map(topic => <li key={topic}>{topic}</li>)}
                </ul>}
              </div>
              <span className="pick-rating" aria-label={`Rating ${problem.rating}`}>{problem.rating}</span>
              <div className="picks-actions">
                {reviewIds.has(id.toUpperCase())
                  ? <Link className="button button-quiet" to="/notes" aria-label={`View ${id} in review queue`}>In review queue</Link>
                  : <button className="button button-quiet" type="button" onClick={() => addNote('review', id)}
                    aria-label={`Save ${id} for review`}>Save for review</button>}
                {accepted.has(id) ? <span className="pick-accepted" title="Confirmed by Codeforces">Accepted</span>
                  : <button className="button" type="button" aria-label={`Mark ${id} solved`} aria-pressed={isSolved}
                    onClick={() => toggleSolved(handle, id)}>{isSolved ? 'Marked solved' : 'Mark solved'}</button>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

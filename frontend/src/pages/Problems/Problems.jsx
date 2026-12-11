import { useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { recommendProblems, syncProblems } from '../../Services/api';
import { ProblemContext } from '../../context/ProblemContext';
import './Problems.css';

const EXAMPLE_HANDLE = 'Atharv_S_13';
const problemId = problem => `${problem.contestId}-${problem.index}`;

function Problems() {
  const { lastHandle, saveResult, getResult } = useContext(ProblemContext);
  const [handle, setHandle] = useState(lastHandle);
  const [pending, setPending] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [solvedIds, setSolvedIds] = useState([]);
  const activeRequest = useRef(null);
  const result = getResult(handle);
  const problems = result?.problems || [];
  const resultHandle = result?.handle || handle.trim();

  useEffect(() => () => activeRequest.current?.abort(), []);

  function changeHandle(value) {
    activeRequest.current?.abort();
    activeRequest.current = null;
    setHandle(value);
    setPending('');
    setNotice('');
    setError('');
    setSolvedIds([]);
  }

  async function runRecommendation(value) {
    if (activeRequest.current) return;
    const requestedHandle = value.trim();
    setError('');
    setNotice('');
    if (!requestedHandle) {
      setError('Enter a Codeforces handle or try Atharv_S_13.');
      return;
    }

    const controller = new AbortController();
    activeRequest.current = controller;
    setPending('recommend');
    const response = await recommendProblems(requestedHandle, controller.signal);
    if (controller.signal.aborted) return;

    activeRequest.current = null;
    setPending('');
    if (!response.success) {
      setError(response.error);
      return;
    }

    saveResult(response.data);
    setHandle(response.data.handle);
    setSolvedIds([]);
  }

  async function sync() {
    if (activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    setPending('sync');
    setError('');
    setNotice('');
    const response = await syncProblems(resultHandle, controller.signal);
    if (controller.signal.aborted) return;

    activeRequest.current = null;
    setPending('');
    if (!response.success) {
      setError(response.error);
      return;
    }

    const accepted = new Set(response.solvedIds);
    const matches = problems.map(problemId).filter(id => accepted.has(id));
    setSolvedIds(previous => [...new Set([...previous, ...matches])]);
    setNotice(matches.length
      ? `Sync complete. ${matches.length} of these problems have accepted submissions.`
      : 'Sync complete. None of these problems have accepted submissions yet.');
  }

  return (
    <main className="recommend-page">
      <section className="recommend-intro" aria-labelledby="recommend-title">
        <div className="recommend-heading">
          <img src="/Codeforces.svg" alt="" width="36" height="36" />
          <h1 id="recommend-title">Codeforces Problem Recommender</h1>
        </div>
        <p>Get unsolved Codeforces problems matched to your rating and recent submission history.</p>
        <form className="recommend-form" onSubmit={event => {
          event.preventDefault();
          runRecommendation(handle);
        }}>
          <label htmlFor="cf-handle">Codeforces handle</label>
          <div className="recommend-actions">
            <input id="cf-handle" value={handle} onChange={event => changeHandle(event.target.value)}
              placeholder="Enter your handle" autoCapitalize="none" autoComplete="off" spellCheck="false" />
            <button className="recommend-primary" disabled={Boolean(pending)}>Get Problems</button>
          </div>
          <button className="recommend-example" type="button" disabled={Boolean(pending)} onClick={() => {
            changeHandle(EXAMPLE_HANDLE);
            runRecommendation(EXAMPLE_HANDLE);
          }}>Try Atharv_S_13</button>
        </form>
        <div className="recommend-feedback">
          <p role="status">
            {pending === 'recommend' && `Finding problems for ${handle.trim()}. The server may need a moment to wake up.`}
            {pending === 'sync' && `Checking accepted submissions for ${resultHandle}.`}
            {!pending && notice}
          </p>
          {error && <p role="alert">{error}</p>}
        </div>
      </section>

      {result && pending !== 'recommend' && (
        <section className="recommend-results" aria-labelledby="recommend-results-title">
          <header className="results-header">
            <div>
              <h2 id="recommend-results-title">Practice picks for {resultHandle}</h2>
              {result.rating && <p>Codeforces rating {result.rating} � {problems.length} recommendations</p>}
            </div>
            <div className="results-actions">
              {result.analytics && <Link to={`/stats?handle=${encodeURIComponent(resultHandle)}`}>Submission accuracy</Link>}
              {problems.length > 0 && <button type="button" disabled={Boolean(pending)} onClick={sync}>Sync Problems</button>}
            </div>
          </header>

          {problems.length === 0 && <p>No problems matched this history. Try the example or check back after more submissions.</p>}
          <ul className="recommend-list">
            {problems.map(problem => {
              const id = problemId(problem);
              const solved = solvedIds.includes(id);
              return (
                <li key={id} className="recommend-card">
                  <div>
                    <a href={`https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}`}
                      target="_blank" rel="noreferrer">{problem.problem}</a>
                    <small>{id}</small>
                  </div>
                  <span className="problem-rating" aria-label={`Rating ${problem.rating}`}>{problem.rating}</span>
                  <button type="button" aria-pressed={solved} aria-label={`Mark ${id} solved`} onClick={() => {
                    setSolvedIds(previous => solved ? previous.filter(item => item !== id) : [...previous, id]);
                  }}>{solved ? 'Solved' : 'Mark solved'}</button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}

export default Problems;

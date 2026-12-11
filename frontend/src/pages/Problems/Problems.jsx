import { useContext, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { recommendProblems, syncProblems } from '../../Services/api';
import { ProblemContext } from '../../context/ProblemContext';
import { problemId } from '../../problem';
import PracticePicks from './PracticePicks';
import './Problems.css';

const EXAMPLE_HANDLE = 'Atharv_S_13';

function PracticePage({ initialHandle, initialTag, selectHandle }) {
  const { lastHandle, saveResult, getResult, syncSolves } = useContext(ProblemContext);
  const [handle, setHandle] = useState(initialHandle || lastHandle);
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const [syncError, setSyncError] = useState('');
  const [syncMessage, setSyncMessage] = useState('');
  const activeRequest = useRef(null);
  const result = getResult(handle);

  useEffect(() => () => activeRequest.current?.abort(), []);

  function changeHandle(value) {
    activeRequest.current?.abort();
    activeRequest.current = null;
    setHandle(value);
    setPending('');
    setError('');
    setSyncError('');
    setSyncMessage('');
  }

  async function runRecommendation(value) {
    if (activeRequest.current) return;
    const requestedHandle = value.trim();
    setError('');
    setSyncError('');
    setSyncMessage('');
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
    selectHandle(response.data.handle);
  }

  async function sync() {
    if (!result || activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    setPending('sync');
    setSyncError('');
    setSyncMessage('');
    const response = await syncProblems(result.handle, controller.signal);
    if (controller.signal.aborted) return;

    activeRequest.current = null;
    setPending('');
    if (!response.success) {
      setSyncError(response.error);
      return;
    }

    const ids = result.problems.map(problemId);
    const accepted = new Set(response.solvedIds);
    const matches = ids.filter(id => accepted.has(id)).length;
    syncSolves(result.handle, ids, response.solvedIds);
    setSyncMessage(`Sync complete. Codeforces confirms ${matches} of ${ids.length} picks accepted.`);
  }

  return (
    <main className="page recommend-page">
      <section className="panel recommend-intro" aria-labelledby="recommend-title">
        <h1 id="recommend-title">Codeforces Problem Recommender</h1>
        <p>Find unsolved problems matched to your rating and recent submissions.</p>
        <form className="recommend-form" onSubmit={event => {
          event.preventDefault();
          runRecommendation(handle);
        }}>
          <label htmlFor="cf-handle">Codeforces handle</label>
          <div className="recommend-actions">
            <input className="field" id="cf-handle" value={handle} onChange={event => changeHandle(event.target.value)}
              placeholder="Enter your handle" autoCapitalize="none" autoComplete="off" spellCheck="false" />
            <button className="button button-primary" disabled={Boolean(pending)}>Get Problems</button>
          </div>
          <button className="recommend-example" type="button" disabled={Boolean(pending)} onClick={() => {
            changeHandle(EXAMPLE_HANDLE);
            runRecommendation(EXAMPLE_HANDLE);
          }}>Try {EXAMPLE_HANDLE}</button>
        </form>
        <div className="recommend-feedback">
          <p className="muted" role="status">{pending === 'recommend' &&
            `Finding problems for ${handle.trim()}. The server may need a moment to wake up.`}</p>
          {error && <p className="error-message" role="alert">{error}</p>}
        </div>
      </section>

      {result && pending !== 'recommend' && (
        <PracticePicks key={result.handle.toLowerCase()} result={result}
          initialTag={result.handle.toLowerCase() === initialHandle?.toLowerCase() ? initialTag : ''}
          syncing={pending === 'sync'} sync={sync} syncMessage={syncMessage} syncError={syncError} />
      )}
    </main>
  );
}

export default function Problems() {
  const [params, setParams] = useSearchParams();

  return <PracticePage key={params.toString()} initialHandle={params.get('handle')}
    initialTag={params.get('tag') ?? ''} selectHandle={handle => setParams({ handle }, { replace: true })} />;
}

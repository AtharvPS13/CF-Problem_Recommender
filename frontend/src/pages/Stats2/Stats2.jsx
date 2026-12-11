import { useEffect, useState } from 'react';
import { fetchTagStatistics } from '../../Services/api';
import '../../components/Charts/ChartTable.css';
import './Stats2.css';

export default function Stats2() {
  const [response, setResponse] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [bucket, setBucket] = useState('1000-1300');

  useEffect(() => {
    const controller = new AbortController();
    fetchTagStatistics(15, controller.signal).then(result => {
      if (!controller.signal.aborted) setResponse(result);
    });
    return () => controller.abort();
  }, [attempt]);

  const buckets = Object.keys(response?.data ?? {});
  const selected = buckets.includes(bucket) ? bucket : buckets[0];
  const data = response?.data?.[selected];
  const max = Math.max(1, ...(data?.frequencies ?? []));

  return (
    <main className="page">
      <header className="page-heading">
        <h1>Problemset tag frequency</h1>
        <p>Explore the most common Codeforces tags at each difficulty.</p>
      </header>
      <section className="panel catalog" aria-labelledby="catalog-title">
        <header className="catalog-heading">
          <h2 id="catalog-title">{selected ? `Rating: ${selected}` : 'Tags by rating'}</h2>
          {data && <label>Problem rating
            <select className="field" value={selected} onChange={event => setBucket(event.target.value)}>
              {buckets.map(value => <option key={value}>{value}</option>)}
            </select>
          </label>}
        </header>
        {!response && <p className="muted" role="status">Loading tag statistics…</p>}
        {response && !response.success && <div className="catalog-error">
          <p className="error-message" role="alert">{response.error}</p>
          <button className="button" type="button" onClick={() => {
            setResponse(null);
            setAttempt(previous => previous + 1);
          }}>Retry</button>
        </div>}
        {response?.success && !data?.tags.length && <p className="muted">No tags in this range.</p>}
        {Boolean(data?.tags.length) && (
          <table className="chart-table" aria-labelledby="catalog-title">
            <thead><tr><th scope="col">Tag</th><th scope="col">Frequency</th><th scope="col">Problems</th></tr></thead>
            <tbody>{data.tags.map((tag, index) => (
              <tr key={tag}>
                <th scope="row">{tag}</th>
                <td><span className="chart-meter" aria-hidden="true">
                  <span style={{ width: `${100 * data.frequencies[index] / max}%` }} />
                </span></td>
                <td>{data.frequencies[index]}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </main>
  );
}

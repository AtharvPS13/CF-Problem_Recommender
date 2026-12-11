import { useState } from 'react';
import { Link } from 'react-router-dom';
import './ChartTable.css';

const sorters = {
  submissions: (a, b) => b.total - a.total,
  lowest: (a, b) => a.accuracy - b.accuracy || b.total - a.total,
  highest: (a, b) => b.accuracy - a.accuracy || b.total - a.total,
};

export default function TagsAccuracy({ data, handle, practiceTags }) {
  const [sort, setSort] = useState('submissions');
  const rows = data.map(row => ({ ...row, total: row.total ?? row.accepted + row.wrong })).sort(sorters[sort]);

  return (
    <section className="panel accuracy-section" aria-labelledby="tag-accuracy-title">
      <header className="accuracy-section-heading">
        <div>
          <h2 id="tag-accuracy-title">By tag</h2>
          <p>Your most attempted tags. One submission can count toward several tags.</p>
        </div>
        {rows.length > 0 && <label className="accuracy-sort">Sort by
          <select className="field" value={sort} onChange={event => setSort(event.target.value)}>
            <option value="submissions">Most submissions</option>
            <option value="lowest">Lowest acceptance</option>
            <option value="highest">Highest acceptance</option>
          </select>
        </label>}
      </header>
      {rows.length === 0 ? <p className="muted">No tagged submissions in this sample.</p> : (
        <table className="chart-table" aria-labelledby="tag-accuracy-title">
          <thead><tr><th scope="col">Tag</th><th scope="col">Acceptance</th><th scope="col">Accepted / total</th></tr></thead>
          <tbody>
            {rows.map(({ tag, accuracy, accepted, total }) => (
              <tr key={tag}>
                <th scope="row">{practiceTags.has(tag)
                  ? <Link to={`/?${new URLSearchParams({ handle, tag })}`} aria-label={`Practice ${tag}`}>{tag}</Link>
                  : tag}
                </th>
                <td><div className="chart-rate">
                  <span className="chart-meter" aria-hidden="true"><span style={{ width: `${accuracy}%` }} /></span>
                  <strong>{accuracy}%</strong>
                </div></td>
                <td>{accepted} / {total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

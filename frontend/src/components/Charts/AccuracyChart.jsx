import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './AccuracyChart.css';
import './ChartTable.css';

function RatingTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { rating, accuracy, accepted, wrong } = payload[0].payload;
  return (
    <div className="rating-tooltip">
      <strong>Rating {rating}</strong>
      <p>{accuracy}% accepted</p>
      <p className="muted">{accepted} / {accepted + wrong} submissions</p>
    </div>
  );
}

export default function AccuracyChart({ data }) {
  if (!data.length) return <p className="muted">No rated submissions in this sample.</p>;
  return (
    <>
      <div className="rating-chart">
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={data} margin={{ top: 8, right: 6, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 4" />
            <XAxis dataKey="rating" axisLine={false} tickLine={false}
              tick={{ fill: 'var(--muted)', fontSize: 11 }} minTickGap={12} />
            <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} width={40} axisLine={false} tickLine={false}
              tick={{ fill: 'var(--muted)', fontSize: 11 }} tickFormatter={value => `${value}%`} />
            <Tooltip content={<RatingTooltip />} cursor={{ fill: 'var(--hover)' }} />
            <Bar dataKey="accuracy" name="Acceptance rate" fill="var(--accent)" maxBarSize={34}
              radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="rating-details">
        <summary>View rating data</summary>
        <table className="chart-table" aria-label="Submission acceptance by rating">
          <thead><tr><th scope="col">Rating</th><th scope="col">Acceptance</th><th scope="col">Accepted / total</th></tr></thead>
          <tbody>{data.map(({ rating, accuracy, accepted, wrong }) => (
            <tr key={rating}><th scope="row">{rating}</th><td>{accuracy}%</td><td>{accepted} / {accepted + wrong}</td></tr>
          ))}</tbody>
        </table>
      </details>
    </>
  );
}

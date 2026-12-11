import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ResponsiveContainer } from 'recharts';
import './AccuracyChart.css';
import RatingTiers from '../RatingTiers/RatingTiers';

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { accepted, wrong } = payload[0].payload;
  return (
    <div className="custom-tooltip">
      <p className="Accepted">Accepted: {accepted}</p>
      <p className="Wrong">Other verdicts: {wrong}</p>
    </div>
  );
}

function getColor(rating) {
  const tier = RatingTiers.find(item => rating >= item.min && rating <= item.max);
  return tier?.color || '#93c5fd';
}

export default function AccuracyChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="rating" />
        <YAxis domain={[0, 100]} tickFormatter={value => `${value}%`} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'transparent' }} />
        <Bar dataKey="accuracy">
          {data.map(entry => <Cell key={entry.rating} fill={getColor(entry.rating)} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

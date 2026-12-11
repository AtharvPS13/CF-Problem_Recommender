import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function TagsAccuracy({ data }) {
  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={data} layout="vertical" margin={{ right: 16 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis type="number" domain={[0, 100]} tickFormatter={value => `${value}%`} />
        <YAxis type="category" dataKey="tag" width={100}
          tickFormatter={value => value.length > 13 ? `${value.slice(0, 12)}.` : value} />
        <Tooltip formatter={value => [`${value}%`, 'Accepted']} />
        <Bar dataKey="accuracy" fill="#93c5fd" />
      </BarChart>
    </ResponsiveContainer>
  );
}

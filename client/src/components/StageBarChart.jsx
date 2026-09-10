import { useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from 'recharts';
import { RECHARTS_DURATION, RECHARTS_EASING } from '../utils/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

const FILL = '#d8a94a';
const FILL_MUTED = '#8a7440';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <span>{label}</span>
      <strong>{payload[0].value}</strong>
    </div>
  );
}

export default function StageBarChart({ columns, items, getColumn, onSelect }) {
  const reduce = usePrefersReducedMotion();
  const [hover, setHover] = useState(null);
  const data = (columns || []).map((name) => ({
    name,
    value: (items || []).filter((item) => getColumn(item) === name).length,
  }));
  const total = data.reduce((sum, row) => sum + row.value, 0);
  if (!total) return null;

  return (
    <div className="stage-chart">
      <ResponsiveContainer width="100%" height={140}>
        <BarChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
          <XAxis dataKey="name" tick={{ fill: '#6f6d67', fontSize: 10 }} interval={0} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={{ fill: '#6f6d67', fontSize: 10 }} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: 'rgba(216,169,74,0.06)' }} content={<ChartTooltip />} />
          <Bar
            dataKey="value"
            radius={[4, 4, 0, 0]}
            maxBarSize={28}
            isAnimationActive={!reduce}
            animationDuration={RECHARTS_DURATION}
            animationEasing={RECHARTS_EASING}
            onMouseLeave={() => setHover(null)}
            onClick={(entry) => entry?.name && onSelect?.(entry.name)}
          >
            {data.map((row) => (
              <Cell
                key={row.name}
                fill={hover && hover !== row.name ? FILL_MUTED : FILL}
                opacity={hover && hover !== row.name ? 0.6 : 1}
                cursor={onSelect ? 'pointer' : 'default'}
                onMouseEnter={() => setHover(row.name)}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { CASE_STATUSES } from '../utils/constants';
import { RECHARTS_DURATION, RECHARTS_EASING } from '../utils/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

const COLORS = {
  Active: '#d8a94a',
  Pending: '#8a7440',
  'Order reserved': '#c4b89a',
  Closed: '#6f6d67',
};

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0];
  return (
    <div className="chart-tooltip">
      <span>{row.name}</span>
      <strong>{row.value}</strong>
    </div>
  );
}

export default function CaseStatusChart({ counts = {} }) {
  const navigate = useNavigate();
  const reduce = usePrefersReducedMotion();
  const [hover, setHover] = useState(null);
  const data = CASE_STATUSES.map((status) => ({
    name: status,
    value: Number(counts[status]) || 0,
  }));
  const total = data.reduce((sum, row) => sum + row.value, 0);

  if (!total) {
    return <p className="empty-state">No cases to chart yet.</p>;
  }

  function go(name) {
    navigate(`/cases?status=${encodeURIComponent(name)}`);
  }

  return (
    <div className="status-chart">
      <div className="status-chart-plot">
        <ResponsiveContainer width="100%" height={168}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={48}
              outerRadius={70}
              paddingAngle={2}
              stroke="none"
              isAnimationActive={!reduce}
              animationDuration={RECHARTS_DURATION}
              animationEasing={RECHARTS_EASING}
              onClick={(entry) => entry?.name && go(entry.name)}
              onMouseLeave={() => setHover(null)}
            >
              {data.map((row) => (
                <Cell
                  key={row.name}
                  fill={COLORS[row.name] || '#8a7440'}
                  cursor="pointer"
                  opacity={hover && hover !== row.name ? 0.6 : 1}
                  style={{
                    filter: hover === row.name ? 'brightness(1.12)' : undefined,
                    transform: hover === row.name && !reduce ? 'scale(1.04)' : undefined,
                    transformOrigin: 'center',
                    transition: reduce ? 'none' : 'opacity 0.18s ease, filter 0.18s ease',
                  }}
                  onMouseEnter={() => setHover(row.name)}
                />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="status-legend">
        {data.map((row) => (
          <li key={row.name}>
            <button
              type="button"
              className={`status-legend-btn${hover === row.name ? ' is-hot' : ''}${hover && hover !== row.name ? ' is-dim' : ''}`}
              onMouseEnter={() => setHover(row.name)}
              onMouseLeave={() => setHover(null)}
              onClick={() => go(row.name)}
            >
              <span className="status-swatch" style={{ background: COLORS[row.name] }} />
              <span>{row.name}</span>
              <strong>{row.value}</strong>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

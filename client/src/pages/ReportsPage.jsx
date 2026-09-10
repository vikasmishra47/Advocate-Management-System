import { useState } from 'react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Panel from '../components/Panel';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { useReports } from '../hooks/useReports';
import { formatCurrency } from '../utils/formatCurrency';
import { RECHARTS_DURATION, RECHARTS_EASING } from '../utils/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

const GOLD = '#d8a94a';
const MUTED = '#8a7440';
const LIGHT = '#c4b89a';
const URGENT = '#c45c4a';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <span>{label || payload[0].name}</span>
      {payload.map((row) => (
        <strong key={row.dataKey || row.name}>
          {row.name}: {typeof row.value === 'number' && row.value > 100 ? formatCurrency(row.value) : row.value}
        </strong>
      ))}
    </div>
  );
}

export default function ReportsPage() {
  const { data, isLoading, error } = useReports();
  const reduce = usePrefersReducedMotion();
  const [hover, setHover] = useState(null);

  if (isLoading) return <Spinner />;
  if (error) return <p className="error-text">{error.message}</p>;
  if (!data) return <EmptyState>No report data yet.</EmptyState>;

  const anim = { isAnimationActive: !reduce, animationDuration: RECHARTS_DURATION, animationEasing: RECHARTS_EASING };

  return (
    <div className="reports-grid">
      <Panel title="Revenue by month" className="report-wide">
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data.revenueByMonth} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <XAxis dataKey="label" tick={{ fill: '#6f6d67', fontSize: 10 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: '#6f6d67', fontSize: 10 }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: 'rgba(216,169,74,0.06)' }} content={<ChartTooltip />} />
            <Bar dataKey="paid" name="Paid" fill={GOLD} radius={[4, 4, 0, 0]} maxBarSize={18} {...anim} />
            <Bar dataKey="outstanding" name="Outstanding" fill={MUTED} radius={[4, 4, 0, 0]} maxBarSize={18} {...anim} />
          </BarChart>
        </ResponsiveContainer>
      </Panel>

      <Panel title="Cases by status">
        <Donut data={data.casesByStatus} colors={{ Active: GOLD, Pending: MUTED, 'Order reserved': LIGHT, Closed: '#6f6d67' }} hover={hover} setHover={setHover} reduce={reduce} />
      </Panel>

      <Panel title="Cases by court">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={data.casesByCourt} layout="vertical" margin={{ top: 8, right: 8, left: 40, bottom: 0 }}>
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="name" tick={{ fill: '#6f6d67', fontSize: 10 }} width={80} tickLine={false} axisLine={false} />
            <Tooltip content={<ChartTooltip />} />
            <Bar dataKey="value" fill={GOLD} radius={[0, 4, 4, 0]} maxBarSize={14} {...anim} />
          </BarChart>
        </ResponsiveContainer>
      </Panel>

      <Panel title="Win / loss / settled">
        <Donut
          data={data.winLoss}
          colors={{ Won: GOLD, Lost: URGENT, Settled: LIGHT, Ongoing: MUTED }}
          hover={hover}
          setHover={setHover}
          reduce={reduce}
        />
      </Panel>

      <Panel title="Junior / staff workload" className="report-wide">
        {(data.workload || []).length ? (
          <ul className="workload-list">
            {data.workload.map((row) => {
              const max = Math.max(1, ...data.workload.map((w) => w.cases + w.openTasks));
              const width = ((row.cases + row.openTasks) / max) * 100;
              return (
                <li key={row.user}>
                  <div className="workload-row">
                    <span>{row.name}</span>
                    <strong>
                      {row.cases} cases · {row.openTasks} open tasks
                    </strong>
                  </div>
                  <div className="workload-bar">
                    <span style={{ width: `${width}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState>No staff workload to chart.</EmptyState>
        )}
      </Panel>
    </div>
  );
}

function Donut({ data, colors, hover, setHover, reduce }) {
  const total = (data || []).reduce((sum, row) => sum + (row.value || 0), 0);
  if (!total) return <p className="empty-state">Nothing to chart yet.</p>;
  return (
    <ResponsiveContainer width="100%" height={180}>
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
          onMouseLeave={() => setHover(null)}
        >
          {data.map((row) => (
            <Cell
              key={row.name}
              fill={colors[row.name] || GOLD}
              opacity={hover && hover !== row.name ? 0.6 : 1}
              onMouseEnter={() => setHover(row.name)}
            />
          ))}
        </Pie>
        <Tooltip content={<ChartTooltip />} />
      </PieChart>
    </ResponsiveContainer>
  );
}

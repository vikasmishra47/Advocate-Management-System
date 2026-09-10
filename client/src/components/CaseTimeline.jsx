import { useMemo } from 'react';
import { IconGavel, IconScale, IconRefresh } from '@tabler/icons-react';
import { formatDate, formatTime } from '../utils/formatDate';

function asItems(caseItem) {
  const hearings = (caseItem.hearings || []).map((h) => ({
    id: h._id,
    date: h.date,
    source: 'hearing',
    summary: h.outcome || h.notes || h.status || 'Hearing',
    nextDate: null,
    status: h.status,
    time: h.time,
    court: h.court,
    bench: h.bench,
  }));
  const extras = (caseItem.orderSheet || [])
    .filter((e) => e.source !== 'hearing')
    .map((e) => ({
      id: e._id,
      date: e.date,
      source: e.source,
      summary: e.summary,
      nextDate: e.nextDate,
      status: e.status,
    }));
  return [...hearings, ...extras].sort((a, b) => new Date(b.date) - new Date(a.date));
}

export default function CaseTimeline({ caseItem }) {
  const items = useMemo(() => asItems(caseItem || {}), [caseItem]);
  if (!items.length) {
    return <p className="empty-state">No hearing history yet. Add hearings or sync status from the case overview.</p>;
  }

  return (
    <ol className="case-timeline">
      {items.map((item) => (
        <li key={item.id} className="timeline-entry">
          <span className={`timeline-icon source-${item.source}`}>
            {item.source === 'ecourts' ? <IconRefresh size={14} /> : item.source === 'hearing' ? <IconGavel size={14} /> : <IconScale size={14} />}
          </span>
          <div className="timeline-card">
            <div className="timeline-meta">
              <strong>{formatDate(item.date)}</strong>
              {item.time ? <span>{formatTime(item.time)}</span> : null}
              <span className="timeline-source">{item.source}</span>
            </div>
            <p>{item.summary}</p>
            <p className="list-item-meta">
              {[item.court, item.bench, item.status, item.nextDate ? `Next: ${formatDate(item.nextDate)}` : null]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

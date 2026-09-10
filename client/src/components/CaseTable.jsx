import { useEffect, useState } from 'react';
import { IconBriefcase } from '@tabler/icons-react';
import Panel from './Panel';
import ListItem from './ListItem';
import StatusBadge from './StatusBadge';
import EmptyState from './EmptyState';
import ViewToggle from './ViewToggle';
import KanbanBoard from './KanbanBoard';
import { formatDate } from '../utils/formatDate';
import { CASE_STATUSES } from '../utils/constants';
import { isTypingTarget } from '../utils/keyboard';
import { lastCheckedInfo } from '../utils/caseStatus';

export default function CaseTable({
  cases,
  filters,
  onFilterChange,
  clients,
  onOpen,
  extra,
  view = 'table',
  onViewChange,
  onMove,
  highlight,
  selectedId,
}) {
  const rows = cases || [];
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    setActiveIndex(-1);
  }, [rows]);

  useEffect(() => {
    function onKey(e) {
      if (view !== 'table' || isTypingTarget(e.target)) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(rows.length - 1, i < 0 ? 0 : i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i < 0 ? 0 : i - 1));
      } else if (e.key === 'Enter' && activeIndex >= 0 && rows[activeIndex]) {
        e.preventDefault();
        onOpen?.(rows[activeIndex]);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, rows, activeIndex, onOpen]);

  return (
    <section className="section">
      <div className="section-header">
        <div className="filter-row">
          <label className="sr-only" htmlFor="filter-court">
            Court
          </label>
          <select
            id="filter-court"
            className="select compact"
            value={filters.court}
            onChange={(e) => onFilterChange({ ...filters, court: e.target.value })}
          >
            <option value="all">All courts</option>
            {(filters.courtOptions || []).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="filter-client">
            Client
          </label>
          <select
            id="filter-client"
            className="select compact"
            value={filters.client}
            onChange={(e) => onFilterChange({ ...filters, client: e.target.value })}
          >
            <option value="all">All clients</option>
            {(clients || []).map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="filter-status">
            Status
          </label>
          <select
            id="filter-status"
            className="select compact"
            value={filters.status || 'all'}
            onChange={(e) => onFilterChange({ ...filters, status: e.target.value })}
          >
            <option value="all">All statuses</option>
            {CASE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          {onViewChange ? <ViewToggle value={view} onChange={onViewChange} /> : null}
          {extra}
        </div>
      </div>
      {view === 'board' ? (
        <KanbanBoard
          columns={CASE_STATUSES}
          items={rows}
          getId={(item) => item._id}
          getColumn={(item) => item.status}
          columnKey="status"
          onMove={onMove}
          renderCard={(item) => {
            const checked = lastCheckedInfo(item.lastSyncedAt);
            return (
            <>
              <div className="kanban-card-title">{item.client?.name || 'Unknown'}</div>
              <div className="kanban-card-meta">{item.title}</div>
              <div className="kanban-card-due">{item.caseNumber} · {formatDate(item.nextHearingDate)}</div>
              <div className={checked.stale ? 'urgent-text' : 'kanban-card-due'}>{checked.text}</div>
            </>
            );
          }}
        />
      ) : (
        <Panel
          icon={<IconBriefcase size={16} />}
          title="Case list"
          layoutId="dash-stat-totalCases"
          className={highlight ? 'results-flash' : ''}
        >
          {rows.length ? (
            rows.map((item, index) => {
              const checked = lastCheckedInfo(item.lastSyncedAt);
              return (
              <ListItem
                key={item._id}
                title={`${item.client?.name || 'Unknown'} — ${item.title}`}
                titleLayoutId={`case-title-${item._id}`}
                meta={[
                  item.caseNumber,
                  `${item.court} · Next hearing ${formatDate(item.nextHearingDate)}`,
                  <span key="checked" className={checked.stale ? 'urgent-text' : undefined}>
                    {checked.text}
                  </span>,
                ]}
                fields={[
                  { label: 'Case no.', value: item.caseNumber },
                  { label: 'Court', value: item.court },
                  { label: 'Next hearing', value: formatDate(item.nextHearingDate) },
                  { label: 'Last checked', value: checked.text },
                ]}
                trailing={<StatusBadge status={item.status} layoutId={`case-badge-${item._id}`} />}
                selected={selectedId === item._id || activeIndex === index}
                onClick={() => onOpen(item)}
              />
              );
            })
          ) : (
            <EmptyState>No cases match these filters</EmptyState>
          )}
        </Panel>
      )}
    </section>
  );
}

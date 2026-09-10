import { useMemo, useState } from 'react';
import { IconExternalLink, IconGavel } from '@tabler/icons-react';
import Panel from '../components/Panel';
import ListItem from '../components/ListItem';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { useCauseList } from '../hooks/useCauseList';
import { formatTime, isoDay } from '../utils/formatDate';

function CauseListSource({ source }) {
  if (!source) return null;
  if (source.type === 'pdf-link' || source.type === 'html-table') {
    return (
      <p className="cause-list-source">
        {source.url ? (
          <a className="btn btn-ghost" href={source.url} target="_blank" rel="noreferrer">
            Open official cause list <IconExternalLink size={14} />
          </a>
        ) : null}
        {source.note ? <span className="caveat">{source.note}</span> : null}
      </p>
    );
  }
  return (
    <p className="caveat">{source.note || 'No structured public cause list for this court — add hearings on the Calendar.'}</p>
  );
}

export default function CauseListPage() {
  const [date, setDate] = useState(() => isoDay(new Date()));
  const { data, isLoading, error } = useCauseList(date);
  const groups = data?.groups || [];
  const sources = data?.sources || [];

  const count = useMemo(() => groups.reduce((n, g) => n + g.items.length, 0), [groups]);

  return (
    <>
      <div className="section-header">
        <h2 className="section-title">Cause list</h2>
        <label className="field compact-field">
          <span className="field-label">Date</span>
          <input className="text-input compact" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      {isLoading ? (
        <Spinner />
      ) : error ? (
        <p className="error-text">{error.message}</p>
      ) : groups.length ? (
        <div className="cause-list">
          <p className="caveat">{count} hearing{count === 1 ? '' : 's'} listed.</p>
          {groups.map((group) => (
            <Panel key={group.court} icon={<IconGavel size={16} />} title={group.court} accent="gold">
              <CauseListSource source={group.causeListSource} />
              {group.items.map((h) => (
                <ListItem
                  key={h._id}
                  title={h.case?.title || 'Hearing'}
                  meta={[h.case?.caseNumber, h.case?.client?.name, h.bench, h.itemNumber ? `Item ${h.itemNumber}` : null]}
                  fields={[
                    { label: 'Case no.', value: h.case?.caseNumber },
                    { label: 'Client', value: h.case?.client?.name },
                    { label: 'Bench', value: h.bench },
                    { label: 'Item', value: h.itemNumber ? `Item ${h.itemNumber}` : null },
                    { label: 'Time', value: formatTime(h.time) },
                  ]}
                  trailing={
                    <div className="list-item-trailing-stack">
                      <span className="list-item-time">{formatTime(h.time)}</span>
                      <StatusBadge status={h.status || 'Ready'} />
                    </div>
                  }
                />
              ))}
            </Panel>
          ))}
        </div>
      ) : (
        <div className="cause-list">
          <EmptyState>No hearings listed for this date. Official cause lists (where a court publishes one without access control) are linked below — there is no generic scrape.</EmptyState>
          {sources.map((source) => (
            <Panel key={source.court} icon={<IconGavel size={16} />} title={source.court}>
              <CauseListSource source={source} />
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}

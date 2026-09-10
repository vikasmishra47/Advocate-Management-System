import { Link } from 'react-router-dom';
import { IconAlertTriangle } from '@tabler/icons-react';
import Panel from '../components/Panel';
import ListItem from '../components/ListItem';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { useLimitations } from '../hooks/useLimitations';
import { formatDate } from '../utils/formatDate';

function variantFor(item) {
  if (item.urgency === 'overdue' || item.urgency === 'due-today' || item.urgency === 'urgent') return 'urgent';
  return undefined;
}

export default function LimitationsPage() {
  const { data, isLoading, error } = useLimitations();

  return (
    <>
      <div className="section-header">
        <h2 className="section-title">Limitation alerts</h2>
      </div>
      <p className="caveat">
        A missed limitation is a malpractice risk. Red badges are reserved for this — they are not used for ordinary
        scheduling.
      </p>
      {isLoading ? (
        <Spinner />
      ) : error ? (
        <p className="error-text">{error.message}</p>
      ) : data?.length ? (
        <Panel icon={<IconAlertTriangle size={16} />} title="Approaching and passed limitation dates" accent="gold">
          {data.map((item) => (
            <ListItem
              key={item._id}
              title={`${item.client?.name || 'Client'} — ${item.title}`}
              meta={[item.caseNumber, item.limitationDescription, formatDate(item.limitationDate)]}
              fields={[
                { label: 'Case no.', value: item.caseNumber },
                { label: 'Limitation', value: item.limitationDescription },
                { label: 'Date', value: formatDate(item.limitationDate) },
              ]}
              trailing={<StatusBadge status={item.badge} variant={variantFor(item)} />}
              onClick={() => {}}
            />
          ))}
        </Panel>
      ) : (
        <EmptyState>
          No open matters with a limitation date in the next 30 days. <Link to="/cases">Add dates on cases</Link>.
        </EmptyState>
      )}
    </>
  );
}

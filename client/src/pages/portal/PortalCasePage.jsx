import { Link, useParams } from 'react-router-dom';
import Spinner from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';
import { useAsyncResource } from '../../hooks/useAsyncResource';
import { getPortalCase } from '../../services/portalService';
import { formatDate, formatTime } from '../../utils/formatDate';

export default function PortalCasePage() {
  const { id } = useParams();
  const { data, isLoading, error } = useAsyncResource(() => getPortalCase(id), [id]);

  if (isLoading) return <Spinner />;
  if (error) return <p className="error-text">{error.message}</p>;
  if (!data) return <EmptyState>Case not found.</EmptyState>;

  return (
    <div className="portal-home">
      <p>
        <Link to="/portal">← All cases</Link>
      </p>
      <h1>{data.title}</h1>
      <p>
        {data.caseNumber} · {data.court} · {data.status}
      </p>
      <p>Next hearing: {formatDate(data.nextHearingDate)}</p>
      <h2>Hearing history</h2>
      {data.hearings?.length ? (
        <ul className="portal-list">
          {data.hearings.map((h) => (
            <li key={h._id}>
              <strong>{formatDate(h.date)}</strong>
              <span>
                {formatTime(h.time)} · {h.court} · {h.status}
                {h.outcome ? ` · ${h.outcome}` : ''}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>No hearings listed.</EmptyState>
      )}
    </div>
  );
}

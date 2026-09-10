import { Link } from 'react-router-dom';
import Spinner from '../../components/Spinner';
import EmptyState from '../../components/EmptyState';
import { useAsyncResource } from '../../hooks/useAsyncResource';
import { getPortalDashboard } from '../../services/portalService';
import { fileUrl } from '../../services/documentService';
import { formatDate, formatTime } from '../../utils/formatDate';

export default function PortalHomePage() {
  const { data, isLoading, error } = useAsyncResource(() => getPortalDashboard(), []);

  if (isLoading) return <Spinner />;
  if (error) return <p className="error-text">{error.message}</p>;

  return (
    <div className="portal-home">
      <header className="portal-welcome">
        <h1>Hello, {data?.client?.name?.split(' ')[0] || 'there'}</h1>
        <p>Here is a simple view of your matters, upcoming dates, and documents shared with you.</p>
      </header>
      <section className="portal-section">
        <h2>Your cases</h2>
        {data?.cases?.length ? (
          <ul className="portal-list">
            {data.cases.map((item) => (
              <li key={item._id}>
                <Link to={`/portal/cases/${item._id}`}>
                  <strong>{item.title}</strong>
                  <span>
                    {item.caseNumber} · {item.court} · {item.status}
                  </span>
                  <em>Next hearing {formatDate(item.nextHearingDate)}</em>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>No cases to show.</EmptyState>
        )}
      </section>
      <section className="portal-section">
        <h2>Upcoming hearings</h2>
        {data?.upcomingHearings?.length ? (
          <ul className="portal-list">
            {data.upcomingHearings.map((h) => (
              <li key={h._id}>
                <strong>{formatDate(h.date)}</strong>
                <span>
                  {formatTime(h.time)} · {h.court} {h.bench}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>No upcoming hearings.</EmptyState>
        )}
      </section>
      <section className="portal-section">
        <h2>Shared documents</h2>
        {data?.documents?.length ? (
          <ul className="portal-list">
            {data.documents.map((doc) => (
              <li key={doc._id}>
                <a href={fileUrl(doc.fileUrl)} target="_blank" rel="noreferrer">
                  {doc.fileName}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>No documents have been shared yet.</EmptyState>
        )}
      </section>
    </div>
  );
}

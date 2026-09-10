import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IconCalendar,
  IconFileText,
  IconFolderPlus,
  IconPlus,
  IconUpload,
} from '@tabler/icons-react';
import Panel from '../components/Panel';
import ListItem from '../components/ListItem';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import StatCard from '../components/StatCard';
import UploadDocumentModal from '../components/UploadDocumentModal';
import PageFallback from '../components/PageFallback';
import { useHearings } from '../hooks/useHearings';
import { useDashboardStats } from '../hooks/useDashboardStats';
import { useCountUp } from '../hooks/useCountUp';
import { useAuth } from '../hooks/useAuth';
import { useApp } from '../context/AppContext';
import { formatTime, isoDay } from '../utils/formatDate';

const DashboardBelowFold = lazy(() => import('../components/DashboardBelowFold'));

function hearingTitle(h) {
  return h.case?.title || h.case?.client?.name || 'Hearing';
}

function courtLine(h) {
  return [h.court, h.bench].filter(Boolean).join(' · ');
}

function greetingForHour(hour) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function firstName(name) {
  if (!name) return 'there';
  return String(name).split(' ')[0];
}

function AnimatedStat({ label, value, to, trend, sparkline, layoutId }) {
  const n = useCountUp(value ?? 0);
  return <StatCard as={Link} to={to} label={label} value={n} trend={trend} sparkline={sparkline} layoutId={layoutId} />;
}

const STATS = [
  { key: 'totalCases', label: 'Total cases', to: '/cases', layoutId: 'dash-stat-totalCases' },
  { key: 'hearingsThisWeek', label: 'Hearings this week', to: '/calendar', layoutId: 'dash-stat-hearings' },
  { key: 'pendingDrafts', label: 'Pending drafts', to: '/drafts', layoutId: 'dash-stat-drafts' },
  { key: 'registryInProgress', label: 'Registry in progress', to: '/registry', layoutId: 'dash-stat-registry' },
  { key: 'itrDueThisMonth', label: 'ITR due this month', to: '/itr?tab=tracker', layoutId: 'dash-stat-itr' },
  { key: 'gstReturnsPending', label: 'GST returns pending', to: '/gst?tab=tracker', layoutId: 'dash-stat-gst' },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const { setNewCaseOpen, setClientOpen, setDraftOpen } = useApp();
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: hearings, isLoading: hearingsLoading, error: hearingsError } = useHearings();
  const [uploadOpen, setUploadOpen] = useState(false);

  const now = new Date();
  const today = isoDay(now);
  const todaysHearings = (hearings || []).filter((h) => isoDay(h.date) === today);
  const pendingDrafts = stats?.pendingDrafts ?? 0;

  const dateLine = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const hearingWord = todaysHearings.length === 1 ? 'hearing' : 'hearings';
  const draftWord = pendingDrafts === 1 ? 'pending draft' : 'pending drafts';

  return (
    <div className="dashboard">
      <section className="dash-welcome motion-enter motion-d1">
        <div className="dash-welcome-copy">
          <h2 className="dash-greeting">
            {greetingForHour(now.getHours())}, {firstName(user?.name)}
          </h2>
          <p className="dash-date">{dateLine}</p>
          <p className="dash-summary">
            You have {todaysHearings.length} {hearingWord} and {pendingDrafts} {draftWord} today.
          </p>
        </div>
        <div className="dash-quick-actions" role="group" aria-label="Quick actions">
          <button type="button" className="quick-action" onClick={() => setNewCaseOpen(true)}>
            <IconPlus size={16} />
            <span>New case</span>
          </button>
          <button type="button" className="quick-action" onClick={() => setClientOpen(true)}>
            <IconFolderPlus size={16} />
            <span>Add client</span>
          </button>
          <button type="button" className="quick-action" onClick={() => setDraftOpen(true)}>
            <IconFileText size={16} />
            <span>Generate draft</span>
          </button>
          <button type="button" className="quick-action" onClick={() => setUploadOpen(true)}>
            <IconUpload size={16} />
            <span>Upload document</span>
          </button>
        </div>
      </section>

      <div className="stat-grid motion-enter motion-d2">
        {STATS.map((item) => (
          <AnimatedStat
            key={item.key}
            label={item.label}
            value={statsLoading ? 0 : stats?.[item.key]}
            to={item.to}
            layoutId={item.layoutId}
            trend={stats?.trends?.[item.key]}
            sparkline={stats?.sparklines?.[item.key]}
          />
        ))}
      </div>

      <div className="bento-grid">
        <Panel
          className="bento-hearings motion-enter motion-d3"
          size="lg"
          accent="gold"
          icon={<IconCalendar size={16} />}
          title="Today's Hearings"
          actions={
            <Link to="/calendar" className="panel-link">
              View all
            </Link>
          }
        >
          {hearingsLoading ? (
            <Spinner />
          ) : hearingsError ? (
            <p className="error-text">{hearingsError.message}</p>
          ) : todaysHearings.length ? (
            todaysHearings.map((h) => (
              <ListItem
                key={h._id}
                title={hearingTitle(h)}
                meta={[h.case?.caseNumber, courtLine(h)]}
                fields={[
                  { label: 'Case no.', value: h.case?.caseNumber },
                  { label: 'Court', value: courtLine(h) },
                  { label: 'Time', value: formatTime(h.time) },
                ]}
                trailing={
                  <div className="list-item-trailing-stack">
                    <span className="list-item-time">{formatTime(h.time)}</span>
                    <StatusBadge status={h.status || 'Ready'} />
                  </div>
                }
              />
            ))
          ) : (
            <EmptyState>No hearings listed for today.</EmptyState>
          )}
        </Panel>

        <Suspense fallback={<PageFallback />}>
          <DashboardBelowFold stats={stats} statsLoading={statsLoading} />
        </Suspense>
      </div>

      {uploadOpen ? <UploadDocumentModal onClose={() => setUploadOpen(false)} /> : null}
    </div>
  );
}

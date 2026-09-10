import { Link } from 'react-router-dom';
import {
  IconBriefcase,
  IconCalendarEvent,
  IconGavel,
  IconPercentage,
  IconReceiptTax,
  IconAlertTriangle,
} from '@tabler/icons-react';
import Panel from './Panel';
import ListItem from './ListItem';
import StatusBadge from './StatusBadge';
import Spinner from './Spinner';
import EmptyState from './EmptyState';
import CaseStatusChart from './CaseStatusChart';
import { useCalendarEvents } from '../hooks/useCalendarEvents';
import { useActivity } from '../hooks/useActivity';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { formatDate, formatRelativeTime, isoDay } from '../utils/formatDate';

function deadlineIcon(type) {
  if (type === 'itr') return IconReceiptTax;
  if (type === 'gst') return IconPercentage;
  return IconGavel;
}

export default function DashboardBelowFold({ stats, statsLoading }) {
  const { data: events, isLoading: eventsLoading } = useCalendarEvents();
  const { data: activity, isLoading: activityLoading, error: activityError } = useActivity(8);
  const { isMobile } = useBreakpoint();
  const today = isoDay(new Date());

  const upcoming = (events || []).filter((e) => isoDay(e.date) > today).slice(0, 5);
  const visibleActivity = isMobile ? (activity || []).slice(0, 4) : activity || [];
  const activityCapped = isMobile && (activity || []).length > 4;

  return (
    <>
      <Panel
        className="bento-deadlines motion-enter motion-d4"
        icon={<IconCalendarEvent size={16} />}
        title="Upcoming Deadlines"
        actions={
          <Link to="/calendar" className="panel-link">
            View calendar
          </Link>
        }
      >
        {eventsLoading ? (
          <Spinner />
        ) : upcoming.length ? (
          upcoming.map((item) => {
            const Icon = deadlineIcon(item.type);
            return (
              <ListItem
                key={`${item.type}-${item.id}`}
                className={item.type !== 'hearing' ? 'compliance-item' : ''}
                leading={<Icon size={16} />}
                title={item.title}
                meta={[item.subtitle, formatDate(item.date)]}
                fields={[
                  { label: 'Detail', value: item.subtitle },
                  { label: 'Date', value: formatDate(item.date) },
                ]}
                trailing={<StatusBadge status={item.status} />}
              />
            );
          })
        ) : (
          <EmptyState>No upcoming deadlines.</EmptyState>
        )}
      </Panel>

      <Panel
        className="bento-limitations motion-enter motion-d4"
        icon={<IconAlertTriangle size={16} />}
        title="Limitation alerts"
        actions={
          <Link to="/limitations" className="panel-link">
            View all
          </Link>
        }
      >
        {statsLoading ? (
          <Spinner />
        ) : stats?.limitationAlerts?.length ? (
          stats.limitationAlerts.map((item) => (
            <ListItem
              key={item._id}
              title={`${item.client?.name || 'Client'} — ${item.caseNumber}`}
              meta={[item.limitationDescription, formatDate(item.limitationDate)]}
              fields={[
                { label: 'Limitation', value: item.limitationDescription },
                { label: 'Date', value: formatDate(item.limitationDate) },
              ]}
              trailing={
                <StatusBadge
                  status={item.badge}
                  variant={
                    item.urgency === 'overdue' || item.urgency === 'due-today' || item.urgency === 'urgent'
                      ? 'urgent'
                      : undefined
                  }
                />
              }
            />
          ))
        ) : (
          <EmptyState>No limitation dates in the next 30 days.</EmptyState>
        )}
      </Panel>

      <Panel
        className="bento-status motion-enter motion-d4"
        icon={<IconBriefcase size={16} />}
        title="Case Status Overview"
        actions={
          <Link to="/cases" className="panel-link">
            View cases
          </Link>
        }
      >
        {statsLoading ? <Spinner /> : <CaseStatusChart counts={stats?.caseStatus} />}
      </Panel>

      <Panel
        className="bento-activity motion-enter motion-d5"
        icon={<IconCalendarEvent size={16} />}
        title="Recent Activity"
        actions={
          activityCapped ? (
            <Link to="/cases" className="panel-link">
              View all
            </Link>
          ) : null
        }
        bodyClassName="panel-preview activity-feed"
      >
        {activityLoading ? (
          <Spinner />
        ) : activityError ? (
          <p className="error-text">{activityError.message}</p>
        ) : visibleActivity.length ? (
          visibleActivity.map((item) => (
            <ListItem
              key={item._id}
              title={`${item.actorName || item.actor?.name || 'Someone'} ${item.action}`}
              meta={item.targetLabel}
              trailing={<span className="list-item-time">{formatRelativeTime(item.timestamp)}</span>}
            />
          ))
        ) : (
          <EmptyState>No recent activity yet.</EmptyState>
        )}
      </Panel>
    </>
  );
}

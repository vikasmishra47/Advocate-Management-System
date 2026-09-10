import { useMemo, useState } from 'react';
import { IconCalendarEvent, IconGavel, IconPercentage, IconPlus, IconReceiptTax } from '@tabler/icons-react';
import Tabs from '../components/Tabs';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { useCalendarEvents } from '../hooks/useCalendarEvents';
import { useApp } from '../context/AppContext';
import { formatDate, formatTime, MONTHS_SHORT } from '../utils/formatDate';
import Panel from '../components/Panel';
import ListItem from '../components/ListItem';
import StatusBadge from '../components/StatusBadge';
import PrimaryButton from '../components/PrimaryButton';

function eventIcon(type) {
  if (type === 'itr') return IconReceiptTax;
  if (type === 'gst') return IconPercentage;
  return IconGavel;
}

export default function CalendarPage() {
  const { setHearingOpen } = useApp();
  const [mode, setMode] = useState('list');
  const [cursor, setCursor] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState('');

  const month = mode === 'month' ? cursor.getMonth() + 1 : null;
  const year = mode === 'month' ? cursor.getFullYear() : null;
  const { data: events, isLoading, error } = useCalendarEvents(month, year);

  const enriched = useMemo(() => {
    return (events || [])
      .map((e) => ({
        ...e,
        day: e.day,
      }))
      .sort((a, b) => new Date(a.date) - new Date(b.date) || String(a.time || '').localeCompare(String(b.time || '')));
  }, [events]);

  const upcoming = enriched.filter((e) => new Date(e.date).getTime() >= Date.now() - 60 * 60 * 1000);
  const hearingDays = new Set(enriched.filter((e) => e.type === 'hearing').map((e) => e.day));
  const complianceDays = new Set(enriched.filter((e) => e.type === 'itr' || e.type === 'gst').map((e) => e.day));

  return (
    <>
      <div className="section-header">
        <Tabs
          value={mode}
          onChange={setMode}
          tabs={[
            { id: 'list', label: 'List' },
            { id: 'month', label: 'Month' },
          ]}
        />
        <PrimaryButton onClick={() => setHearingOpen(true)}>
          <IconPlus size={16} /> Add hearing
        </PrimaryButton>
      </div>
      {isLoading ? (
        <Spinner />
      ) : error ? (
        <p className="error-text">{error.message}</p>
      ) : mode === 'list' ? (
        <EventList items={upcoming} />
      ) : (
        <>
          <MonthGrid
            cursor={cursor}
            selectedDay={selectedDay}
            hearingDays={hearingDays}
            complianceDays={complianceDays}
            onPrev={() => {
              const d = new Date(cursor);
              d.setMonth(d.getMonth() - 1);
              setCursor(d);
              setSelectedDay('');
            }}
            onNext={() => {
              const d = new Date(cursor);
              d.setMonth(d.getMonth() + 1);
              setCursor(d);
              setSelectedDay('');
            }}
            onSelect={setSelectedDay}
          />
          <div className="section cal-day-detail">
            <h2 className="section-title">{selectedDay ? formatDate(selectedDay) : 'Select a day'}</h2>
            {selectedDay ? (
              <EventList items={enriched.filter((e) => e.day === selectedDay)} />
            ) : (
              <EmptyState>Click a highlighted day to see hearings and compliance deadlines.</EmptyState>
            )}
          </div>
        </>
      )}
    </>
  );
}

function EventList({ items }) {
  if (!items.length) return <EmptyState>No hearings or compliance deadlines in this view.</EmptyState>;
  return (
    <Panel icon={<IconCalendarEvent size={16} />} title="Schedule" layoutId="dash-stat-hearings">
      {items.map((e) => {
        const Icon = eventIcon(e.type);
        return (
          <ListItem
            key={`${e.type}-${e.id}`}
            className={e.type !== 'hearing' ? 'compliance-item' : ''}
            leading={<Icon size={16} />}
            title={e.title}
            meta={[e.subtitle, formatDate(e.date)]}
            fields={[
              { label: 'Detail', value: e.subtitle },
              { label: 'Date', value: formatDate(e.date) },
              { label: e.type === 'hearing' ? 'Time' : 'Type', value: e.type === 'hearing' ? formatTime(e.time) : 'Due' },
            ]}
            trailing={
              <div className="list-item-trailing-stack">
                {e.type === 'hearing' ? <span className="list-item-time">{formatTime(e.time)}</span> : <span className="list-item-time">Due</span>}
                <StatusBadge status={e.status} />
              </div>
            }
          />
        );
      })}
    </Panel>
  );
}

function MonthGrid({ cursor, selectedDay, hearingDays, complianceDays, onPrev, onNext, onSelect }) {
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startOffset; i += 1) {
    cells.push(<div key={`e-${i}`} className="cal-day muted" />);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const classes = ['cal-day'];
    if (hearingDays.has(iso)) classes.push('has-hearing');
    if (complianceDays.has(iso)) classes.push('has-compliance');
    if (selectedDay === iso) classes.push('selected');
    cells.push(
      <button key={iso} type="button" className={classes.join(' ')} onClick={() => onSelect(iso)} aria-label={formatDate(iso)}>
        {day}
      </button>
    );
  }

  return (
    <>
      <div className="section-header">
        <h2 className="section-title">
          {MONTHS_SHORT[month]} {year}
        </h2>
        <div className="toolbar">
          <button type="button" className="btn btn-ghost" onClick={onPrev}>
            Previous
          </button>
          <button type="button" className="btn btn-ghost" onClick={onNext}>
            Next
          </button>
        </div>
      </div>
      <div className="calendar-grid">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <div key={d} className="cal-dow">
            {d}
          </div>
        ))}
        {cells}
      </div>
    </>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { IconBell } from '@tabler/icons-react';
import { useNotifications } from '../hooks/useNotifications';
import { markAllNotificationsRead, markNotificationRead } from '../services/notificationService';
import { formatRelativeTime } from '../utils/formatDate';
import { useApp } from '../context/AppContext';

export default function NotificationBell() {
  const { data, refetch } = useNotifications();
  const { bumpData } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const items = data?.items || [];
  const unread = data?.unreadCount || 0;

  useEffect(() => {
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  async function onRead(item) {
    try {
      await markNotificationRead(item._id);
      bumpData();
      refetch?.();
    } catch {
      /* ignore */
    }
  }

  async function onReadAll() {
    try {
      await markAllNotificationsRead();
      bumpData();
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="notif-bell" ref={ref}>
      <button type="button" className="icon-btn" aria-label="Notifications" onClick={() => setOpen((v) => !v)}>
        <IconBell size={16} />
        {unread ? <span className="notif-count">{unread > 9 ? '9+' : unread}</span> : null}
      </button>
      {open ? (
        <div className="notif-panel">
          <header className="notif-panel-head">
            <strong>Notifications</strong>
            {unread ? (
              <button type="button" className="btn btn-ghost" onClick={onReadAll}>
                Mark all read
              </button>
            ) : null}
          </header>
          {items.length ? (
            items.map((item) => (
              <Link
                key={item._id}
                to={item.link || '/'}
                className={`notif-item${item.read ? '' : ' unread'}`}
                onClick={() => {
                  if (!item.read) onRead(item);
                  setOpen(false);
                }}
              >
                <strong>{item.title}</strong>
                <span>{item.body}</span>
                <em>{formatRelativeTime(item.createdAt)}</em>
              </Link>
            ))
          ) : (
            <p className="empty-state">No notifications yet.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}

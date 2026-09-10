import { useEffect, useState } from 'react';
import { IconCloudOff } from '@tabler/icons-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { queueCount, subscribeQueue } from '../utils/offlineQueue';

export default function OfflineBanner() {
  const online = useOnlineStatus();
  const [pending, setPending] = useState(() => (typeof window === 'undefined' ? 0 : queueCount()));

  useEffect(() => subscribeQueue(setPending), []);

  if (online && !pending) return null;

  return (
    <div className={`offline-banner${online ? ' is-queued' : ''}`} role="status">
      <IconCloudOff size={16} />
      <span>
        {online
          ? `${pending} action${pending === 1 ? '' : 's'} will sync shortly`
          : pending
            ? `You're offline — showing cached data. ${pending} action${pending === 1 ? '' : 's'} will sync when back online.`
            : "You're offline — showing cached data"}
      </span>
    </div>
  );
}

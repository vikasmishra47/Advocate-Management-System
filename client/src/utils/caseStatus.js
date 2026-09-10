import { CASE_STATUS_STALE_DAYS } from './constants';

export function lastCheckedInfo(lastSyncedAt, staleAfterDays = CASE_STATUS_STALE_DAYS) {
  if (!lastSyncedAt) {
    return { text: 'Never checked', stale: true, days: null };
  }
  const then = new Date(lastSyncedAt);
  if (Number.isNaN(then.getTime())) {
    return { text: 'Never checked', stale: true, days: null };
  }
  const days = Math.floor((Date.now() - then.getTime()) / 86400000);
  let text;
  if (days <= 0) text = 'Last checked today';
  else if (days === 1) text = 'Last checked 1 day ago';
  else text = `Last checked ${days} days ago`;
  return { text, stale: days > staleAfterDays, days };
}

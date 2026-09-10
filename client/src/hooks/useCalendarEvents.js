import { getCalendarEvents } from '../services/calendarService';
import { useAsyncResource } from './useAsyncResource';

export function useCalendarEvents(month, year) {
  const params = month && year ? { month, year } : undefined;
  return useAsyncResource(() => getCalendarEvents(params), [month || null, year || null]);
}

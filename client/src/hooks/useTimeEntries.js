import { getTimeEntries } from '../services/timeEntryService';
import { useAsyncResource } from './useAsyncResource';

export function useTimeEntries(params = {}) {
  const key = JSON.stringify(params);
  return useAsyncResource(() => getTimeEntries(params), [key]);
}

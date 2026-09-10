import { getRecentActivity } from '../services/activityService';
import { useAsyncResource } from './useAsyncResource';

export function useActivity(limit = 8) {
  return useAsyncResource(() => getRecentActivity(limit), [limit]);
}

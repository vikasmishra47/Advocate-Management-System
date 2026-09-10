import { getDashboardStats } from '../services/dashboardService';
import { useAsyncResource } from './useAsyncResource';

export function useDashboardStats() {
  return useAsyncResource(() => getDashboardStats(), []);
}

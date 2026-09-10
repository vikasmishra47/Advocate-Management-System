import { getReports } from '../services/reportService';
import { useAsyncResource } from './useAsyncResource';

export function useReports() {
  return useAsyncResource(() => getReports(), []);
}

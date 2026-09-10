import { getCauseList } from '../services/causeListService';
import { useAsyncResource } from './useAsyncResource';

export function useCauseList(date) {
  return useAsyncResource(() => getCauseList(date), [date]);
}

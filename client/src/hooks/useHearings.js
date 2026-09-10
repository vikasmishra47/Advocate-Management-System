import { getHearings } from '../services/hearingService';
import { useAsyncResource } from './useAsyncResource';

export function useHearings() {
  return useAsyncResource(() => getHearings(), []);
}

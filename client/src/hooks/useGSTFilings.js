import { getGSTFilings } from '../services/gstService';
import { useAsyncResource } from './useAsyncResource';

export function useGSTFilings() {
  return useAsyncResource(() => getGSTFilings(), []);
}

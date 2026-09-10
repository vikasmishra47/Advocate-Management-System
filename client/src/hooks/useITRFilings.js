import { getITRFilings } from '../services/itrService';
import { useAsyncResource } from './useAsyncResource';

export function useITRFilings() {
  return useAsyncResource(() => getITRFilings(), []);
}

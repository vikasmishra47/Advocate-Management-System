import { getDelegations } from '../services/delegationService';
import { useAsyncResource } from './useAsyncResource';

export function useDelegations() {
  return useAsyncResource(() => getDelegations(), []);
}

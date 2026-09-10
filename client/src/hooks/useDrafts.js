import { getDrafts } from '../services/draftService';
import { useAsyncResource } from './useAsyncResource';

export function useDrafts() {
  return useAsyncResource(() => getDrafts(), []);
}

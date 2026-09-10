import { getLimitations } from '../services/limitationService';
import { useAsyncResource } from './useAsyncResource';

export function useLimitations() {
  return useAsyncResource(() => getLimitations(), []);
}

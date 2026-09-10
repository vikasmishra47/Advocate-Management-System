import { getClients } from '../services/clientService';
import { useAsyncResource } from './useAsyncResource';

export function useClients(query = '') {
  return useAsyncResource(() => getClients(query ? { q: query } : undefined), [query]);
}

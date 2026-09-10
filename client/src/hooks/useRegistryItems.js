import { getRegistryItems } from '../services/registryService';
import { useAsyncResource } from './useAsyncResource';

export function useRegistryItems() {
  return useAsyncResource(() => getRegistryItems(), []);
}

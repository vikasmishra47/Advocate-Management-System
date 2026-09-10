import { getDocuments } from '../services/documentService';
import { useAsyncResource } from './useAsyncResource';

export function useDocuments(clientId) {
  return useAsyncResource(
    () => getDocuments(clientId ? { client: clientId } : undefined),
    [clientId || '']
  );
}

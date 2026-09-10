import { useMemo } from 'react';
import { getCases } from '../services/caseService';
import { useAsyncResource } from './useAsyncResource';

export function useCases(filters = {}) {
  const params = useMemo(() => {
    const q = {};
    if (filters.court && filters.court !== 'all') q.court = filters.court;
    if (filters.client && filters.client !== 'all') q.client = filters.client;
    if (filters.status && filters.status !== 'all') q.status = filters.status;
    return q;
  }, [filters.court, filters.client, filters.status]);

  const key = JSON.stringify(params);
  return useAsyncResource(() => getCases(params), [key]);
}

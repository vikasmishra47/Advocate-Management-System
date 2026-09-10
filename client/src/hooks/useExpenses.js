import { getExpenses } from '../services/expenseService';
import { useAsyncResource } from './useAsyncResource';

export function useExpenses(params = {}) {
  const key = JSON.stringify(params);
  return useAsyncResource(() => getExpenses(params), [key]);
}

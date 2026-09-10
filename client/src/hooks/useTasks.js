import { getTaskTemplates, getTasks } from '../services/taskService';
import { useAsyncResource } from './useAsyncResource';

export function useTaskTemplates() {
  return useAsyncResource(() => getTaskTemplates(), []);
}

export function useTasks(params = {}) {
  const key = JSON.stringify(params);
  return useAsyncResource(() => getTasks(params), [key]);
}

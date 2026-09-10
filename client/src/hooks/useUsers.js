import { getUsers } from '../services/userService';
import { useAsyncResource } from './useAsyncResource';

export function useUsers() {
  return useAsyncResource(() => getUsers(), []);
}

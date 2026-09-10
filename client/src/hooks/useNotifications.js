import { getNotifications } from '../services/notificationService';
import { useAsyncResource } from './useAsyncResource';

export function useNotifications() {
  return useAsyncResource(() => getNotifications(), []);
}

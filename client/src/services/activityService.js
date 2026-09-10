import api from './api';

export function getRecentActivity(limit = 8) {
  return api.get('/activity', { params: { limit } }).then((r) => r.data.data);
}

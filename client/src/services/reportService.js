import api from './api';

export function getReports() {
  return api.get('/reports').then((r) => r.data.data);
}

import api from './api';

export function conflictCheck(data) {
  return api.post('/conflict-check', data).then((r) => r.data.data);
}

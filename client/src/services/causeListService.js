import api from './api';

export function getCauseList(date) {
  return api.get('/cause-list', { params: { date } }).then((r) => r.data.data);
}

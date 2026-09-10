import api from './api';

export function getCalendarEvents(params) {
  return api.get('/calendar/events', { params }).then((r) => r.data.data);
}

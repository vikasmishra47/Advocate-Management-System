import api from './api';

export function getTimeEntries(params) {
  return api.get('/time-entries', { params }).then((r) => r.data.data);
}

export function getRunningTimer() {
  return api.get('/time-entries/running').then((r) => r.data.data);
}

export function createTimeEntry(data) {
  return api.post('/time-entries', data).then((r) => r.data.data);
}

export function updateTimeEntry(id, data) {
  return api.put(`/time-entries/${id}`, data).then((r) => r.data.data);
}

export function stopTimeEntry(id, data) {
  return api.post(`/time-entries/${id}/stop`, data || {}).then((r) => r.data.data);
}

export function deleteTimeEntry(id) {
  return api.delete(`/time-entries/${id}`).then((r) => r.data.data);
}

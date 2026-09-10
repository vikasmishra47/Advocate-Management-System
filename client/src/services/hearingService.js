import api from './api';

export function getHearings(params) {
  return api.get('/hearings', { params }).then((r) => r.data.data);
}

export function createHearing(data) {
  return api.post('/hearings', data).then((r) => r.data.data);
}

export function updateHearing(id, data) {
  return api.put(`/hearings/${id}`, data).then((r) => r.data.data);
}

export function deleteHearing(id) {
  return api.delete(`/hearings/${id}`).then((r) => r.data.data);
}

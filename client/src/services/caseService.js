import api from './api';

export function getCases(params) {
  return api.get('/cases', { params }).then((r) => r.data.data);
}

export function getCase(id) {
  return api.get(`/cases/${id}`).then((r) => r.data.data);
}

export function createCase(data) {
  return api.post('/cases', data).then((r) => r.data.data);
}

export function updateCase(id, data) {
  return api.put(`/cases/${id}`, data).then((r) => r.data.data);
}

export function deleteCase(id) {
  return api.delete(`/cases/${id}`).then((r) => r.data.data);
}

export function updateCaseStatus(id, status) {
  return api.patch(`/cases/${id}/status`, { status }).then((r) => r.data.data);
}

export function refreshFromEcourts(id, data) {
  return api.post(`/cases/${id}/sync`, data || {}).then((r) => r.data.data);
}

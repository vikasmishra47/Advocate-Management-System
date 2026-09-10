import api from './api';

export function getITRFilings() {
  return api.get('/itr').then((r) => r.data.data);
}

export function getITRFiling(id) {
  return api.get(`/itr/${id}`).then((r) => r.data.data);
}

export function createITRFiling(data) {
  return api.post('/itr', data).then((r) => r.data.data);
}

export function updateITRFiling(id, data) {
  return api.put(`/itr/${id}`, data).then((r) => r.data.data);
}

export function deleteITRFiling(id) {
  return api.delete(`/itr/${id}`).then((r) => r.data.data);
}

export function calculateTax(data) {
  return api.post('/itr/calculate-tax', data).then((r) => r.data.data);
}

export function advanceITRStage(id, stage) {
  return api.patch(`/itr/${id}/stage`, stage ? { stage } : {}).then((r) => r.data.data);
}

export function toggleITRChecklistItem(id, payload) {
  return api.patch(`/itr/${id}/checklist`, payload).then((r) => r.data.data);
}

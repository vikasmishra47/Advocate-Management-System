import api from './api';

export function getRegistryItems() {
  return api.get('/registry').then((r) => r.data.data);
}

export function getRegistryItem(id) {
  return api.get(`/registry/${id}`).then((r) => r.data.data);
}

export function createRegistryItem(data) {
  return api.post('/registry', data).then((r) => r.data.data);
}

export function updateRegistryItem(id, data) {
  return api.put(`/registry/${id}`, data).then((r) => r.data.data);
}

export function deleteRegistryItem(id) {
  return api.delete(`/registry/${id}`).then((r) => r.data.data);
}

export function calculateStampDuty(data) {
  return api.post('/registry/calculate-stamp-duty', data).then((r) => r.data.data);
}

export function advanceRegistryStage(id, stage) {
  return api.patch(`/registry/${id}/stage`, stage ? { stage } : {}).then((r) => r.data.data);
}

export function toggleChecklistItem(id, payload) {
  return api.patch(`/registry/${id}/checklist`, payload).then((r) => r.data.data);
}

import api from './api';

export function getGSTFilings() {
  return api.get('/gst').then((r) => r.data.data);
}

export function getGSTFiling(id) {
  return api.get(`/gst/${id}`).then((r) => r.data.data);
}

export function createGSTFiling(data) {
  return api.post('/gst', data).then((r) => r.data.data);
}

export function updateGSTFiling(id, data) {
  return api.put(`/gst/${id}`, data).then((r) => r.data.data);
}

export function deleteGSTFiling(id) {
  return api.delete(`/gst/${id}`).then((r) => r.data.data);
}

export function calculateLiability(data) {
  return api.post('/gst/calculate-liability', data).then((r) => r.data.data);
}

export function advanceGSTStage(id, stage) {
  return api.patch(`/gst/${id}/stage`, stage ? { stage } : {}).then((r) => r.data.data);
}

export function toggleGSTChecklistItem(id, payload) {
  return api.patch(`/gst/${id}/checklist`, payload).then((r) => r.data.data);
}

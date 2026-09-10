import api from './api';

export function getDrafts(params) {
  return api.get('/drafts', { params }).then((r) => r.data.data);
}

export function getDraft(id) {
  return api.get(`/drafts/${id}`).then((r) => r.data.data);
}

export function createDraft(data) {
  return api.post('/drafts', data).then((r) => r.data.data);
}

export function updateDraft(id, data) {
  return api.put(`/drafts/${id}`, data).then((r) => r.data.data);
}

export function deleteDraft(id) {
  return api.delete(`/drafts/${id}`).then((r) => r.data.data);
}

export function generateAIDraft(data, id) {
  const path = id ? `/drafts/${id}/generate-ai` : '/drafts/generate-ai';
  return api.post(path, data).then((r) => r.data.data);
}

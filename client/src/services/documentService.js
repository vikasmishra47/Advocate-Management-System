import api from './api';

export function getDocuments(params) {
  return api.get('/documents', { params }).then((r) => r.data.data);
}

export function getDocumentsGrouped() {
  return api.get('/documents', { params: { grouped: true } }).then((r) => r.data.data);
}

export function uploadDocument(clientId, file) {
  const form = new FormData();
  form.append('client', clientId);
  form.append('file', file);
  return api.post('/documents', form, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data.data);
}

export function updateDocument(id, data) {
  return api.put(`/documents/${id}`, data).then((r) => r.data.data);
}

export function deleteDocument(id) {
  return api.delete(`/documents/${id}`).then((r) => r.data.data);
}

export function fileUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path;
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
  const origin = base.replace(/\/api\/v1\/?$/, '');
  return `${origin}${path}`;
}

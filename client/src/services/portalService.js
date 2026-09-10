import api from './api';

export function refreshEcourts(id, data) {
  return api.post(`/cases/${id}/sync`, data || {}).then((r) => r.data.data);
}

export function createPortalAccess(clientId, data) {
  return api.post(`/clients/${clientId}/portal-access`, data).then((r) => r.data.data);
}

export function getPortalDashboard() {
  return api.get('/portal/dashboard').then((r) => r.data.data);
}

export function getPortalCases() {
  return api.get('/portal/cases').then((r) => r.data.data);
}

export function getPortalCase(id) {
  return api.get(`/portal/cases/${id}`).then((r) => r.data.data);
}

export function getPortalDocuments() {
  return api.get('/portal/documents').then((r) => r.data.data);
}

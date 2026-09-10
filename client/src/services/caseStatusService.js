import api from './api';

export function getStatusProvider(id) {
  return api.get(`/cases/${id}/status-provider`).then((r) => r.data.data);
}

export function syncCaseStatus(id, data) {
  return api.post(`/cases/${id}/sync`, data || {}).then((r) => r.data.data);
}

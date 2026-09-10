import api from './api';

export function getRateTables() {
  return api.get('/rate-tables').then((r) => r.data.data);
}

export function getRateTable(key) {
  return api.get(`/rate-tables/${key}`).then((r) => r.data.data);
}

export function updateRateTable(key, data) {
  return api.put(`/rate-tables/${key}`, data).then((r) => r.data.data);
}

import api from './api';

export function getClients(params) {
  return api.get('/clients', { params }).then((r) => r.data.data);
}

export function getClient(id) {
  return api.get(`/clients/${id}`).then((r) => r.data.data);
}

export function createClient(data) {
  return api.post('/clients', data).then((r) => r.data.data);
}

export function updateClient(id, data) {
  return api.put(`/clients/${id}`, data).then((r) => r.data.data);
}

export function deleteClient(id) {
  return api.delete(`/clients/${id}`).then((r) => r.data.data);
}

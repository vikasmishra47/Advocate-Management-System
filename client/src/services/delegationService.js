import api from './api';

export function getDelegations(params) {
  return api.get('/delegations', { params }).then((r) => r.data.data);
}

export function createDelegation(data) {
  return api.post('/delegations', data).then((r) => r.data.data);
}

export function updateDelegation(id, data) {
  return api.patch(`/delegations/${id}`, data).then((r) => r.data.data);
}

export function deleteDelegation(id) {
  return api.delete(`/delegations/${id}`).then((r) => r.data.data);
}

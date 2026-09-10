import api from './api';

export function getUsers() {
  return api.get('/users').then((r) => r.data.data);
}

const accountOpts = { skipUnauthorized: true, skipOfflineQueue: true };

export function getMe() {
  return api.get('/users/me').then((r) => r.data.data);
}

export function updateMe(payload) {
  return api.put('/users/me', payload, accountOpts).then((r) => r.data.data);
}

export function changePassword(payload) {
  return api.post('/users/me/change-password', payload, accountOpts).then((r) => r.data.data);
}

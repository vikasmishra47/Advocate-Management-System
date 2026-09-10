import api from './api';

export function createEsignRequest(data) {
  return api.post('/esign', data).then((r) => r.data.data);
}

export function getEsignRequests(params) {
  return api.get('/esign', { params }).then((r) => r.data.data);
}

export function getPublicEsign(token) {
  return api.get(`/esign/public/${token}`, { skipUnauthorized: true }).then((r) => r.data.data);
}

export function signPublicEsign(token, data) {
  return api.post(`/esign/public/${token}/sign`, data, { skipUnauthorized: true }).then((r) => r.data.data);
}

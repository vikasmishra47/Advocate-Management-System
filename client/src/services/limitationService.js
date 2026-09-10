import api from './api';

export function getLimitations() {
  return api.get('/limitations').then((r) => r.data.data);
}

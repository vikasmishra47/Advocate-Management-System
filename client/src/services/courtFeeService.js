import api from './api';

export function calculateCourtFee(data) {
  return api.post('/court-fee/calculate', data).then((r) => r.data.data);
}

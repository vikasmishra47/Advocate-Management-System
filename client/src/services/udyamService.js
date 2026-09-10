import api from './api';

const skip = { skipLoading: true };

export function verifyUdyam(udyamNumber) {
  return api.get(`/external-data/udyam/${encodeURIComponent(udyamNumber)}`, skip).then((r) => r.data.data);
}

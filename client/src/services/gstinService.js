import api from './api';

const skip = { skipLoading: true };

export function verifyGSTIN(gstin) {
  return api.get(`/external-data/gstin/${encodeURIComponent(gstin)}`, skip).then((r) => r.data.data);
}

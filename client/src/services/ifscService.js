import api from './api';

const skip = { skipLoading: true };

export function lookupIFSC(code) {
  return api.get(`/external-data/ifsc/${encodeURIComponent(code)}`, skip).then((r) => r.data.data);
}

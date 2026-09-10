import api from './api';

const skip = { skipLoading: true };

export function lookupCompany(cin) {
  return api.get(`/external-data/mca/${encodeURIComponent(cin)}`, skip).then((r) => r.data.data);
}

import api from './api';

const skip = { skipLoading: true };

function notConfigured(error) {
  return error.status === 503 || error.data?.code === 'NOT_CONFIGURED';
}

function wrapConfigured(promise) {
  return promise.catch((error) => {
    if (notConfigured(error)) {
      const err = new Error(error.message || 'Research data subscription is not configured');
      err.notConfigured = true;
      err.status = 503;
      err.data = error.data;
      throw err;
    }
    throw error;
  });
}

export function getResearchStatus() {
  return api.get('/research/status', skip).then((r) => r.data.data);
}

export function getSearchHistory() {
  return api.get('/research/history', skip).then((r) => r.data.data);
}

export function getSavedResearch(params) {
  return api.get('/research/saved', { params, skipLoading: true }).then((r) => r.data.data);
}

export function getSavedResearchById(id) {
  return api.get(`/research/saved/${id}`, skip).then((r) => r.data.data);
}

export function createSavedResearch(data) {
  return api.post('/research/saved', data).then((r) => r.data.data);
}

export function updateSavedResearch(id, data) {
  return api.put(`/research/saved/${id}`, data).then((r) => r.data.data);
}

export function deleteSavedResearch(id) {
  return api.delete(`/research/saved/${id}`).then((r) => r.data.data);
}

export function addSavedResearchItem(id, item) {
  return api.post(`/research/saved/${id}/items`, item).then((r) => r.data.data);
}

export function removeSavedResearchItem(id, itemId) {
  return api.delete(`/research/saved/${id}/items/${itemId}`).then((r) => r.data.data);
}

export function reorderSavedResearchItems(id, itemIds) {
  return api.put(`/research/saved/${id}/reorder`, { itemIds }).then((r) => r.data.data);
}

export function getAnnotations(documentUrl) {
  return api.get('/research/annotations', { params: { documentUrl }, skipLoading: true }).then((r) => r.data.data);
}

export function saveAnnotations(documentUrl, highlights) {
  return api.put('/research/annotations', { documentUrl, highlights }, skip).then((r) => r.data.data);
}

export function getStatutes(params) {
  return api.get('/research/statutes', { params, skipLoading: true }).then((r) => r.data.data);
}

export function getStatute(id) {
  return api.get(`/research/statutes/${id}`).then((r) => r.data.data);
}

export function getResearchMetadata(caseId) {
  return wrapConfigured(api.get('/research/metadata', { params: { caseId }, skipLoading: true }).then((r) => r.data.data));
}

export function getCitedBy(caseId) {
  return wrapConfigured(api.get('/research/cited-by', { params: { caseId }, skipLoading: true }).then((r) => r.data.data));
}

export function getCites(caseId) {
  return wrapConfigured(api.get('/research/cites', { params: { caseId }, skipLoading: true }).then((r) => r.data.data));
}

export function itemFromResult(row, notes = '') {
  return {
    title: row.title || 'Judgment',
    citation: row.citation || '',
    court: row.court || '',
    date: row.date || '',
    sourceUrl: row.fallbackUrl || row.pdfUrl || row.sourceUrl || '',
    directPdfUrl: row.directPdfUrl || '',
    inAppViewable: Boolean(row.inAppViewable),
    notes,
  };
}

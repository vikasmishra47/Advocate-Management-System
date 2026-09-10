import api from './api';

const skip = { skipLoading: true };

export function searchJudgments(params) {
  const query = { ...params };
  if (Array.isArray(query.courts)) query.courts = query.courts.join(',');
  if (Array.isArray(query.actsCited)) query.actsCited = query.actsCited.join(',');
  Object.keys(query).forEach((key) => {
    if (query[key] == null || query[key] === '') delete query[key];
  });
  return api.get('/external-data/judgments', { params: query, skipLoading: true }).then((r) => r.data.data);
}

export function getExternalDataStatus() {
  return api.get('/external-data/status', skip).then((r) => r.data.data);
}

export function getJudgmentDocumentUrl(directUrl, court, { filename, download } = {}) {
  const params = new URLSearchParams({ url: directUrl, court });
  if (filename) params.set('filename', filename);
  if (download) params.set('download', '1');
  return `/api/v1/judgments/document?${params.toString()}`;
}

async function readErrorPayload(error) {
  const data = error.data;
  if (typeof Blob !== 'undefined' && data instanceof Blob) {
    const text = await data.text();
    try {
      return JSON.parse(text);
    } catch {
      return { message: error.message, reason: 'fetch_failed' };
    }
  }
  if (data && typeof data === 'object') return data;
  return { message: error.message, reason: 'fetch_failed' };
}

export async function fetchJudgmentDocument(directUrl, court, { filename, download } = {}) {
  try {
    const res = await api.get('/judgments/document', {
      params: { url: directUrl, court, filename, download: download ? '1' : undefined },
      responseType: 'blob',
      skipLoading: true,
      timeout: 60000,
    });
    const blob = res.data;
    if (blob?.type && blob.type.includes('application/json')) {
      const payload = JSON.parse(await blob.text());
      const err = new Error(payload.message || 'Could not load judgment PDF');
      err.data = payload;
      err.reason = payload.reason;
      err.fallbackUrl = payload.fallbackUrl;
      throw err;
    }
    return blob;
  } catch (error) {
    const payload = await readErrorPayload(error);
    const err = new Error(payload.message || error.message || 'Could not load judgment PDF');
    err.reason = payload.reason || 'fetch_failed';
    err.fallbackUrl = payload.fallbackUrl || directUrl;
    err.data = payload;
    throw err;
  }
}

export function downloadBlob(blob, filename) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename || 'judgment.pdf';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
}

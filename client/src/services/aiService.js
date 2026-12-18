import api from './api';

export function getAIStatus() {
  return api.get('/ai/status').then((r) => r.data.data);
}

export function summarizeDocument(payload) {
  return api.post('/ai/summarize', payload).then((r) => r.data);
}

export function generateHearingPrep(payload) {
  return api.post('/ai/hearing-prep', payload).then((r) => r.data);
}

export function draftClientUpdate(payload) {
  return api.post('/ai/client-update', payload).then((r) => r.data);
}

export function askCaseQuestion(payload) {
  return api.post('/ai/ask', payload).then((r) => r.data);
}

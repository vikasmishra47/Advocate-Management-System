import api from './api';

export function getTasks(params) {
  return api.get('/tasks', { params }).then((r) => r.data.data);
}

export function createTask(data) {
  return api.post('/tasks', data).then((r) => r.data.data);
}

export function toggleTask(id, completed) {
  return api.patch(`/tasks/${id}/toggle`, completed != null ? { completed } : {}).then((r) => r.data.data);
}

export function deleteTask(id) {
  return api.delete(`/tasks/${id}`).then((r) => r.data.data);
}

export function getTaskTemplates(params) {
  return api.get('/task-templates', { params }).then((r) => r.data.data);
}

import api from './api';

export function getNotifications(params) {
  return api.get('/notifications', { params }).then((r) => ({ items: r.data.data, unreadCount: r.data.meta?.unreadCount || 0 }));
}

export function markNotificationRead(id) {
  return api.patch(`/notifications/${id}/read`).then((r) => r.data.data);
}

export function markAllNotificationsRead() {
  return api.post('/notifications/read-all').then((r) => r.data.data);
}

export function sendCaseMessage(caseId, data) {
  return api.post(`/notifications/cases/${caseId}/message`, data).then((r) => r.data.data);
}

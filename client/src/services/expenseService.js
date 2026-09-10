import api from './api';

export function getExpenses(params) {
  return api.get('/expenses', { params }).then((r) => r.data.data);
}

export function createExpense(data) {
  if (data instanceof FormData) {
    return api.post('/expenses', data).then((r) => r.data.data);
  }
  return api.post('/expenses', data).then((r) => r.data.data);
}

export function updateExpense(id, data) {
  return api.put(`/expenses/${id}`, data).then((r) => r.data.data);
}

export function deleteExpense(id) {
  return api.delete(`/expenses/${id}`).then((r) => r.data.data);
}

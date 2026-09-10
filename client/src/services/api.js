import axios from 'axios';
import { beginLoad, endLoad } from '../utils/loadingBus';
import { enqueueWrite } from '../utils/offlineQueue';

const TOKEN_KEY = 'ams_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

let unauthorizedHandler = () => {};

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (!config.skipLoading) beginLoad();
  return config;
});

api.interceptors.response.use(
  (res) => {
    if (!res.config?.skipLoading) endLoad();
    return res;
  },
  (error) => {
    if (!error.config?.skipLoading) endLoad();
    const status = error.response?.status;
    if (status === 401 && !error.config?.skipUnauthorized) {
      unauthorizedHandler();
    }
    const payload = error.response?.data;
    const config = error.config || {};
    const isNetwork =
      !error.response &&
      (error.code === 'ERR_NETWORK' ||
        error.code === 'ECONNABORTED' ||
        error.code === 'ECONNREFUSED' ||
        error.message === 'Network Error');
    const method = String(config.method || 'get').toLowerCase();
    const mutating = ['post', 'put', 'patch', 'delete'].includes(method);
    const url = String(config.url || '');
    const isAuth = url.includes('/auth/');
    const isFormData = typeof FormData !== 'undefined' && config.data instanceof FormData;
    if (isNetwork && mutating && !isAuth && !isFormData && !config.skipOfflineQueue) {
      enqueueWrite({ method, url, data: config.data });
      window.dispatchEvent(
        new CustomEvent('legalhelp:queued', { detail: { message: 'Saved offline — will sync when you are back online' } })
      );
      return {
        data: { data: { queued: true, offline: true }, success: true },
        status: 202,
        statusText: 'Accepted',
        headers: {},
        config,
      };
    }
    const message = isNetwork
      ? navigator.onLine
        ? 'Cannot reach the API. Start it with npm run dev:server (port 5000) and make sure MongoDB is running.'
        : "You're offline — this action could not be completed."
      : payload?.message || error.message || 'Request failed';
    const err = new Error(message);
    err.status = status;
    err.errors = payload?.errors;
    err.data = payload;
    throw err;
  }
);

export default api;

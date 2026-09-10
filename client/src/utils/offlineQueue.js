const KEY = 'legalhelp-offline-queue';

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(items) {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent('legalhelp:queue-change', { detail: { count: items.length } }));
}

export function queueCount() {
  return read().length;
}

export function enqueueWrite({ method, url, data }) {
  const items = read();
  items.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    method,
    url,
    data,
    queuedAt: Date.now(),
  });
  write(items);
  return items.length;
}

export async function flushQueue(api) {
  const items = read();
  if (!items.length) return { flushed: 0, remaining: 0 };
  const remain = [];
  let flushed = 0;
  for (const item of items) {
    try {
      await api.request({
        method: item.method,
        url: item.url,
        data: item.data,
        skipOfflineQueue: true,
        skipLoading: true,
      });
      flushed += 1;
    } catch {
      remain.push(item);
    }
  }
  write(remain);
  return { flushed, remaining: remain.length };
}

export function subscribeQueue(callback) {
  const handler = () => callback(queueCount());
  window.addEventListener('legalhelp:queue-change', handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener('legalhelp:queue-change', handler);
    window.removeEventListener('storage', handler);
  };
}

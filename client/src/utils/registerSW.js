export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  const ready = import.meta.env.PROD || import.meta.env.VITE_ENABLE_SW === 'true';
  if (!ready) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

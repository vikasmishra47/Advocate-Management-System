let count = 0;
const listeners = new Set();

function emit() {
  listeners.forEach((fn) => fn(count));
}

export function beginLoad() {
  count += 1;
  emit();
}

export function endLoad() {
  count = Math.max(0, count - 1);
  emit();
}

export function getLoadCount() {
  return count;
}

export function subscribeLoading(fn) {
  listeners.add(fn);
  fn(count);
  return () => listeners.delete(fn);
}

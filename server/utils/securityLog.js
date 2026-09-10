const SENSITIVE = /password|otp|token|hash|secret|smtp|credential/i;

function sanitizeMeta(meta = {}) {
  const out = {};
  for (const [key, value] of Object.entries(meta)) {
    if (SENSITIVE.test(key)) continue;
    out[key] = value;
  }
  return out;
}

function securityLog(event, meta = {}) {
  if (process.env.NODE_ENV === 'test') return;
  console.info(`[security] ${event}`, {
    ...sanitizeMeta(meta),
    at: new Date().toISOString(),
  });
}

module.exports = { securityLog };

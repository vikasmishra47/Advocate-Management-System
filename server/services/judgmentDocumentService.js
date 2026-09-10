/**
 * Fetch a court judgment PDF by direct URL — only for courts whose
 * `judgmentPdfAccess.verified` flag has been flipped after a manual check.
 *
 * This is not a search scraper. We never submit gated forms or solve
 * CAPTCHAs. We only GET a URL that already points at a public PDF, and only
 * when that court's config says that chain is confirmed.
 */

const crypto = require('crypto');
const fsp = require('fs/promises');
const os = require('os');
const path = require('path');
const { getJudgmentPdfAccess } = require('../utils/constants');
const { NotVerifiedError, FetchFailedError, ValidationError } = require('./externalData/errors');
const { timeoutSignal } = require('./externalData/http');

const PDF_MAGIC = Buffer.from('%PDF-');
const MAX_BYTES = 25 * 1024 * 1024;
const DEFAULT_TTL_MS = 60 * 60 * 1000;
const DEFAULT_MIN_INTERVAL_MS = 1500;
const FETCH_TIMEOUT_MS = 20000;

const lastFetchAt = new Map();
const hostTail = new Map();

function minIntervalMs() {
  const n = Number(process.env.JUDGMENT_PDF_MIN_INTERVAL_MS);
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_MIN_INTERVAL_MS;
}

function cacheTtlMs() {
  const n = Number(process.env.JUDGMENT_PDF_CACHE_TTL_MS);
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_TTL_MS;
}

function cacheDir() {
  return process.env.JUDGMENT_PDF_CACHE_DIR || path.join(os.tmpdir(), 'legalhelp-judgment-pdfs');
}

function cacheKey(url) {
  return crypto.createHash('sha256').update(String(url)).digest('hex');
}

function looksLikeDirectPdfUrl(value) {
  try {
    const parsed = new URL(String(value));
    return /\.pdf$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

function isBlockedHost(hostname) {
  const h = String(hostname || '')
    .toLowerCase()
    .replace(/\.+$/, '');
  if (!h) return true;
  if (h === 'localhost' || h === '::1' || h === '[::1]' || h === '0.0.0.0') return true;
  if (h.includes(':')) return true;
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) return true;
  return false;
}

function hostAllowed(hostname, allowedHosts) {
  const h = String(hostname || '').toLowerCase();
  return (allowedHosts || []).some((allowed) => {
    const a = String(allowed || '').toLowerCase().replace(/^\.+/, '');
    if (!a) return false;
    return h === a || h.endsWith(`.${a}`);
  });
}

function isAllowedJudgmentUrl(value, court, access = getJudgmentPdfAccess(court)) {
  let parsed;
  try {
    parsed = new URL(String(value));
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  if (parsed.username || parsed.password) return false;
  if (isBlockedHost(parsed.hostname)) return false;
  if (!hostAllowed(parsed.hostname, access.allowedHosts)) return false;

  if (access.directLinkPattern) {
    try {
      const re = new RegExp(access.directLinkPattern);
      if (!re.test(parsed.toString())) return false;
    } catch {
      return false;
    }
  } else if (!looksLikeDirectPdfUrl(parsed.toString())) {
    return false;
  }
  return true;
}

function canViewJudgmentInApp(url, court) {
  const access = getJudgmentPdfAccess(court);
  const inAppViewable = Boolean(access.verified && isAllowedJudgmentUrl(url, court, access));
  return {
    directPdfUrl: inAppViewable ? String(url) : null,
    inAppViewable,
    judgmentPdfVerified: Boolean(access.verified),
  };
}

function sanitizeFilename(name) {
  const stripped = String(name || 'judgment')
    .replace(/\.pdf$/i, '')
    .replace(/[^\p{L}\p{N}\s._-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return `${stripped || 'judgment'}.pdf`;
}

function contentDisposition(filename, download) {
  const safe = sanitizeFilename(filename);
  const ascii = safe.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '') || 'judgment.pdf';
  const encoded = encodeURIComponent(safe);
  const type = download ? 'attachment' : 'inline';
  return `${type}; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

function isPdfBuffer(buf) {
  return Buffer.isBuffer(buf) && buf.length >= 5 && buf.subarray(0, 5).equals(PDF_MAGIC);
}

function looksLikeHtml(contentType, buf) {
  const ct = String(contentType || '').toLowerCase();
  if (ct.includes('text/html') || ct.includes('application/xhtml')) return true;
  const start = buf
    .subarray(0, 256)
    .toString('utf8')
    .trimStart()
    .slice(0, 20)
    .toLowerCase();
  return start.startsWith('<!doctype html') || start.startsWith('<html');
}

function fallbackFor(court, url) {
  const access = getJudgmentPdfAccess(court);
  return access.portalUrl || url || null;
}

function assertFetchable(directUrl, court, access) {
  if (!directUrl) {
    throw new ValidationError('A direct judgment PDF URL is required');
  }
  if (!access.verified) {
    throw new NotVerifiedError(
      `In-app PDF viewing is not enabled for ${access.label || court}. Open the court’s official portal instead.`,
      { fallbackUrl: fallbackFor(court, directUrl), court }
    );
  }
  if (!isAllowedJudgmentUrl(directUrl, court, access)) {
    throw new FetchFailedError(
      'That URL is not a confirmed public judgment PDF for this court.',
      { fallbackUrl: fallbackFor(court, directUrl), court }
    );
  }
}

async function ensureCacheDir() {
  await fsp.mkdir(cacheDir(), { recursive: true });
}

async function readCache(url) {
  const key = cacheKey(url);
  const pdfPath = path.join(cacheDir(), `${key}.pdf`);
  const metaPath = path.join(cacheDir(), `${key}.json`);
  try {
    const [stat, metaRaw] = await Promise.all([fsp.stat(pdfPath), fsp.readFile(metaPath, 'utf8')]);
    const meta = JSON.parse(metaRaw);
    const age = Date.now() - Number(meta.cachedAt || stat.mtimeMs);
    if (age > cacheTtlMs()) return null;
    const buffer = await fsp.readFile(pdfPath);
    if (!isPdfBuffer(buffer)) return null;
    return { buffer, contentType: 'application/pdf', filename: meta.filename || 'judgment.pdf', cached: true };
  } catch {
    return null;
  }
}

async function writeCache(url, buffer, filename) {
  const key = cacheKey(url);
  await ensureCacheDir();
  await Promise.all([
    fsp.writeFile(path.join(cacheDir(), `${key}.pdf`), buffer),
    fsp.writeFile(
      path.join(cacheDir(), `${key}.json`),
      JSON.stringify({ cachedAt: Date.now(), filename, urlHash: key })
    ),
  ]);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForHost(hostname) {
  const prev = hostTail.get(hostname) || Promise.resolve();
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const tail = prev.then(() => gate, () => gate);
  hostTail.set(hostname, tail);

  await prev.catch(() => {});
  const wait = minIntervalMs() - (Date.now() - (lastFetchAt.get(hostname) || 0));
  if (wait > 0) await sleep(wait);
  lastFetchAt.set(hostname, Date.now());
  return release;
}

function validateRedirectUrl(nextUrl, court, access) {
  if (!isAllowedJudgmentUrl(nextUrl, court, access)) {
    throw new FetchFailedError('Redirect left the court’s confirmed PDF host.', {
      fallbackUrl: fallbackFor(court, nextUrl),
      court,
    });
  }
}

function failForStatus(status, court, directUrl) {
  if (status === 401 || status === 403) {
    return new FetchFailedError('Court server asked for authentication. This PDF is not a public file.', {
      fallbackUrl: fallbackFor(court, directUrl),
      court,
    });
  }
  if (status === 429) {
    return new FetchFailedError('Court server rate-limited the request. Try again in a moment.', {
      fallbackUrl: fallbackFor(court, directUrl),
      court,
    });
  }
  return new FetchFailedError(`Court server returned HTTP ${status} instead of a PDF.`, {
    fallbackUrl: fallbackFor(court, directUrl),
    court,
  });
}

async function fetchFollowingRedirects(directUrl, court, access, fetchImpl, hops = 0) {
  if (hops > 3) {
    throw new FetchFailedError('Too many redirects while fetching the judgment PDF.', {
      fallbackUrl: fallbackFor(court, directUrl),
      court,
    });
  }
  const response = await fetchImpl(directUrl, {
    method: 'GET',
    redirect: 'manual',
    headers: {
      Accept: 'application/pdf,application/octet-stream;q=0.9,*/*;q=0.1',
      'User-Agent': 'LegalHelp/1.0 (law-practice software; judgment PDF proxy)',
    },
    signal: timeoutSignal(FETCH_TIMEOUT_MS),
  });
  if ([301, 302, 303, 307, 308].includes(response.status)) {
    const location = response.headers.get('location');
    if (!location) {
      throw failForStatus(response.status, court, directUrl);
    }
    const next = new URL(location, directUrl).toString();
    validateRedirectUrl(next, court, access);
    return fetchFollowingRedirects(next, court, access, fetchImpl, hops + 1);
  }
  return response;
}

async function downloadPdf(directUrl, court, access, fetchImpl) {
  const parsed = new URL(directUrl);
  const release = await waitForHost(parsed.hostname);
  try {
    const response = await fetchFollowingRedirects(directUrl, court, access, fetchImpl);
    if (response.status !== 200) {
      throw failForStatus(response.status, court, directUrl);
    }
    const declared = Number(response.headers.get('content-length'));
    if (Number.isFinite(declared) && declared > MAX_BYTES) {
      throw new FetchFailedError('Judgment PDF is larger than the allowed size.', {
        fallbackUrl: fallbackFor(court, directUrl),
        court,
      });
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > MAX_BYTES) {
      throw new FetchFailedError('Judgment PDF is larger than the allowed size.', {
        fallbackUrl: fallbackFor(court, directUrl),
        court,
      });
    }
    const contentType = String(response.headers.get('content-type') || '');
    if (looksLikeHtml(contentType, buffer) || !isPdfBuffer(buffer)) {
      throw new FetchFailedError(
        'Court server did not return a PDF (often an HTML error or login page with HTTP 200).',
        { fallbackUrl: fallbackFor(court, directUrl), court }
      );
    }
    return buffer;
  } catch (err) {
    if (err instanceof FetchFailedError || err instanceof NotVerifiedError || err instanceof ValidationError) {
      throw err;
    }
    throw new FetchFailedError(`Could not fetch the judgment PDF: ${err.message}`, {
      fallbackUrl: fallbackFor(court, directUrl),
      court,
    });
  } finally {
    release();
  }
}

/**
 * @param {string} directUrl
 * @param {string} court
 * @param {{ filename?: string, fetchImpl?: typeof fetch, skipCache?: boolean, access?: object }} [opts]
 */
async function fetchJudgmentPdf(directUrl, court, opts = {}) {
  const access = opts.access || getJudgmentPdfAccess(court);
  const url = String(directUrl || '').trim();
  assertFetchable(url, court, access);

  const filename = sanitizeFilename(opts.filename || path.posix.basename(new URL(url).pathname) || 'judgment');
  if (!opts.skipCache) {
    const cached = await readCache(url);
    if (cached) {
      return { ...cached, filename: opts.filename ? filename : cached.filename };
    }
  }

  const fetchImpl = opts.fetchImpl || fetch;
  const buffer = await downloadPdf(url, court, access, fetchImpl);
  try {
    await writeCache(url, buffer, filename);
  } catch {
    /* cache is best-effort */
  }
  return { buffer, contentType: 'application/pdf', filename, cached: false };
}

async function clearJudgmentPdfCache() {
  const dir = cacheDir();
  await fsp.rm(dir, { recursive: true, force: true }).catch(() => {});
}

module.exports = {
  fetchJudgmentPdf,
  canViewJudgmentInApp,
  isAllowedJudgmentUrl,
  looksLikeDirectPdfUrl,
  isPdfBuffer,
  sanitizeFilename,
  contentDisposition,
  clearJudgmentPdfCache,
  cacheDir,
};

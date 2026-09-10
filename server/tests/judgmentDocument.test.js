process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-please-change';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.NODE_ENV = 'test';
process.env.JUDGMENT_PDF_MIN_INTERVAL_MS = '0';
process.env.JUDGMENT_PDF_CACHE_DIR = require('path').join(require('os').tmpdir(), `legalhelp-jpdf-${process.pid}`);

const {
  fetchJudgmentPdf,
  canViewJudgmentInApp,
  isAllowedJudgmentUrl,
  isPdfBuffer,
  sanitizeFilename,
  clearJudgmentPdfCache,
} = require('../services/judgmentDocumentService');
const { NotVerifiedError, FetchFailedError } = require('../services/externalData/errors');
const { JUDGMENT_SEARCH_SOURCES } = require('../utils/constants');

const PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n%%EOF\n');
const HTML = Buffer.from('<!DOCTYPE html><html><body>Please login</body></html>');
const SCI_PDF = 'https://main.sci.gov.in/supremecourt/2016/1/sample_Judgement.pdf';
const originalSci = { ...JUDGMENT_SEARCH_SOURCES['Supreme Court'].judgmentPdfAccess };

function enableSci() {
  JUDGMENT_SEARCH_SOURCES['Supreme Court'].judgmentPdfAccess.verified = true;
}

function fetchOk(data = PDF, contentType = 'application/pdf', status = 200) {
  const impl = jest.fn(async () => ({
    status,
    headers: {
      get: (name) => (String(name).toLowerCase() === 'content-type' ? contentType : null),
    },
    arrayBuffer: async () => data,
  }));
  return impl;
}

afterEach(async () => {
  Object.assign(JUDGMENT_SEARCH_SOURCES['Supreme Court'].judgmentPdfAccess, originalSci);
  JUDGMENT_SEARCH_SOURCES['Supreme Court'].judgmentPdfAccess.verified = false;
  await clearJudgmentPdfCache();
});

describe('judgment PDF helpers', () => {
  test('sanitizes filenames and detects PDF magic bytes', () => {
    expect(sanitizeFilename('Kesavananda Bharati / 1973')).toBe('Kesavananda Bharati 1973.pdf');
    expect(isPdfBuffer(PDF)).toBe(true);
    expect(isPdfBuffer(HTML)).toBe(false);
  });

  test('rejects non-https, private hosts, and portal pages even when verified', () => {
    enableSci();
    expect(isAllowedJudgmentUrl(SCI_PDF, 'Supreme Court')).toBe(true);
    expect(isAllowedJudgmentUrl('http://main.sci.gov.in/x.pdf', 'Supreme Court')).toBe(false);
    expect(isAllowedJudgmentUrl('https://127.0.0.1/x.pdf', 'Supreme Court')).toBe(false);
    expect(isAllowedJudgmentUrl('https://evil.example/x.pdf', 'Supreme Court')).toBe(false);
    expect(isAllowedJudgmentUrl('https://www.sci.gov.in/judgements-orders/', 'Supreme Court')).toBe(false);
  });

  test('in-app viewing stays off until the court is verified and the URL is a PDF on an allowed host', () => {
    expect(canViewJudgmentInApp(SCI_PDF, 'Supreme Court').inAppViewable).toBe(false);
    enableSci();
    expect(canViewJudgmentInApp(SCI_PDF, 'Supreme Court').inAppViewable).toBe(true);
    expect(canViewJudgmentInApp('https://www.sci.gov.in/judgements-orders/', 'Supreme Court').inAppViewable).toBe(
      false
    );
  });
});

describe('fetchJudgmentPdf', () => {
  test('throws NotVerifiedError and does not call the network', async () => {
    const fetchImpl = fetchOk();
    await expect(fetchJudgmentPdf(SCI_PDF, 'Delhi HC', { fetchImpl })).rejects.toBeInstanceOf(NotVerifiedError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  test('fetches, validates PDF bytes, and caches the file', async () => {
    enableSci();
    const fetchImpl = fetchOk();
    const first = await fetchJudgmentPdf(SCI_PDF, 'Supreme Court', { fetchImpl, filename: 'Sample' });
    expect(first.buffer.equals(PDF)).toBe(true);
    expect(first.filename).toBe('Sample.pdf');
    expect(first.cached).toBe(false);
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    const second = await fetchJudgmentPdf(SCI_PDF, 'Supreme Court', { fetchImpl, filename: 'Sample' });
    expect(second.cached).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  test('rejects HTML served as HTTP 200', async () => {
    enableSci();
    const fetchImpl = fetchOk(HTML, 'text/html');
    await expect(fetchJudgmentPdf(SCI_PDF, 'Supreme Court', { fetchImpl, skipCache: true })).rejects.toBeInstanceOf(
      FetchFailedError
    );
  });

  test('does not fetch a URL off the court allow-list', async () => {
    enableSci();
    const fetchImpl = fetchOk();
    await expect(
      fetchJudgmentPdf('https://example.com/secret.pdf', 'Supreme Court', { fetchImpl })
    ).rejects.toBeInstanceOf(FetchFailedError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

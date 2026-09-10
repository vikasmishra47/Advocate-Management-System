const asyncHandler = require('../utils/asyncHandler');
const {
  fetchJudgmentPdf,
  contentDisposition,
} = require('../services/judgmentDocumentService');
const { NotVerifiedError, FetchFailedError, ValidationError } = require('../services/externalData/errors');

function errorBody(err, fallbackUrl) {
  return {
    success: false,
    reason: err.reason || 'fetch_failed',
    fallbackUrl: err.fallbackUrl || fallbackUrl || null,
    message: err.message,
  };
}

const getDocument = asyncHandler(async (req, res) => {
  const url = req.query.url;
  const court = req.query.court;
  const filename = req.query.filename;
  const download = req.query.download === '1' || req.query.download === 'true';

  try {
    const result = await fetchJudgmentPdf(url, court, { filename });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', contentDisposition(result.filename, download));
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.status(200).send(result.buffer);
  } catch (err) {
    if (err instanceof NotVerifiedError) {
      return res.status(403).json(errorBody(err, url));
    }
    if (err instanceof FetchFailedError) {
      return res.status(502).json(errorBody(err, url));
    }
    if (err instanceof ValidationError) {
      return res.status(422).json({
        success: false,
        reason: 'fetch_failed',
        fallbackUrl: url || null,
        message: err.message,
      });
    }
    throw err;
  }
});

module.exports = { getDocument };

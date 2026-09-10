class ExternalDataError extends Error {
  constructor(message, { code, statusCode, details } = {}) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

class NotConfiguredError extends ExternalDataError {
  constructor(message, details) {
    super(message || 'External data provider is not configured', {
      code: 'NOT_CONFIGURED',
      statusCode: 503,
      details,
    });
  }
}

class NotFoundError extends ExternalDataError {
  constructor(message, details) {
    super(message || 'No record found at the provider', {
      code: 'NOT_FOUND',
      statusCode: 404,
      details,
    });
  }
}

class ValidationError extends ExternalDataError {
  constructor(message, details) {
    super(message || 'Invalid identifier', {
      code: 'VALIDATION_ERROR',
      statusCode: 422,
      details,
    });
  }
}

class ProviderError extends ExternalDataError {
  constructor(message, details) {
    super(message || 'External data provider request failed', {
      code: 'PROVIDER_ERROR',
      statusCode: 502,
      details,
    });
  }
}

class NotVerifiedError extends ExternalDataError {
  constructor(message, details) {
    super(message || 'In-app PDF fetch is not enabled for this court', {
      code: 'NOT_VERIFIED',
      statusCode: 403,
      details,
    });
    this.reason = 'not_verified';
    this.fallbackUrl = details?.fallbackUrl || null;
  }
}

class FetchFailedError extends ExternalDataError {
  constructor(message, details) {
    super(message || 'Could not fetch the judgment PDF', {
      code: 'FETCH_FAILED',
      statusCode: 502,
      details,
    });
    this.reason = 'fetch_failed';
    this.fallbackUrl = details?.fallbackUrl || null;
  }
}

module.exports = {
  ExternalDataError,
  NotConfiguredError,
  NotFoundError,
  ValidationError,
  ProviderError,
  NotVerifiedError,
  FetchFailedError,
};

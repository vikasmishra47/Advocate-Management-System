class CaseStatusError extends Error {
  constructor(message, { code, statusCode } = {}) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
  }
}

class NotConfiguredError extends CaseStatusError {
  constructor(message) {
    super(message || 'Case status provider is not configured', {
      code: 'NOT_CONFIGURED',
      statusCode: 503,
    });
  }
}

class NotFoundError extends CaseStatusError {
  constructor(message) {
    super(message || 'No case found for this CNR at the provider', {
      code: 'NOT_FOUND',
      statusCode: 404,
    });
  }
}

class ProviderError extends CaseStatusError {
  constructor(message) {
    super(message || 'Case status provider request failed', {
      code: 'PROVIDER_ERROR',
      statusCode: 502,
    });
  }
}

module.exports = {
  CaseStatusError,
  NotConfiguredError,
  NotFoundError,
  ProviderError,
};

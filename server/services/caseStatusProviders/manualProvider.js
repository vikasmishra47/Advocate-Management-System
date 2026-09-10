const { NotConfiguredError } = require('./errors');

function isConfigured() {
  return true;
}

async function fetchCaseStatus(_cnrNumber) {
  throw new NotConfiguredError(
    'The manual provider does not fetch remotely. Record what you found on the official court portal using Sync status.'
  );
}

module.exports = {
  name: 'manual',
  label: 'Manual',
  automated: false,
  isConfigured,
  fetchCaseStatus,
};

const manual = require('./manualProvider');
const napix = require('./napixProvider');
const vendor = require('./vendorProvider');
const errors = require('./errors');

const PROVIDERS = {
  manual,
  napix,
  vendor,
};

function getActiveProviderName() {
  const name = String(process.env.CASE_STATUS_PROVIDER || 'manual').toLowerCase().trim();
  return PROVIDERS[name] ? name : 'manual';
}

function getProvider(name = getActiveProviderName()) {
  return PROVIDERS[name] || PROVIDERS.manual;
}

module.exports = {
  PROVIDERS,
  getActiveProviderName,
  getProvider,
  ...errors,
};

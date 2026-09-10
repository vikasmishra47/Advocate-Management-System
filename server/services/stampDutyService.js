const { formatCurrency } = require('../utils/formatCurrency');

const RATES = {
  Delhi: { dutyRate: 0.06, regFeeRate: 0.01 },
  Maharashtra: { dutyRate: 0.06, regFeeRate: 0.01 },
  'Uttar Pradesh': { dutyRate: 0.06, regFeeRate: 0.01 },
  Karnataka: { dutyRate: 0.06, regFeeRate: 0.01 },
};

function calculate(value, state, propertyType = 'Residential', tableMeta) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) {
    const err = new Error('Property value must be a positive number');
    err.statusCode = 422;
    throw err;
  }

  const ratesMap = tableMeta?.rates || RATES;
  const rates = ratesMap[state];
  if (!rates) {
    const err = new Error(`No stamp duty table for state: ${state}`);
    err.statusCode = 422;
    throw err;
  }

  const duty = Math.round(amount * rates.dutyRate);
  const registrationFee = Math.round(amount * rates.regFeeRate);
  const lastUpdated = tableMeta?.lastUpdated || null;
  const sourceNote = tableMeta?.sourceNote || '';
  const usingDefaults = tableMeta ? Boolean(tableMeta.usingDefaults) : true;

  return {
    state,
    propertyType,
    value: amount,
    dutyRate: rates.dutyRate,
    regFeeRate: rates.regFeeRate,
    duty,
    registrationFee,
    dutyFormatted: formatCurrency(duty),
    registrationFeeFormatted: formatCurrency(registrationFee),
    lastUpdated,
    sourceNote,
    usingDefaults,
    note: `${propertyType} property in ${state}. Rates are indicative (${Math.round(rates.dutyRate * 100)}% stamp duty, ${Math.round(rates.regFeeRate * 100)}% registration) and should be confirmed with the sub-registrar.`,
  };
}

module.exports = { calculate, RATES };

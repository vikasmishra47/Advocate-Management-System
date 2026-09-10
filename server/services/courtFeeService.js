const { formatCurrency } = require('../utils/formatCurrency');
const { STATES, SUIT_TYPES } = require('../utils/constants');

/**
 * Placeholder schedules — verify against the current state Court Fees Act
 * before relying on the figure in a filing.
 *
 * `mode: 'ad_valorem'` uses rate × claim value (with optional min/max).
 * `mode: 'flat'` uses a fixed fee.
 */
const SCHEDULE = {
  Delhi: {
    'Civil suit': { mode: 'ad_valorem', rate: 0.01, min: 200, max: 75000 },
    'Criminal complaint': { mode: 'flat', fee: 50 },
    'Company petition': { mode: 'flat', fee: 5000 },
    'Writ petition': { mode: 'flat', fee: 500 },
    'Consumer complaint': { mode: 'ad_valorem', rate: 0.005, min: 200, max: 5000 },
    Appeal: { mode: 'ad_valorem', rate: 0.0075, min: 250, max: 50000 },
  },
  Maharashtra: {
    'Civil suit': { mode: 'ad_valorem', rate: 0.01, min: 200, max: 75000 },
    'Criminal complaint': { mode: 'flat', fee: 50 },
    'Company petition': { mode: 'flat', fee: 5000 },
    'Writ petition': { mode: 'flat', fee: 500 },
    'Consumer complaint': { mode: 'ad_valorem', rate: 0.005, min: 200, max: 5000 },
    Appeal: { mode: 'ad_valorem', rate: 0.0075, min: 250, max: 50000 },
  },
  'Uttar Pradesh': {
    'Civil suit': { mode: 'ad_valorem', rate: 0.0125, min: 200, max: 75000 },
    'Criminal complaint': { mode: 'flat', fee: 50 },
    'Company petition': { mode: 'flat', fee: 5000 },
    'Writ petition': { mode: 'flat', fee: 500 },
    'Consumer complaint': { mode: 'ad_valorem', rate: 0.005, min: 200, max: 5000 },
    Appeal: { mode: 'ad_valorem', rate: 0.01, min: 250, max: 50000 },
  },
  Karnataka: {
    'Civil suit': { mode: 'ad_valorem', rate: 0.01, min: 200, max: 75000 },
    'Criminal complaint': { mode: 'flat', fee: 50 },
    'Company petition': { mode: 'flat', fee: 5000 },
    'Writ petition': { mode: 'flat', fee: 500 },
    'Consumer complaint': { mode: 'ad_valorem', rate: 0.005, min: 200, max: 5000 },
    Appeal: { mode: 'ad_valorem', rate: 0.0075, min: 250, max: 50000 },
  },
};

const DISCLAIMER =
  'Indicative only — verify against the current state Court Fees Act before relying on this figure in a filing.';

function calculate(claimValue, state, suitType = 'Civil suit', tableMeta) {
  const amount = Number(claimValue);
  if (!Number.isFinite(amount) || amount < 0) {
    const err = new Error('Claim value must be a non-negative number');
    err.statusCode = 422;
    throw err;
  }

  const schedule = tableMeta?.rates || SCHEDULE;
  const table = schedule[state];
  if (!table) {
    const err = new Error(`No court-fee table for state: ${state}`);
    err.statusCode = 422;
    throw err;
  }

  const row = table[suitType];
  if (!row) {
    const err = new Error(`No court-fee schedule for suit type: ${suitType}`);
    err.statusCode = 422;
    throw err;
  }

  let fee;
  if (row.mode === 'flat') {
    fee = row.fee;
  } else {
    fee = Math.round(amount * row.rate);
    if (row.min != null) fee = Math.max(fee, row.min);
    if (row.max != null) fee = Math.min(fee, row.max);
  }

  return {
    state,
    suitType,
    claimValue: amount,
    mode: row.mode,
    rate: row.rate || null,
    fee,
    feeFormatted: formatCurrency(fee),
    lastUpdated: tableMeta?.lastUpdated || null,
    sourceNote: tableMeta?.sourceNote || '',
    usingDefaults: tableMeta ? Boolean(tableMeta.usingDefaults) : true,
    note: DISCLAIMER,
  };
}

module.exports = { calculate, SCHEDULE, DISCLAIMER, STATES, SUIT_TYPES };

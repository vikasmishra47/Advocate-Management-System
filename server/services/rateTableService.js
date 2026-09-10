const RateTable = require('../models/RateTable');
const { RATE_TABLE_KEYS } = require('../utils/constants');
const { RATES: STAMP_DEFAULTS } = require('./stampDutyService');
const { SCHEDULE: COURT_FEE_DEFAULTS } = require('./courtFeeService');
const { SLABS: TAX_DEFAULTS } = require('./incomeTaxService');

const LABELS = {
  stampDuty: 'Stamp duty',
  courtFee: 'Court fee',
  incomeTax: 'Income tax slabs',
};

function defaultsFor(key) {
  if (key === 'stampDuty') return structuredClone(STAMP_DEFAULTS);
  if (key === 'courtFee') return structuredClone(COURT_FEE_DEFAULTS);
  if (key === 'incomeTax') {
    const copy = structuredClone(TAX_DEFAULTS);
    delete copy.default;
    return copy;
  }
  return {};
}

function deepMerge(base, overlay) {
  if (overlay == null) return base;
  if (Array.isArray(overlay) || Array.isArray(base) || typeof overlay !== 'object' || typeof base !== 'object') {
    return overlay;
  }
  const out = { ...base };
  for (const [k, v] of Object.entries(overlay)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out[k] = deepMerge(base[k] && typeof base[k] === 'object' ? base[k] : {}, v);
    } else if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

async function getTable(key) {
  if (!RATE_TABLE_KEYS.includes(key)) {
    const err = new Error(`Unknown rate table: ${key}`);
    err.statusCode = 404;
    throw err;
  }
  const defaults = defaultsFor(key);
  const doc = await RateTable.findOne({ key }).populate({ path: 'updatedBy', select: 'name email' });
  const hasOverride = Boolean(doc && doc.lastUpdated);
  return {
    key,
    label: LABELS[key],
    rates: hasOverride && doc.rates ? deepMerge(defaults, doc.rates) : defaults,
    defaults,
    lastUpdated: doc?.lastUpdated || null,
    sourceNote: doc?.sourceNote || '',
    updatedBy: doc?.updatedBy || null,
    usingDefaults: !hasOverride,
  };
}

async function getAllTables() {
  const tables = {};
  for (const key of RATE_TABLE_KEYS) {
    tables[key] = await getTable(key);
  }
  return tables;
}

async function updateTable(key, { rates, sourceNote }, userId) {
  if (!RATE_TABLE_KEYS.includes(key)) {
    const err = new Error(`Unknown rate table: ${key}`);
    err.statusCode = 404;
    throw err;
  }
  const note = String(sourceNote || '').trim();
  if (!note) {
    const err = new Error('Source note is required (e.g. “Updated per Gazette notification dated …”)');
    err.statusCode = 422;
    throw err;
  }

  const existing = await RateTable.findOne({ key });
  const nextRates = rates && typeof rates === 'object' ? rates : existing?.rates || {};

  const doc = await RateTable.findOneAndUpdate(
    { key },
    {
      key,
      rates: nextRates,
      sourceNote: note,
      lastUpdated: new Date(),
      updatedBy: userId || null,
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate({ path: 'updatedBy', select: 'name email' });

  return getTable(key).then((table) => ({ ...table, updatedBy: doc.updatedBy }));
}

function freshness(table) {
  if (!table) return { lastUpdated: null, sourceNote: '', usingDefaults: true };
  return {
    lastUpdated: table.lastUpdated || null,
    sourceNote: table.sourceNote || '',
    usingDefaults: Boolean(table.usingDefaults),
  };
}

module.exports = {
  LABELS,
  defaultsFor,
  deepMerge,
  getTable,
  getAllTables,
  updateTable,
  freshness,
};

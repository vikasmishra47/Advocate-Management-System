const { formatCurrency } = require('../utils/formatCurrency');

/**
 * Placeholder slab tables keyed by financial year, then regime.
 *
 * Rates MUST be verified against the current year's Finance Act before
 * production use. Do not treat any single year's rates as permanent —
 * add or replace a year key here when the Act is notified.
 *
 * Unknown / unsupported years fall back to `default` (currently aligned
 * with the FY2025-26 placeholder).
 */
const SLABS = {
  'FY2024-25': {
    old: {
      standardDeduction: 50000,
      section80CLimit: 150000,
      cessRate: 0.04,
      rebate: { incomeLimit: 500000, maxAmount: 12500 },
      slabs: [
        { upTo: 250000, rate: 0 },
        { upTo: 500000, rate: 0.05 },
        { upTo: 1000000, rate: 0.2 },
        { upTo: Infinity, rate: 0.3 },
      ],
    },
    new: {
      standardDeduction: 75000,
      section80CLimit: 0,
      cessRate: 0.04,
      rebate: { incomeLimit: 700000, maxAmount: 25000 },
      slabs: [
        { upTo: 300000, rate: 0 },
        { upTo: 700000, rate: 0.05 },
        { upTo: 1000000, rate: 0.1 },
        { upTo: 1200000, rate: 0.15 },
        { upTo: 1500000, rate: 0.2 },
        { upTo: Infinity, rate: 0.3 },
      ],
    },
  },
  'FY2025-26': {
    old: {
      standardDeduction: 50000,
      section80CLimit: 150000,
      cessRate: 0.04,
      rebate: { incomeLimit: 500000, maxAmount: 12500 },
      slabs: [
        { upTo: 250000, rate: 0 },
        { upTo: 500000, rate: 0.05 },
        { upTo: 1000000, rate: 0.2 },
        { upTo: Infinity, rate: 0.3 },
      ],
    },
    new: {
      // Placeholder — Budget 2025 proposed slabs. Confirm against the Finance Act.
      standardDeduction: 75000,
      section80CLimit: 0,
      cessRate: 0.04,
      rebate: { incomeLimit: 1200000, maxAmount: Infinity },
      slabs: [
        { upTo: 400000, rate: 0 },
        { upTo: 800000, rate: 0.05 },
        { upTo: 1200000, rate: 0.1 },
        { upTo: 1600000, rate: 0.15 },
        { upTo: 2000000, rate: 0.2 },
        { upTo: 2400000, rate: 0.25 },
        { upTo: Infinity, rate: 0.3 },
      ],
    },
  },
  // Copy of FY2025-26 until the Finance Act 2026 is published and this key is updated.
  'FY2026-27': null,
};

SLABS['FY2026-27'] = SLABS['FY2025-26'];
SLABS.default = SLABS['FY2025-26'];

function normalizeFinancialYear(financialYear) {
  if (!financialYear) return 'default';
  const match = String(financialYear).match(/(\d{4})\s*[-–]\s*(\d{2,4})/);
  if (!match) return 'default';
  const start = match[1];
  const end = match[2].length === 2 ? match[2] : match[2].slice(-2);
  return `FY${start}-${end}`;
}

function resolveTable(financialYear, regime, slabsMap = SLABS) {
  const yearKey = normalizeFinancialYear(financialYear);
  const yearTable = slabsMap[yearKey] || slabsMap.default || SLABS.default;
  const table = yearTable[regime];
  if (!table) {
    const err = new Error(`Unknown tax regime: ${regime}`);
    err.statusCode = 422;
    throw err;
  }
  return { yearKey: slabsMap[yearKey] ? yearKey : 'default', table };
}

function applySlabs(taxable, slabs) {
  let tax = 0;
  let previous = 0;
  for (const slab of slabs) {
    if (taxable <= previous) break;
    const slice = Math.min(taxable, slab.upTo) - previous;
    tax += slice * slab.rate;
    previous = slab.upTo;
  }
  return Math.round(tax);
}

/**
 * @param {number} income Gross annual income
 * @param {'old'|'new'} regime
 * @param {string} financialYear e.g. "FY2025-26" or "2025-26"
 * @param {{ section80C?: number, section80D?: number, hra?: number, standardDeduction?: number }} [deductions]
 */
function calculate(income, regime, financialYear, deductions = {}, tableMeta) {
  const amount = Number(income);
  if (!Number.isFinite(amount) || amount < 0) {
    const err = new Error('Gross income must be a non-negative number');
    err.statusCode = 422;
    throw err;
  }

  const normalizedRegime = String(regime || '').toLowerCase();
  if (normalizedRegime !== 'old' && normalizedRegime !== 'new') {
    const err = new Error('Regime must be "old" or "new"');
    err.statusCode = 422;
    throw err;
  }

  const slabsMap = tableMeta?.rates || SLABS;
  const { yearKey, table } = resolveTable(financialYear, normalizedRegime, slabsMap);

  const standardDeduction =
    deductions.standardDeduction != null && deductions.standardDeduction !== ''
      ? Number(deductions.standardDeduction) || 0
      : table.standardDeduction;

  let taxable = amount - standardDeduction;

  if (normalizedRegime === 'old') {
    const section80C = Math.min(Math.max(Number(deductions.section80C) || 0, 0), table.section80CLimit);
    const section80D = Math.max(Number(deductions.section80D) || 0, 0);
    const hra = Math.max(Number(deductions.hra) || 0, 0);
    taxable -= section80C + section80D + hra;
  }

  taxable = Math.max(0, Math.round(taxable));

  let tax = applySlabs(taxable, table.slabs);

  if (table.rebate && taxable <= table.rebate.incomeLimit) {
    tax = Math.max(0, tax - table.rebate.maxAmount);
  }

  const cess = Math.round(tax * table.cessRate);
  const total = tax + cess;

  return {
    regime: normalizedRegime,
    financialYear: yearKey,
    grossIncome: amount,
    taxableIncome: taxable,
    tax,
    cess,
    total,
    taxFormatted: formatCurrency(tax),
    cessFormatted: formatCurrency(cess),
    totalFormatted: formatCurrency(total),
    lastUpdated: tableMeta?.lastUpdated || null,
    sourceNote: tableMeta?.sourceNote || '',
    usingDefaults: tableMeta ? Boolean(tableMeta.usingDefaults) : true,
    note: 'Estimate only — verify against current Income Tax Act provisions. Slab rates are placeholders and must be confirmed against the Finance Act for the selected year before production use.',
  };
}

module.exports = { calculate, SLABS, normalizeFinancialYear };

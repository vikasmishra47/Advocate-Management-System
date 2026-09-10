const { formatCurrency } = require('../utils/formatCurrency');

/** GST rate slabs as percentages. Keep this array as the single source of truth. */
const RATE_SLABS = [5, 12, 18, 28];

/**
 * @param {number} taxableValue
 * @param {number} rateSlab Percentage (5, 12, 18, or 28) or decimal (0.05 … 0.28)
 * @param {number} inputTaxCredit
 */
function calculateLiability(taxableValue, rateSlab, inputTaxCredit = 0) {
  const value = Number(taxableValue);
  if (!Number.isFinite(value) || value < 0) {
    const err = new Error('Taxable value must be a non-negative number');
    err.statusCode = 422;
    throw err;
  }

  let rate = Number(rateSlab);
  if (!Number.isFinite(rate) || rate < 0) {
    const err = new Error('Rate slab must be a non-negative number');
    err.statusCode = 422;
    throw err;
  }
  if (rate > 0 && rate <= 1) {
    rate *= 100;
  }
  if (!RATE_SLABS.includes(rate)) {
    const err = new Error(`Rate slab must be one of ${RATE_SLABS.join('/')}%`);
    err.statusCode = 422;
    throw err;
  }

  const itc = Number(inputTaxCredit) || 0;
  if (!Number.isFinite(itc) || itc < 0) {
    const err = new Error('Input tax credit must be a non-negative number');
    err.statusCode = 422;
    throw err;
  }

  const outputTax = Math.round(value * (rate / 100));
  const netPayable = outputTax - itc;

  return {
    taxableValue: value,
    rateSlab: rate,
    outputTax,
    inputTaxCredit: itc,
    netPayable,
    outputTaxFormatted: formatCurrency(outputTax),
    inputTaxCreditFormatted: formatCurrency(itc),
    netPayableFormatted: formatCurrency(netPayable),
    note:
      netPayable < 0
        ? 'Net figure is a credit (ITC exceeds output tax). Confirm with GSTR-3B before claiming.'
        : 'Estimate only — confirm rate applicability and ITC eligibility before filing.',
  };
}

module.exports = { calculateLiability, RATE_SLABS };

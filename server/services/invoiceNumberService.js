const Counter = require('../models/Counter');
const { financialYear } = require('../utils/dates');

async function nextInvoiceNumber(date = new Date()) {
  const fy = financialYear(date);
  const seq = await Counter.next(`invoice:${fy}`);
  return `INV/${fy}/${String(seq).padStart(4, '0')}`;
}

function totalsFromItems(lineItems, gstRate = 18) {
  const subtotal = (lineItems || []).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const rate = Number(gstRate) || 0;
  const gstAmount = Math.round(subtotal * (rate / 100));
  return {
    subtotal: Math.round(subtotal),
    gstAmount,
    total: Math.round(subtotal) + gstAmount,
  };
}

module.exports = { nextInvoiceNumber, totalsFromItems };

function formatCurrency(amount) {
  const n = Number(amount) || 0;
  return `Rs ${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

module.exports = { formatCurrency };

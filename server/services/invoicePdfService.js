const { formatCurrency } = require('../utils/formatCurrency');

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInvoiceHtml(invoice, { firmName = 'Sharma and Associates' } = {}) {
  const client = invoice.client || {};
  const rows = (invoice.lineItems || [])
    .map(
      (item) => `<tr>
        <td>${escapeHtml(item.description)}</td>
        <td class="num">${escapeHtml(item.quantity)}</td>
        <td class="num">${escapeHtml(formatCurrency(item.rate))}</td>
        <td class="num">${escapeHtml(formatCurrency(item.amount))}</td>
      </tr>`
    )
    .join('');

  const due = invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString('en-IN') : '—';
  const issued = invoice.createdAt ? new Date(invoice.createdAt).toLocaleDateString('en-IN') : new Date().toLocaleDateString('en-IN');
  const clientGstin = invoice.clientGstin || client.gstin || '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(invoice.invoiceNumber)}</title>
  <style>
    body { font-family: Georgia, "Times New Roman", serif; color: #1a1a18; background: #fff; margin: 0; padding: 32px; }
    h1 { font-size: 22px; letter-spacing: 0.08em; text-transform: uppercase; margin: 0; }
    .gold { color: #8a6a28; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #d8a94a; padding-bottom: 16px; margin-bottom: 24px; }
    .muted { color: #5c5a55; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin: 24px 0; }
    th { text-align: left; font-size: 11px; letter-spacing: 0.06em; text-transform: uppercase; border-bottom: 1px solid #d8d4cc; padding: 8px 6px; }
    td { padding: 10px 6px; border-bottom: 1px solid #eee; font-size: 13px; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .totals { margin-left: auto; width: 280px; }
    .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
    .totals .grand { font-weight: 700; border-top: 1px solid #d8a94a; margin-top: 8px; padding-top: 8px; }
    .disclaimer { margin-top: 40px; font-size: 11px; color: #6f6d67; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${escapeHtml(firmName)}</h1>
      <p class="muted gold">Advocates &amp; Solicitors</p>
    </div>
    <div>
      <strong>Tax Invoice</strong><br />
      ${escapeHtml(invoice.invoiceNumber)}<br />
      <span class="muted">Issued ${escapeHtml(issued)} · Due ${escapeHtml(due)}</span>
    </div>
  </div>
  <p>
    <strong>Bill to</strong><br />
    ${escapeHtml(client.name)}<br />
    ${clientGstin ? `GSTIN: ${escapeHtml(clientGstin)}<br />` : ''}
    ${escapeHtml(client.email || '')}<br />
    ${escapeHtml(client.phone || '')}<br />
    ${escapeHtml(client.address || '')}
  </p>
  <table>
    <thead>
      <tr><th>Description</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal</span><span>${escapeHtml(formatCurrency(invoice.subtotal))}</span></div>
    <div><span>GST ${escapeHtml(invoice.gstRate)}%</span><span>${escapeHtml(formatCurrency(invoice.gstAmount))}</span></div>
    <div class="grand"><span>Total</span><span>${escapeHtml(formatCurrency(invoice.total))}</span></div>
  </div>
  ${invoice.notes ? `<p class="muted">${escapeHtml(invoice.notes)}</p>` : ''}
  <p class="disclaimer">This is a computer-generated invoice. GST-compliant sequential numbering. Professional services.</p>
</body>
</html>`;
}

module.exports = { renderInvoiceHtml };

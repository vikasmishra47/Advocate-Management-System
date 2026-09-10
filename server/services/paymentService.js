/**
 * Isolated payment-gateway boundary. Razorpay is the intended provider for
 * an Indian firm; this module is a no-op until RAZORPAY_KEY_ID and
 * RAZORPAY_KEY_SECRET are set. Invoicing does not depend on this.
 */

function isConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

async function createPaymentLink(invoice) {
  if (!isConfigured()) {
    return {
      configured: false,
      paymentLink: null,
      message:
        'Online collection is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to enable Razorpay payment links.',
    };
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const amountPaise = Math.round(Number(invoice.total || 0) * 100);

  const response = await fetch('https://api.razorpay.com/v1/payment_links', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      accept_partial: false,
      description: `Invoice ${invoice.invoiceNumber}`,
      customer: {
        name: invoice.client?.name || 'Client',
        email: invoice.client?.email || undefined,
        contact: invoice.client?.phone || undefined,
      },
      notify: { sms: true, email: true },
      reminder_enable: true,
      notes: {
        invoiceId: String(invoice._id),
        invoiceNumber: invoice.invoiceNumber,
      },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    const err = new Error(`Razorpay rejected the payment-link request (${response.status}): ${text.slice(0, 200)}`);
    err.statusCode = 502;
    throw err;
  }

  const data = await response.json();
  return {
    configured: true,
    paymentLink: data.short_url || data.url || null,
    providerId: data.id,
  };
}

module.exports = { isConfigured, createPaymentLink };

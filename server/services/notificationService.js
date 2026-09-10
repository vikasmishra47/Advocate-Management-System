/**
 * Messaging boundary for WhatsApp / SMS hearing reminders.
 * Twilio WhatsApp Business API is the intended first provider.
 * Messages are never marked sent unless the provider actually accepts them.
 */

function isConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_WHATSAPP_FROM
  );
}

function notConfiguredError(channel = 'WhatsApp') {
  const err = new Error(
    `${channel} is not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_WHATSAPP_FROM before sending.`
  );
  err.statusCode = 503;
  err.code = 'NOT_CONFIGURED';
  return err;
}

async function sendWhatsApp({ to, body }) {
  if (!isConfigured()) throw notConfiguredError('WhatsApp');
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM;
  const auth = Buffer.from(`${sid}:${token}`).toString('base64');
  const dest = String(to || '').startsWith('whatsapp:') ? to : `whatsapp:${to}`;

  const params = new URLSearchParams({
    From: from.startsWith('whatsapp:') ? from : `whatsapp:${from}`,
    To: dest,
    Body: body,
  });

  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params,
  });

  if (!response.ok) {
    const text = await response.text();
    const err = new Error(`Twilio rejected the message (${response.status}): ${text.slice(0, 200)}`);
    err.statusCode = 502;
    throw err;
  }

  return response.json();
}

function hearingReminderBody(hearing, kind) {
  const title = hearing.case?.title || hearing.case?.caseNumber || 'your matter';
  const date = hearing.date ? new Date(hearing.date).toLocaleDateString('en-IN') : 'the listed date';
  const time = hearing.time || '';
  const court = hearing.court || 'court';
  if (kind === 'morning') {
    return `Hearing reminder: ${title} is listed today at ${time} before ${court}. Please be on time. — Sharma and Associates`;
  }
  return `Hearing reminder: ${title} is listed on ${date} at ${time} before ${court}. Please keep the date free. — Sharma and Associates`;
}

module.exports = { isConfigured, sendWhatsApp, hearingReminderBody, notConfiguredError };

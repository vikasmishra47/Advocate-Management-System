const Invoice = require('../models/Invoice');
const TimeEntry = require('../models/TimeEntry');
const Expense = require('../models/Expense');
const Client = require('../models/Client');
const Case = require('../models/Case');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { logFromRequest } = require('../services/activityLogService');
const { nextInvoiceNumber, totalsFromItems } = require('../services/invoiceNumberService');
const { renderInvoiceHtml } = require('../services/invoicePdfService');
const paymentService = require('../services/paymentService');
const gstinService = require('../services/externalData/gstinService');
const { NotConfiguredError, ValidationError } = require('../services/externalData/errors');
const { noonUtc, startOfDay } = require('../utils/dates');

const populate = [
  { path: 'client', select: 'name email phone address gstin ifsc bankName bankBranch' },
  { path: 'case', select: 'title caseNumber' },
  { path: 'createdBy', select: 'name firmName' },
];

function hoursFromMinutes(mins) {
  return Math.round((Number(mins) / 60) * 100) / 100;
}

async function applyOverdue(items) {
  const today = startOfDay();
  await Promise.all(
    items
      .filter((inv) => inv.status === 'Sent' && inv.dueDate && new Date(inv.dueDate) < today)
      .map((inv) => {
        inv.status = 'Overdue';
        return inv.save();
      })
  );
}

const getAll = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.client) filter.client = req.query.client;
  if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
  const items = await Invoice.find(filter).populate(populate).sort({ createdAt: -1 });
  await applyOverdue(items);
  res.json({ success: true, data: items });
});

const getById = asyncHandler(async (req, res) => {
  const item = await Invoice.findById(req.params.id).populate(populate);
  if (!item) throw new ApiError(404, 'Invoice not found');
  res.json({ success: true, data: item });
});

const generate = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.body.client);
  if (!client) throw new ApiError(404, 'Client not found');
  if (req.body.case) {
    const linked = await Case.findById(req.body.case);
    if (!linked) throw new ApiError(404, 'Case not found');
  }

  const range = {};
  if (req.body.from) range.$gte = new Date(req.body.from);
  if (req.body.to) range.$lte = new Date(req.body.to);

  const timeFilter = { invoiced: false, billable: true, endTime: { $ne: null } };
  const expenseFilter = { invoiced: false, billable: true };
  if (req.body.case) {
    timeFilter.case = req.body.case;
    expenseFilter.case = req.body.case;
  } else {
    const caseIds = await Case.find({ client: client._id }).distinct('_id');
    timeFilter.case = { $in: caseIds };
    expenseFilter.case = { $in: caseIds };
  }
  if (req.body.from || req.body.to) {
    timeFilter.startTime = range;
    expenseFilter.date = range;
  }

  const [times, expenses] = await Promise.all([
    TimeEntry.find(timeFilter).populate({ path: 'case', select: 'caseNumber title' }),
    Expense.find(expenseFilter).populate({ path: 'case', select: 'caseNumber title' }),
  ]);

  const lineItems = [];
  times.forEach((entry) => {
    const qty = hoursFromMinutes(entry.durationMinutes);
    const rate = Number(entry.hourlyRate || 0);
    lineItems.push({
      description: `${entry.case?.caseNumber || 'Matter'} — ${entry.description || 'Professional time'} (${qty} hrs)`,
      quantity: qty,
      rate,
      amount: Math.round(qty * rate),
      sourceType: 'time',
      sourceId: entry._id,
    });
  });
  expenses.forEach((exp) => {
    lineItems.push({
      description: `${exp.case?.caseNumber || 'Matter'} — ${exp.category}: ${exp.description}`,
      quantity: 1,
      rate: exp.amount,
      amount: exp.amount,
      sourceType: 'expense',
      sourceId: exp._id,
    });
  });

  const gstRate = req.body.gstRate != null ? Number(req.body.gstRate) : 18;
  const totals = totalsFromItems(lineItems, gstRate);
  const invoiceNumber = await nextInvoiceNumber();

  let gstinStatus = '';
  let gstinWarning = '';
  let clientLegalName = client.name;
  const clientGstin = client.gstin || '';
  if (clientGstin) {
    try {
      const verified = await gstinService.verifyGSTIN(clientGstin);
      clientLegalName = verified.legalName || client.name;
      gstinStatus = verified.registrationStatus || '';
      if (gstinStatus && gstinStatus !== 'Active') {
        gstinWarning = `GSTIN ${clientGstin} is ${gstinStatus} — do not use it on a GST tax invoice until the registration is Active.`;
      }
    } catch (err) {
      if (err instanceof NotConfiguredError) {
        gstinStatus = 'unverified';
        gstinWarning =
          'GSTIN lookup is not configured. Checksum may be valid, but Active/Cancelled status was not confirmed. See docs/external-data-setup.md.';
      } else if (err instanceof ValidationError) {
        gstinStatus = 'invalid';
        gstinWarning = err.message;
      } else {
        gstinStatus = 'unverified';
        gstinWarning = err.message || 'GSTIN verification failed. The invoice can still be saved with the GSTIN as entered.';
      }
    }
  }

  const invoice = await Invoice.create({
    client: client._id,
    case: req.body.case || undefined,
    invoiceNumber,
    lineItems,
    gstRate,
    ...totals,
    status: 'Draft',
    dueDate: req.body.dueDate ? noonUtc(req.body.dueDate) : undefined,
    notes: req.body.notes || '',
    createdBy: req.user._id,
    clientGstin,
    clientLegalName,
    gstinStatus,
    gstinWarning,
  });

  const populated = await Invoice.findById(invoice._id).populate(populate);
  await logFromRequest(req, {
    action: `drafted invoice ${invoiceNumber} for ${client.name}`,
    targetType: 'invoice',
    targetLabel: invoiceNumber,
  });
  res.status(201).json({ success: true, data: populated });
});

const confirm = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) throw new ApiError(404, 'Invoice not found');
  if (invoice.status !== 'Draft') throw new ApiError(422, 'Only draft invoices can be confirmed');

  const timeIds = invoice.lineItems.filter((i) => i.sourceType === 'time' && i.sourceId).map((i) => i.sourceId);
  const expenseIds = invoice.lineItems.filter((i) => i.sourceType === 'expense' && i.sourceId).map((i) => i.sourceId);
  await Promise.all([
    timeIds.length ? TimeEntry.updateMany({ _id: { $in: timeIds } }, { invoiced: true }) : null,
    expenseIds.length ? Expense.updateMany({ _id: { $in: expenseIds } }, { invoiced: true }) : null,
  ]);

  invoice.status = 'Sent';
  await invoice.save();
  const populated = await Invoice.findById(invoice._id).populate(populate);
  res.json({ success: true, data: populated });
});

const markPaid = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findByIdAndUpdate(
    req.params.id,
    { status: 'Paid', paidDate: req.body.paidDate ? noonUtc(req.body.paidDate) : new Date() },
    { new: true, runValidators: true }
  ).populate(populate);
  if (!invoice) throw new ApiError(404, 'Invoice not found');
  res.json({ success: true, data: invoice });
});

const createPaymentLink = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id).populate(populate);
  if (!invoice) throw new ApiError(404, 'Invoice not found');
  const result = await paymentService.createPaymentLink(invoice);
  if (result.paymentLink) {
    invoice.paymentLink = result.paymentLink;
    await invoice.save();
  }
  res.status(result.configured ? 200 : 200).json({ success: true, data: { ...result, invoice } });
});

const preview = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id).populate(populate);
  if (!invoice) throw new ApiError(404, 'Invoice not found');
  const html = renderInvoiceHtml(invoice, { firmName: req.user.firmName || invoice.createdBy?.firmName });
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

const remove = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) throw new ApiError(404, 'Invoice not found');
  if (invoice.status !== 'Draft') throw new ApiError(422, 'Only draft invoices can be deleted');
  await invoice.deleteOne();
  res.json({ success: true, data: { id: invoice._id } });
});

module.exports = { getAll, getById, generate, confirm, markPaid, createPaymentLink, preview, remove };

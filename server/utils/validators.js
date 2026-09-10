const { body, param, query } = require('express-validator');
const {
  ROLES,
  COURTS,
  CASE_STATUSES,
  DRAFT_TYPES,
  DRAFT_STATUSES,
  TEMPLATE_NAMES,
  REGISTRY_STAGES,
  DEED_TYPES,
  STATES,
  PROPERTY_TYPES,
  HEARING_STATUSES,
  DELEGATION_STATUSES,
  ITR_TYPES,
  ITR_STAGES,
  TAX_REGIMES,
  GST_PERIOD_TYPES,
  GST_RETURN_TYPES,
  GST_STAGES,
  CASE_OUTCOMES,
  CASE_TYPES,
  HEARING_OUTCOMES,
  EXPENSE_CATEGORIES,
  INVOICE_STATUSES,
  SUIT_TYPES,
  STAFF_ROLES,
  RATE_TABLE_KEYS,
} = require('../utils/constants');
const { RATE_SLABS } = require('../services/gstService');

const mongoId = (field = 'id') => param(field).isMongoId().withMessage('Invalid id');

const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('role').optional().isIn(STAFF_ROLES).withMessage('Invalid role'),
  body('firmName').optional().trim(),
];

const loginRules = [
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

const forgotPasswordRules = [
  body('email').trim().isEmail().withMessage('Please enter a valid email address.').normalizeEmail(),
];

const verifyResetOtpRules = [
  body('email').trim().isEmail().withMessage('Please enter a valid email address.').normalizeEmail(),
  body('otp')
    .trim()
    .matches(/^\d{6}$/)
    .withMessage('Enter the 6-digit verification code.'),
];

const resetPasswordRules = [
  body('token').trim().notEmpty().withMessage('Your password reset session has expired. Please start again.'),
  body('password').isLength({ min: 8 }).withMessage('Please choose a stronger password.'),
];

const updateMeRules = [
  body('name').optional().trim().notEmpty().withMessage('Name is required'),
  body('email').optional().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('firmName').optional().trim(),
  body('currentPassword').optional().isString(),
];

const changePasswordRules = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('confirmNewPassword').notEmpty().withMessage('Please confirm the new password'),
];

const clientRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('phone').trim().notEmpty().withMessage('Phone is required'),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('address').optional().trim(),
  body('gstin').optional({ values: 'falsy' }).trim().toUpperCase(),
  body('cin').optional({ values: 'falsy' }).trim().toUpperCase(),
  body('udyamNumber').optional({ values: 'falsy' }).trim().toUpperCase(),
  body('ifsc').optional({ values: 'falsy' }).trim().toUpperCase(),
  body('bankName').optional().trim(),
  body('bankBranch').optional().trim(),
  body('bankAddress').optional().trim(),
  body('bankCity').optional().trim(),
  body('bankState').optional().trim(),
];

const caseRules = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('caseNumber').trim().notEmpty().withMessage('Case number is required'),
  body('client').isMongoId().withMessage('Valid client is required'),
  body('court').isIn(COURTS).withMessage('Invalid court'),
  body('status').optional().isIn(CASE_STATUSES).withMessage('Invalid status'),
  body('filingDate').notEmpty().withMessage('Filing date is required').isISO8601().withMessage('Invalid filing date'),
  body('nextHearingDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid hearing date'),
  body('notes').optional().trim(),
  body('assignedTo').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid assignee'),
  body('cnrNumber').optional().trim(),
  body('opposingParty').optional().trim(),
  body('caseType').optional().isIn(CASE_TYPES).withMessage('Invalid case type'),
  body('caseOutcome').optional().isIn(CASE_OUTCOMES).withMessage('Invalid case outcome'),
  body('limitationDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid limitation date'),
  body('limitationDescription').optional().trim(),
  body('taskTemplate').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid task template'),
];

const caseQueryRules = [
  query('court').optional().isIn(['all', ...COURTS]),
  query('client').optional(),
  query('status').optional().isIn(['all', ...CASE_STATUSES]),
];

const caseStatusRules = [body('status').isIn(CASE_STATUSES).withMessage('Invalid status')];

const hearingRules = [
  body('case').isMongoId().withMessage('Valid case is required'),
  body('date').isISO8601().withMessage('Valid date is required'),
  body('time').trim().notEmpty().withMessage('Time is required'),
  body('court').isIn(COURTS).withMessage('Invalid court'),
  body('bench').optional().trim(),
  body('status').optional().isIn(HEARING_STATUSES).withMessage('Invalid hearing status'),
  body('notes').optional().trim(),
  body('itemNumber').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('Item number must be a positive integer'),
  body('outcome').optional().trim(),
];

const delegationRules = [
  body('toUser').isMongoId().withMessage('Valid assignee is required'),
  body('fromUser').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid delegator'),
  body('case').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid case'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('status').optional().isIn(DELEGATION_STATUSES).withMessage('Invalid status'),
];

const delegationUpdateRules = [
  body('toUser').optional().isMongoId().withMessage('Valid assignee is required'),
  body('case').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid case'),
  body('description').optional().trim().notEmpty().withMessage('Description is required'),
  body('status').optional().isIn(DELEGATION_STATUSES).withMessage('Invalid status'),
];

const draftCreateRules = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('type').isIn(DRAFT_TYPES).withMessage('Invalid draft type'),
  body('templateName').optional().isIn(TEMPLATE_NAMES).withMessage('Invalid template'),
  body('linkedCase').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid case'),
  body('content').optional().trim(),
  body('status').optional().isIn(DRAFT_STATUSES),
  body('fields').optional().isObject(),
];

const draftUpdateRules = [
  body('title').optional().trim().notEmpty(),
  body('content').optional().trim(),
  body('status').optional().isIn(DRAFT_STATUSES),
  body('linkedCase').optional({ values: 'falsy' }).isMongoId(),
];

const generateAiRules = [
  body('facts').trim().notEmpty().withMessage('Facts are required'),
  body('linkedCase').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid case'),
  body('title').optional().trim(),
];

const registryCreateRules = [
  body('client').isMongoId().withMessage('Valid client is required'),
  body('propertyDescription').trim().notEmpty().withMessage('Property description is required'),
  body('state').isIn(STATES).withMessage('Invalid state'),
  body('deedType').optional().isIn(DEED_TYPES).withMessage('Invalid deed type'),
  body('stage').optional().isIn(REGISTRY_STAGES),
];

const stampDutyRules = [
  body('value').isFloat({ gt: 0 }).withMessage('Property value must be a positive number'),
  body('state').isIn(STATES).withMessage('Invalid state'),
  body('propertyType').optional().isIn(PROPERTY_TYPES).withMessage('Invalid property type'),
];

const stageRules = [
  body('stage').optional().isIn(REGISTRY_STAGES),
];

const checklistRules = [
  body('item').optional().trim(),
  body('index').optional().isInt({ min: 0 }),
  body('checked').optional().isBoolean(),
];

const optionalAssignedTo = body('assignedTo').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid assignee');

const itrCreateRules = [
  body('client').isMongoId().withMessage('Valid client is required'),
  body('assessmentYear').trim().notEmpty().withMessage('Assessment year is required'),
  body('itrType').isIn(ITR_TYPES).withMessage('Invalid ITR type'),
  body('stage').optional().isIn(ITR_STAGES).withMessage('Invalid ITR stage'),
  body('dueDate').isISO8601().withMessage('Valid due date is required'),
  body('filedDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid filed date'),
  body('refundAmount').optional({ values: 'falsy' }).isFloat().withMessage('Refund amount must be a number'),
  body('notes').optional().trim(),
  optionalAssignedTo,
];

const itrStageRules = [body('stage').optional().isIn(ITR_STAGES).withMessage('Invalid ITR stage')];

const itrTaxRules = [
  body('income').isFloat({ min: 0 }).withMessage('Gross income must be a non-negative number'),
  body('regime').isIn(TAX_REGIMES).withMessage('Regime must be old or new'),
  body('financialYear').trim().notEmpty().withMessage('Financial year is required'),
  body('section80C').optional({ values: 'falsy' }).isFloat({ min: 0 }),
  body('section80D').optional({ values: 'falsy' }).isFloat({ min: 0 }),
  body('hra').optional({ values: 'falsy' }).isFloat({ min: 0 }),
  body('standardDeduction').optional({ values: 'falsy' }).isFloat({ min: 0 }),
];

const gstCreateRules = [
  body('client').isMongoId().withMessage('Valid client is required'),
  body('gstin').trim().notEmpty().withMessage('GSTIN is required'),
  body('periodType').isIn(GST_PERIOD_TYPES).withMessage('Invalid period type'),
  body('period').trim().notEmpty().withMessage('Period is required'),
  body('returnType').isIn(GST_RETURN_TYPES).withMessage('Invalid return type'),
  body('stage').optional().isIn(GST_STAGES).withMessage('Invalid GST stage'),
  body('dueDate').isISO8601().withMessage('Valid due date is required'),
  body('filedDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid filed date'),
  body('taxPayable').optional({ values: 'falsy' }).isFloat().withMessage('Tax payable must be a number'),
  body('notes').optional().trim(),
  optionalAssignedTo,
];

const gstStageRules = [body('stage').optional().isIn(GST_STAGES).withMessage('Invalid GST stage')];

const gstLiabilityRules = [
  body('taxableValue').isFloat({ min: 0 }).withMessage('Taxable value must be a non-negative number'),
  body('rateSlab').isFloat({ min: 0 }).withMessage('Rate slab is required').custom((value) => {
    const rate = Number(value) <= 1 && Number(value) > 0 ? Number(value) * 100 : Number(value);
    if (!RATE_SLABS.includes(rate)) {
      throw new Error(`Rate slab must be one of ${RATE_SLABS.join('/')}%`);
    }
    return true;
  }),
  body('inputTaxCredit').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('ITC must be a non-negative number'),
];

const calendarQueryRules = [
  query('month').optional().isInt({ min: 1, max: 12 }).withMessage('Month must be 1–12'),
  query('year').optional().isInt({ min: 2000, max: 2100 }).withMessage('Invalid year'),
];

const courtFeeRules = [
  body('claimValue').isFloat({ min: 0 }).withMessage('Claim value must be a non-negative number'),
  body('state').isIn(STATES).withMessage('Invalid state'),
  body('suitType').isIn(SUIT_TYPES).withMessage('Invalid suit type'),
];

const conflictCheckRules = [
  body('name').optional().trim(),
  body('opposingParty').optional().trim(),
];

const timeEntryRules = [
  body('case').isMongoId().withMessage('Valid case is required'),
  body('description').optional().trim(),
  body('startTime').isISO8601().withMessage('Valid start time is required'),
  body('endTime').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid end time'),
  body('durationMinutes').optional({ values: 'falsy' }).isFloat({ min: 0 }),
  body('billable').optional().isBoolean(),
  body('hourlyRate').optional({ values: 'falsy' }).isFloat({ min: 0 }),
];

const timeEntryUpdateRules = [
  body('description').optional().trim(),
  body('startTime').optional().isISO8601(),
  body('endTime').optional({ values: 'falsy' }).isISO8601(),
  body('durationMinutes').optional({ values: 'falsy' }).isFloat({ min: 0 }),
  body('billable').optional().isBoolean(),
  body('hourlyRate').optional({ values: 'falsy' }).isFloat({ min: 0 }),
  body('invoiced').optional().isBoolean(),
];

const expenseRules = [
  body('case').isMongoId().withMessage('Valid case is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('category').optional().isIn(EXPENSE_CATEGORIES).withMessage('Invalid category'),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be a positive number'),
  body('date').isISO8601().withMessage('Valid date is required'),
  body('billable').optional(),
];

const invoiceGenerateRules = [
  body('client').isMongoId().withMessage('Valid client is required'),
  body('case').optional({ values: 'falsy' }).isMongoId(),
  body('from').optional({ values: 'falsy' }).isISO8601(),
  body('to').optional({ values: 'falsy' }).isISO8601(),
  body('gstRate').optional({ values: 'falsy' }).isFloat({ min: 0, max: 28 }),
  body('dueDate').optional({ values: 'falsy' }).isISO8601(),
];

const invoiceStatusRules = [body('status').optional().isIn(INVOICE_STATUSES)];

const taskRules = [
  body('case').isMongoId().withMessage('Valid case is required'),
  body('label').trim().notEmpty().withMessage('Label is required'),
  body('assignedTo').optional({ values: 'falsy' }).isMongoId(),
  body('dueDate').optional({ values: 'falsy' }).isISO8601(),
  body('completed').optional().isBoolean(),
];

const taskTemplateRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('caseType').optional().isIn(CASE_TYPES),
  body('items').optional().isArray(),
];

const esignCreateRules = [
  body('document').isMongoId().withMessage('Valid document is required'),
  body('recipientEmail').isEmail().withMessage('Valid recipient email is required').normalizeEmail(),
  body('recipientName').trim().notEmpty().withMessage('Recipient name is required'),
];

const portalUserRules = [
  body('name').optional().trim(),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

const messageRules = [
  body('body').trim().notEmpty().withMessage('Message body is required'),
  body('phone').optional().trim(),
];

const ecourtsRefreshRules = [
  body('nextHearingDate').optional({ values: 'falsy' }).isISO8601(),
  body('status').optional({ values: 'falsy' }).isIn(CASE_STATUSES).withMessage('Invalid status'),
  body('lastOrder').optional().trim(),
  body('lastHearingOutcome').optional().trim(),
  body('stage').optional().trim(),
  body('orderDate').optional({ values: 'falsy' }).isISO8601(),
];

const caseSyncRules = ecourtsRefreshRules;

const ifscParamRules = [param('code').trim().notEmpty().withMessage('IFSC is required')];
const gstinParamRules = [param('gstin').trim().notEmpty().withMessage('GSTIN is required')];
const cinParamRules = [param('cin').trim().notEmpty().withMessage('CIN is required')];
const udyamParamRules = [param('number').trim().notEmpty().withMessage('Udyam number is required')];
const RESEARCH_CASE_TYPES = ['Civil', 'Criminal', 'Writ', 'Appeal', 'Company', 'Family', 'Cheque bounce', 'Other'];

function courtsQueryValue(value) {
  const list = Array.isArray(value)
    ? value.flatMap((v) => String(v).split(','))
    : String(value || '').split(',');
  const courts = list.map((s) => s.trim()).filter(Boolean);
  if (courts.some((c) => c !== 'all' && !COURTS.includes(c))) {
    throw new Error('Invalid court');
  }
  return true;
}

const judgmentSearchRules = [
  query('q').trim().notEmpty().withMessage('Enter a case name, citation, or keywords'),
  query('court').optional({ values: 'falsy' }).isIn(['all', ...COURTS]).withMessage('Invalid court'),
  query('courts').optional({ values: 'falsy' }).custom(courtsQueryValue),
  query('dateFrom').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid from date'),
  query('dateTo').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid to date'),
  query('judge').optional({ values: 'falsy' }).trim().isLength({ max: 120 }),
  query('actsCited').optional({ values: 'falsy' }).trim().isLength({ max: 400 }),
  query('party').optional({ values: 'falsy' }).trim().isLength({ max: 200 }),
  query('caseType').optional({ values: 'falsy' }).isIn(RESEARCH_CASE_TYPES).withMessage('Invalid case type'),
];
const judgmentDocumentRules = [
  query('url').trim().notEmpty().withMessage('A judgment URL is required').isURL({
    protocols: ['https'],
    require_protocol: true,
    require_tld: true,
  }).withMessage('URL must be an https judgment link'),
  query('court').trim().notEmpty().isIn(COURTS).withMessage('Invalid court'),
  query('filename').optional({ values: 'falsy' }).trim().isLength({ max: 200 }),
  query('download').optional({ values: 'falsy' }).isIn(['1', 'true', '0', 'false']),
];

const rateTableKeyRules = [param('key').isIn(RATE_TABLE_KEYS).withMessage('Invalid rate table')];
const rateTableUpdateRules = [
  body('sourceNote').trim().notEmpty().withMessage('Source note is required (gazette / Finance Act reference)'),
  body('rates').optional().isObject().withMessage('Rates must be an object'),
];

const savedResearchCreateRules = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('linkedCase').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid case'),
  body('items').optional().isArray(),
];
const savedResearchUpdateRules = [
  body('title').optional().trim().notEmpty().withMessage('Title is required'),
  body('linkedCase').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid case'),
  body('items').optional().isArray(),
];
const savedResearchItemRules = [
  body('title').trim().notEmpty().withMessage('A title is required'),
  body('citation').optional().trim(),
  body('court').optional().trim(),
  body('date').optional().trim(),
  body('sourceUrl').optional().trim(),
  body('directPdfUrl').optional().trim(),
  body('notes').optional().trim(),
];
const savedResearchReorderRules = [
  body('itemIds').isArray({ min: 1 }).withMessage('itemIds must be an array'),
];
const annotationQueryRules = [
  query('documentUrl').trim().notEmpty().withMessage('documentUrl is required'),
];
const annotationUpsertRules = [
  body('documentUrl').trim().notEmpty().withMessage('documentUrl is required'),
  body('highlights').optional().isArray(),
];
const statuteCreateRules = [
  body('actName').trim().notEmpty().withMessage('Act name is required'),
  body('sectionNumber').trim().notEmpty().withMessage('Section number is required'),
  body('sectionTitle').optional().trim(),
  body('sectionText').optional().trim(),
  body('relatedCaseIds').optional().isArray(),
];
const statuteUpdateRules = [
  body('actName').optional().trim().notEmpty(),
  body('sectionNumber').optional().trim().notEmpty(),
  body('sectionTitle').optional().trim(),
  body('sectionText').optional().trim(),
  body('relatedCaseIds').optional().isArray(),
];
const researchCaseIdRules = [
  query('caseId').trim().notEmpty().withMessage('A provider case id is required'),
];

module.exports = {
  mongoId,
  registerRules,
  loginRules,
  forgotPasswordRules,
  verifyResetOtpRules,
  resetPasswordRules,
  updateMeRules,
  changePasswordRules,
  clientRules,
  caseRules,
  caseQueryRules,
  caseStatusRules,
  hearingRules,
  delegationRules,
  delegationUpdateRules,
  draftCreateRules,
  draftUpdateRules,
  generateAiRules,
  registryCreateRules,
  stampDutyRules,
  stageRules,
  checklistRules,
  itrCreateRules,
  itrStageRules,
  itrTaxRules,
  gstCreateRules,
  gstStageRules,
  gstLiabilityRules,
  calendarQueryRules,
  courtFeeRules,
  conflictCheckRules,
  timeEntryRules,
  timeEntryUpdateRules,
  expenseRules,
  invoiceGenerateRules,
  invoiceStatusRules,
  taskRules,
  taskTemplateRules,
  esignCreateRules,
  portalUserRules,
  messageRules,
  ecourtsRefreshRules,
  caseSyncRules,
  ifscParamRules,
  gstinParamRules,
  cinParamRules,
  udyamParamRules,
  judgmentSearchRules,
  judgmentDocumentRules,
  rateTableKeyRules,
  rateTableUpdateRules,
  savedResearchCreateRules,
  savedResearchUpdateRules,
  savedResearchItemRules,
  savedResearchReorderRules,
  annotationQueryRules,
  annotationUpsertRules,
  statuteCreateRules,
  statuteUpdateRules,
  researchCaseIdRules,
};

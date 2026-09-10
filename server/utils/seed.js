// This script creates demo accounts for local development/testing.
// The plaintext values below are hashed before being stored — MongoDB
// never stores a readable password. To change the demo login, edit
// the values below and re-run: npm run seed
// (Warning: re-running this script may reset other seeded data — check
// whether it's additive or destructive before running against real data.)
//
// Current demo logins (hashed on save):
//   Staff admin:  advocate@sharma.law / Password123
//   Staff:        rahul@sharma.law    / Password123
//   Staff:        rohan@sharma.law    / Password123
//   Client portal: ravi.portal@email.com / Password123
// This script is destructive: it deletes existing collections, then inserts seed data.

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { loadEnv } = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Client = require('../models/Client');
const Case = require('../models/Case');
const Hearing = require('../models/Hearing');
const Draft = require('../models/Draft');
const RegistryItem = require('../models/RegistryItem');
const DocumentFile = require('../models/DocumentFile');
const Delegation = require('../models/Delegation');
const ITRFiling = require('../models/ITRFiling');
const GSTFiling = require('../models/GSTFiling');
const ActivityLog = require('../models/ActivityLog');
const TimeEntry = require('../models/TimeEntry');
const Expense = require('../models/Expense');
const Invoice = require('../models/Invoice');
const Counter = require('../models/Counter');
const TaskTemplate = require('../models/TaskTemplate');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
const SavedResearch = require('../models/SavedResearch');
const CaseAnnotation = require('../models/CaseAnnotation');
const SearchHistory = require('../models/SearchHistory');
const StatuteReference = require('../models/StatuteReference');
const { defaultChecklist, defaultItrChecklist, defaultGstChecklist } = require('./constants');
const { statuteSeed } = require('./statuteSeed');

async function seed() {
  const env = loadEnv();
  await connectDB(env.mongoUri);

  await Promise.all([
    User.deleteMany({}),
    Client.deleteMany({}),
    Case.deleteMany({}),
    Hearing.deleteMany({}),
    Draft.deleteMany({}),
    RegistryItem.deleteMany({}),
    DocumentFile.deleteMany({}),
    Delegation.deleteMany({}),
    ITRFiling.deleteMany({}),
    GSTFiling.deleteMany({}),
    ActivityLog.deleteMany({}),
    TimeEntry.deleteMany({}),
    Expense.deleteMany({}),
    Invoice.deleteMany({}),
    Counter.deleteMany({}),
    TaskTemplate.deleteMany({}),
    Task.deleteMany({}),
    Notification.deleteMany({}),
    SavedResearch.deleteMany({}),
    CaseAnnotation.deleteMany({}),
    SearchHistory.deleteMany({}),
    StatuteReference.deleteMany({}),
  ]);

  const admin = new User({
    name: 'Vikas Mishra',
    email: 'advocate@sharma.law',
    role: 'admin',
    firmName: 'Sharma and Associates',
  });
  admin.password = 'Password123';
  await admin.save();

  const advocate = new User({
    name: 'Rahul Mehra',
    email: 'rahul@sharma.law',
    role: 'advocate',
    firmName: 'Sharma and Associates',
  });
  advocate.password = 'Password123';
  await advocate.save();

  const junior = new User({
    name: 'Adv. Rohan Sen',
    email: 'rohan@sharma.law',
    role: 'advocate',
    firmName: 'Sharma and Associates',
  });
  junior.password = 'Password123';
  await junior.save();

  const [ravi, meena, anita, vikram] = await Client.insertMany([
    {
      name: 'Ravi Kumar',
      phone: '+91 98765 43210',
      email: 'ravi.kumar@email.com',
      address: 'Greater Kailash-II, New Delhi',
      createdBy: admin._id,
    },
    {
      name: 'Meena Enterprises',
      phone: '+91 98111 22334',
      email: 'legal@meenaent.in',
      address: 'Okhla Industrial Area, New Delhi',
      createdBy: admin._id,
    },
    {
      name: 'Anita Sharma',
      phone: '+91 99200 44556',
      email: 'anita.sharma@email.com',
      address: 'Dwarka, New Delhi',
      createdBy: admin._id,
    },
    {
      name: 'Vikram Traders',
      phone: '+91 97654 32109',
      email: 'accounts@vikramtraders.in',
      address: 'Karol Bagh, New Delhi',
      createdBy: admin._id,
    },
  ]);

  const [cs1, cs2, cs3, cs4] = await Case.insertMany([
    {
      title: 'Property title suit — Greater Kailash',
      caseNumber: 'CS 214/2024',
      client: ravi._id,
      court: 'Delhi HC',
      status: 'Active',
      filingDate: new Date('2024-11-18'),
      nextHearingDate: new Date('2026-09-15'),
      notes: 'Title documents lodged. Awaited: mutation extract from SDMC.',
      assignedTo: admin._id,
      cnrNumber: 'DLCT010012342024',
      opposingParty: 'Sanjay Kapoor',
      caseType: 'Civil',
      caseOutcome: 'Ongoing',
      limitationDate: new Date(Date.now() + 12 * 86400000),
      limitationDescription: '30-day window to file additional documents after last order',
      lastSyncedAt: new Date(Date.now() - 2 * 86400000),
      lastSyncedBy: admin._id,
    },
    {
      title: 'Oppression and mismanagement petition',
      caseNumber: 'CP 56/2025',
      client: meena._id,
      court: 'NCLT',
      status: 'Pending',
      filingDate: new Date('2025-04-09'),
      nextHearingDate: new Date('2026-09-04'),
      notes: 'Reply to company petition due. Board resolutions to be annexed.',
      assignedTo: advocate._id,
      cnrNumber: 'DLNCLT0100562025',
      opposingParty: 'Meena Enterprises minority shareholders',
      caseType: 'Company',
      caseOutcome: 'Ongoing',
      limitationDate: new Date(Date.now() + 6 * 86400000),
      limitationDescription: 'Reply to company petition — 30 days from service',
      lastSyncedAt: new Date(Date.now() - 20 * 86400000),
    },
    {
      title: 'Divorce petition under HMA',
      caseNumber: 'HMA 89/2025',
      client: anita._id,
      court: 'District Court',
      status: 'Active',
      filingDate: new Date('2025-07-22'),
      nextHearingDate: new Date('2026-09-12'),
      notes: 'Mediation failed. Evidence of petitioner scheduled.',
      assignedTo: admin._id,
      opposingParty: 'Rohit Sharma',
      caseType: 'Family',
      caseOutcome: 'Ongoing',
    },
    {
      title: 'Cheque bounce — Section 138 NI Act',
      caseNumber: 'CC 441/2025',
      client: vikram._id,
      court: 'District Court',
      status: 'Order reserved',
      filingDate: new Date('2025-09-30'),
      nextHearingDate: new Date('2026-09-18'),
      notes: 'Accused sought time to settle. Next date for compounding talks.',
      assignedTo: advocate._id,
      opposingParty: 'Ramesh Gupta',
      caseType: 'Cheque bounce',
      caseOutcome: 'Ongoing',
      limitationDate: new Date(Date.now() - 2 * 86400000),
      limitationDescription: 'Limitation for further 138 NI Act complaint against remaining cheques',
    },
  ]);

  await Client.updateOne({ _id: ravi._id }, { $set: { linkedCases: [cs1._id] } });
  await Client.updateOne({ _id: meena._id }, { $set: { linkedCases: [cs2._id] } });
  await Client.updateOne({ _id: anita._id }, { $set: { linkedCases: [cs3._id] } });
  await Client.updateOne({ _id: vikram._id }, { $set: { linkedCases: [cs4._id] } });

  await StatuteReference.insertMany(
    statuteSeed({ cs1: cs1._id, cs2: cs2._id, cs3: cs3._id, cs4: cs4._id })
  );

  await SavedResearch.create({
    user: admin._id,
    title: 'Precedents for CP 56/2025',
    linkedCase: cs2._id,
    items: [
      {
        citation: '',
        title: 'Oppression and mismanagement — Companies Act ss. 241–242 (research notes)',
        court: 'NCLT',
        date: '',
        sourceUrl: '',
        notes: 'Seed folder: add official NCLT / HC authorities as you find them. Do not treat this row as a reported citation.',
        addedAt: new Date(),
      },
    ],
  });

  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const dayOffset = (days) => {
    const d = new Date(today);
    d.setDate(d.getDate() + days);
    return d;
  };

  await Hearing.insertMany([
    { case: cs3._id, date: dayOffset(-5), time: '11:00', court: 'District Court', bench: 'Family Court-II', status: 'Ready', notes: 'Evidence of petitioner partly recorded.', outcome: 'Part-heard', itemNumber: 12 },
    { case: cs1._id, date: dayOffset(-3), time: '10:30', court: 'Delhi HC', bench: 'Court No. 4', status: 'Ready', notes: 'Order passed on interim injunction.', outcome: 'Order passed', itemNumber: 4 },
    { case: cs2._id, date: dayOffset(0), time: '10:30', court: 'NCLT', bench: 'Court-I', status: 'Ready', notes: '', itemNumber: 7 },
    { case: cs1._id, date: dayOffset(0), time: '11:45', court: 'Delhi HC', bench: 'Court No. 4', status: 'Passed Over', notes: '', itemNumber: 18 },
    { case: cs4._id, date: dayOffset(0), time: '14:00', court: 'District Court', bench: 'MM-03', status: 'Adjourned', notes: 'Accused seeks time.', outcome: 'Adjourned', itemNumber: 3 },
    { case: cs4._id, date: dayOffset(1), time: '15:00', court: 'District Court', bench: 'MM-03', status: 'Ready', notes: '' },
    { case: cs3._id, date: dayOffset(8), time: '10:30', court: 'District Court', bench: 'Family Court-II', status: 'Ready', notes: '' },
    { case: cs1._id, date: dayOffset(11), time: '10:30', court: 'Delhi HC', bench: 'Court No. 4', status: 'Ready', notes: '' },
    { case: cs4._id, date: dayOffset(14), time: '14:00', court: 'District Court', bench: 'MM-03', status: 'Ready', notes: '' },
  ]);

  await Case.updateOne({ _id: cs2._id }, { $set: { nextHearingDate: dayOffset(0) } });
  await Case.updateOne({ _id: cs1._id }, { $set: { nextHearingDate: dayOffset(0) } });
  await Case.updateOne({ _id: cs4._id }, { $set: { nextHearingDate: dayOffset(0) } });
  await Case.updateOne({ _id: cs3._id }, { $set: { nextHearingDate: dayOffset(8) } });

  await Draft.insertMany([
    {
      title: 'Legal notice to occupant',
      type: 'template',
      templateName: 'Legal notice',
      linkedCase: cs1._id,
      status: 'Draft',
      createdBy: admin._id,
      content:
        'LEGAL NOTICE\n\nTo the occupant of Flat 4B, Greater Kailash-II.\n\nTake notice that you are called upon to vacate and hand over peaceful possession within 15 days of receipt of this notice, failing which my client shall be constrained to initiate appropriate legal proceedings.\n',
    },
    {
      title: 'Vakalatnama — Anita Sharma',
      type: 'template',
      templateName: 'Vakalatnama',
      linkedCase: cs3._id,
      status: 'Reviewed',
      createdBy: admin._id,
      content:
        'VAKALATNAMA\n\nI, Anita Sharma, do hereby appoint Sharma and Associates as my advocates in HMA 89/2025 pending before the District Court, and authorise them to act, appear and plead on my behalf.\n',
    },
    {
      title: 'Written statement — Meena Enterprises',
      type: 'template',
      templateName: 'Written statement',
      linkedCase: cs2._id,
      status: 'Draft',
      createdBy: advocate._id,
      content:
        'WRITTEN STATEMENT\n\nThe respondent company denies the allegations of oppression. The board acted in the ordinary course of business and in the interest of all shareholders.\n',
    },
  ]);

  const raviChecklist = defaultChecklist();
  raviChecklist[0].checked = true;
  raviChecklist[1].checked = true;
  raviChecklist[2].checked = true;

  const meenaChecklist = defaultChecklist();
  meenaChecklist.forEach((item, i) => {
    item.checked = i < 5;
  });

  await RegistryItem.insertMany([
    {
      client: ravi._id,
      propertyDescription: 'Flat 4B, Greater Kailash-II, New Delhi',
      state: 'Delhi',
      stage: 'Docs prepared',
      deedType: 'Sale',
      checklist: raviChecklist,
    },
    {
      client: meena._id,
      propertyDescription: 'Warehouse B-12, Okhla Industrial Area',
      state: 'Delhi',
      stage: 'Submitted',
      deedType: 'Sale',
      checklist: meenaChecklist,
    },
  ]);

  const raviItr = defaultItrChecklist();
  raviItr[0].checked = true;
  raviItr[1].checked = true;
  raviItr[2].checked = true;
  raviItr[3].checked = true;

  const meenaItr = defaultItrChecklist();
  meenaItr.forEach((item, i) => {
    item.checked = i < 3;
  });

  const anitaItr = defaultItrChecklist();
  anitaItr.forEach((item) => {
    item.checked = true;
  });

  const vikramItr = defaultItrChecklist();
  vikramItr.forEach((item) => {
    item.checked = true;
  });

  await ITRFiling.insertMany([
    {
      client: ravi._id,
      assessmentYear: '2026-27',
      itrType: 'ITR-1',
      stage: 'Docs pending',
      dueDate: new Date('2026-09-15T12:00:00.000Z'),
      notes: 'Awaiting AIS download and bank interest certificates.',
      assignedTo: admin._id,
      checklist: raviItr,
    },
    {
      client: meena._id,
      assessmentYear: '2026-27',
      itrType: 'ITR-3',
      stage: 'Computation in progress',
      dueDate: new Date('2026-09-30T12:00:00.000Z'),
      notes: 'Business income computation with CA. Capital gains schedule pending.',
      assignedTo: advocate._id,
      checklist: meenaItr,
    },
    {
      client: anita._id,
      assessmentYear: '2025-26',
      itrType: 'ITR-2',
      stage: 'Filed',
      dueDate: new Date('2026-07-31T12:00:00.000Z'),
      filedDate: new Date('2026-07-20T12:00:00.000Z'),
      refundAmount: 18400,
      notes: 'Filed; e-verification pending from client.',
      assignedTo: admin._id,
      checklist: anitaItr,
    },
    {
      client: vikram._id,
      assessmentYear: '2025-26',
      itrType: 'ITR-4',
      stage: 'Processed',
      dueDate: new Date('2026-07-31T12:00:00.000Z'),
      filedDate: new Date('2026-07-12T12:00:00.000Z'),
      refundAmount: 6200,
      notes: 'Intimation u/s 143(1) received. Refund processed.',
      assignedTo: advocate._id,
      checklist: vikramItr,
    },
  ]);

  const raviGst = defaultGstChecklist();
  raviGst[0].checked = true;

  const meenaGst = defaultGstChecklist();
  meenaGst.forEach((item, i) => {
    item.checked = i < 3;
  });

  const anitaGst = defaultGstChecklist();
  anitaGst.forEach((item) => {
    item.checked = true;
  });

  const vikramGst = defaultGstChecklist();
  vikramGst.forEach((item) => {
    item.checked = true;
  });

  await GSTFiling.insertMany([
    {
      client: ravi._id,
      gstin: '07AABCR1234A1Z5',
      periodType: 'Monthly',
      period: 'Aug 2026',
      returnType: 'GSTR-1',
      stage: 'Data pending',
      dueDate: new Date('2026-09-11T12:00:00.000Z'),
      notes: 'Sales register for August still incomplete.',
      assignedTo: junior._id,
      checklist: raviGst,
    },
    {
      client: meena._id,
      gstin: '07AADCM5678B1Z2',
      periodType: 'Monthly',
      period: 'Aug 2026',
      returnType: 'GSTR-3B',
      stage: 'Reconciliation',
      dueDate: new Date('2026-09-20T12:00:00.000Z'),
      taxPayable: 186400,
      notes: 'GSTR-2B mismatch on two invoices — follow up with vendors.',
      assignedTo: advocate._id,
      checklist: meenaGst,
    },
    {
      client: anita._id,
      gstin: '07AAFPA9012C1Z8',
      periodType: 'Quarterly',
      period: 'Q1 FY26-27',
      returnType: 'GSTR-3B',
      stage: 'Filed',
      dueDate: new Date('2026-07-24T12:00:00.000Z'),
      filedDate: new Date('2026-07-22T12:00:00.000Z'),
      taxPayable: 12400,
      notes: 'Filed under QRMP. Acknowledgement awaited.',
      assignedTo: admin._id,
      checklist: anitaGst,
    },
    {
      client: vikram._id,
      gstin: '07AABCV3456D1Z3',
      periodType: 'Monthly',
      period: 'FY 2025-26',
      returnType: 'GSTR-9',
      stage: 'Acknowledged',
      dueDate: new Date('2026-12-31T12:00:00.000Z'),
      filedDate: new Date('2026-08-18T12:00:00.000Z'),
      taxPayable: 0,
      notes: 'Annual return acknowledged. No additional liability.',
      assignedTo: advocate._id,
      checklist: vikramGst,
    },
  ]);

  await DocumentFile.insertMany([
    { client: ravi._id, fileName: 'Sale deed — GK-II.pdf', fileType: 'pdf', fileUrl: '/uploads/seed-sale-deed.pdf', fileSize: 1284500, uploadedAt: new Date('2026-07-14T10:00:00'), uploadedBy: admin._id, sharedWithClient: true, case: cs1._id },
    { client: ravi._id, fileName: 'Site plan.jpg', fileType: 'image', fileUrl: '/uploads/seed-site-plan.jpg', fileSize: 842100, uploadedAt: new Date('2026-07-14T10:05:00'), uploadedBy: admin._id },
    { client: ravi._id, fileName: 'Title search note.docx', fileType: 'doc', fileUrl: '/uploads/seed-title-search.docx', fileSize: 186400, uploadedAt: new Date('2026-08-02T12:30:00'), uploadedBy: admin._id },
    { client: meena._id, fileName: 'Board resolution.pdf', fileType: 'pdf', fileUrl: '/uploads/seed-board-resolution.pdf', fileSize: 412000, uploadedAt: new Date('2026-06-20T09:00:00'), uploadedBy: admin._id },
    { client: meena._id, fileName: 'Company master data.pdf', fileType: 'pdf', fileUrl: '/uploads/seed-master-data.pdf', fileSize: 968000, uploadedAt: new Date('2026-06-20T09:10:00'), uploadedBy: admin._id },
    { client: anita._id, fileName: 'Marriage certificate.pdf', fileType: 'pdf', fileUrl: '/uploads/seed-marriage.pdf', fileSize: 534000, uploadedAt: new Date('2025-07-22T11:00:00'), uploadedBy: admin._id },
    { client: anita._id, fileName: 'Mediation report.pdf', fileType: 'pdf', fileUrl: '/uploads/seed-mediation.pdf', fileSize: 276800, uploadedAt: new Date('2026-03-11T15:45:00'), uploadedBy: admin._id },
    { client: vikram._id, fileName: 'Dishonoured cheque.pdf', fileType: 'pdf', fileUrl: '/uploads/seed-cheque.pdf', fileSize: 198400, uploadedAt: new Date('2025-09-28T18:00:00'), uploadedBy: admin._id },
    { client: vikram._id, fileName: 'Bank memo.pdf', fileType: 'pdf', fileUrl: '/uploads/seed-bank-memo.pdf', fileSize: 154200, uploadedAt: new Date('2025-09-28T18:02:00'), uploadedBy: admin._id },
    { client: vikram._id, fileName: 'Demand notice.pdf', fileType: 'pdf', fileUrl: '/uploads/seed-demand.pdf', fileSize: 221000, uploadedAt: new Date('2025-10-08T10:20:00'), uploadedBy: admin._id },
  ]);

  await Delegation.insertMany([
    {
      fromUser: admin._id,
      toUser: junior._id,
      case: cs2._id,
      description: 'Draft and file the written statement in CP 56/2025',
      status: 'Intimated',
    },
    {
      fromUser: admin._id,
      toUser: advocate._id,
      case: cs1._id,
      description: 'Serve notice on the occupant — Greater Kailash-II',
      status: 'Completed',
    },
    {
      fromUser: advocate._id,
      toUser: junior._id,
      case: cs3._id,
      description: 'Collect mediation papers and prepare evidence list for HMA 89/2025',
      status: 'Intimated',
    },
  ]);

  const templates = await TaskTemplate.insertMany([
    {
      name: 'Bail application checklist',
      caseType: 'Criminal',
      items: [
        { label: 'Obtain FIR and remand papers' },
        { label: 'Collect client identity and address proof' },
        { label: 'Draft grounds of bail' },
        { label: 'File vakalatnama' },
        { label: 'Serve notice on APP / IO' },
      ],
    },
    {
      name: 'Civil suit checklist',
      caseType: 'Civil',
      items: [
        { label: 'Title search and document list' },
        { label: 'Draft plaint and valuation' },
        { label: 'Compute court fee' },
        { label: 'File and obtain diary number' },
        { label: 'Serve summons' },
      ],
    },
    {
      name: 'Section 138 NI Act checklist',
      caseType: 'Cheque bounce',
      items: [
        { label: 'Collect dishonoured cheque and memo' },
        { label: 'Issue 15-day legal notice' },
        { label: 'Confirm service / tracking' },
        { label: 'File complaint within limitation' },
        { label: 'Pre-summoning evidence' },
      ],
    },
  ]);

  await Task.insertMany([
    { case: cs1._id, label: 'Title search and document list', completed: true, assignedTo: junior._id },
    { case: cs1._id, label: 'Draft plaint and valuation', completed: true, assignedTo: advocate._id },
    { case: cs1._id, label: 'Compute court fee', completed: false, assignedTo: junior._id, dueDate: dayOffset(3) },
    { case: cs1._id, label: 'Serve summons', completed: false, assignedTo: junior._id, dueDate: dayOffset(10) },
    { case: cs4._id, label: 'Collect dishonoured cheque and memo', completed: true, assignedTo: advocate._id },
    { case: cs4._id, label: 'Issue 15-day legal notice', completed: true, assignedTo: advocate._id },
    { case: cs4._id, label: 'File complaint within limitation', completed: false, assignedTo: advocate._id, dueDate: dayOffset(-2) },
    { case: cs2._id, label: 'Board resolutions to be annexed', completed: false, assignedTo: advocate._id, dueDate: dayOffset(5) },
  ]);

  const hoursAgo = (hours) => new Date(Date.now() - hours * 3600 * 1000);

  await TimeEntry.insertMany([
    {
      case: cs1._id,
      user: admin._id,
      description: 'Conference with client on title chain',
      startTime: hoursAgo(30),
      endTime: hoursAgo(28),
      durationMinutes: 120,
      billable: true,
      hourlyRate: 8000,
      invoiced: false,
    },
    {
      case: cs1._id,
      user: junior._id,
      description: 'Drafting plaint and list of dates',
      startTime: hoursAgo(20),
      endTime: hoursAgo(16),
      durationMinutes: 240,
      billable: true,
      hourlyRate: 3500,
      invoiced: false,
    },
    {
      case: cs4._id,
      user: advocate._id,
      description: 'Section 138 notice and filing conference',
      startTime: hoursAgo(10),
      endTime: hoursAgo(8.5),
      durationMinutes: 90,
      billable: true,
      hourlyRate: 6000,
      invoiced: true,
    },
  ]);

  await Expense.insertMany([
    {
      case: cs1._id,
      description: 'Court fee on plaint',
      category: 'Court fee',
      amount: 12500,
      date: dayOffset(-20),
      billable: true,
      invoiced: false,
      createdBy: admin._id,
    },
    {
      case: cs1._id,
      description: 'Courier of summons papers',
      category: 'Courier',
      amount: 450,
      date: dayOffset(-4),
      billable: true,
      invoiced: false,
      createdBy: junior._id,
    },
    {
      case: cs4._id,
      description: 'Travel to Saket courts',
      category: 'Travel',
      amount: 800,
      date: dayOffset(-1),
      billable: true,
      invoiced: true,
      createdBy: advocate._id,
    },
  ]);

  await Invoice.create({
    client: vikram._id,
    case: cs4._id,
    invoiceNumber: 'INV/2025-26/0001',
    lineItems: [
      { description: 'CC 441/2025 — Section 138 notice and filing conference (1.5 hrs)', quantity: 1.5, rate: 6000, amount: 9000, sourceType: 'time' },
      { description: 'CC 441/2025 — Travel: Travel to Saket courts', quantity: 1, rate: 800, amount: 800, sourceType: 'expense' },
    ],
    gstRate: 18,
    subtotal: 9800,
    gstAmount: 1764,
    total: 11564,
    status: 'Sent',
    dueDate: dayOffset(14),
    createdBy: admin._id,
  });
  await Counter.findByIdAndUpdate('invoice:2025-26', { seq: 1 }, { upsert: true });

  await Notification.insertMany([
    {
      user: admin._id,
      type: 'limitation',
      title: 'Limitation passed — CC 441/2025',
      body: 'Vikram Traders · Cheque bounce — Section 138 NI Act. Limitation for further 138 NI Act complaint against remaining cheques.',
      link: '/limitations',
      read: false,
      meta: { caseId: String(cs4._id), threshold: 'overdue' },
    },
    {
      user: admin._id,
      type: 'limitation',
      title: 'Limitation in 6 days — CP 56/2025',
      body: 'Meena Enterprises · Oppression and mismanagement petition. Reply to company petition — 30 days from service.',
      link: '/limitations',
      read: false,
      meta: { caseId: String(cs2._id), threshold: 7 },
    },
  ]);

  const portalUser = new User({
    name: 'Ravi Kumar',
    email: 'ravi.portal@email.com',
    role: 'client',
    firmName: 'Sharma and Associates',
    linkedClient: ravi._id,
  });
  portalUser.password = 'Password123';
  await portalUser.save();

  await ActivityLog.insertMany([
    {
      actor: admin._id,
      actorName: admin.name,
      action: "marked Draft 'Legal notice — Ravi Kumar' as Reviewed",
      targetType: 'draft',
      targetLabel: 'Legal notice — Ravi Kumar',
      timestamp: hoursAgo(2),
    },
    {
      actor: admin._id,
      actorName: admin.name,
      action: 'uploaded a new document to CP 56/2025',
      targetType: 'document',
      targetLabel: 'CP 56/2025',
      timestamp: hoursAgo(20),
    },
    {
      actor: advocate._id,
      actorName: advocate.name,
      action: "created case 'Cheque bounce — Section 138 NI Act'",
      targetType: 'case',
      targetLabel: 'CC 441/2025',
      timestamp: hoursAgo(30),
    },
    {
      actor: admin._id,
      actorName: admin.name,
      action: "advanced ITR ITR-3 for Meena Enterprises to Computation in progress",
      targetType: 'itr',
      targetLabel: 'Meena Enterprises — ITR-3',
      timestamp: hoursAgo(42),
    },
    {
      actor: junior._id,
      actorName: junior.name,
      action: "advanced GST GSTR-1 for Ravi Kumar to Data pending",
      targetType: 'gst',
      targetLabel: 'Ravi Kumar — GSTR-1',
      timestamp: hoursAgo(54),
    },
    {
      actor: admin._id,
      actorName: admin.name,
      action: "advanced Registry 'Warehouse B-12, Okhla Industrial Area' to Submitted",
      targetType: 'registry',
      targetLabel: 'Warehouse B-12, Okhla Industrial Area',
      timestamp: hoursAgo(70),
    },
  ]);

  console.log('Seed complete.');
  console.log('Staff login:  advocate@sharma.law / Password123');
  console.log('Portal login: ravi.portal@email.com / Password123');
  await disconnectDB();
}

seed().catch((err) => {
  console.error(err);
  mongoose.disconnect().finally(() => process.exit(1));
});

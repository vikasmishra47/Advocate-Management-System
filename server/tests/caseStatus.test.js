process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-please-change';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.NODE_ENV = 'test';
process.env.UPLOAD_DIR = require('path').join(__dirname, '..', 'uploads');

const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../app');
const User = require('../models/User');
const Client = require('../models/Client');
const Case = require('../models/Case');
const { runCaseStatusSync } = require('../jobs/caseStatusSync');
const napixProvider = require('../services/caseStatusProviders/napixProvider');
const { NotConfiguredError } = require('../services/caseStatusProviders/errors');
const { getCauseListSource, getCourtPortal } = require('../utils/constants');

let mongo;
let app;
let token;
let clientId;
let caseId;
let userId;

async function authHeader() {
  return { Authorization: `Bearer ${token}` };
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongo.getUri();
  await mongoose.connect(process.env.MONGO_URI);
  app = createApp();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  delete process.env.CASE_STATUS_PROVIDER;
  delete process.env.NAPIX_API_KEY;
  delete process.env.NAPIX_BASE_URL;
  delete process.env.VENDOR_API_KEY;
  delete process.env.VENDOR_BASE_URL;

  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));

  const user = new User({
    name: 'Vikas Mishra',
    email: 'advocate@sharma.law',
    role: 'admin',
    firmName: 'Sharma and Associates',
  });
  user.password = 'Password123';
  await user.save();
  userId = user._id;

  const login = await request(app).post('/api/v1/auth/login').send({
    email: 'advocate@sharma.law',
    password: 'Password123',
  });
  token = login.body.data.token;

  const client = await Client.create({
    name: 'Ravi Kumar',
    phone: '+91 98765 43210',
    email: 'ravi.kumar@email.com',
    createdBy: user._id,
  });
  clientId = client._id.toString();

  const item = await Case.create({
    title: 'Property title suit',
    caseNumber: 'CS 214/2024',
    client: client._id,
    court: 'Delhi HC',
    status: 'Active',
    filingDate: new Date(),
    assignedTo: user._id,
    cnrNumber: 'DLCT010012342024',
    nextHearingDate: new Date('2026-09-15'),
  });
  caseId = item._id.toString();
});

describe('Case status providers', () => {
  test('GET status-provider defaults to manual', async () => {
    const res = await request(app).get(`/api/v1/cases/${caseId}/status-provider`).set(await authHeader());
    expect(res.status).toBe(200);
    expect(res.body.data.provider).toBe('manual');
    expect(res.body.data.automated).toBe(false);
    expect(res.body.data.needsManual).toBe(true);
    expect(res.body.data.courtPortal.url).toContain('delhihighcourt');
  });

  test('POST /sync with empty body under manual returns needsManual', async () => {
    const res = await request(app).post(`/api/v1/cases/${caseId}/sync`).set(await authHeader()).send({});
    expect(res.status).toBe(200);
    expect(res.body.data.needsManual).toBe(true);
    const item = await Case.findById(caseId);
    expect(item.lastSyncedAt).toBeNull();
  });

  test('POST /sync records a manual check and stamps lastSyncedAt', async () => {
    const res = await request(app)
      .post(`/api/v1/cases/${caseId}/sync`)
      .set(await authHeader())
      .send({
        status: 'Active',
        nextHearingDate: '2026-10-01',
        lastHearingOutcome: 'Adjourned for documents',
        stage: 'Evidence',
      });
    expect(res.status).toBe(200);
    expect(res.body.data.needsManual).toBeUndefined();
    expect(res.body.data.status).toBe('Active');
    expect(res.body.data.lastSyncedAt).toBeTruthy();
    expect(res.body.data.lastSyncedBy.name).toBe('Vikas Mishra');
    expect(res.body.data.orderSheet[res.body.data.orderSheet.length - 1].summary).toContain('Adjourned for documents');
    expect(res.body.data.orderSheet[res.body.data.orderSheet.length - 1].source).toBe('manual');
  });

  test('legacy /ecourts-refresh alias still records a manual update', async () => {
    const res = await request(app)
      .post(`/api/v1/cases/${caseId}/ecourts-refresh`)
      .set(await authHeader())
      .send({ status: 'Order reserved', lastOrder: 'Reserved for orders' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Order reserved');
  });

  test('napix without credentials throws NotConfiguredError and API falls back to manual', async () => {
    await expect(napixProvider.fetchCaseStatus('DLCT010012342024')).rejects.toBeInstanceOf(NotConfiguredError);
    process.env.CASE_STATUS_PROVIDER = 'napix';
    const res = await request(app).post(`/api/v1/cases/${caseId}/sync`).set(await authHeader()).send({});
    expect(res.status).toBe(200);
    expect(res.body.data.needsManual).toBe(true);
    expect(res.body.data.message).toMatch(/NAPIX/i);
  });

  test('scheduled job no-ops under the manual provider', async () => {
    const result = await runCaseStatusSync();
    expect(result.skipped).toBe(true);
    expect(result.reason).toMatch(/manual/);
    const item = await Case.findById(caseId);
    expect(item.lastSyncedAt).toBeNull();
  });

  test('cause-list response includes per-court sources without scraping', async () => {
    const res = await request(app).get('/api/v1/cause-list').set(await authHeader());
    expect(res.status).toBe(200);
    expect(res.body.data.sources).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ court: 'District Court', type: 'manual' }),
        expect.objectContaining({ court: 'Delhi HC', type: 'pdf-link', extract: false }),
      ])
    );
    expect(getCauseListSource('District Court').type).toBe('manual');
    expect(getCourtPortal('District Court').supportsCnrQuery).toBe(false);
  });
});

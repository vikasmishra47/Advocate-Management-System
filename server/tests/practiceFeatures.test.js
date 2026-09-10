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
    hourlyPlaceholder: true,
  });
  caseId = item._id.toString();
});

describe('Billing: time, expenses, invoices', () => {
  test('creates a time entry and lists it', async () => {
    const created = await request(app)
      .post('/api/v1/time-entries')
      .set(await authHeader())
      .send({
        case: caseId,
        description: 'Conference',
        startTime: '2026-09-01T10:00:00.000Z',
        endTime: '2026-09-01T12:00:00.000Z',
        hourlyRate: 8000,
        billable: true,
      });
    expect(created.status).toBe(201);
    expect(created.body.data.durationMinutes).toBe(120);

    const list = await request(app).get('/api/v1/time-entries').set(await authHeader());
    expect(list.body.data).toHaveLength(1);
  });

  test('generates a draft invoice from unbilled time and confirms it', async () => {
    await request(app)
      .post('/api/v1/time-entries')
      .set(await authHeader())
      .send({
        case: caseId,
        description: 'Drafting',
        startTime: '2026-09-01T10:00:00.000Z',
        endTime: '2026-09-01T11:00:00.000Z',
        hourlyRate: 5000,
        billable: true,
      });

    await request(app)
      .post('/api/v1/expenses')
      .set(await authHeader())
      .send({
        case: caseId,
        description: 'Court fee',
        category: 'Court fee',
        amount: 2000,
        date: '2026-09-01',
        billable: true,
      });

    const drafted = await request(app)
      .post('/api/v1/invoices/generate')
      .set(await authHeader())
      .send({ client: clientId, gstRate: 18 });
    expect(drafted.status).toBe(201);
    expect(drafted.body.data.status).toBe('Draft');
    expect(drafted.body.data.invoiceNumber).toMatch(/^INV\//);
    expect(drafted.body.data.lineItems.length).toBe(2);

    const confirmed = await request(app)
      .post(`/api/v1/invoices/${drafted.body.data._id}/confirm`)
      .set(await authHeader());
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.data.status).toBe('Sent');

    const times = await request(app).get('/api/v1/time-entries?invoiced=true').set(await authHeader());
    expect(times.body.data).toHaveLength(1);
  });
});

describe('Conflict check', () => {
  test('warns on a close name match without blocking', async () => {
    const res = await request(app)
      .post('/api/v1/conflict-check')
      .set(await authHeader())
      .send({ name: 'Ravi Kumar' });
    expect(res.status).toBe(200);
    expect(res.body.data.warning).toBe(true);
    expect(res.body.data.matches[0].name).toBe('Ravi Kumar');
  });
});

describe('Limitation alerts', () => {
  test('lists approaching limitation dates with urgency', async () => {
    await Case.findByIdAndUpdate(caseId, {
      limitationDate: new Date(Date.now() + 5 * 86400000),
      limitationDescription: 'Appeal window',
    });
    const res = await request(app).get('/api/v1/limitations').set(await authHeader());
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0].urgency).toBe('urgent');
  });
});

describe('Court fee calculator', () => {
  test('returns a placeholder schedule with disclaimer', async () => {
    const res = await request(app)
      .post('/api/v1/court-fee/calculate')
      .set(await authHeader())
      .send({ claimValue: 500000, state: 'Delhi', suitType: 'Civil suit' });
    expect(res.status).toBe(200);
    expect(res.body.data.fee).toBe(5000);
    expect(res.body.data.note).toMatch(/Court Fees Act/);
  });
});

describe('Portal isolation', () => {
  test('a client user cannot hit staff case routes', async () => {
    const portal = new User({
      name: 'Ravi Kumar',
      email: 'ravi.portal@email.com',
      role: 'client',
      linkedClient: clientId,
    });
    portal.password = 'Password123';
    await portal.save();

    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'ravi.portal@email.com',
      password: 'Password123',
    });
    const portalToken = login.body.data.token;

    const denied = await request(app).get('/api/v1/cases').set({ Authorization: `Bearer ${portalToken}` });
    expect(denied.status).toBe(403);

    const allowed = await request(app)
      .get('/api/v1/portal/cases')
      .set({ Authorization: `Bearer ${portalToken}` });
    expect(allowed.status).toBe(200);
    expect(allowed.body.data[0].caseNumber).toBe('CS 214/2024');
    expect(allowed.body.data[0].notes).toBeUndefined();
  });
});

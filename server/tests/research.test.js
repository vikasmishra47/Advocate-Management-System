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
const SearchHistory = require('../models/SearchHistory');
const StatuteReference = require('../models/StatuteReference');
const research = require('../services/externalData/commercialResearchProvider');
const { NotConfiguredError } = require('../services/externalData/errors');

let mongo;
let app;
let token;
let userId;
let caseId;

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
  delete process.env.RESEARCH_PROVIDER;
  delete process.env.RESEARCH_API_KEY;
  delete process.env.RESEARCH_BASE_URL;
  delete process.env.JUDGMENT_PROVIDER;
  delete process.env.JUDGMENT_API_KEY;
  delete process.env.JUDGMENT_BASE_URL;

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

  const client = await Client.create({
    name: 'Meena Enterprises',
    phone: '+91 98111 22334',
    email: 'legal@meenaent.in',
    address: 'Okhla',
    createdBy: user._id,
  });
  const item = await Case.create({
    title: 'Oppression and mismanagement petition',
    caseNumber: 'CP 56/2025',
    client: client._id,
    court: 'NCLT',
    status: 'Pending',
    filingDate: new Date('2025-04-09'),
    assignedTo: user._id,
    caseType: 'Company',
  });
  caseId = item._id;

  const login = await request(app).post('/api/v1/auth/login').send({
    email: 'advocate@sharma.law',
    password: 'Password123',
  });
  token = login.body.data.token;
});

describe('commercial research provider', () => {
  test('throws NotConfiguredError until env vars are set', async () => {
    expect(research.isConfigured()).toBe(false);
    await expect(research.search('Kesavananda')).rejects.toBeInstanceOf(NotConfiguredError);
    await expect(research.getMetadata('abc')).rejects.toBeInstanceOf(NotConfiguredError);
    await expect(research.getCitedBy('abc')).rejects.toBeInstanceOf(NotConfiguredError);
    await expect(research.getCites('abc')).rejects.toBeInstanceOf(NotConfiguredError);
    expect(research.getProviderInfo().configured).toBe(false);
    expect(research.getProviderInfo().message).toMatch(/subscription/i);
  });

  test('HTTP citator endpoints return NOT_CONFIGURED rather than an empty list', async () => {
    const res = await request(app)
      .get('/api/v1/research/cited-by')
      .query({ caseId: 'vendor-id-1' })
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('NOT_CONFIGURED');
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.data)).toBe(false);
  });
});

describe('search history', () => {
  test('logs each judgment search', async () => {
    const res = await request(app)
      .get('/api/v1/external-data/judgments')
      .query({ q: 'Section 138', courts: 'District Court', party: 'Ramesh Gupta' })
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.research.configured).toBe(false);

    const history = await request(app)
      .get('/api/v1/research/history')
      .set('Authorization', `Bearer ${token}`);
    expect(history.status).toBe(200);
    expect(history.body.data[0].query).toBe('Section 138');
    expect(history.body.data[0].filters.party).toBe('Ramesh Gupta');
    expect(history.body.data[0].resultCount).toBeGreaterThan(0);
    expect(await SearchHistory.countDocuments({ user: userId })).toBe(1);
  });
});

describe('saved research', () => {
  test('creates a folder, adds an item, reorders, and links a case', async () => {
    const created = await request(app)
      .post('/api/v1/research/saved')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Precedents for CP 56/2025', linkedCase: String(caseId) });
    expect(created.status).toBe(201);
    const id = created.body.data._id;

    const first = await request(app)
      .post(`/api/v1/research/saved/${id}/items`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'First authority', court: 'Supreme Court', sourceUrl: 'https://sci.gov.in/a' });
    const second = await request(app)
      .post(`/api/v1/research/saved/${id}/items`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Second authority', court: 'Delhi HC', sourceUrl: 'https://delhihighcourt.nic.in/b' });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    const itemIds = second.body.data.items.map((row) => row._id);
    expect(itemIds).toHaveLength(2);

    const reordered = await request(app)
      .put(`/api/v1/research/saved/${id}/reorder`)
      .set('Authorization', `Bearer ${token}`)
      .send({ itemIds: [itemIds[1], itemIds[0]] });
    expect(reordered.status).toBe(200);
    expect(reordered.body.data.items.map((row) => row.title)).toEqual(['Second authority', 'First authority']);

    const linked = await request(app)
      .get('/api/v1/research/saved')
      .query({ linkedCase: String(caseId) })
      .set('Authorization', `Bearer ${token}`);
    expect(linked.body.data).toHaveLength(1);
    expect(linked.body.data[0].linkedCase._id || linked.body.data[0].linkedCase).toBeTruthy();
  });
});

describe('annotations', () => {
  test('upserts highlights for a document url', async () => {
    const url = 'https://sci.gov.in/judgement/example.pdf';
    const saved = await request(app)
      .put('/api/v1/research/annotations')
      .set('Authorization', `Bearer ${token}`)
      .send({
        documentUrl: url,
        highlights: [{ text: 'Article 32', pageNumber: 2, color: 'gold', note: 'locus' }],
      });
    expect(saved.status).toBe(200);
    expect(saved.body.data.highlights[0].text).toBe('Article 32');

    const loaded = await request(app)
      .get('/api/v1/research/annotations')
      .query({ documentUrl: url })
      .set('Authorization', `Bearer ${token}`);
    expect(loaded.body.data.highlights).toHaveLength(1);
    expect(loaded.body.data.highlights[0].color).toBe('gold');
  });
});

describe('statutes', () => {
  test('lists curated sections and returns related cases', async () => {
    await StatuteReference.create({
      actName: 'Negotiable Instruments Act, 1881',
      sectionNumber: '138',
      sectionTitle: 'Dishonour of cheque',
      sectionText: 'Cheque returned unpaid…',
      relatedCaseIds: [caseId],
    });

    const res = await request(app)
      .get('/api/v1/research/statutes')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].sectionNumber).toBe('138');
    expect(res.body.data[0].relatedCaseIds[0].caseNumber).toBe('CP 56/2025');
  });
});

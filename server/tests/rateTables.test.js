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
const { calculate } = require('../services/stampDutyService');
const rateTableService = require('../services/rateTableService');

let mongo;
let app;
let token;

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

  const login = await request(app).post('/api/v1/auth/login').send({
    email: 'advocate@sharma.law',
    password: 'Password123',
  });
  token = login.body.data.token;
});

describe('rate tables', () => {
  test('GET returns built-in defaults with no lastUpdated', async () => {
    const res = await request(app).get('/api/v1/rate-tables').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.stampDuty.usingDefaults).toBe(true);
    expect(res.body.data.stampDuty.rates.Delhi.dutyRate).toBe(0.06);
    expect(res.body.data.stampDuty.lastUpdated).toBeNull();
  });

  test('PUT requires a source note', async () => {
    const res = await request(app)
      .put('/api/v1/rate-tables/stampDuty')
      .set('Authorization', `Bearer ${token}`)
      .send({ rates: { Delhi: { dutyRate: 0.07, regFeeRate: 0.01 } } });
    expect(res.status).toBe(422);
  });

  test('admin update is reflected in stamp duty calculation', async () => {
    const saved = await request(app)
      .put('/api/v1/rate-tables/stampDuty')
      .set('Authorization', `Bearer ${token}`)
      .send({
        sourceNote: 'Updated per Gazette notification dated 1 April 2026',
        rates: {
          Delhi: { dutyRate: 0.07, regFeeRate: 0.01 },
        },
      });
    expect(saved.status).toBe(200);
    expect(saved.body.data.lastUpdated).toBeTruthy();
    expect(saved.body.data.sourceNote).toMatch(/Gazette/);

    const table = await rateTableService.getTable('stampDuty');
    const result = calculate(1_000_000, 'Delhi', 'Residential', table);
    expect(result.duty).toBe(70000);
    expect(result.usingDefaults).toBe(false);
    expect(result.sourceNote).toMatch(/Gazette/);
  });

  test('paralegal cannot update rates', async () => {
    const junior = new User({
      name: 'Junior',
      email: 'junior@sharma.law',
      role: 'paralegal',
      firmName: 'Sharma and Associates',
    });
    junior.password = 'Password123';
    await junior.save();
    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'junior@sharma.law',
      password: 'Password123',
    });
    const res = await request(app)
      .put('/api/v1/rate-tables/courtFee')
      .set('Authorization', `Bearer ${login.body.data.token}`)
      .send({ sourceNote: 'test', rates: {} });
    expect(res.status).toBe(403);
  });
});

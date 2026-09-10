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

let mongo;
let app;
let token;
let clientId;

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
});

describe('Case CRUD', () => {
  const payload = () => ({
    title: 'Property title suit — Greater Kailash',
    caseNumber: 'CS 214/2024',
    client: clientId,
    court: 'Delhi HC',
    status: 'Active',
    filingDate: '2024-11-18',
    nextHearingDate: '2026-09-15',
    notes: 'Title documents lodged.',
  });

  test('creates, lists, updates, and deletes a case', async () => {
    const created = await request(app).post('/api/v1/cases').set(await authHeader()).send(payload());
    expect(created.status).toBe(201);
    expect(created.body.data.caseNumber).toBe('CS 214/2024');
    expect(created.body.data.client.name).toBe('Ravi Kumar');
    const id = created.body.data._id;

    const list = await request(app).get('/api/v1/cases').set(await authHeader());
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);

    const filtered = await request(app)
      .get('/api/v1/cases')
      .query({ court: 'NCLT' })
      .set(await authHeader());
    expect(filtered.body.data).toHaveLength(0);

    const updated = await request(app)
      .put(`/api/v1/cases/${id}`)
      .set(await authHeader())
      .send({ ...payload(), status: 'Closed', notes: 'Disposed.' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.status).toBe('Closed');

    const removed = await request(app).delete(`/api/v1/cases/${id}`).set(await authHeader());
    expect(removed.status).toBe(200);

    const after = await request(app).get('/api/v1/cases').set(await authHeader());
    expect(after.body.data).toHaveLength(0);
  });

  test('rejects invalid court with 422', async () => {
    const res = await request(app)
      .post('/api/v1/cases')
      .set(await authHeader())
      .send({ ...payload(), court: 'Not a court' });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  test('blocks unauthenticated access', async () => {
    const res = await request(app).get('/api/v1/cases');
    expect(res.status).toBe(401);
  });
});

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
const ActivityLog = require('../models/ActivityLog');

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

  const client = await Client.create({
    name: 'Ravi Kumar',
    phone: '+91 98765 43210',
    email: 'ravi.kumar@email.com',
    createdBy: user._id,
  });

  await Case.create({
    title: 'Property title suit',
    caseNumber: 'CS 214/2024',
    client: client._id,
    court: 'Delhi HC',
    status: 'Active',
    filingDate: new Date(),
    assignedTo: user._id,
  });
});

describe('Dashboard and activity', () => {
  test('health endpoint names LegalHelp', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.data.service).toBe('LegalHelp');
  });

  test('stats include trends, sparklines, and case status', async () => {
    const res = await request(app).get('/api/v1/dashboard/stats').set({ Authorization: `Bearer ${token}` });
    expect(res.status).toBe(200);
    expect(res.body.data.totalCases).toBe(1);
    expect(res.body.data.caseStatus.Active).toBe(1);
    expect(res.body.data.sparklines.totalCases).toHaveLength(14);
    expect(res.body.data.trends).toHaveProperty('hearingsThisWeek');
  });

  test('creating a case writes an activity entry', async () => {
    const client = await Client.findOne();
    const created = await request(app)
      .post('/api/v1/cases')
      .set({ Authorization: `Bearer ${token}` })
      .send({
        title: 'New matter',
        caseNumber: 'CS 1/2026',
        client: client._id.toString(),
        court: 'Delhi HC',
        status: 'Pending',
        filingDate: '2026-09-01',
      });
    expect(created.status).toBe(201);

    const feed = await request(app).get('/api/v1/activity').set({ Authorization: `Bearer ${token}` });
    expect(feed.status).toBe(200);
    expect(feed.body.data[0].targetType).toBe('case');
    expect(feed.body.data[0].actorName).toBe('Vikas Mishra');
    const stored = await ActivityLog.findOne({ targetType: 'case', targetLabel: 'CS 1/2026' });
    expect(stored).toBeTruthy();
  });
});

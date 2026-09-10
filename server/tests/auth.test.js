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

let mongo;
let app;

async function makeUser(overrides = {}) {
  const user = new User({
    name: overrides.name || 'Test Advocate',
    email: overrides.email || 'test@sharma.law',
    role: overrides.role || 'admin',
    firmName: 'Sharma and Associates',
  });
  user.password = overrides.password || 'Password123';
  await user.save();
  return user;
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

afterEach(async () => {
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
});

describe('Auth', () => {
  test('registers a new user and returns a token', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Vikas Mishra',
      email: 'vikas@sharma.law',
      password: 'Password123',
      role: 'admin',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('vikas@sharma.law');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('rejects weak passwords', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Weak',
      email: 'weak@sharma.law',
      password: 'short',
    });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  test('logs in with valid credentials', async () => {
    await makeUser({ email: 'login@sharma.law', password: 'Password123' });
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'login@sharma.law',
      password: 'Password123',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTruthy();
  });

  test('rejects invalid password', async () => {
    await makeUser({ email: 'login@sharma.law', password: 'Password123' });
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'login@sharma.law',
      password: 'wrong-password',
    });
    expect(res.status).toBe(401);
  });

  test('GET /me requires a bearer token', async () => {
    const denied = await request(app).get('/api/v1/auth/me');
    expect(denied.status).toBe(401);

    const user = await makeUser({ email: 'me@sharma.law' });
    const login = await request(app).post('/api/v1/auth/login').send({
      email: user.email,
      password: 'Password123',
    });
    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login.body.data.token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe(user.email);
  });
});

module.exports = { makeUser };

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
    name: overrides.name || 'Vikas Mishra',
    email: overrides.email || 'advocate@sharma.law',
    role: overrides.role || 'admin',
    firmName: overrides.firmName || 'Sharma and Associates',
  });
  user.password = overrides.password || 'Password123';
  await user.save();
  return user;
}

async function login(email = 'advocate@sharma.law', password = 'Password123') {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password });
  return res.body.data.token;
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

describe('Account settings', () => {
  test('GET /users/me returns the profile without a password hash', async () => {
    await makeUser();
    const token = await login();
    const res = await request(app).get('/api/v1/users/me').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('advocate@sharma.law');
    expect(res.body.data.name).toBe('Vikas Mishra');
    expect(res.body.data.firmName).toBe('Sharma and Associates');
    expect(res.body.data.passwordHash).toBeUndefined();
    expect(res.body.data.password).toBeUndefined();
  });

  test('PUT /users/me updates name and firm without a password', async () => {
    await makeUser();
    const token = await login();
    const res = await request(app)
      .put('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Vikas M.', firmName: 'Mishra Chambers' });

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Vikas M.');
    expect(res.body.data.firmName).toBe('Mishra Chambers');
    expect(res.body.data.email).toBe('advocate@sharma.law');
  });

  test('changing email requires the current password', async () => {
    await makeUser();
    const token = await login();
    const denied = await request(app)
      .put('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'vikas@sharma.law' });
    expect(denied.status).toBe(422);

    const wrong = await request(app)
      .put('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'vikas@sharma.law', currentPassword: 'wrong-pass' });
    expect(wrong.status).toBe(401);

    const ok = await request(app)
      .put('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'vikas@sharma.law', currentPassword: 'Password123' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.email).toBe('vikas@sharma.law');
  });

  test('change-password rejects a wrong current password', async () => {
    await makeUser();
    const token = await login();
    const res = await request(app)
      .post('/api/v1/users/me/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'not-the-password',
        newPassword: 'NewSecure@123',
        confirmNewPassword: 'NewSecure@123',
      });
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/current password is incorrect/i);
  });

  test('change-password hashes via the User model and invalidates prior JWTs', async () => {
    await makeUser();
    const token = await login();
    const res = await request(app)
      .post('/api/v1/users/me/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'Password123',
        newPassword: 'NewSecure@123',
        confirmNewPassword: 'NewSecure@123',
      });
    expect(res.status).toBe(200);
    expect(res.body.data.requiresReauth).toBe(true);

    const stale = await request(app).get('/api/v1/users/me').set('Authorization', `Bearer ${token}`);
    expect(stale.status).toBe(401);

    const oldLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'advocate@sharma.law',
      password: 'Password123',
    });
    expect(oldLogin.status).toBe(401);

    const fresh = await request(app).post('/api/v1/auth/login').send({
      email: 'advocate@sharma.law',
      password: 'NewSecure@123',
    });
    expect(fresh.status).toBe(200);

    const me = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${fresh.body.data.token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.passwordHash).toBeUndefined();
  });

  test('new password must differ and meet the strength bar', async () => {
    await makeUser();
    const token = await login();

    const same = await request(app)
      .post('/api/v1/users/me/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'Password123',
        newPassword: 'Password123',
        confirmNewPassword: 'Password123',
      });
    expect(same.status).toBe(422);

    const weak = await request(app)
      .post('/api/v1/users/me/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'Password123',
        newPassword: 'short',
        confirmNewPassword: 'short',
      });
    expect(weak.status).toBe(422);

    const mismatch = await request(app)
      .post('/api/v1/users/me/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'Password123',
        newPassword: 'NewSecure@123',
        confirmNewPassword: 'OtherSecure@123',
      });
    expect(mismatch.status).toBe(422);
  });
});

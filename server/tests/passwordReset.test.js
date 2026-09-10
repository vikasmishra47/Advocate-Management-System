process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-please-change';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.NODE_ENV = 'test';
process.env.UPLOAD_DIR = require('path').join(__dirname, '..', 'uploads');

jest.mock('../services/emailService', () => ({
  sendPasswordResetOtp: jest.fn(async () => ({ sent: true })),
  isConfigured: jest.fn(() => true),
}));

const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../app');
const User = require('../models/User');
const emailService = require('../services/emailService');
const { hashOtp, hashResetToken, MAX_OTP_ATTEMPTS } = require('../utils/passwordReset');

let mongo;
let app;

async function makeUser(overrides = {}) {
  const user = new User({
    name: overrides.name || 'Rahul Mehra',
    email: overrides.email || 'rahul@sharma.law',
    role: overrides.role || 'advocate',
    firmName: 'Sharma and Associates',
  });
  user.password = overrides.password || 'Password123';
  await user.save();
  return user;
}

function lastOtp() {
  const call = emailService.sendPasswordResetOtp.mock.calls.at(-1);
  return call?.[0]?.otp;
}

async function loadResetUser(email) {
  return User.findOne({ email }).select('+passwordResetOtpHash +passwordResetTokenHash +passwordHash');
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
  emailService.sendPasswordResetOtp.mockClear();
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
});

describe('Password reset', () => {
  test('existing user receives a hashed OTP and a generic response', async () => {
    await makeUser({ email: 'rahul@sharma.law' });
    const res = await request(app).post('/api/v1/auth/forgot-password').send({
      email: '  Rahul@sharma.law ',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.message).toMatch(/if an account exists/i);
    expect(res.body.data.otpExpiresAt).toBeTruthy();
    expect(emailService.sendPasswordResetOtp).toHaveBeenCalledTimes(1);

    const otp = lastOtp();
    expect(otp).toMatch(/^\d{6}$/);
    const user = await loadResetUser('rahul@sharma.law');
    expect(user.passwordResetOtpHash).toBe(hashOtp(otp));
    expect(user.passwordResetOtpHash).not.toBe(otp);
    expect(user.role).toBe('advocate');
  });

  test('unknown email returns the same generic response and sends no mail', async () => {
    const res = await request(app).post('/api/v1/auth/forgot-password').send({
      email: 'nobody@example.com',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.message).toMatch(/if an account exists/i);
    expect(emailService.sendPasswordResetOtp).not.toHaveBeenCalled();
    expect(res.body.data).not.toHaveProperty('exists');
    expect(JSON.stringify(res.body).toLowerCase()).not.toMatch(/not (exist|registered)/);
  });

  test('correct OTP returns a one-time reset token', async () => {
    await makeUser({ email: 'rahul@sharma.law' });
    await request(app).post('/api/v1/auth/forgot-password').send({ email: 'rahul@sharma.law' });
    const otp = lastOtp();

    const res = await request(app).post('/api/v1/auth/verify-reset-otp').send({
      email: 'rahul@sharma.law',
      otp,
    });

    expect(res.status).toBe(200);
    expect(res.body.data.resetToken).toHaveLength(64);
    const user = await loadResetUser('rahul@sharma.law');
    expect(user.passwordResetOtpHash).toBeNull();
    expect(user.passwordResetTokenHash).toBe(hashResetToken(res.body.data.resetToken));
    expect(user.passwordResetTokenHash).not.toBe(res.body.data.resetToken);
  });

  test('wrong OTP is rejected and increments attempts', async () => {
    await makeUser({ email: 'rahul@sharma.law' });
    await request(app).post('/api/v1/auth/forgot-password').send({ email: 'rahul@sharma.law' });

    const res = await request(app).post('/api/v1/auth/verify-reset-otp').send({
      email: 'rahul@sharma.law',
      otp: '000000',
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/incorrect/i);
    const user = await loadResetUser('rahul@sharma.law');
    expect(user.passwordResetOtpAttempts).toBe(1);
  });

  test('expired OTP cannot be verified', async () => {
    await makeUser({ email: 'rahul@sharma.law' });
    await request(app).post('/api/v1/auth/forgot-password').send({ email: 'rahul@sharma.law' });
    const otp = lastOtp();
    await User.updateOne(
      { email: 'rahul@sharma.law' },
      { passwordResetOtpExpiresAt: new Date(Date.now() - 1000) }
    );

    const res = await request(app).post('/api/v1/auth/verify-reset-otp').send({
      email: 'rahul@sharma.law',
      otp,
    });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('OTP_EXPIRED');
  });

  test('more than max OTP attempts invalidates the OTP', async () => {
    await makeUser({ email: 'rahul@sharma.law' });
    await request(app).post('/api/v1/auth/forgot-password').send({ email: 'rahul@sharma.law' });
    const otp = lastOtp();

    let last;
    for (let i = 0; i < MAX_OTP_ATTEMPTS; i += 1) {
      last = await request(app).post('/api/v1/auth/verify-reset-otp').send({
        email: 'rahul@sharma.law',
        otp: '111111',
      });
    }

    expect(last.status).toBe(400);
    expect(last.body.code).toBe('OTP_LOCKED');

    const replay = await request(app).post('/api/v1/auth/verify-reset-otp').send({
      email: 'rahul@sharma.law',
      otp,
    });
    expect(replay.status).toBe(400);
    const user = await loadResetUser('rahul@sharma.law');
    expect(user.passwordResetOtpHash).toBeNull();
  });

  test('resend issues a new OTP and invalidates the previous one', async () => {
    await makeUser({ email: 'rahul@sharma.law' });
    await request(app).post('/api/v1/auth/forgot-password').send({ email: 'rahul@sharma.law' });
    const oldOtp = lastOtp();
    await User.updateOne(
      { email: 'rahul@sharma.law' },
      { passwordResetRequestedAt: new Date(Date.now() - 61 * 1000) }
    );

    await request(app).post('/api/v1/auth/resend-reset-otp').send({ email: 'rahul@sharma.law' });
    const newOtp = lastOtp();
    expect(newOtp).not.toBe(oldOtp);

    const stale = await request(app).post('/api/v1/auth/verify-reset-otp').send({
      email: 'rahul@sharma.law',
      otp: oldOtp,
    });
    expect(stale.status).toBe(400);

    const fresh = await request(app).post('/api/v1/auth/verify-reset-otp').send({
      email: 'rahul@sharma.law',
      otp: newOtp,
    });
    expect(fresh.status).toBe(200);
    expect(fresh.body.data.resetToken).toBeTruthy();
  });

  test('verified OTP then a strong password updates credentials only', async () => {
    const original = await makeUser({
      email: 'rahul@sharma.law',
      name: 'Rahul Mehra',
      role: 'advocate',
      password: 'Password123',
    });
    await request(app).post('/api/v1/auth/forgot-password').send({ email: 'rahul@sharma.law' });
    const verified = await request(app).post('/api/v1/auth/verify-reset-otp').send({
      email: 'rahul@sharma.law',
      otp: lastOtp(),
    });
    const token = verified.body.data.resetToken;

    const res = await request(app).post('/api/v1/auth/reset-password').send({
      token,
      password: 'NewSecurePassword@123',
    });
    expect(res.status).toBe(200);

    const user = await loadResetUser('rahul@sharma.law');
    expect(user.role).toBe('advocate');
    expect(user.name).toBe('Rahul Mehra');
    expect(user.email).toBe('rahul@sharma.law');
    expect(String(user._id)).toBe(String(original._id));
    expect(user.passwordResetTokenHash).toBeNull();
    expect(user.passwordResetOtpHash).toBeNull();
    expect(await user.comparePassword('Password123')).toBe(false);
    expect(await user.comparePassword('NewSecurePassword@123')).toBe(true);

    const oldLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'rahul@sharma.law',
      password: 'Password123',
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'rahul@sharma.law',
      password: 'NewSecurePassword@123',
    });
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.data.user.role).toBe('advocate');
  });

  test('reset-password updates passwordChangedAt and rejects prior JWTs', async () => {
    await makeUser({ email: 'rahul@sharma.law' });
    const session = await request(app).post('/api/v1/auth/login').send({
      email: 'rahul@sharma.law',
      password: 'Password123',
    });
    const oldToken = session.body.data.token;

    await request(app).post('/api/v1/auth/forgot-password').send({ email: 'rahul@sharma.law' });
    const verified = await request(app).post('/api/v1/auth/verify-reset-otp').send({
      email: 'rahul@sharma.law',
      otp: lastOtp(),
    });
    const reset = await request(app).post('/api/v1/auth/reset-password').send({
      token: verified.body.data.resetToken,
      password: 'NewSecurePassword@123',
    });
    expect(reset.status).toBe(200);

    const user = await User.findOne({ email: 'rahul@sharma.law' }).select('+passwordChangedAt +passwordHash');
    expect(user.passwordChangedAt).toBeTruthy();
    expect(await user.comparePassword('NewSecurePassword@123')).toBe(true);

    const stale = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${oldToken}`);
    expect(stale.status).toBe(401);
  });

  test('weak password is rejected', async () => {
    await makeUser({ email: 'rahul@sharma.law' });
    await request(app).post('/api/v1/auth/forgot-password').send({ email: 'rahul@sharma.law' });
    const verified = await request(app).post('/api/v1/auth/verify-reset-otp').send({
      email: 'rahul@sharma.law',
      otp: lastOtp(),
    });

    const res = await request(app).post('/api/v1/auth/reset-password').send({
      token: verified.body.data.resetToken,
      password: 'weakpass',
    });
    expect(res.status).toBe(422);
    expect(res.body.code === 'WEAK_PASSWORD' || res.body.message.toLowerCase().includes('password')).toBe(true);
  });

  test('reset token cannot be reused', async () => {
    await makeUser({ email: 'rahul@sharma.law' });
    await request(app).post('/api/v1/auth/forgot-password').send({ email: 'rahul@sharma.law' });
    const verified = await request(app).post('/api/v1/auth/verify-reset-otp').send({
      email: 'rahul@sharma.law',
      otp: lastOtp(),
    });
    const token = verified.body.data.resetToken;

    const first = await request(app).post('/api/v1/auth/reset-password').send({
      token,
      password: 'NewSecurePassword@123',
    });
    expect(first.status).toBe(200);

    const second = await request(app).post('/api/v1/auth/reset-password').send({
      token,
      password: 'AnotherSecure@123',
    });
    expect(second.status).toBe(400);
    expect(second.body.code).toBe('RESET_EXPIRED');
  });

  test('expired reset token is rejected', async () => {
    await makeUser({ email: 'rahul@sharma.law' });
    await request(app).post('/api/v1/auth/forgot-password').send({ email: 'rahul@sharma.law' });
    const verified = await request(app).post('/api/v1/auth/verify-reset-otp').send({
      email: 'rahul@sharma.law',
      otp: lastOtp(),
    });
    await User.updateOne(
      { email: 'rahul@sharma.law' },
      { passwordResetTokenExpiresAt: new Date(Date.now() - 1000) }
    );

    const res = await request(app).post('/api/v1/auth/reset-password').send({
      token: verified.body.data.resetToken,
      password: 'NewSecurePassword@123',
    });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('RESET_EXPIRED');
  });

  test('unknown email OTP verification does not enumerate accounts', async () => {
    const res = await request(app).post('/api/v1/auth/verify-reset-otp').send({
      email: 'ghost@example.com',
      otp: '123456',
    });
    expect(res.status).toBe(400);
    expect(res.body.message.toLowerCase()).not.toMatch(/not (exist|registered)/);
  });
});

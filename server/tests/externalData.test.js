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
const { lookupIFSC, isValidIFSC } = require('../services/externalData/ifscService');
const {
  verifyGSTIN,
  gstinCheckDigit,
  isValidGSTINFormat,
  isChecksumValid,
} = require('../services/externalData/gstinService');
const { lookupCompany, isValidCIN } = require('../services/externalData/mcaService');
const { verifyUdyam, isValidUdyam } = require('../services/externalData/udyamService');
const { searchJudgments } = require('../services/externalData/judgmentSearchService');
const { NotConfiguredError, NotFoundError, ValidationError } = require('../services/externalData/errors');

function validGstin() {
  const first14 = '07AABCU9603R1Z';
  return first14 + gstinCheckDigit(first14);
}

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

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
  delete process.env.GSTIN_PROVIDER;
  delete process.env.GSTIN_API_KEY;
  delete process.env.GSTIN_BASE_URL;
  delete process.env.MCA_PROVIDER;
  delete process.env.MCA_API_KEY;
  delete process.env.MCA_BASE_URL;
  delete process.env.UDYAM_PROVIDER;
  delete process.env.UDYAM_API_KEY;
  delete process.env.UDYAM_BASE_URL;
  delete process.env.JUDGMENT_PROVIDER;
  delete process.env.JUDGMENT_API_KEY;
  delete process.env.JUDGMENT_BASE_URL;
  delete process.env.RESEARCH_PROVIDER;
  delete process.env.RESEARCH_API_KEY;
  delete process.env.RESEARCH_BASE_URL;
  process.env.IFSC_PROVIDER = 'razorpay';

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

describe('IFSC', () => {
  test('rejects malformed codes without calling the network', async () => {
    expect(isValidIFSC('HDFC0000001')).toBe(true);
    await expect(lookupIFSC('NOPE')).rejects.toBeInstanceOf(ValidationError);
  });

  test('maps Razorpay public API JSON', async () => {
    const fetchImpl = jest.fn(async () =>
      jsonResponse(200, {
        BANK: 'HDFC Bank',
        IFSC: 'HDFC0000001',
        BRANCH: 'Mumbai',
        ADDRESS: 'Fort',
        CITY: 'Mumbai',
        STATE: 'Maharashtra',
        DISTRICT: 'Mumbai',
      })
    );
    const result = await lookupIFSC('hdfc0000001', { fetchImpl });
    expect(fetchImpl).toHaveBeenCalled();
    expect(result.bank).toBe('HDFC Bank');
    expect(result.branch).toBe('Mumbai');
    expect(result.source).toBe('razorpay');
  });

  test('throws NotFoundError on 404', async () => {
    const fetchImpl = jest.fn(async () => jsonResponse(404, {}));
    await expect(lookupIFSC('HDFC0000001', { fetchImpl })).rejects.toBeInstanceOf(NotFoundError);
  });

  test('HTTP lookup requires auth and returns the branch', async () => {
    const original = global.fetch;
    global.fetch = jest.fn(async () =>
      jsonResponse(200, { BANK: 'SBI', IFSC: 'SBIN0000001', BRANCH: 'Delhi', CITY: 'Delhi', STATE: 'Delhi', ADDRESS: 'CP' })
    );
    try {
      const res = await request(app)
        .get('/api/v1/external-data/ifsc/SBIN0000001')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.bank).toBe('SBI');
    } finally {
      global.fetch = original;
    }
  });
});

describe('GSTIN', () => {
  test('checksum accepts a correctly computed GSTIN', () => {
    const gstin = validGstin();
    expect(gstin).toHaveLength(15);
    expect(isChecksumValid(gstin)).toBe(true);
    expect(isValidGSTINFormat(gstin)).toBe(true);
    expect(isChecksumValid(gstin.slice(0, 14) + '0')).toBe(false);
  });

  test('throws NotConfiguredError after a valid checksum when no vendor is set', async () => {
    await expect(verifyGSTIN(validGstin())).rejects.toBeInstanceOf(NotConfiguredError);
  });

  test('HTTP returns 503 with NOT_CONFIGURED rather than a fake success', async () => {
    const res = await request(app)
      .get(`/api/v1/external-data/gstin/${validGstin()}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('NOT_CONFIGURED');
    expect(res.body.details.checksumValid).toBe(true);
  });

  test('invalid checksum is 422', async () => {
    const gstin = validGstin();
    const bad = gstin.slice(0, 14) + (gstin[14] === '0' ? '1' : '0');
    const res = await request(app)
      .get(`/api/v1/external-data/gstin/${bad}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  test('licensed provider maps legal name and Active status', async () => {
    process.env.GSTIN_PROVIDER = 'surepass';
    process.env.GSTIN_API_KEY = 'test-key';
    process.env.GSTIN_BASE_URL = 'https://vendor.example';
    const gstin = validGstin();
    const fetchImpl = jest.fn(async () =>
      jsonResponse(200, { legalName: 'Acme Pvt Ltd', status: 'Active', registrationDate: '2018-04-01' })
    );
    const result = await verifyGSTIN(gstin, { fetchImpl });
    expect(result.legalName).toBe('Acme Pvt Ltd');
    expect(result.registrationStatus).toBe('Active');
    expect(result.source).toBe('surepass');
  });
});

describe('MCA', () => {
  test('validates CIN shape', () => {
    expect(isValidCIN('U12345DL2020PTC123456')).toBe(true);
    expect(isValidCIN('bad')).toBe(false);
  });

  test('throws NotConfiguredError — never pretends MCA21 succeeded', async () => {
    await expect(lookupCompany('U12345DL2020PTC123456')).rejects.toBeInstanceOf(NotConfiguredError);
    const res = await request(app)
      .get('/api/v1/external-data/mca/U12345DL2020PTC123456')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('NOT_CONFIGURED');
  });
});

describe('Udyam', () => {
  test('validates number shape', () => {
    expect(isValidUdyam('UDYAM-DL-00-0000001')).toBe(true);
    expect(isValidUdyam('UAM123')).toBe(false);
  });

  test('throws NotConfiguredError when no vendor is set', async () => {
    await expect(verifyUdyam('UDYAM-DL-00-0000001')).rejects.toBeInstanceOf(NotConfiguredError);
  });
});

describe('judgment search', () => {
  test('returns official portal links and does not invent PDFs', async () => {
    const data = await searchJudgments('Kesavananda Bharati');
    expect(data.results.length).toBeGreaterThan(0);
    expect(data.results.every((row) => row.pdfUrl && row.attribution)).toBe(true);
    expect(data.results.some((row) => row.court === 'Supreme Court')).toBe(true);
    expect(data.commercial.configured).toBe(false);
    expect(data.research.configured).toBe(false);
    expect(data.results.every((row) => row.inAppViewable === false)).toBe(true);
    expect(data.results.every((row) => row.judgmentPdfVerified === false)).toBe(true);
    expect(data.disclaimer).toMatch(/does not scrape/i);
  });

  test('HTTP search requires a query', async () => {
    const empty = await request(app)
      .get('/api/v1/external-data/judgments')
      .set('Authorization', `Bearer ${token}`);
    expect(empty.status).toBe(422);

    const res = await request(app)
      .get('/api/v1/external-data/judgments')
      .query({ q: 'Article 32', court: 'Supreme Court' })
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.results[0].kind).toBe('official-search');
    expect(res.body.data.results[0].pdfUrl).toMatch(/sci\.gov\.in/);
    expect(res.body.data.results[0].inAppViewable).toBe(false);
  });

  test('document proxy refuses unverified courts with a typed fallback', async () => {
    const unauth = await request(app).get('/api/v1/judgments/document').query({
      url: 'https://delhihighcourt.nic.in/example.pdf',
      court: 'Delhi HC',
    });
    expect(unauth.status).toBe(401);

    const res = await request(app)
      .get('/api/v1/judgments/document')
      .query({ url: 'https://delhihighcourt.nic.in/example.pdf', court: 'Delhi HC' })
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.reason).toBe('not_verified');
    expect(res.body.fallbackUrl).toBeTruthy();
  });
});

describe('provider status', () => {
  test('IFSC is configured by default; GSTIN/MCA/Udyam are not', async () => {
    const res = await request(app)
      .get('/api/v1/external-data/status')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.ifsc.configured).toBe(true);
    expect(res.body.data.gstin.configured).toBe(false);
    expect(res.body.data.mca.configured).toBe(false);
    expect(res.body.data.udyam.configured).toBe(false);
    expect(res.body.data.judgments.courts.every((c) => c.judgmentPdfVerified === false)).toBe(true);
    expect(res.body.data.research.configured).toBe(false);
  });
});

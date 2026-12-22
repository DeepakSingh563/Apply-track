process.env.NODE_ENV = 'test';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const { normalizeJobUrl, escapeRegex } = require('../src/utils/url');
const { sanitizeObject } = require('../src/middleware/sanitize.middleware');
const { registerSchema, loginSchema } = require('../src/validators/auth.validator');
const { createApplicationSchema } = require('../src/validators/application.validator');
const { createReminderSchema } = require('../src/validators/reminder.validator');

describe('URL Normalization & Regex Escaping', () => {
  it('strips tracking parameters, hashes, and trailing slashes', () => {
    const a = normalizeJobUrl('https://www.example.com/jobs/123/?utm_source=linkedin&ref=abc#top');
    const b = normalizeJobUrl('https://www.example.com/jobs/123');
    assert.equal(a, b);
  });

  it('canonicalizes LinkedIn job view and search URLs', () => {
    const a = normalizeJobUrl('https://www.linkedin.com/jobs/search/?currentJobId=4012345678&keywords=react');
    const b = normalizeJobUrl('https://www.linkedin.com/jobs/view/4012345678/?trackingId=xyz');
    assert.equal(a, b);
    assert.equal(a, 'https://www.linkedin.com/jobs/view/4012345678');
  });

  it('returns null for empty or non-http URLs', () => {
    assert.equal(normalizeJobUrl(''), null);
    assert.equal(normalizeJobUrl('javascript:alert(1)'), null);
  });

  it('escapes regex special characters safely', () => {
    assert.equal(escapeRegex('C++ (React) [SDE]?'), 'C\\+\\+ \\(React\\) \\[SDE\\]\\?');
  });
});

describe('NoSQL Sanitization', () => {
  it('recursively removes $ and dotted keys from objects and arrays', () => {
    const dirty = {
      email: 'alice@example.com',
      $gt: '',
      nested: {
        'role.admin': true,
        $ne: null,
        ok: 'value',
      },
      list: [{ $where: '1==1', name: 'safe' }],
    };
    assert.deepEqual(sanitizeObject(dirty), {
      email: 'alice@example.com',
      nested: { ok: 'value' },
      list: [{ name: 'safe' }],
    });
  });
});

describe('Zod Request Validators', () => {
  it('validates registration password strength and confirmation match', () => {
    const weak = registerSchema.safeParse({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'weak',
      confirmPassword: 'weak',
    });
    assert.equal(weak.success, false);

    const mismatch = registerSchema.safeParse({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123',
      confirmPassword: 'Password456',
    });
    assert.equal(mismatch.success, false);

    const valid = registerSchema.safeParse({
      name: 'Alice Sharma',
      email: 'ALICE@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    assert.equal(valid.success, true);
    assert.equal(valid.data.email, 'alice@example.com');
  });

  it('validates login, application, and reminder payloads', () => {
    assert.equal(loginSchema.safeParse({ email: 'bad', password: '' }).success, false);
    assert.equal(createApplicationSchema.safeParse({ company: '', jobTitle: 'SDE' }).success, false);
    assert.equal(
      createApplicationSchema.safeParse({
        company: 'Acme',
        jobTitle: 'Backend Intern',
        status: 'saved',
        jobUrl: 'https://internshala.com/internship/detail/123',
      }).success,
      true
    );
    assert.equal(
      createReminderSchema.safeParse({ title: 'Follow up', dueAt: 'not-a-date' }).success,
      false
    );
    assert.equal(
      createReminderSchema.safeParse({
        title: 'Follow up',
        type: 'follow-up',
        dueAt: '2026-12-30T10:00:00.000Z',
      }).success,
      true
    );
  });
});

describe('HTTP Middleware, Routing & Auth Guards', () => {
  it('serves root metadata and health check', async () => {
    const root = await request(app).get('/');
    assert.equal(root.status, 200);
    assert.equal(root.body.name, 'ApplyTrack API');

    const health = await request(app).get('/api/v1/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.success, true);
  });

  it('rejects unauthenticated requests on all private routes', async () => {
    const endpoints = [
      ['get', '/api/v1/auth/me'],
      ['get', '/api/v1/applications'],
      ['post', '/api/v1/applications'],
      ['get', '/api/v1/dashboard/stats'],
      ['get', '/api/v1/reminders'],
      ['get', '/api/v1/analytics/overview'],
    ];

    for (const [method, url] of endpoints) {
      const res = await request(app)[method](url);
      assert.equal(res.status, 401, `Expected 401 for ${method.toUpperCase()} ${url}`);
      assert.equal(res.body.success, false);
    }
  });

  it('rejects invalid registration payload with 400 and structured errors', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
      confirmPassword: '456',
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.ok(Array.isArray(res.body.errors));
  });

  it('returns consistent 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });
});

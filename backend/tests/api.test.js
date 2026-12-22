process.env.NODE_ENV = 'test';

const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const { normalizeJobUrl } = require('../src/utils/url');

let mongoServer;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  for (const collection of collections) {
    await collection.deleteMany({});
  }
});

async function registerUser(email = 'alice@example.com', clientType = 'web') {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .set('X-Client-Type', clientType)
    .send({
      name: 'Alice Sharma',
      email,
      password: 'Password123',
      confirmPassword: 'Password123',
      clientType,
    });
  return res;
}

describe('URL Normalization', () => {
  it('strips tracking parameters and trailing slashes', () => {
    const a = normalizeJobUrl('https://www.example.com/jobs/123/?utm_source=linkedin&ref=abc#top');
    const b = normalizeJobUrl('https://www.example.com/jobs/123');
    assert.equal(a, b);
  });

  it('canonicalizes LinkedIn job URLs', () => {
    const a = normalizeJobUrl('https://www.linkedin.com/jobs/search/?currentJobId=4012345678&keywords=react');
    const b = normalizeJobUrl('https://www.linkedin.com/jobs/view/4012345678/?trackingId=xyz');
    assert.equal(a, b);
    assert.equal(a, 'https://www.linkedin.com/jobs/view/4012345678');
  });
});

describe('Health & Auth APIs', () => {
  it('returns API health status', async () => {
    const res = await request(app).get('/api/v1/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  it('registers, prevents duplicate email, logs in, refreshes (with rotation), and logs out', async () => {
    const reg = await registerUser('alice@example.com', 'web');
    assert.equal(reg.status, 201);
    assert.ok(reg.body.data.accessToken);
    assert.equal(reg.body.data.user.passwordHash, undefined);
    assert.ok(reg.headers['set-cookie']);

    const dup = await registerUser('alice@example.com', 'web');
    assert.equal(dup.status, 409);

    const badPass = await request(app).post('/api/v1/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword1',
    });
    assert.equal(badPass.status, 401);

    // Extension login returns refreshToken in JSON body
    const extLogin = await request(app)
      .post('/api/v1/auth/login')
      .set('X-Client-Type', 'extension')
      .send({
        email: 'alice@example.com',
        password: 'Password123',
        clientType: 'extension',
      });
    assert.equal(extLogin.status, 200);
    const oldRefresh = extLogin.body.data.refreshToken;
    assert.ok(oldRefresh);

    // Rotate refresh token
    const refreshed = await request(app)
      .post('/api/v1/auth/refresh')
      .set('X-Client-Type', 'extension')
      .send({ refreshToken: oldRefresh, clientType: 'extension' });
    assert.equal(refreshed.status, 200);
    const newRefresh = refreshed.body.data.refreshToken;
    assert.notEqual(newRefresh, oldRefresh);

    // Reuse detection rejects old revoked token
    const reused = await request(app)
      .post('/api/v1/auth/refresh')
      .set('X-Client-Type', 'extension')
      .send({ refreshToken: oldRefresh, clientType: 'extension' });
    assert.equal(reused.status, 401);
    assert.equal(reused.body.code, 'TOKEN_REUSED');

    // Protected route rejects missing token
    const unauth = await request(app).get('/api/v1/auth/me');
    assert.equal(unauth.status, 401);

    // Logout
    const logout = await request(app).post('/api/v1/auth/logout').send({ refreshToken: newRefresh });
    assert.equal(logout.status, 200);
  });

  it('validates registration password strength and confirmation match', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'weak',
      confirmPassword: 'different',
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });
});

describe('Applications, Isolation, Reminders, Dashboard & Analytics APIs', () => {
  it('supports full application CRUD, duplicate detection, filtering, status history, and cross-user isolation', async () => {
    const alice = await registerUser('alice@example.com');
    const bob = await registerUser('bob@example.com');
    const aliceToken = alice.body.data.accessToken;
    const bobToken = bob.body.data.accessToken;

    const deadline = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
    const followUp = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

    // Create application
    const created = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        company: 'Acme Corp',
        jobTitle: 'Frontend Intern',
        jobUrl: 'https://www.linkedin.com/jobs/view/99887766/?utm_source=feed',
        location: 'Bengaluru',
        jobType: 'internship',
        salary: '₹25,000/mo',
        sourcePlatform: 'LinkedIn',
        status: 'saved',
        deadline,
        followUpDate: followUp,
        notes: 'Referred by senior',
      });
    assert.equal(created.status, 201);
    const appId = created.body.data.application._id;

    // Duplicate detection via check-duplicate endpoint
    const dupCheck = await request(app)
      .get('/api/v1/applications/check-duplicate')
      .query({ url: 'https://www.linkedin.com/jobs/search/?currentJobId=99887766' })
      .set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(dupCheck.status, 200);
    assert.equal(dupCheck.body.data.isDuplicate, true);

    // Prevent accidental duplicate create
    const dupCreate = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        company: 'Acme Corp',
        jobTitle: 'Frontend Intern',
        jobUrl: 'https://www.linkedin.com/jobs/view/99887766',
        status: 'saved',
      });
    assert.equal(dupCreate.status, 409);
    assert.equal(dupCreate.body.code, 'DUPLICATE_APPLICATION');

    // Cross-user isolation: Bob cannot read, update, or delete Alice's application
    const bobRead = await request(app)
      .get(`/api/v1/applications/${appId}`)
      .set('Authorization', `Bearer ${bobToken}`);
    assert.equal(bobRead.status, 404);

    const bobDelete = await request(app)
      .delete(`/api/v1/applications/${appId}`)
      .set('Authorization', `Bearer ${bobToken}`);
    assert.equal(bobDelete.status, 404);

    // Bob's duplicate check does not see Alice's job URL
    const bobDup = await request(app)
      .get('/api/v1/applications/check-duplicate')
      .query({ url: 'https://www.linkedin.com/jobs/view/99887766' })
      .set('Authorization', `Bearer ${bobToken}`);
    assert.equal(bobDup.body.data.isDuplicate, false);

    // Update status generates activity log
    const statusRes = await request(app)
      .patch(`/api/v1/applications/${appId}/status`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ status: 'interview', note: 'Technical round scheduled' });
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.data.application.status, 'interview');
    assert.ok(statusRes.body.data.application.appliedAt);

    // Invalid status rejected
    const badStatus = await request(app)
      .patch(`/api/v1/applications/${appId}/status`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ status: 'hired-magic' });
    assert.equal(badStatus.status, 400);

    // Detail includes activities and linked deadline/follow-up reminders
    const detail = await request(app)
      .get(`/api/v1/applications/${appId}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.data.activities.length, 2);
    assert.equal(detail.body.data.reminders.length, 2);

    // Dashboard stats reflect real DB records
    const stats = await request(app)
      .get('/api/v1/dashboard/stats')
      .set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(stats.status, 200);
    assert.equal(stats.body.data.totalRecords, 1);
    assert.equal(stats.body.data.interviewsScheduled, 1);
    assert.equal(stats.body.data.upcomingDeadlines, 1);
    assert.equal(stats.body.data.pendingFollowUps, 1);

    // Analytics endpoints reflect real DB records
    const overview = await request(app)
      .get('/api/v1/analytics/overview')
      .set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(overview.status, 200);
    assert.equal(overview.body.data.totalInterviews, 1);

    const sources = await request(app)
      .get('/api/v1/analytics/sources')
      .set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(sources.status, 200);
    assert.equal(sources.body.data.items[0].source, 'LinkedIn');

    // Reminder create & complete
    const rem = await request(app)
      .post('/api/v1/reminders')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        applicationId: appId,
        title: 'Revise React hooks',
        type: 'interview',
        dueAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      });
    assert.equal(rem.status, 201);

    const completed = await request(app)
      .patch(`/api/v1/reminders/${rem.body.data.reminder._id}/complete`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ completed: true });
    assert.equal(completed.status, 200);
    assert.equal(completed.body.data.reminder.completed, true);

    // Delete application cascades to reminders and activities
    const del = await request(app)
      .delete(`/api/v1/applications/${appId}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(del.status, 200);

    const remAfter = await request(app)
      .get('/api/v1/reminders')
      .set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(remAfter.body.data.items.length, 0);
  });
});

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { resolve } from 'node:path';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'isolated-test-secret-with-more-than-32-chars';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.MONGOMS_DOWNLOAD_DIR = resolve(process.cwd(), '.cache/mongodb-binaries');
process.env.MONGOMS_VERSION = '7.0.14';

const { default: app } = await import('../src/app.js');
const { default: User } = await import('../src/models/User.js');
const { default: Expense } = await import('../src/models/Expense.js');
const { default: Budget } = await import('../src/models/Budget.js');
let mongo;
let first;
let second;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([User.init(), Expense.init(), Budget.init()]);
  first = request.agent(app);
  second = request.agent(app);
});

after(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

test('auth requires a session, registers once, and rejects duplicate email', async () => {
  assert.equal((await request(app).get('/api/expenses')).status, 401);
  const registration = await first
    .post('/api/auth/register')
    .send({ name: 'Alex Cloud', email: 'alex@example.com', password: 'securepassword1' });
  assert.equal(registration.status, 201);
  assert.match(registration.headers['set-cookie'][0], /HttpOnly/i);
  assert.equal(
    (
      await first
        .post('/api/auth/register')
        .send({ name: 'Alex Cloud', email: 'ALEX@example.com', password: 'securepassword1' })
    ).status,
    409,
  );
  assert.equal((await first.get('/api/auth/me')).body.user.email, 'alex@example.com');
  assert.equal(
    (
      await second
        .post('/api/auth/login')
        .send({ email: 'alex@example.com', password: 'wrong-password' })
    ).status,
    401,
  );
  const login = request.agent(app);
  assert.equal(
    (
      await login
        .post('/api/auth/login')
        .send({ email: 'alex@example.com', password: 'securepassword1' })
    ).status,
    200,
  );
  assert.equal(
    (
      await second
        .post('/api/auth/register')
        .send({ name: 'Morgan Cloud', email: 'morgan@example.com', password: 'securepassword2' })
    ).status,
    201,
  );
});

test('expense validation, CRUD, and account isolation are enforced', async () => {
  const bad = await first.post('/api/expenses').send({ serviceName: 'bad' });
  assert.equal(bad.status, 400);
  const created = await first.post('/api/expenses').send({
    provider: 'AWS',
    serviceName: 'EC2',
    category: 'Compute',
    amount: 12.34,
    currency: 'USD',
    billingDate: '2026-12-02',
    environment: 'Production',
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.expense.amountMinor, 1234);
  const id = created.body.expense._id;
  assert.equal((await second.get(`/api/expenses/${id}`)).status, 404);
  assert.equal(
    (await first.patch(`/api/expenses/${id}`).send({ amount: 25.5 })).body.expense.amountMinor,
    2550,
  );
  assert.equal((await first.delete(`/api/expenses/${id}`)).status, 204);
  assert.equal(await Expense.countDocuments({}), 0);
});

test('dashboard aggregation and budget conflicts use saved records', async () => {
  await first
    .post('/api/expenses')
    .send({
      provider: 'AWS',
      serviceName: 'RDS',
      category: 'Database',
      amount: 60,
      currency: 'USD',
      billingDate: '2026-12-03',
      environment: 'Production',
    })
    .expect(201);
  const period = new Date().toISOString().slice(0, 7);
  const { body } = await first.get(`/api/dashboard/summary?period=${period}`).expect(200);
  assert.equal(body.totalMinor, 6000);
  assert.equal(body.byCategory[0].amountMinor, 6000);
  const budget = { period, scope: 'Overall', amount: 50, currency: 'USD' };
  await first.post('/api/budgets').send(budget).expect(201);
  await first.post('/api/budgets').send(budget).expect(409);
  await first
    .post('/api/budgets')
    .send({ period, scope: 'Database', amount: 75, currency: 'USD', warningThresholds: [70, 90] })
    .expect(201);
  const listed = await first.get(`/api/budgets?period=${period}`).expect(200);
  const overall = listed.body.budgets.find((item) => item.scope === 'Overall');
  const category = listed.body.budgets.find((item) => item.scope === 'Database');
  assert.equal(overall.utilization, 120);
  assert.equal(overall.alert, 'over');
  assert.equal(category.utilization, 80);
  assert.equal(category.alert, 'warning');
});

test('CSV preview reports invalid rows and skips repeated fingerprints', async () => {
  const csv =
    'provider,serviceName,category,amount,currency,billingDate,environment\nAWS,Cache,Storage,4.50,USD,2026-12-04,Staging\nAWS,Broken,Unknown,-2,USD,not-a-date,Production';
  const preview = await first
    .post('/api/imports/preview')
    .send({ filename: 'costs.csv', csv })
    .expect(201);
  assert.equal(preview.body.validRows, 1);
  assert.equal(preview.body.rejectedRows, 1);
  const result = await first
    .post('/api/imports/confirm')
    .send({ importId: preview.body.importId })
    .expect(200);
  assert.deepEqual(
    {
      imported: result.body.imported,
      rejected: result.body.rejected,
      duplicates: result.body.duplicates,
    },
    { imported: 1, rejected: 1, duplicates: 0 },
  );
  const repeated = await first
    .post('/api/imports/preview')
    .send({ filename: 'costs-again.csv', csv })
    .expect(201);
  const repeatedResult = await first
    .post('/api/imports/confirm')
    .send({ importId: repeated.body.importId })
    .expect(200);
  assert.equal(repeatedResult.body.duplicates, 1);
});

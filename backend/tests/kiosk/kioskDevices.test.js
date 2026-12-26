import request from 'supertest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../../src/app.js';
import { config } from '../../src/config/env.js';
import { Company, User, AuditLog } from '../../src/models/index.js';
import { tenantStore } from '../../src/plugins/tenantPlugin.js';

const app = createApp();
const companies = [];
const path = '/api/companies/kiosk-devices';
const info = token => request(app).get('/api/kiosk/info').set('x-kiosk-token', token);
async function actor(company, role) {
  const companyId = String(company._id);
  return tenantStore.run({ companyId }, async () => {
    const user = await User.create({
      companyId, role, fullName: 'Test ' + role, employeeCode: role,
      email: role + company.code + '@example.org', passwordHash: 'dummy',
    });
    return 'Bearer ' + jwt.sign({ companyId, role, userId: String(user._id), employeeCode: role },
      config.jwt.accessSecret, { expiresIn: '5m' });
  });
}

beforeAll(async () => {
  await mongoose.connect(config.mongodb.uri);
  for (const code of ['KIOSK_A', 'KIOSK_B']) {
    companies.push(await Company.create({ name: code, code, taxCode: code }));
  }
});
afterAll(async () => {
  for (const company of companies) {
    const companyId = String(company._id);
    await tenantStore.run({ companyId }, async () => {
      await User.deleteMany({ companyId });
      await AuditLog.deleteMany({ companyId });
    });
    await Company.deleteOne({ _id: companyId });
  }
  await mongoose.disconnect();
});

it('Cấp mã một lần, khóa, cấp lại và mở khóa trong đúng công ty', async () => {
  const ceo = await actor(companies[0], 'CEO');
  const hr = await actor(companies[0], 'HR_MANAGER');
  const employee = await actor(companies[0], 'EMPLOYEE');
  const outsider = await actor(companies[1], 'CEO');
  const create = auth => request(app).post(path).set('Authorization', auth);
  await create(employee).send({ description: 'Sảnh' }).expect(403);
  await create(hr).send({ description: '   ' }).expect(400);
  await create(hr).send({ description: 'Sảnh', isActive: false }).expect(400);
  const result = await create(hr).send({ description: 'Sảnh' }).expect(201);
  expect(result.headers['cache-control']).toContain('no-store');
  const { device, token } = result.body.data;
  expect(device.description).toBe('Sảnh');
  expect(device.kioskSecretTokenHash).toBeUndefined();
  await info(token).expect(200);
  const change = (auth, operation) => request(app).patch(path + '/' + device.deviceId)
    .set('Authorization', auth).send({ operation });
  await change(outsider, 'ROTATE').expect(404);
  await change(employee, 'LOCK').expect(403);
  await change(ceo, 'LOCK').expect(200);
  await info(token).expect(401);
  const rotated = await change(hr, 'ROTATE').expect(200);
  const next = rotated.body.data.token;
  expect(next).not.toBe(token);
  await info(next).expect(401);
  await change(hr, 'UNLOCK').expect(200);
  await info(next).expect(200);
  await info(token).expect(401);
  const settings = await request(app).get('/api/companies/settings').set('Authorization', ceo).expect(200);
  expect(settings.body.data.settings.devices).toEqual([device]);
  const companyId = String(companies[0]._id);
  const logs = await tenantStore.run({ companyId }, () => AuditLog.find({ companyId }).lean().exec());
  expect(logs.filter(log => log.details.operation.startsWith('KIOSK_'))).toHaveLength(4);
  for (const secret of [token, next, 'kioskSecretTokenHash']) {
    expect(JSON.stringify([settings.body, logs])).not.toContain(secret);
  }
});

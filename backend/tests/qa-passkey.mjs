// End-to-end check using Chromium's virtual authenticator and local QA database.
import { chromium } from 'playwright';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.CLIENT_URL = 'http://localhost:5173';
const { createApp } = await import('../src/app.js');
const { User, Company, AuditLog } = await import('../src/models/index.js');
await mongoose.connect('mongodb://127.0.0.1:27017/peopleinsight_device_qa', { serverSelectionTimeoutMS: 5000 });
const app = createApp();
const id = randomUUID().slice(0, 8);
const email = id + '@example.invalid';
const password = randomUUID();
let company, browser;
try {
  company = await Company.create({ code: id, name: 'Passkey QA' });
  await User.findOneAndUpdate({ email }, { $set: {
    email, companyId: company._id, employeeCode: id, fullName: 'QA', role: 'EMPLOYEE',
    passwordHash: await bcrypt.hash(password, 10), isActive: true,
  } }, { skipTenant: true, upsert: true });
  const login = await request(app).post('/api/auth/login').send({ email, password }).expect(200);
  const auth = 'Bearer ' + login.body.data.accessToken;
  const post = path => request(app).post('/api/auth/device/' + path).set('Origin', process.env.CLIENT_URL);
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', { options: {
    protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true,
    isUserVerified: true, automaticPresenceSimulation: true,
  } });
  await page.route('**/*', route => route.fulfill({ contentType: 'text/html', body: '<title>QA</title>' }));
  await page.goto(process.env.CLIENT_URL);
  const registration = (await post('register').set('Authorization', auth).send({ password }).expect(200)).body;
  const response = await page.evaluate(async options => {
    const publicKey = PublicKeyCredential.parseCreationOptionsFromJSON(options);
    return (await navigator.credentials.create({ publicKey })).toJSON();
  }, registration.options);
  await post('register/verify').set('Authorization', auth).send({ id: registration.id, response }).expect(200);
  const challenge = (await post('passkey').send({}).expect(200)).body;
  const assertion = await page.evaluate(async options => {
    const publicKey = PublicKeyCredential.parseRequestOptionsFromJSON(options);
    return (await navigator.credentials.get({ publicKey })).toJSON();
  }, challenge.options);
  const signed = await post('passkey/verify').send({ id: challenge.id, response: assertion }).expect(200);
  assert.equal(signed.body.data.user.email, email);
  await post('register').set('Authorization', auth).send({ password, remove: true }).expect(200);
  console.log('Passkey registration, sign-in and removal passed.');
} finally {
  await browser?.close();
  if (company) {
    await User.deleteMany({ companyId: company._id }, { skipTenant: true });
    await AuditLog.deleteMany({ companyId: company._id }, { skipTenant: true });
    await Company.deleteOne({ _id: company._id });
  }
  await mongoose.disconnect();
}

import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { config } from '../../src/config/env.js';
import { ATTENDANCE_METHODS, ATTENDANCE_STATUS, ROLES } from '../../src/config/constants.js';
import { AttendanceLog, Company, User } from '../../src/models/index.js';
import { tenantStore } from '../../src/plugins/tenantPlugin.js';

describe('CEO company attendance summary', () => {
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const databaseName = `peopleinsight_attendance_summary_${suffix.toLowerCase()}`;
  let app;
  let companyA;
  let companyB;
  let ceoToken;
  let hrManagerToken;
  let otherCeoToken;
  let employeeToken;

  const makeToken = (user) => jwt.sign({
    userId: user._id.toString(),
    companyId: user.companyId.toString(),
    role: user.role,
    employeeCode: user.employeeCode,
  }, config.jwt.accessSecret, { expiresIn: '1h' });

  const createUser = (company, label, role) => User.create({
    companyId: company._id,
    employeeCode: `${label}_${suffix}`,
    fullName: `${label} Test`,
    email: `${label.toLowerCase()}.${suffix}@test.invalid`,
    passwordHash: 'test-hash',
    role,
  });

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) await mongoose.connect(config.mongodb.uri, { dbName: databaseName });
    if (mongoose.connection.name !== databaseName) throw new Error('Attendance summary test must use its isolated test database');
    app = createApp();
    companyA = await Company.create({ name: `Attendance Summary A ${suffix}`, code: `ATT_SUM_A_${suffix}` });
    companyB = await Company.create({ name: `Attendance Summary B ${suffix}`, code: `ATT_SUM_B_${suffix}` });

    await tenantStore.run({ companyId: companyA._id.toString() }, async () => {
      const ceo = await createUser(companyA, 'CEO', ROLES.CEO);
      const hrManager = await createUser(companyA, 'HR', ROLES.HR_MANAGER);
      const checkedInLate = await createUser(companyA, 'LATE', ROLES.EMPLOYEE);
      const checkedOut = await createUser(companyA, 'OUT', ROLES.EMPLOYEE);
      const noRecord = await createUser(companyA, 'NONE', ROLES.EMPLOYEE);
      ceoToken = makeToken(ceo);
      hrManagerToken = makeToken(hrManager);
      employeeToken = makeToken(noRecord);
      const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
      await AttendanceLog.create([
        { companyId: companyA._id, userId: checkedInLate._id, date, method: ATTENDANCE_METHODS.GPS, status: ATTENDANCE_STATUS.VALID, checkInTime: new Date(), isLate: true },
        { companyId: companyA._id, userId: checkedOut._id, date, method: ATTENDANCE_METHODS.FACE, status: ATTENDANCE_STATUS.VALID, checkInTime: new Date(), checkOutTime: new Date(), isLate: false },
        { companyId: companyA._id, userId: ceo._id, date, method: ATTENDANCE_METHODS.GPS, status: ATTENDANCE_STATUS.SUSPICIOUS, checkInTime: new Date(), isLate: true },
      ]);
    });

    await tenantStore.run({ companyId: companyB._id.toString() }, async () => {
      const ceo = await createUser(companyB, 'CEO_OTHER', ROLES.CEO);
      const employee = await createUser(companyB, 'EMP_OTHER', ROLES.EMPLOYEE);
      otherCeoToken = makeToken(ceo);
      await AttendanceLog.create({
        companyId: companyB._id,
        userId: employee._id,
        date: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }),
        method: ATTENDANCE_METHODS.GPS,
        status: ATTENDANCE_STATUS.VALID,
        checkInTime: new Date(),
      });
    });
  });

  afterAll(async () => {
    if (companyA?._id) {
      await tenantStore.run({ companyId: companyA._id.toString() }, async () => {
        await AttendanceLog.deleteMany({ companyId: companyA._id });
        await User.deleteMany({ companyId: companyA._id });
      });
      await Company.deleteOne({ _id: companyA._id });
    }
    if (companyB?._id) {
      await tenantStore.run({ companyId: companyB._id.toString() }, async () => {
        await AttendanceLog.deleteMany({ companyId: companyB._id });
        await User.deleteMany({ companyId: companyB._id });
      });
      await Company.deleteOne({ _id: companyB._id });
    }
    if (mongoose.connection.readyState !== 0 && mongoose.connection.name === databaseName) {
      await mongoose.connection.dropDatabase();
      await mongoose.connection.close();
    }
  });

  it('returns accurate company totals while excluding suspicious records', async () => {
    const response = await request(app).get('/api/attendance/company-today')
      .set('Authorization', `Bearer ${ceoToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ activeEmployees: 5, checkedIn: 2, checkedOut: 1, late: 1, withoutCheckInRecord: 3 });
    expect(response.body.data.date).toBe(new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }));
  });

  it('denies the company-wide endpoint to employees', async () => {
    const response = await request(app).get('/api/attendance/company-today')
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(response.status).toBe(403);
  });

  it('keeps the CEO command summary restricted from HR Manager accounts', async () => {
    const response = await request(app).get('/api/attendance/company-today')
      .set('Authorization', `Bearer ${hrManagerToken}`);
    expect(response.status).toBe(403);
  });

  it('isolates attendance totals by authenticated tenant', async () => {
    const response = await request(app).get('/api/attendance/company-today')
      .set('Authorization', `Bearer ${otherCeoToken}`);
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ activeEmployees: 2, checkedIn: 1, checkedOut: 0, late: 0, withoutCheckInRecord: 1 });
  });
});

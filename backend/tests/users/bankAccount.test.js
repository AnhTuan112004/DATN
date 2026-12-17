import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { config } from '../../src/config/env.js';
import { ROLES } from '../../src/config/constants.js';
import { Company, User, AuditLog } from '../../src/models/index.js';
import { tenantStore } from '../../src/plugins/tenantPlugin.js';
import { getEmployeeBankAccount, updateEmployeeBankAccount } from '../../src/services/bankAccountService.js';

describe('Thông tin tài khoản nhận lương theo quyền', () => {
  let app;
  let company;
  let ceo, hr, manager, employee;
  let employeeToken, managerToken, hrToken, ceoToken;
  let openedDatabase = false;
  const originalKey = process.env.BANK_ACCOUNT_ENCRYPTION_KEY;
  const originalRefreshSecret = process.env.JWT_REFRESH_SECRET;
  const testKey = Buffer.alloc(32, 73).toString('base64');
  const suffix = Date.now();

  const tokenFor = (user) => jwt.sign({
    userId: user._id.toString(),
    companyId: user.companyId.toString(),
    role: user.role,
    employeeCode: user.employeeCode,
  }, config.jwt.accessSecret, { expiresIn: '1h' });

  beforeAll(async () => {
    process.env.BANK_ACCOUNT_ENCRYPTION_KEY = testKey;
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(config.mongodb.uri);
      openedDatabase = true;
    }
    app = createApp();
    company = await Company.create({ name: `Bank Test ${suffix}`, code: `BANK_${suffix}` });
    await tenantStore.run({ companyId: company._id }, async () => {
      ceo = await User.create({ companyId: company._id, employeeCode: `BK${suffix}1`, fullName: 'CEO Bank Test', email: `ceo${suffix}@bank.test`, passwordHash: 'hash', role: ROLES.CEO });
      hr = await User.create({ companyId: company._id, employeeCode: `BK${suffix}2`, fullName: 'HR Bank Test', email: `hr${suffix}@bank.test`, passwordHash: 'hash', role: ROLES.HR_MANAGER });
      manager = await User.create({ companyId: company._id, employeeCode: `BK${suffix}3`, fullName: 'Manager Bank Test', email: `manager${suffix}@bank.test`, passwordHash: 'hash', role: ROLES.MANAGER });
      employee = await User.create({ companyId: company._id, employeeCode: `BK${suffix}4`, fullName: 'Employee Bank Test', email: `employee${suffix}@bank.test`, passwordHash: 'hash', role: ROLES.EMPLOYEE, managerId: manager._id });
    });
    employeeToken = tokenFor(employee);
    managerToken = tokenFor(manager);
    hrToken = tokenFor(hr);
    ceoToken = tokenFor(ceo);
  });

  afterAll(async () => {
    if (company) {
      await tenantStore.run({ companyId: company._id }, async () => {
        await AuditLog.deleteMany({ companyId: company._id });
        await User.deleteMany({ companyId: company._id });
      });
      await Company.deleteOne({ _id: company._id });
    }
    if (originalKey === undefined) delete process.env.BANK_ACCOUNT_ENCRYPTION_KEY;
    else process.env.BANK_ACCOUNT_ENCRYPTION_KEY = originalKey;
    if (openedDatabase) await mongoose.connection.close();
  });

  test('HR cập nhật tài khoản cho nhân viên; dữ liệu lưu ở DB đã mã hóa', async () => {
    const accountNumber = '001234567890';
    const saved = await request(app)
      .put(`/api/users/${employee._id}/bank-account`)
      .set('Authorization', `Bearer ${hrToken}`)
      .send({ bankName: 'Vietcombank', accountHolderName: 'Employee Bank Test', accountNumber });

    expect(saved.status).toBe(200);
    expect(saved.body.data.accountNumber).toBe(accountNumber);
    expect(saved.body.data.last4).toBe('7890');

    const selfWrite = await request(app)
      .put(`/api/users/${employee._id}/bank-account`)
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ bankName: 'Other Bank', accountHolderName: 'Employee Bank Test', accountNumber: '111122223333' });
    expect(selfWrite.status).toBe(403);

    await tenantStore.run({ companyId: company._id }, async () => {
      const raw = await User.findById(employee._id).select('+bankAccount');
      expect(raw.bankAccount.accountNumberCipher).not.toBe(accountNumber);
      expect(raw.bankAccount.accountHolderCipher).not.toBe('Employee Bank Test');
      const ordinary = await User.findById(employee._id);
      expect(ordinary.bankAccount).toBeUndefined();
    });
  });

  test('Quản lý và CEO không thể cập nhật; HR xem được và lần xem được ghi audit', async () => {
    const denied = await request(app)
      .get(`/api/users/${employee._id}/bank-account`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(denied.status).toBe(403);

    const ceoWrite = await request(app)
      .put(`/api/users/${employee._id}/bank-account`)
      .set('Authorization', `Bearer ${ceoToken}`)
      .send({ bankName: 'Other Bank', accountHolderName: 'Employee Bank Test', accountNumber: '111122223333' });
    expect(ceoWrite.status).toBe(403);

    const allowed = await request(app)
      .get(`/api/users/${employee._id}/bank-account`)
      .set('Authorization', `Bearer ${hrToken}`);
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.accountNumber).toBe('001234567890');

    await tenantStore.run({ companyId: company._id }, async () => {
      const audit = await AuditLog.findOne({ userId: hr._id, targetUserId: employee._id, action: 'VIEW_BANK_ACCOUNT' });
      expect(audit).toBeDefined();
      expect(JSON.stringify(audit.details)).not.toContain('001234567890');
    });
  });

  test('Từ chối số tài khoản sai định dạng', async () => {
    const res = await request(app)
      .put(`/api/users/${employee._id}/bank-account`)
      .set('Authorization', `Bearer ${hrToken}`)
      .send({ bankName: 'Vietcombank', accountHolderName: 'Employee Bank Test', accountNumber: '12-ABC' });
    expect(res.status).toBe(400);
  });

  test('Có thể mã hóa bằng khóa dẫn xuất riêng khi môi trường chưa đặt khóa ngân hàng chuyên dụng', async () => {
    delete process.env.BANK_ACCOUNT_ENCRYPTION_KEY;
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-used-only-for-key-derivation-123456';
    try {
      await tenantStore.run({ companyId: company._id }, async () => {
        await updateEmployeeBankAccount(ceo._id, company._id, {
          bankName: 'Techcombank', accountHolderName: 'CEO Bank Test', accountNumber: '998877665544',
        }, ceo);
        const decrypted = await getEmployeeBankAccount(ceo._id, company._id, hr);
        expect(decrypted.accountNumber).toBe('998877665544');
      });
    } finally {
      if (originalKey === undefined) process.env.BANK_ACCOUNT_ENCRYPTION_KEY = testKey;
      else process.env.BANK_ACCOUNT_ENCRYPTION_KEY = originalKey;
      if (originalRefreshSecret === undefined) delete process.env.JWT_REFRESH_SECRET;
      else process.env.JWT_REFRESH_SECRET = originalRefreshSecret;
    }
  });
});

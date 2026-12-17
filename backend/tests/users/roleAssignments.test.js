import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { config } from '../../src/config/env.js';
import { ROLES } from '../../src/config/constants.js';
import { AuditLog, AttendanceLog, Company, Department, LeaveRequest, User } from '../../src/models/index.js';
import { tenantStore } from '../../src/plugins/tenantPlugin.js';

describe('Quyền chuyên trách theo nhiệm vụ và phạm vi', () => {
  let app;
  let company;
  let ceo;
  let hrbp;
  let deptA;
  let deptB;
  let people;
  let ceoToken;
  let hrbpToken;
  let assignmentId;
  let openedDatabase = false;
  const suffix = Date.now();
  const sessions = new Map();

  const tokenFor = (user) => jwt.sign({
    userId: user._id.toString(),
    companyId: company._id.toString(),
    role: user.role,
    employeeCode: user.employeeCode,
    sessionId: sessions.get(user._id.toString()),
  }, config.jwt.accessSecret, { expiresIn: '1h' });

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(config.mongodb.uri);
      openedDatabase = true;
    }
    app = createApp();
    company = await Company.create({ name: `Role Scope ${suffix}`, code: `ROLE_${suffix}` });
    await tenantStore.run({ companyId: company._id }, async () => {
      deptA = await Department.create({ companyId: company._id, name: 'Vận hành', code: `OPS${suffix}` });
      deptB = await Department.create({ companyId: company._id, name: 'Kinh doanh', code: `SALES${suffix}` });
      ceo = await User.create({ companyId: company._id, employeeCode: `RC${suffix}1`, fullName: 'CEO kiểm thử', email: `ceo${suffix}@role.test`, passwordHash: 'hash', role: ROLES.CEO });
      hrbp = await User.create({ companyId: company._id, employeeCode: `RC${suffix}2`, fullName: 'HRBP kiểm thử', email: `hrbp${suffix}@role.test`, passwordHash: 'hash', role: ROLES.EMPLOYEE, departmentId: deptB._id });
      people = await Promise.all(['A1', 'A2', 'B1'].map((code, index) => User.create({
        companyId: company._id,
        employeeCode: `RC${suffix}${code}`,
        fullName: `Nhân viên ${code}`,
        email: `${code.toLowerCase()}${suffix}@role.test`,
        passwordHash: 'hash',
        role: ROLES.EMPLOYEE,
        departmentId: index < 2 ? deptA._id : deptB._id,
      })));

      for (const user of [ceo, hrbp, ...people]) {
        const family = new mongoose.Types.ObjectId().toString();
        sessions.set(user._id.toString(), family);
        await User.updateOne({ _id: user._id }, { $push: { refreshTokens: {
          token: `test-${family}`,
          family,
          deviceId: 'test',
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
          rotatedAt: null,
        } } });
      }
    });
    ceoToken = tokenFor(ceo);
    hrbpToken = tokenFor(hrbp);
  });

  afterAll(async () => {
    if (company) {
      await tenantStore.run({ companyId: company._id }, async () => {
        await AuditLog.deleteMany({ companyId: company._id });
        await AttendanceLog.deleteMany({ companyId: company._id });
        await LeaveRequest.deleteMany({ companyId: company._id });
        await User.deleteMany({ companyId: company._id });
        await Department.deleteMany({ companyId: company._id });
      });
      await Company.deleteOne({ _id: company._id });
    }
    if (openedDatabase) await mongoose.connection.close();
  });

  test('CEO cấp HRBP theo phòng ban; danh sách chỉ trả về nhân sự trong đúng phạm vi', async () => {
    const grant = await request(app)
      .post(`/api/users/${hrbp._id}/role-assignments`)
      .set('Authorization', `Bearer ${ceoToken}`)
      .send({ role: 'HR_BUSINESS_PARTNER', scopeType: 'DEPARTMENT', departmentIds: [deptA._id.toString()], reason: 'Phụ trách nhân sự khối vận hành' });
    expect(grant.status).toBe(201);
    assignmentId = grant.body.data._id;

    const visible = await request(app).get('/api/users').set('Authorization', `Bearer ${hrbpToken}`);
    expect(visible.status).toBe(200);
    expect(visible.body.users).toHaveLength(2);
    expect(visible.body.users.every((person) => person.departmentId._id === deptA._id.toString())).toBe(true);
  });

  test('Nhân viên thông thường chỉ xem được hồ sơ của chính mình qua API danh sách', async () => {
    const employeeToken = tokenFor(people[0]);
    const visible = await request(app).get('/api/users').set('Authorization', `Bearer ${employeeToken}`);
    expect(visible.status).toBe(200);
    expect(visible.body.users).toHaveLength(1);
    expect(visible.body.users[0]._id).toBe(people[0]._id.toString());
  });

  test('HRBP chỉ xem đơn từ trong phòng ban được giao và bị chặn khi mở đơn ngoài phạm vi', async () => {
    const scopedRequest = await tenantStore.run({ companyId: company._id }, () => LeaveRequest.create({
      companyId: company._id, userId: people[0]._id, type: 'ANNUAL', status: 'PENDING',
      startDate: new Date('2026-12-21'), endDate: new Date('2026-12-21'), durationDays: 1, reason: 'Bản ghi kiểm thử phạm vi HRBP',
    }));
    const outsideRequest = await tenantStore.run({ companyId: company._id }, () => LeaveRequest.create({
      companyId: company._id, userId: people[2]._id, type: 'ANNUAL', status: 'PENDING',
      startDate: new Date('2026-12-22'), endDate: new Date('2026-12-22'), durationDays: 1, reason: 'Bản ghi kiểm thử ngoài phạm vi',
    }));

    const list = await request(app).get('/api/leave-requests').set('Authorization', `Bearer ${hrbpToken}`);
    expect(list.status).toBe(200);
    expect(list.body.items.map((item) => item._id)).toContain(scopedRequest._id.toString());
    expect(list.body.items.map((item) => item._id)).not.toContain(outsideRequest._id.toString());

    const outsideDetail = await request(app).get(`/api/leave-requests/${outsideRequest._id}`).set('Authorization', `Bearer ${hrbpToken}`);
    expect(outsideDetail.status).toBe(403);
  });

  test('HRBP xem tổng hợp chấm công giới hạn đúng phòng ban, không phải toàn công ty', async () => {
    const summary = await request(app).get('/api/attendance/company-today').set('Authorization', `Bearer ${hrbpToken}`);
    expect(summary.status).toBe(200);
    expect(summary.body.data.activeEmployees).toBe(2);
  });

  test('Từ chối cấp quyền không đúng phạm vi, tự cấp quyền và cấp quyền bởi HR', async () => {
    const scopedPayroll = await request(app)
      .post(`/api/users/${people[0]._id}/role-assignments`)
      .set('Authorization', `Bearer ${ceoToken}`)
      .send({ role: 'PAYROLL_SPECIALIST', scopeType: 'DEPARTMENT', departmentIds: [deptA._id.toString()], reason: 'Phụ trách bảng lương phòng ban' });
    expect(scopedPayroll.status).toBe(400);

    const selfGrant = await request(app)
      .post(`/api/users/${ceo._id}/role-assignments`)
      .set('Authorization', `Bearer ${ceoToken}`)
      .send({ role: 'AUDITOR', scopeType: 'COMPANY', departmentIds: [], reason: 'Không được tự cấp quyền' });
    expect(selfGrant.status).toBe(400);

    const nonCeoGrant = await request(app)
      .post(`/api/users/${people[0]._id}/role-assignments`)
      .set('Authorization', `Bearer ${hrbpToken}`)
      .send({ role: 'RECRUITER', scopeType: 'COMPANY', departmentIds: [], reason: 'Không đủ thẩm quyền cấp quyền' });
    expect(nonCeoGrant.status).toBe(403);
  });

  test('CEO thu hồi được quyền và cả cấp lẫn thu hồi đều được ghi nhật ký', async () => {
    const revoke = await request(app)
      .delete(`/api/users/${hrbp._id}/role-assignments/${assignmentId}`)
      .set('Authorization', `Bearer ${ceoToken}`);
    expect(revoke.status).toBe(200);
    expect(revoke.body.data.active).toBe(false);

    await tenantStore.run({ companyId: company._id }, async () => {
      const logs = await AuditLog.find({ targetUserId: hrbp._id }).sort({ timestamp: 1 }).lean();
      expect(logs.map((entry) => entry.action)).toEqual(['ASSIGN_ENTERPRISE_ROLE', 'REVOKE_ENTERPRISE_ROLE']);
      const user = await User.findById(hrbp._id).select('+roleAssignments').lean();
      expect(user.roleAssignments[0].active).toBe(false);
    });
  });
});

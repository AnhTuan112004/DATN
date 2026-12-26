import { enrollFace, getFaceStatus, reviewFaceEnrollment } from '../../src/services/faceEnrollmentService.js';
import { encryptDescriptors } from '../../src/models/FaceTemplate.js';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { config } from '../../src/config/env.js';
import { ROLES, AUDIT_ACTIONS } from '../../src/config/constants.js';
import { Company, User, FaceTemplate, AuditLog } from '../../src/models/index.js';
import { tenantStore } from '../../src/plugins/tenantPlugin.js';

describe('Biometric Face Enrollment & Consent (Luật BVDLCN 91/2025/QH15)', () => {
  let app;
  let companyA;
  let companyB;
  let hrTokenA;
  let employeeTokenA;
  let managerTokenA;
  let hrTokenB;

  let hrUserA;
  let employeeUserA;
  let managerUserA;
  let hrUserB;

  // Tạo mẫu 3 vector 128-d hợp lệ
  const validDescriptors = [
    Array.from({ length: 128 }, (_, i) => 0.1 + (i % 10) * 0.05),
    Array.from({ length: 128 }, (_, i) => 0.12 + (i % 10) * 0.05),
    Array.from({ length: 128 }, (_, i) => 0.11 + (i % 10) * 0.05),
  ];

  const generateAuthToken = (user) => {
    return jwt.sign(
      {
        userId: user._id.toString(),
        companyId: user.companyId.toString(),
        role: user.role,
        employeeCode: user.employeeCode,
      },
      config.jwt.accessSecret,
      { expiresIn: '1h' }
    );
  };

  let openedDatabase = false;
  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(config.mongodb.uri);
      openedDatabase = true;
    }
    app = createApp();

    // 1. Khởi tạo 2 công ty để test multi-tenancy
    companyA = await Company.create({
      name: 'Công ty Face Enrollment Test A',
      code: `COMP_FACE_A_${Date.now()}`,
      taxCode: `TAX_FA_${Date.now()}`,
    });

    companyB = await Company.create({
      name: 'Công ty Face Enrollment Test B',
      code: `COMP_FACE_B_${Date.now()}`,
      taxCode: `TAX_FB_${Date.now()}`,
    });

    // 2. Tạo users cho Công ty A
    await tenantStore.run({ companyId: companyA._id.toString() }, async () => {
      hrUserA = await User.create({
        companyId: companyA._id,
        employeeCode: 'NV_HR_A',
        fullName: 'Nguyễn Thị HR',
        email: `hr_a_${Date.now()}@test.com`,
        passwordHash: 'dummy_hash',
        role: ROLES.HR_MANAGER,
      });

      employeeUserA = await User.create({
        companyId: companyA._id,
        employeeCode: 'NV_EMP_A',
        fullName: 'Trần Văn Nhân Viên',
        email: `emp_a_${Date.now()}@test.com`,
        passwordHash: 'dummy_hash',
        role: ROLES.EMPLOYEE,
      });

      managerUserA = await User.create({
        companyId: companyA._id,
        employeeCode: 'NV_MGR_A',
        fullName: 'Lê Quản Lý',
        email: `mgr_a_${Date.now()}@test.com`,
        passwordHash: 'dummy_hash',
        role: ROLES.MANAGER,
      });
    });

    // 3. Tạo user cho Công ty B
    await tenantStore.run({ companyId: companyB._id.toString() }, async () => {
      hrUserB = await User.create({
        companyId: companyB._id,
        employeeCode: 'NV_HR_B',
        fullName: 'Phạm HR Công Ty B',
        email: `hr_b_${Date.now()}@test.com`,
        passwordHash: 'dummy_hash',
        role: ROLES.HR_MANAGER,
      });
    });

    hrTokenA = generateAuthToken(hrUserA);
    employeeTokenA = generateAuthToken(employeeUserA);
    managerTokenA = generateAuthToken(managerUserA);
    hrTokenB = generateAuthToken(hrUserB);
  });

  afterAll(async () => {
    if (companyA) {
      await FaceTemplate.deleteMany({ companyId: companyA._id });
      await User.deleteMany({ companyId: companyA._id });
      await AuditLog.deleteMany({ companyId: companyA._id });
      await Company.deleteOne({ _id: companyA._id });
    }
    if (companyB) {
      await FaceTemplate.deleteMany({ companyId: companyB._id });
      await User.deleteMany({ companyId: companyB._id });
      await AuditLog.deleteMany({ companyId: companyB._id });
      await Company.deleteOne({ _id: companyB._id });
    }
  });

  afterAll(async () => {
    if (openedDatabase) await mongoose.connection.close();
  });

  it('1. Trả về trạng thái chưa đăng ký khi nhân viên chưa lấy mẫu khuôn mặt', async () => {
    const res = await request(app)
      .get(`/api/users/${employeeUserA._id}/face-status`)
      .set('Authorization', `Bearer ${employeeTokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.hasFaceRegistered).toBe(false);
    expect(res.body.data.sampleCount).toBe(0);
    expect(res.body.data.consent).toBeNull();
  });

  it('Từ chối ngay cả khi chỉ hai trong ba mẫu giống hệt nhau', async () => {
    const descriptors = [validDescriptors[0], validDescriptors[1], validDescriptors[0]];
    await request(app).post('/api/users/' + employeeUserA._id + '/face-enrollment')
      .set('Authorization', 'Bearer ' + employeeTokenA)
      .send({ descriptors, hasConsent: true, subjectConsentConfirmed: true, hrWitnessConfirmed: false })
      .expect(422);
  });

  it('Từ chối một bộ mẫu có khuôn mặt không nhất quán', async () => {
    const descriptors = [...validDescriptors.slice(0, 2), Array(128).fill(-0.2)];
    await request(app).post('/api/users/' + employeeUserA._id + '/face-enrollment')
      .set('Authorization', 'Bearer ' + employeeTokenA)
      .send({ descriptors, hasConsent: true, subjectConsentConfirmed: true, hrWitnessConfirmed: false })
      .expect(422);
  });

  it('2. Nhân viên gửi yêu cầu đăng ký; mẫu phải chờ CEO/HR duyệt mới được dùng', async () => {
    const res = await request(app)
      .post(`/api/users/${employeeUserA._id}/face-enrollment`)
      .set('Authorization', `Bearer ${employeeTokenA}`)
      .send({
        descriptors: validDescriptors,
        hasConsent: true,
        subjectConsentConfirmed: true,
        hrWitnessConfirmed: true,
        consentPolicyVersion: 'v2026.1',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.pendingApproval).toBe(true);
    expect(res.body.data.hasFaceRegistered).toBe(false);

    const status = await request(app)
      .get(`/api/users/${employeeUserA._id}/face-status`)
      .set('Authorization', `Bearer ${employeeTokenA}`);
    expect(status.body.data.hasFaceRegistered).toBe(false);
    expect(status.body.data.pendingRequest.status).toBe('PENDING');
  });

  it('3. Từ chối Manager lấy mẫu khuôn mặt (Chỉ CEO & HR Manager)', async () => {
    const res = await request(app)
      .post(`/api/users/${employeeUserA._id}/face-enrollment`)
      .set('Authorization', `Bearer ${managerTokenA}`)
      .send({
        descriptors: validDescriptors,
        hasConsent: true,
        subjectConsentConfirmed: true,
        hrWitnessConfirmed: true,
      });

    expect(res.status).toBe(403);
  });

  it('4. Từ chối đăng ký khi không có sự đồng ý minh thị (hasConsent = false) theo Điều 13 Luật BVDLCN', async () => {
    const res = await request(app)
      .post(`/api/users/${employeeUserA._id}/face-enrollment`)
      .set('Authorization', `Bearer ${hrTokenA}`)
      .send({
        descriptors: validDescriptors,
        hasConsent: false,
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('Từ chối lấy mẫu nếu nhân viên chưa trực tiếp xác nhận hoặc HR chưa làm chứng', async () => {
    const res = await request(app)
      .post(`/api/users/${employeeUserA._id}/face-enrollment`)
      .set('Authorization', `Bearer ${hrTokenA}`)
      .send({ descriptors: validDescriptors, hasConsent: true, hrWitnessConfirmed: true });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/nhân viên cần trực tiếp xác nhận/i);
  });

  it('5. Từ chối khi số lượng mẫu < 3 hoặc vector sai số chiều (!= 128)', async () => {
    // Chỉ gửi 2 mẫu
    const res1 = await request(app)
      .post(`/api/users/${employeeUserA._id}/face-enrollment`)
      .set('Authorization', `Bearer ${hrTokenA}`)
      .send({
        descriptors: [validDescriptors[0], validDescriptors[1]],
        hasConsent: true,
        subjectConsentConfirmed: true,
        hrWitnessConfirmed: true,
      });

    expect(res1.status).toBe(400);
    expect(res1.body.message).toMatch(/tối thiểu 3 mẫu/i);

    // Mẫu sai số chiều (ví dụ 64 thay vì 128)
    const invalidDimensionVector = Array.from({ length: 64 }, () => 0.1);
    const res2 = await request(app)
      .post(`/api/users/${employeeUserA._id}/face-enrollment`)
      .set('Authorization', `Bearer ${hrTokenA}`)
      .send({
        descriptors: [invalidDimensionVector, invalidDimensionVector, invalidDimensionVector],
        hasConsent: true,
        subjectConsentConfirmed: true,
        hrWitnessConfirmed: true,
      });

    expect(res2.status).toBe(400);
    expect(res2.body.message).toMatch(/128 chiều/i);
  });

  it('6. HR duyệt mẫu đang chờ; mẫu được kích hoạt, mã hóa và ghi AuditLog', async () => {
    const status = await request(app).get('/api/users/' + employeeUserA.id + '/face-status')
      .set('Authorization', 'Bearer ' + hrTokenA).expect(200);
    const requestId = status.body.data.pendingRequest.requestId;
    await request(app).post('/api/users/' + employeeUserA.id + '/face-enrollment/review')
      .set('Authorization', 'Bearer ' + hrTokenA).send({ decision: 'APPROVE' }).expect(400);
    const res = await request(app)
      .post('/api/users/' + employeeUserA.id + '/face-enrollment/review')
      .set('Authorization', `Bearer ${hrTokenA}`)
      .send({ decision: 'APPROVE', requestId });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.decision).toBe('APPROVE');
    expect(res.body.message).toMatch(/kích hoạt mẫu khuôn mặt/i);

    // Kiểm tra trong database: encryptedPayload tồn tại (Mã hóa AES-256-GCM)
    await tenantStore.run({ companyId: companyA._id.toString() }, async () => {
      const template = await FaceTemplate.findOne({
        companyId: companyA._id,
        userId: employeeUserA._id,
      });

      expect(template).toBeDefined();
      expect(template.hasConsent).toBe(true);
      expect(template.consentWitnessedBy.toString()).toBe(hrUserA._id.toString());
      expect(template.consentWitnessedAt).toBeInstanceOf(Date);
      expect(template.enrolledBy.toString()).toBe(hrUserA._id.toString());
      expect(template.encryptedPayload).toBeDefined();
      expect(template.encryptedPayload.split(':').length).toBe(3); // iv:authTag:cipher

      // Kiểm tra AuditLog ghi nhận đúng mà TUYỆT ĐỐI KHÔNG chứa vector descriptors
      const audit = await AuditLog.findOne({
        companyId: companyA._id,
        action: AUDIT_ACTIONS.ENROLL_BIOMETRIC_FACE,
        'details.targetUserId': employeeUserA._id.toString(),
        'details.decision': 'APPROVE',
      });

      expect(audit).toBeDefined();
      expect(audit.details.sampleCount).toBe(3);
      expect(audit.details.legalBasis).toMatch(/Luật BVDLCN 91\/2025\/QH15/);
      expect(JSON.stringify(audit.details)).not.toContain('descriptors');
    });
  });

  it('7. Xem trạng thái FaceID trả về thông tin đồng ý & an toàn tuyệt đối không lộ vector', async () => {
    const res = await request(app)
      .get(`/api/users/${employeeUserA._id}/face-status`)
      .set('Authorization', `Bearer ${employeeTokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.hasFaceRegistered).toBe(true);
    expect(res.body.data.sampleCount).toBe(3);
    expect(res.body.data.vectorDimension).toBe(128);
    expect(res.body.data.consent).toBeDefined();
    expect(res.body.data.consent.hasConsent).toBe(true);
    expect(res.body.data.consent.enrolledBy.fullName).toBe('Nguyễn Thị HR');

    // Projection an toàn tuyệt đối: Không trả về descriptors hay encryptedPayload
    expect(res.body.data.descriptors).toBeUndefined();
    expect(res.body.data.encryptedPayload).toBeUndefined();
  });

  it('8. Rút lại sự đồng ý & Xóa vĩnh viễn dữ liệu sinh trắc học (Khoản 2 Điều 14 Luật BVDLCN 91/2025/QH15)', async () => {
    // Nhân viên tự rút đồng ý
    const res = await request(app)
      .delete(`/api/users/${employeeUserA._id}/face-template`)
      .set('Authorization', `Bearer ${employeeTokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.deleted).toBe(true);

    // Kiểm tra database: FaceTemplate đã bị xóa vĩnh viễn
    await tenantStore.run({ companyId: companyA._id.toString() }, async () => {
      const template = await FaceTemplate.findOne({
        companyId: companyA._id,
        userId: employeeUserA._id,
      });
      expect(template).toBeNull();

      // Kiểm tra AuditLog ghi nhận thu hồi
      const audit = await AuditLog.findOne({
        companyId: companyA._id,
        action: AUDIT_ACTIONS.REVOKE_BIOMETRIC_CONSENT,
      });
      expect(audit).toBeDefined();
      expect(audit.details.legalBasis).toMatch(/Khoản 2 Điều 14/);
    });

    // Check status lại -> hasFaceRegistered = false
    const checkRes = await request(app)
      .get(`/api/users/${employeeUserA._id}/face-status`)
      .set('Authorization', `Bearer ${employeeTokenA}`);
    expect(checkRes.body.data.hasFaceRegistered).toBe(false);
  });

  it('9. Bảo vệ Multi-tenant: HR Công ty B không thể truy cập hoặc can thiệp sinh trắc học của Công ty A', async () => {
    const res = await request(app)
      .get(`/api/users/${employeeUserA._id}/face-status`)
      .set('Authorization', `Bearer ${hrTokenB}`);

    // Bị 404 hoặc 403 do tenant cách ly fail-closed
    expect([403, 404]).toContain(res.status);
  });
  const withinCompany = fn => tenantStore.run({ companyId: companyA.id }, fn);
  const currentRequest = async user => ({
    requestId: (await getFaceStatus(companyA.id, user.id)).pendingRequest.requestId,
  });
  const makeEmployee = code => User.create({
    companyId: companyA.id, employeeCode: code, role: 'EMPLOYEE', fullName: 'Test ' + code,
    email: code + '@example.invalid', passwordHash: 'dummy',
  });
  const samples = value => ({
    descriptors: [0, .01, .02].map(delta => Array(128).fill(value + delta)),
    hasConsent: true, subjectConsentConfirmed: true, hrWitnessConfirmed: true,
  });

  it('Chỉ một tài khoản được đăng ký cùng một khuôn mặt khi gửi đồng thời', () => withinCompany(async () => {
    const users = await Promise.all(['RACE1', 'RACE2'].map(makeEmployee));
    const results = await Promise.allSettled(users.map(user =>
      enrollFace(companyA.id, user.id, samples(-.1), hrUserA)));
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.find(result => result.status === 'rejected').reason.code).toBe('DUPLICATE_FACE_TEMPLATE');
  }));

  it('Cho phép cập nhật mẫu cùng người và giữ mẫu cũ cho đến khi duyệt', () => withinCompany(async () => {
    const user = await makeEmployee('UPDATE');
    await enrollFace(companyA.id, user.id, samples(.5), hrUserA);
    await enrollFace(companyA.id, user.id, samples(.505), user);
    const read = () => FaceTemplate.findOne({ userId: user.id });
    expect((await read()).getDecryptedDescriptors()).toEqual(samples(.5).descriptors);
    await reviewFaceEnrollment(companyA.id, user.id, hrUserA, 'APPROVE', await currentRequest(user));
    expect((await read()).getDecryptedDescriptors()).toEqual(samples(.505).descriptors);
  }));

  it('Từ chối duyệt mẫu chờ trùng với mẫu đang hoạt động đã mã hóa', () => withinCompany(async () => {
    const owner = await makeEmployee('OWNER');
    const other = await makeEmployee('OTHER');
    await enrollFace(companyA.id, owner.id, samples(.7), hrUserA);
    await FaceTemplate.create({
      companyId: companyA.id, userId: other.id, hasConsent: false,
      pendingEncryptedPayload: encryptDescriptors(samples(.7).descriptors),
      pendingSampleCount: 3, pendingRequestedBy: other.id, pendingRequestedAt: new Date(),
    });
    await expect(reviewFaceEnrollment(companyA.id, other.id, hrUserA, 'APPROVE', await currentRequest(other)))
      .rejects.toMatchObject({ code: 'DUPLICATE_FACE_TEMPLATE' });
    expect((await FaceTemplate.findOne({ userId: other.id })).hasConsent).toBe(false);
  }));

  it('Không cho màn hình cũ duyệt hoặc từ chối yêu cầu mới', () => withinCompany(async () => {
    const user = await makeEmployee('STALE');
    await enrollFace(companyA.id, user.id, samples(-.4), user);
    const old = await currentRequest(user);
    await reviewFaceEnrollment(companyA.id, user.id, hrUserA, 'REJECT', old);
    await enrollFace(companyA.id, user.id, samples(-.42), user);
    const latest = await currentRequest(user);
    expect(latest.requestId).not.toBe(old.requestId);
    for (const decision of ['APPROVE', 'REJECT']) {
      await request(app).post('/api/users/' + user.id + '/face-enrollment/review')
        .set('Authorization', 'Bearer ' + hrTokenA).send({ decision, ...old }).expect(409);
      expect(await currentRequest(user)).toEqual(latest);
    }
    await reviewFaceEnrollment(companyA.id, user.id, hrUserA, 'APPROVE', latest);
  }));

  it('Không lấy mẫu hay duyệt cho tài khoản ngừng hoạt động', () => withinCompany(async () => {
    const user = await makeEmployee('INACTIVE');
    await enrollFace(companyA.id, user.id, samples(.9), user);
    await User.updateOne({ _id: user.id }, { $set: { isActive: false } });
    await expect(enrollFace(companyA.id, user.id, samples(.9), hrUserA)).rejects.toMatchObject({ statusCode: 404 });
    await expect(reviewFaceEnrollment(companyA.id, user.id, hrUserA, 'APPROVE', await currentRequest(user))).rejects.toMatchObject({ statusCode: 404 });
  }));
});

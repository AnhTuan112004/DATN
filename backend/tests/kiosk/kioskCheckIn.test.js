import { jest } from '@jest/globals';
import { kioskPad } from '../../src/services/kioskPad.js';
import request from 'supertest';
import mongoose from 'mongoose';
import crypto from 'crypto';
import { createApp } from '../../src/app.js';
import { config } from '../../src/config/env.js';
import { Company, User, FaceTemplate, AttendanceLog, AuditLog } from '../../src/models/index.js';
import { tenantStore } from '../../src/plugins/tenantPlugin.js';
import { createKioskChallenge, _clearAllNoncesForTest } from '../../src/services/kioskChallengeService.js';

describe('Kiosk FaceID Tầng 2: Điểm Danh 1:N & Ghi Nhận AttendanceLogs', () => {
  let app;
  let testCompany;
  let user1;
  let user2;
  const rawKioskToken = 'kiosk_checkin_secret_token_123';
  const hashedToken = crypto.createHash('sha256').update(rawKioskToken).digest('hex');
  const deviceId = 'gate_kiosk_01';

  // Vector 128D mẫu chuẩn (đại diện cho User 1 và User 2)
  const baseVectorUser1 = Array.from({ length: 128 }, (_, i) => (i % 2 === 0 ? 0.2 : 0.05));
  const baseVectorUser2 = Array.from({ length: 128 }, (_, i) => (i % 2 === 0 ? 0.8 : 0.9));

  const padFrames = [1, 2, 3].map(i => Array(2).fill(Buffer.alloc(19200, i).toString('base64')));
  const evidence = { faceCount: 1, padFrames };
  function issueChallenge(time = Date.now()) {
    const clock = jest.spyOn(Date, 'now').mockReturnValue(time - 1000);
    const challenge = createKioskChallenge(testCompany._id, deviceId, 'PASSIVE_PAD');
    clock.mockReturnValue(time);
    return challenge;
  }
  beforeEach(() => jest.spyOn(kioskPad, 'verify').mockResolvedValue(true));
  afterEach(() => jest.restoreAllMocks());

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(config.mongodb.uri);
    }
    app = createApp();

    // 1. Tạo Company với ca làm việc và Kiosk Device
    testCompany = await Company.create({
      name: 'Công ty CheckIn Kiosk Test',
      code: 'COMP_CHECKIN_TEST',
      taxCode: 'TAX_CHECKIN_01',
      subscriptionPlan: 'ENTERPRISE',
      settings: {
        shifts: [{
          shiftCode: 'HC',
          startTime: '08:30',
          endTime: '17:30',
          gracePeriodMinutes: 15,
        }],
        devices: [{
          deviceId,
          kioskSecretTokenHash: hashedToken,
          description: 'Cửa kiểm soát FaceID Kiosk',
          isActive: true,
        }],
      },
    });

    const companyId = testCompany._id;

    // 2. Tạo Users và FaceTemplates trong tenantStore
    await tenantStore.run({ companyId: companyId.toString() }, async () => {
      user1 = await User.create({
        companyId,
        employeeCode: 'NV_REAL_01',
        fullName: 'Nguyễn Văn Chính Chủ',
        email: 'chinhchu@test.com',
        passwordHash: 'dummy_hash',
        role: 'EMPLOYEE',
        isActive: true,
      });

      user2 = await User.create({
        companyId,
        employeeCode: 'NV_OTHER_02',
        fullName: 'Trần Thị Đồng Nghiệp',
        email: 'dongnghiep@test.com',
        passwordHash: 'dummy_hash',
        role: 'EMPLOYEE',
        isActive: true,
      });

      // Tạo FaceTemplate có mã hóa AES-256-GCM
      await FaceTemplate.create({
        companyId,
        userId: user1._id,
        descriptors: [baseVectorUser1],
        vectorDimension: 128,
        hasConsent: true,
        subjectConsentConfirmed: true,
        hrWitnessConfirmed: true,
        consentPolicyVersion: 'v2026.1',
      });

      await FaceTemplate.create({
        companyId,
        userId: user2._id,
        descriptors: [baseVectorUser2],
        vectorDimension: 128,
        hasConsent: true,
        subjectConsentConfirmed: true,
        hrWitnessConfirmed: true,
        consentPolicyVersion: 'v2026.1',
      });
    });
  });

  afterAll(async () => {
    _clearAllNoncesForTest();
    if (testCompany?._id) {
      const companyId = testCompany._id;
      await tenantStore.run({ companyId: companyId.toString() }, async () => {
        await AttendanceLog.deleteMany({ companyId });
        await FaceTemplate.deleteMany({ companyId });
        await User.deleteMany({ companyId });
      });
      await Company.deleteOne({ _id: companyId });
    }
    await mongoose.connection.close();
  });

  it('Kiosk xác định người đã đăng ký trước PAD nhưng chưa ghi chấm công', async () => {
    const descriptor = baseVectorUser1.map((value) => Number((value + 0.002).toFixed(4)));
    const res = await request(app)
      .post('/api/kiosk/identify')
      .set('x-kiosk-token', rawKioskToken)
      .send({ descriptor });

    expect(res.status).toBe(200);
    expect(res.body.data.employee.employeeCode).toBe('NV_REAL_01');
    const logCount = await AttendanceLog.collection.countDocuments({ companyId: testCompany._id, userId: user1._id });
    expect(logCount).toBe(0);
  });

  it('Kiosk báo chưa đăng ký khi vector không khớp, trước khi bắt đầu PAD', async () => {
    const descriptor = Array(128).fill(0.5);
    const res = await request(app)
      .post('/api/kiosk/identify')
      .set('x-kiosk-token', rawKioskToken)
      .send({ descriptor });

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('NO_MATCH_FOUND');
    expect(res.body.message).toMatch(/chưa được đăng ký/i);
    const logCount = await AttendanceLog.collection.countDocuments({ companyId: testCompany._id });
    expect(logCount).toBe(0);
  });

  it('Kiosk từ chối ghi công nếu khung hình có nhiều khuôn mặt', async () => {
    const challenge = createKioskChallenge(testCompany._id, deviceId, 'PASSIVE_PAD');
    const res = await request(app)
      .post('/api/kiosk/check-in')
      .set('x-kiosk-token', rawKioskToken)
      .send({ ...evidence, nonce: challenge.nonce, vStart: baseVectorUser1, vEnd: baseVectorUser1, faceCount: 2 });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('MULTIPLE_FACES_DETECTED');
    const logCount = await AttendanceLog.collection.countDocuments({ companyId: testCompany._id });
    expect(logCount).toBe(0);
  });

  it('1. Điểm danh lần đầu trong ngày: Nhận diện đúng User 1 và ghi nhận CHECK_IN vào AttendanceLog', async () => {
    // Lấy Nonce thử thách
    const challenge = issueChallenge(Date.parse("2026-10-23T08:15:00+07:00"));

    // Tạo vector vStart và vEnd rất gần với baseVectorUser1 (nhiễu nhẹ 0.005)
    const vStart = baseVectorUser1.map((val) => parseFloat((val + 0.005).toFixed(4)));
    const vEnd = baseVectorUser1.map((val) => parseFloat((val + 0.008).toFixed(4)));


    const res = await request(app)
      .post('/api/kiosk/check-in')
      .set('x-kiosk-token', rawKioskToken)
      .send({ ...evidence,
        nonce: challenge.nonce,
        vStart,
        vEnd,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.actionType).toBe('CHECK_IN');
    expect(res.body.data.employee.employeeCode).toBe('NV_REAL_01');
    expect(res.body.data.employee.fullName).toBe('Nguyễn Văn Chính Chủ');
    expect(res.body.data.attendance.method).toBe('FACE');
    expect(res.body.data.attendance.isLate).toBe(false);

    // Xác minh trong DB AttendanceLog
    await tenantStore.run({ companyId: testCompany._id.toString() }, async () => {
      const log = await AttendanceLog.findOne({
        companyId: testCompany._id,
        userId: user1._id,
        date: '2026-10-23',
      });

      expect(log).toBeDefined();
      expect(log.checkInTime).toBeDefined();
      expect(log.checkOutTime).toBeNull();
      expect(log.method).toBe('FACE');
      expect(log.deviceId).toBe(deviceId);
    });
  });

  it('Không cho đặt giờ từ thiết bị, không tự kết thúc ca khi quét lại sớm', async () => {
    const { nonce } = issueChallenge(Date.parse('2026-10-23T08:17:00+07:00'));
    const body = { ...evidence, nonce, vStart: baseVectorUser1, vEnd: baseVectorUser1 };
    const post = () => request(app).post('/api/kiosk/check-in').set('x-kiosk-token', rawKioskToken);
    await post().send({ ...body, referenceDate: '2026-10-23T18:00:00+07:00' }).expect(400);
    await post().send({ ...body, padFrames: undefined }).expect(400);
    await post().send({ ...body, faceCount: 0 }).expect(400);
    const res = await post().send(body).expect(409);
    expect(res.body.message).toContain('Tan ca');
  });

  it('2. Điểm danh lần 2 trong ngày: Nhận diện User 1 và tự động ghi nhận CHECK_OUT kèm tổng số giờ làm việc', async () => {
    // Lấy Nonce mới
    const challenge = issueChallenge(Date.parse("2026-10-23T17:45:00+07:00"));

    const vStart = baseVectorUser1.map((val) => parseFloat((val + 0.006).toFixed(4)));
    const vEnd = baseVectorUser1.map((val) => parseFloat((val + 0.009).toFixed(4)));

    // Check-out lúc 17:45 (sau 9.5 tiếng = 570 phút)

    const res = await request(app)
      .post('/api/kiosk/check-in')
      .set('x-kiosk-token', rawKioskToken)
      .send({ ...evidence,
        nonce: challenge.nonce,
        vStart,
        vEnd,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.actionType).toBe('CHECK_OUT');
    expect(res.body.data.attendance.workDurationMinutes).toBe(570);

    const repeated = issueChallenge();
    await request(app).post('/api/kiosk/check-in').set('x-kiosk-token', rawKioskToken)
      .send({ ...evidence,nonce: repeated.nonce, vStart, vEnd})
      .expect(409);

    // Xác minh trong DB AttendanceLog đã cập nhật checkOutTime
    await tenantStore.run({ companyId: testCompany._id.toString() }, async () => {
      const log = await AttendanceLog.findOne({
        companyId: testCompany._id,
        userId: user1._id,
        date: '2026-10-23',
      });

      expect(log.checkOutTime).toBeDefined();
      expect(log.workDurationMinutes).toBe(570);
    });
  });

  it('PAD không đạt thì không ghi công', async () => {
    kioskPad.verify.mockResolvedValueOnce(false);
    const { nonce } = issueChallenge();
    await request(app).post('/api/kiosk/check-in').set('x-kiosk-token', rawKioskToken)
      .send({ ...evidence, nonce, vStart: baseVectorUser1, vEnd: baseVectorUser1 }).expect(422);
  });

  it.each([['AUTO', '2026-10-25'], ['CHECK_IN', '2026-10-26']])(
    '%s chuyển bản ghi vắng mặt thành công FaceID hợp lệ', async (mode, date) => {
      const companyId = testCompany.id;
      const time = Date.parse(date + 'T09:15:00+07:00');
      const { nonce } = issueChallenge(time);
      const log = await tenantStore.run({ companyId }, () => AttendanceLog.create({
        companyId, userId: user1.id, date, status: 'ABSENT', method: 'MANUAL_ADJUSTMENT',
        adjustmentReason: 'Chốt vắng tự động',
      }));
      const response = await request(app).post('/api/kiosk/check-in').set('x-kiosk-token', rawKioskToken)
        .send({ ...evidence, mode, nonce, vStart: baseVectorUser1, vEnd: baseVectorUser1 }).expect(200);
      expect(response.body.data.actionType).toBe('CHECK_IN');
      const saved = await tenantStore.run({ companyId }, () => AttendanceLog.findById(log.id).lean().exec());
      expect(saved).toMatchObject({
        method: 'FACE', status: 'VALID', deviceId, adjustmentReason: null,
        checkInTime: new Date(time), checkOutTime: null, isLate: true, lateMinutes: 45,
      });
      expect(response.body.data.attendance).toMatchObject({ method: saved.method, lateMinutes: saved.lateMinutes });
    }
  );

  it('Không thay bản ghi vắng đã được HR điều chỉnh', async () => {
    const companyId = testCompany.id;
    const date = '2026-10-27';
    const { nonce } = issueChallenge(Date.parse(date + 'T09:10:00+07:00'));
    const log = await tenantStore.run({ companyId }, () => AttendanceLog.create({
      companyId, userId: user1.id, date, status: 'ABSENT', method: 'MANUAL_ADJUSTMENT',
      adjustmentReason: 'HR đã đối soát', adjustedBy: user2.id,
    }));
    await request(app).post('/api/kiosk/check-in').set('x-kiosk-token', rawKioskToken)
      .send({ ...evidence, mode: 'AUTO', nonce, vStart: baseVectorUser1, vEnd: baseVectorUser1 }).expect(409);
    const saved = await tenantStore.run({ companyId }, () => AttendanceLog.findById(log.id).lean().exec());
    expect(saved).toMatchObject({
      status: 'ABSENT', method: 'MANUAL_ADJUSTMENT', checkInTime: null, adjustmentReason: 'HR đã đối soát',
    });
  });

  it.each([
    ['2026-11-01', 'MANUAL_ADJUSTMENT', 60, false],
    ['2026-11-02', 'FACE', 60, true],
    ['2026-11-03', 'FACE', 0, false],
    ['2026-11-04', 'FACE', -10, false],
  ])('Không ghi đè công điều chỉnh hay giờ vào không hợp lệ ngày %s', async (date, method, minutes, adjusted) => {
    const companyId = testCompany.id;
    const time = Date.parse(date + 'T10:00:00+07:00');
    const { nonce } = issueChallenge(time);
    const original = {
      method, workDurationMinutes: 480, checkInTime: new Date(time - minutes * 60000), checkOutTime: null,
    };
    const log = await tenantStore.run({ companyId }, () => AttendanceLog.create({
      ...original, companyId, userId: user1.id, date, adjustedBy: adjusted ? user2.id : null,
    }));
    await request(app).post('/api/kiosk/check-in').set('x-kiosk-token', rawKioskToken)
      .send({ ...evidence, mode: 'CHECK_OUT', nonce, vStart: baseVectorUser1, vEnd: baseVectorUser1 }).expect(409);
    const saved = await tenantStore.run({ companyId }, () => AttendanceLog.findById(log.id).lean().exec());
    expect(saved).toMatchObject(original);
  });

  it('Tra cứu lại lượt bị mất phản hồi không tự chuyển ca, chỉ đúng thiết bị được xem', async () => {
    const receipt = nonce => request(app).post('/api/kiosk/receipt').set('x-kiosk-token', rawKioskToken)
      .send({ nonce }).expect(200);
    const punch = async time => {
      const { nonce } = issueChallenge(time);
      expect((await receipt(nonce)).body.data).toBeNull();
      await request(app).post('/api/kiosk/check-in').set('x-kiosk-token', rawKioskToken)
        .send({ ...evidence, mode: 'AUTO', nonce, vStart: baseVectorUser1, vEnd: baseVectorUser1 }).expect(200);
      return nonce;
    };
    const start = Date.parse('2026-11-05T17:40:00+07:00');
    const first = await punch(start);
    Date.now.mockReturnValue(start + 6 * 60000);
    expect((await receipt(first)).body.data).toEqual({ actionType: 'CHECK_IN', time: new Date(start).toISOString() });
    const companyId = testCompany.id;
    const log = await tenantStore.run({ companyId }, () => AttendanceLog.findOne({ userId: user1.id, date: '2026-11-05' }).lean().exec());
    expect(log.checkOutTime).toBeNull();
    expect(log.kioskInReceipt).toBeUndefined();
    const { getKioskReceipt } = await import('../../src/services/kioskAttendanceService.js');
    expect(await tenantStore.run({ companyId }, () => getKioskReceipt({ companyId, deviceId: 'other' }, first))).toBeNull();
    const second = await punch(start + 10 * 60000);
    expect((await receipt(second)).body.data.actionType).toBe('CHECK_OUT');
    expect((await receipt(first)).body.data.actionType).toBe('CHECK_IN');
  });

  it('3. Chống Replay Attack: Từ chối ngay khi dùng lại Nonce đã tiêu hủy', async () => {
    const challenge = issueChallenge(Date.parse('2026-10-24T08:00:00+07:00'));

    const vStart = [...baseVectorUser1];
    const vEnd = [...baseVectorUser1];

    // Lần 1: Thành công
    const res1 = await request(app)
      .post('/api/kiosk/check-in')
      .set('x-kiosk-token', rawKioskToken)
      .send({ ...evidence, nonce: challenge.nonce, vStart, vEnd });
    expect(res1.status).toBe(200);

    // Lần 2: Thử dùng lại cùng nonce -> Bị từ chối ngay lập tức
    const res2 = await request(app)
      .post('/api/kiosk/check-in')
      .set('x-kiosk-token', rawKioskToken)
      .send({ ...evidence, nonce: challenge.nonce, vStart, vEnd });

    expect(res2.status).toBe(422);
    const errorMsg2 = typeof res2.body.error === 'string' ? res2.body.error : res2.body.message;
    expect(errorMsg2).toContain('Chống Replay Attack');
  });

  it('3a. Từ chối nonce giả không được cấp bởi máy chủ', async () => {
    const res = await request(app)
      .post('/api/kiosk/check-in')
      .set('x-kiosk-token', rawKioskToken)
      .send({ ...evidence, nonce: `direct_${Date.now()}`, vStart: baseVectorUser1, vEnd: baseVectorUser1 });

    expect(res.status).toBe(422);
    const message = res.body.error || res.body.message;
    expect(message).toContain('thử thách');
  });

  it('4. Chặn gian lận Liveness: Từ chối khi khoảng cách giữa V_start và V_end vượt ngưỡng 0.40 (Tráo đổi người/ảnh)', async () => {
    const challenge = issueChallenge();

    // V_start là mặt User 1, nhưng V_end bị tráo sang mặt User 2 (khoảng cách lớn > 0.40)
    const vStart = [...baseVectorUser1];
    const vEnd = [...baseVectorUser2];

    const res = await request(app)
      .post('/api/kiosk/check-in')
      .set('x-kiosk-token', rawKioskToken)
      .send({ ...evidence, nonce: challenge.nonce, vStart, vEnd });

    expect(res.status).toBe(422);
    const errorMsg = typeof res.body.error === 'string' ? res.body.error : res.body.message;
    expect(errorMsg).toContain('Phát hiện tráo đổi người/phương tiện giả mạo');
  });

  it('5. Từ chối khi khuôn mặt người lạ hoàn toàn không khớp với ai trong hệ thống (d1 > 0.60)', async () => {
    const challenge = issueChallenge();

    // Vector người lạ hoàn toàn khác cả User 1 và User 2
    const strangerVector = Array.from({ length: 128 }, () => -0.85);

    const res = await request(app)
      .post('/api/kiosk/check-in')
      .set('x-kiosk-token', rawKioskToken)
      .send({ ...evidence,
        nonce: challenge.nonce,
        vStart: strangerVector,
        vEnd: strangerVector,
        faceCount: 1,
      });

    expect(res.status).toBe(422);
    const errorMsg = typeof res.body.error === 'string' ? res.body.error : res.body.message;
    expect(errorMsg).toContain('không khớp với bất kỳ nhân sự nào');
    const failedMatchLog = await AuditLog.findOne({
      companyId: testCompany._id,
      action: 'KIOSK_FACE_DIAGNOSTIC',
      'details.outcome': 'NO_MATCH',
    }).setOptions({ skipTenant: true });
    expect(failedMatchLog).toBeTruthy();
    expect(failedMatchLog.details.faceCount).toBe(1);
  });

  it('6. Kiểm soát FAR: Fallback sang xác thực 1:1 khi biên an toàn phân tách giữa 2 ứng viên quá nhỏ (margin < 0.15)', async () => {
    // Tạo thêm User 3 có vector cực kỳ giống User 1 để tạo tình huống biên an toàn nhỏ
    const verySimilarVector = baseVectorUser1.map((val) => parseFloat((val + 0.04).toFixed(4)));

    await tenantStore.run({ companyId: testCompany._id.toString() }, async () => {
      const user3 = await User.create({
        companyId: testCompany._id,
        employeeCode: 'NV_TWIN_03',
        fullName: 'Lê Văn Song Sinh',
        email: 'twin@test.com',
        passwordHash: 'dummy_hash',
        role: 'EMPLOYEE',
        isActive: true,
      });

      await FaceTemplate.create({
        companyId: testCompany._id,
        userId: user3._id,
        descriptors: [verySimilarVector],
        vectorDimension: 128,
        hasConsent: true,
        subjectConsentConfirmed: true,
        hrWitnessConfirmed: true,
        consentPolicyVersion: 'v2026.1',
      });
    });

    const challenge = issueChallenge();

    // Vector truy vấn nằm sát giữa User 1 và User 3 khiến d2 - d1 < 0.15
    const queryVector = baseVectorUser1.map((val) => parseFloat((val + 0.02).toFixed(4)));

    const res = await request(app)
      .post('/api/kiosk/check-in')
      .set('x-kiosk-token', rawKioskToken)
      .send({ ...evidence,
        nonce: challenge.nonce,
        vStart: queryVector,
        vEnd: queryVector,
      });

    // Hệ thống phát hiện độ chênh lệch nhỏ hơn 0.15 -> Trả về 409 Conflict và cờ fallbackTo1To1
    expect(res.status).toBe(409);
    expect(res.body.fallbackTo1To1).toBe(true);
    const errorMsg = typeof res.body.error === 'string' ? res.body.error : res.body.message;
    expect(errorMsg).toContain('chấm công GPS');
    expect(errorMsg).toContain('nhờ HR hỗ trợ');
  });

  it('Khóa thiết bị sau 5 lần thất bại liên tiếp và tự mở sau 60 giây', async () => {
    const clock = jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 120000);
    const getChallenge = () => request(app).get('/api/kiosk/challenge').set('x-kiosk-token', rawKioskToken);
    // Các lượt thất bại trước đó vẫn thuộc thiết bị này. Xác minh thành công để bắt đầu chuỗi mới.
    const { recordFaceResult } = await import('../../src/middleware/kioskAttempts.js');
    recordFaceResult({ companyId: testCompany._id, deviceId });
    for (let i = 0; i < 5; i++) {
      const res = await getChallenge().expect(200);
      await request(app).post('/api/kiosk/pad-failed').set('x-kiosk-token', rawKioskToken)
        .send({ nonce: res.body.data.nonce }).expect(204);
    }
    await getChallenge().expect(429);
    clock.mockReturnValue(Date.now() + 60001);
    await getChallenge().expect(200);
  });

  it('Ghi nhận phản hồi nhận diện nhầm vào AuditLog', async () => {
    const eventId = crypto.randomUUID();
    const res = await request(app)
      .post('/api/kiosk/feedback')
      .set('x-kiosk-token', rawKioskToken)
      .send({ outcome: 'MISMATCH_REPORTED', eventId, employeeId: user1._id.toString(), faceCount: 2 });

    expect(res.status).toBe(201);
    const feedbackLog = await AuditLog.findOne({ companyId: testCompany._id, 'details.eventId': eventId })
      .setOptions({ skipTenant: true });
    expect(feedbackLog.action).toBe('KIOSK_FACE_DIAGNOSTIC');
    expect(feedbackLog.details.outcome).toBe('MISMATCH_REPORTED');
    expect(feedbackLog.targetUserId.toString()).toBe(user1._id.toString());
  });
});

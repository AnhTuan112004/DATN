import webpush from 'web-push';
import { createECDH,randomBytes } from 'node:crypto';
import { URI } from 'otpauth';
import { jest } from '@jest/globals';
import { EmailService } from '../../src/services/emailService.js';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { createApp } from '../../src/app.js';
import { User, Company, AuditLog } from '../../src/models/index.js';
import { config } from '../../src/config/env.js';

describe('Auth & Multi-tenancy Module (v6.1 FINAL FREEZE)', () => {
  let app;
  let testCompany;
  let testUser;
  const testPassword = 'Password@123';

  beforeAll(async () => {
    // Kết nối CSDL
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(config.mongodb.uri);
    }
    app = createApp();

    // Tạo test company
    testCompany = await Company.findOneAndUpdate(
      { code: 'TEST_AUTH_CO' },
      {
        $set: {
          name: 'Công ty Test Auth',
          code: 'TEST_AUTH_CO',
          settings: { region: 'I' },
        },
      },
      { upsert: true, new: true }
    );

    // Tạo test user
    const passwordHash = await bcrypt.hash(testPassword, 10);
    testUser = await User.findOneAndUpdate(
      { email: 'test.auth@peopleinsight.vn' },
      {
        $set: {
          companyId: testCompany._id,
          employeeCode: 'TEST001',
          fullName: 'Nguyễn Văn Test',
          email: 'test.auth@peopleinsight.vn',
          passwordHash,
          role: 'EMPLOYEE',
          isActive: true,
          refreshTokens: [],
          salaryConfig: { baseSalary: 15000000 },
        },
      },
      { upsert: true, new: true, skipTenant: true }
    );
  });

  afterAll(async () => {
    // Dọn dẹp test data
    if (testCompany) {
      await User.deleteMany({ companyId: testCompany._id }).setOptions({ skipTenant: true });
      await AuditLog.deleteMany({ companyId: testCompany._id }).setOptions({ skipTenant: true });
      await Company.deleteOne({ _id: testCompany._id });
    }
    await mongoose.connection.close();
  });

  describe('1. Đăng nhập (POST /api/auth/login)', () => {
    it('Đăng nhập thành công với thông tin hợp lệ', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test.auth@peopleinsight.vn',
          password: testPassword,
          deviceId: 'web-test',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.user).toBeDefined();
      expect(res.body.data.user.email).toBe('test.auth@peopleinsight.vn');

      // Kiểm tra Projection: Tuyệt đối không để lộ passwordHash, refreshTokens, salaryConfig
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.user.refreshTokens).toBeUndefined();
      expect(res.body.data.user.salaryConfig).toBeUndefined();

      // Kiểm tra HttpOnly Cookie refreshToken
      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      const refreshCookie = cookies.find((c) => c.startsWith('refreshToken='));
      expect(refreshCookie).toBeDefined();
      expect(refreshCookie).toContain('HttpOnly');
      expect(refreshCookie).toContain('Path=/api/auth');
    });

    it('Từ chối khi sai mật khẩu (401)', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test.auth@peopleinsight.vn',
          password: 'WrongPassword@123',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('Từ chối khi email không tồn tại (401)', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@peopleinsight.vn',
          password: testPassword,
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('Chống Mass Assignment: Chặn request chứa trường lạ ngoài schema Zod .strict() (400)', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test.auth@peopleinsight.vn',
          password: testPassword,
          role: 'CEO', // Cố tình tiêm quyền
          maliciousField: true,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('2. Xoay vòng Refresh Token (POST /api/auth/refresh)', () => {
    let initialRefreshToken;
    let initialAccessToken;

    beforeEach(async () => {
      // Dọn dẹp phiên trước mỗi ca test để đảm bảo tính độc lập
      await User.updateOne(
        { email: 'test.auth@peopleinsight.vn' },
        { $set: { refreshTokens: [] } },
        { skipTenant: true }
      );

      // Đăng nhập để lấy refresh token hợp lệ
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test.auth@peopleinsight.vn',
          password: testPassword,
        });
      initialAccessToken = loginRes.body.data.accessToken;
      const cookies = loginRes.headers['set-cookie'];
      const refreshCookie = cookies.find((c) => c.startsWith('refreshToken='));
      initialRefreshToken = refreshCookie.split(';')[0].split('=')[1];
    });

    it('Refresh thành công: Cấp Access Token mới và xoay vòng Refresh Token', async () => {
      const res = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', [`refreshToken=${initialRefreshToken}`])
        .send();

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.isGraceWindow).toBe(false);

      // Nhận cookie mới
      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      const newRefreshCookie = cookies.find((c) => c.startsWith('refreshToken='));
      const newRefreshToken = newRefreshCookie.split(';')[0].split('=')[1];
      expect(newRefreshToken).not.toBe(initialRefreshToken);
    });

    it('Grace Window (20s): Cho phép request thứ 2 dùng lại token vừa rotate mà không bị thu hồi', async () => {
      // Lần refresh 1: Xoay vòng token
      const res1 = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', [`refreshToken=${initialRefreshToken}`])
        .send();
      expect(res1.status).toBe(200);

      // Lần refresh 2 ngay lập tức (< 20s) gửi lại initialRefreshToken (giả lập 2 tab trình duyệt cùng refresh)
      const res2 = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', [`refreshToken=${initialRefreshToken}`])
        .send();

      expect(res2.status).toBe(200);
      expect(res2.body.data.isGraceWindow).toBe(true);
      expect(res2.body.data.accessToken).toBeDefined();
    });

    it('Hai request refresh đồng thời nhận cùng token hiện hành và phiên tiếp tục refresh được', async () => {
      const sendRefresh = () => request(app)
        .post('/api/auth/refresh')
        .set('Cookie', [`refreshToken=${initialRefreshToken}`])
        .send();

      const [first, second] = await Promise.all([sendRefresh(), sendRefresh()]);
      expect(first.status).toBe(200);
      expect(second.status).toBe(200);

      const readCookie = (response) => response.headers['set-cookie']
        ?.find((cookie) => cookie.startsWith('refreshToken='))
        ?.split(';')[0]
        ?.split('=')[1];
      const firstCurrentToken = readCookie(first);
      const secondCurrentToken = readCookie(second);
      expect(firstCurrentToken).toBeTruthy();
      expect(secondCurrentToken).toBe(firstCurrentToken);
      expect(firstCurrentToken).not.toBe(initialRefreshToken);

      const next = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', [`refreshToken=${firstCurrentToken}`])
        .send();
      expect(next.status).toBe(200);
      expect(readCookie(next)).toBeTruthy();
      expect(readCookie(next)).not.toBe(firstCurrentToken);
    });

    it('Token Reuse Detection: Attacker dùng lại token cũ sau Grace Window -> Thu hồi toàn bộ phiên (403)', async () => {
      // Lần refresh 1: Xoay vòng
      await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', [`refreshToken=${initialRefreshToken}`])
        .send();

      // Giả lập token đã xoay vòng cách đây 30 giây (vượt Grace Window 20s)
      await User.updateOne(
        { email: 'test.auth@peopleinsight.vn', 'refreshTokens.token': initialRefreshToken },
        { $set: { 'refreshTokens.$.rotatedAt': new Date(Date.now() - 30000) } },
        { skipTenant: true }
      );

      // Attacker thử dùng lại initialRefreshToken
      const attackRes = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', [`refreshToken=${initialRefreshToken}`])
        .send();

      expect(attackRes.status).toBe(403);
      expect(attackRes.body.error).toContain('Phát hiện sử dụng lại Refresh Token');
      expect(attackRes.headers['set-cookie'][0]).toContain('refreshToken=; Path=/api/auth');

      // Xác minh toàn bộ token trong family đã bị thu hồi khỏi CSDL
      const updatedUser = await User.findOne({ email: 'test.auth@peopleinsight.vn' })
        .select('+refreshTokens')
        .setOptions({ skipTenant: true });
      expect(updatedUser.refreshTokens.length).toBe(0);

      const revoked = await request(app)
        .post('/api/auth/refresh')
        .set('Cookie', [`refreshToken=${initialRefreshToken}`])
        .send();
      expect(revoked.status).toBe(401);
      expect(revoked.body.success).toBe(false);
      expect(revoked.body.stack).toBeUndefined();
      expect(revoked.headers['set-cookie'][0]).toContain('refreshToken=; Path=/api/auth');
    });
  });

  describe('3. Đăng xuất (POST /api/auth/logout)', () => {
    it('Đăng xuất xóa cookie và thu hồi token trong DB', async () => {
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test.auth@peopleinsight.vn',
          password: testPassword,
        });

      const token = loginRes.body.data.accessToken;
      const cookies = loginRes.headers['set-cookie'];
      const refreshCookie = cookies.find((c) => c.startsWith('refreshToken='));
      const refreshToken = refreshCookie.split(';')[0].split('=')[1];

      const logoutRes = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .set('Cookie', [`refreshToken=${refreshToken}`])
        .send();

      expect(logoutRes.status).toBe(200);
      expect(logoutRes.body.success).toBe(true);

      // Xác minh cookie đã được xóa (expires quá khứ hoặc rỗng)
      const logoutCookies = logoutRes.headers['set-cookie'];
      expect(logoutCookies).toBeDefined();

      // Xác minh token đã bị xóa khỏi CSDL
      const userInDb = await User.findOne({ email: 'test.auth@peopleinsight.vn' })
        .select('+refreshTokens')
        .setOptions({ skipTenant: true });
      const found = userInDb.refreshTokens.find((t) => t.token === refreshToken);
      expect(found).toBeUndefined();
    });
  });

  describe('4. Xác thực & Thông tin tài khoản (GET /api/auth/me)', () => {
    it('Lấy thông tin tài khoản thành công khi có Bearer token', async () => {
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test.auth@peopleinsight.vn',
          password: testPassword,
        });

      const token = loginRes.body.data.accessToken;

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .send();

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe('test.auth@peopleinsight.vn');
      expect(res.body.data.passwordHash).toBeUndefined();
      expect(res.body.data.refreshTokens).toBeUndefined();
      expect(res.body.data.salaryConfig).toBeUndefined();
    });

    it('Từ chối khi không có token (401)', async () => {
      const res = await request(app).get('/api/auth/me').send();
      expect(res.status).toBe(401);
    });
  });

  describe('5. Ràng buộc Kiến trúc v6.1: CẤM gọi .save() trên User', () => {
    it('Chặn gọi .save() khi update User (ném FORBIDDEN_OPERATION)', async () => {
      const user = await User.findOne({ email: 'test.auth@peopleinsight.vn' }).setOptions({ skipTenant: true });
      user.fullName = 'Tên Đổi Trái Phép';

      await expect(user.save()).rejects.toThrow('FORBIDDEN_OPERATION');
    });
  });
  it('allows a signed-in phone to approve one QR session', async () => {
    const email = testUser.email;
    const post = path => request(app).post('/api/auth/device/' + path);
    const login = await request(app).post('/api/auth/login').send({ email, password: testPassword }).expect(200);
    const auth = 'Bearer ' + login.body.data.accessToken;
    const { body } = await post('qr').send({ email }).expect(200);
    expect(body.url).not.toContain(body.secret);
    const { id, secret, code } = body;
    await post('qr/approve').set('Authorization', auth).send({ id, code }).expect(200);
    const signed = await post('qr/poll').send({ id, secret }).expect(200);
    expect(signed.body.data.user.email).toBe(email);
    await post('qr/poll').send({ id, secret }).expect(403);
    const registration = await post('register').set('Authorization', auth).send({ password: testPassword }).expect(200);
    expect(registration.body.options.authenticatorSelection.userVerification).toBe('required');
  });

  it('signs test notifications for the current session and disables expired subscriptions', async()=>{
    const base='/api/auth/security/push';
    const pair=webpush.generateVAPIDKeys();
    const previous=['VAPID_PUBLIC_KEY','VAPID_PRIVATE_KEY','VAPID_SUBJECT'].map(k=>[k,process.env[k]]);
    const subscriber=createECDH('prime256v1');
    const device={endpoint:'https://fcm.googleapis.com/fcm/send/fixture',keys:{
      p256dh:subscriber.generateKeys().toString('base64url'),auth:randomBytes(16).toString('base64url')
    }};
    const send=jest.spyOn(webpush,'sendNotification').mockImplementation(async (subscription, message, options)=>{
      const signed=webpush.generateRequestDetails(subscription,message,options);
      if (!signed.headers.Authorization || !signed.body.length) throw new Error('Signing failed');
      return {statusCode:201};
    });
    try {
      process.env.VAPID_PUBLIC_KEY=pair.publicKey; process.env.VAPID_PRIVATE_KEY=pair.privateKey;
      process.env.VAPID_SUBJECT='mailto:qa@example.invalid';
      const logged=await request(app).post('/api/auth/login').send({email:testUser.email,password:testPassword}).expect(200);
      const auth='Bearer '+logged.body.data.accessToken;
      const test=()=>request(app).post(base+'/test').set('Authorization',auth);
      await request(app).put(base).set('Authorization',auth).send({device}).expect(204);
      await test().expect(204);
      send.mockRejectedValueOnce({statusCode:410});
      await test().expect(410);
      await test().expect(409);
    }finally{
      send.mockRestore();
      for(const [key,value] of previous) { if(value===undefined) delete process.env[key]; else process.env[key]=value; }
    }
  });

  it('enforces one-time codes and revokes another device immediately', async () => {
    const login = factorCode => request(app).post('/api/auth/login').send({ email: testUser.email, password: testPassword, factorCode });
    const token = response => 'Bearer ' + response.body.data.accessToken;
    const first = token(await login().expect(200));
    const path = '/api/auth/security';
    const factor = (bearer, action, code) => request(app).post(path + '/factor')
      .set('Authorization', bearer).send({ password: testPassword, action, code });
    const enrollment = await factor(first, 'start').expect(200);
    const otp = URI.parse(enrollment.body.uri);
    const now = Date.now();
    // Keep all three adjacent TOTP steps in the same validation window.
    const clock = jest.spyOn(Date, 'now').mockReturnValue(now);
    try {
      const enabled = await factor(first, 'enable', otp.generate({ timestamp: now - 30000 })).expect(200);
      await login().expect(428);
      const code = otp.generate({ timestamp: now });
      const second = token(await login(code).expect(200));
      await login(code).expect(428);
      const info = await request(app).get(path).set('Authorization', second).expect(200);
      expect(info.body.enabled).toBe(true);
      expect(info.body.remaining).toBe(8);
      await request(app).put(path + '/push').set('Authorization', second)
        .send({ device:{ endpoint:'https://example.invalid/test' } }).expect(400);
      await request(app).put(path + '/push').set('Authorization', second)
        .send({ device:null }).expect(204);
      expect(info.body.sessions).toHaveLength(2);
      const other = info.body.sessions.find(row => !row.current);
      await request(app).delete(path + '/sessions/' + other.id).set('Authorization', second).expect(200);
      await request(app).get('/api/auth/me').set('Authorization', first).expect(401);
      expect(enabled.body.codes).toHaveLength(8);
      await login(enabled.body.codes[0]).expect(200);
      await login(enabled.body.codes[0]).expect(428);
      await factor(second, 'remove', otp.generate({ timestamp: now + 30000 })).expect(200);
    } finally { clock.mockRestore(); }
  });

  it('keeps reset credentials in email, allows a single reset and clears sessions', async () => {
    const mail = jest.spyOn(EmailService, 'sendPasswordResetOtpEmail').mockResolvedValue({ sentRealEmail: true });
    try {
      const email = testUser.email;
      const result = await request(app).post('/api/auth/forgot-password').send({ email }).expect(200);
      expect(result.body.debugOtp).toBeUndefined();
      const delivery = mail.mock.calls[0][0];
      expect(delivery.to).toBe(email);
      const token = new URLSearchParams(new URL(delivery.resetUrl).hash.slice(1)).get('reset');
      const reset = () => request(app).post('/api/auth/reset-password').send({ email, otp: token, newPassword: 'NewExample@456' });
      await reset().expect(200);
      await reset().expect(400);
      const updated = await User.findById(testUser._id).select('+passwordReset +refreshTokens').setOptions({ skipTenant: true });
      expect(updated.refreshTokens).toHaveLength(0);
      expect(updated.passwordReset).toBeNull();
    } finally { mail.mockRestore(); }
  });
});

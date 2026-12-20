/**
 * [Xác thực & Bảo mật] Nghiệp vụ đăng nhập, xoay vòng Refresh Token an toàn (Grace Window), thu hồi phiên và đặt lại mật khẩu qua OTP.
 * @author nat
 */
import { acceptFactor } from './factor.js';
/**
 * [Xác thực & Phiên] Nghiệp vụ đăng nhập bcrypt, cấp JWT và Refresh Token Rotation có Grace Window 10–30s chống đăng xuất oan.
 */
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { AuditLog } from '../models/AuditLog.js';
import { AUDIT_ACTIONS } from '../config/constants.js';
import { config } from '../config/env.js';
import { tenantStore } from '../plugins/tenantPlugin.js';
import { EmailService } from './emailService.js';
import { getPermissionsForUser } from '../middleware/rbac.js';

// Grace Window chống logout oan đa tab (20 giây)
const REFRESH_GRACE_WINDOW_MS = 20 * 1000;
const MAX_SESSIONS_PER_USER = 5;

/**
 * Sinh JWT Access Token (15 phút)
 */
export const generateAccessToken = (user, sessionId) => {
  return jwt.sign(
    {
      sessionId,
      userId: user._id,
      companyId: user.companyId,
      role: user.role,
      employeeCode: user.employeeCode,
      email: user.email,
      departmentId: user.departmentId || null,
    },
    config.jwt.accessSecret,
    { expiresIn: config.jwt.accessExpiresIn || '15m' }
  );
};

/**
 * Đăng nhập người dùng (Email + Password)
 * Luồng chưa có JWT: Tra cứu user với { skipTenant: true }, sau đó bọc phiên trong tenantStore.run
 */
export const login = async ({ email, password, factorCode, deviceId = 'web', userAgent = null, ip = null }) => {
  // 1. Tra cứu user (bỏ qua tenant filter ban đầu để định danh tenant)
  const user = await User.findOne({ email })
    .select('+passwordHash +refreshTokens +factor +roleAssignments')
    .setOptions({ skipTenant: true });

  if (!user) {
    const error = new Error('Email hoặc mật khẩu không chính xác');
    error.statusCode = 401;
    throw error;
  }

  if (!user.isActive) {
    const error = new Error('Tài khoản đã bị tạm khóa. Vui lòng liên hệ phòng Nhân sự.');
    error.statusCode = 403;
    throw error;
  }

  // 2. Xác thực mật khẩu
  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    const error = new Error('Email hoặc mật khẩu không chính xác');
    error.statusCode = 401;
    throw error;
  }

  if (user.factor?.cipher) {
    const valid = await tenantStore.run({ companyId: user.companyId }, () => acceptFactor(user, factorCode));
    if (!valid) throw Object.assign(new Error('Nhập mã Authenticator mới hoặc mã dự phòng.'), { statusCode: 428 });
  }
  return issueSession(user, { deviceId, userAgent, ip });
};

// [nat] Xử lý issue phiên đăng nhập (issueSession)
export async function issueSession(user, { deviceId, userAgent, ip }) {
  if (!user?.isActive) throw Object.assign(new Error('Tài khoản không khả dụng'), { statusCode: 403 });
  return await tenantStore.run({ companyId: user.companyId }, async () => {
    // Dọn dẹp token hết hạn trước khi thêm phiên mới
    await User.updateOne(
      { _id: user._id },
      { $pull: { refreshTokens: { expiresAt: { $lt: new Date() } } } },
      { skipTenant: true }
    );

    // Sinh cặp token mới
    const familyId = crypto.randomUUID();
    const rawRefreshToken = crypto.randomBytes(40).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 ngày
    const accessToken = generateAccessToken(user, familyId);

    const newSession = {
      token: rawRefreshToken,
      family: familyId,
      deviceId,
      userAgent,
      ip,
      createdAt: new Date(),
      expiresAt,
      rotatedAt: null,
    };

    // Cập nhật nguyên tử bằng $push và $slice giới hạn tối đa 5 phiên (CẤM dùng .save())
    await User.updateOne(
      { _id: user._id },
      {
        $push: {
          refreshTokens: {
            $each: [newSession],
            $slice: -MAX_SESSIONS_PER_USER,
          },
        },
      },
      { skipTenant: true }
    );

    // Ghi AuditLog
    await AuditLog.create({
      companyId: user.companyId,
      userId: user._id,
      action: AUDIT_ACTIONS.LOGIN,
      ipAddress: ip,
      userAgent,
      details: { deviceId, familyId },
    });

    if (userAgent && !user.refreshTokens?.some(row => row.userAgent === userAgent && row.expiresAt > new Date())) {
      try {
        const { createAndSendNotification } = await import('./notificationService.js');
        await createAndSendNotification({ companyId: user.companyId, userId: user._id,
          title: 'Đăng nhập từ trình duyệt mới',
          message: 'Nếu bạn không thực hiện thao tác này, hãy kiểm tra các phiên trong Bảo mật tài khoản và đổi mật khẩu.' });
      } catch { console.warn('Could not deliver new browser notice'); }
    }
    const sanitizedUser = {
      _id: user._id,
      id: user._id,
      employeeCode: user.employeeCode,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      permissions: getPermissionsForUser(user),
      companyId: user.companyId,
      departmentId: user.departmentId,
      avatarUrl: user.avatarUrl,
    };

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      user: sanitizedUser,
    };
  });
};

/**
 * Xoay vòng Refresh Token (Refresh Rotation + Grace Window 20s + Token Reuse Detection)
 */
export const rotateRefreshToken = async ({ refreshToken, deviceId = 'web', userAgent = null, ip = null }) => {
  if (!refreshToken) {
    const error = new Error('Refresh token is required');
    error.statusCode = 400;
    throw error;
  }

  // 1. Tìm user chứa token
  const user = await User.findOne({ 'refreshTokens.token': refreshToken })
    .select('+refreshTokens')
    .setOptions({ skipTenant: true });

  if (!user) {
    const error = new Error('Refresh token không hợp lệ hoặc đã bị thu hồi');
    error.statusCode = 401;
    throw error;
  }

  return await tenantStore.run({ companyId: user.companyId }, async () => {
    const tokenDoc = user.refreshTokens.find((t) => t.token === refreshToken);

    const getCurrentFamilyToken = async () => {
      const latestUser = await User.findOne({ _id: user._id, isActive: true }).select('+refreshTokens');
      const current = latestUser?.refreshTokens.find((row) =>
        row.family === tokenDoc.family && !row.rotatedAt && new Date(row.expiresAt) > new Date()
      );
      return current?.token || null;
    };

    if (!tokenDoc) {
      const error = new Error('Token document not found');
      error.statusCode = 401;
      throw error;
    }

    // Kiểm tra hết hạn
    if (new Date(tokenDoc.expiresAt) < new Date()) {
      await User.updateOne(
        { _id: user._id },
        { $pull: { refreshTokens: { token: refreshToken } } },
        { skipTenant: true }
      );
      const error = new Error('Refresh token đã hết hạn');
      error.statusCode = 401;
      throw error;
    }

    // 2. Kiểm tra Token Reuse & Grace Window
    if (tokenDoc.rotatedAt) {
      const timeSinceRotation = Date.now() - new Date(tokenDoc.rotatedAt).getTime();

      if (timeSinceRotation <= REFRESH_GRACE_WINDOW_MS) {
        // Request đồng thời phải nhận token đang hoạt động, không trả token cũ đã xoay vòng.
        const currentRefreshToken = await getCurrentFamilyToken();
        if (!currentRefreshToken) throw Object.assign(new Error('Phiên đăng nhập đã kết thúc'), { statusCode: 401 });
        const accessToken = generateAccessToken(user, tokenDoc.family);
        return {
          accessToken,
          refreshToken: currentRefreshToken,
          isGraceWindow: true,
        };
      }

      // Nếu vượt khoảng gia hạn, coi đây là dấu hiệu token cũ bị dùng lại.
      // Thu hồi ngay toàn bộ nhóm token được sinh từ cùng một phiên gốc.
      await User.updateOne(
        { _id: user._id },
        { $pull: { refreshTokens: { family: tokenDoc.family } } },
        { skipTenant: true }
      );

      await AuditLog.create({
        companyId: user.companyId,
        userId: user._id,
        action: AUDIT_ACTIONS.REFRESH_TOKEN,
        ipAddress: ip,
        userAgent,
        details: {
          warning: 'SECURITY_ALERT: Token reuse detected. Family revoked.',
          family: tokenDoc.family,
        },
      });

      const error = new Error('Cảnh báo an ninh: Phát hiện sử dụng lại Refresh Token cũ. Toàn bộ phiên liên quan đã bị thu hồi.');
      error.statusCode = 403;
      throw error;
    }

      // 3. Xoay vòng hợp lệ: tạo refresh token mới thuộc cùng nhóm phiên.
    const newRefreshToken = crypto.randomBytes(40).toString('hex');
    const newExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const newAccessToken = generateAccessToken(user, tokenDoc.family);

    // Xoay vòng token trong một lệnh ghi nguyên tử để yêu cầu đồng thời không thể khôi phục phiên đã thu hồi.
    const next = user.refreshTokens.create({
      pushDevice: tokenDoc.pushDevice, token: newRefreshToken, family: tokenDoc.family, deviceId: tokenDoc.deviceId || deviceId || 'web',
      userAgent, ip, createdAt: new Date(), expiresAt: newExpiresAt, rotatedAt: null,
    }).toObject();
    const rotated = await User.updateOne(
      { _id: user._id, isActive: true, refreshTokens: mongoose.trusted({ $elemMatch: { token: refreshToken, rotatedAt: null } }) },
      [{ $set: { refreshTokens: { $slice: [
        { $concatArrays: [
          { $map: { input: '$refreshTokens', as: 'row', in: {
            $cond: [{ $eq: ['$$row.token', { $literal: refreshToken }] },
              { $mergeObjects: ['$$row', { rotatedAt: '$$NOW' }] }, '$$row'],
          } } },
          { $literal: [next] },
        ] },
        -(MAX_SESSIONS_PER_USER + 2),
      ] } } }],
      { skipTenant: true }
    );
    if (!rotated.modifiedCount) {
      const currentRefreshToken = await getCurrentFamilyToken();
      if (!currentRefreshToken) throw Object.assign(new Error('Phiên đăng nhập đã kết thúc'), { statusCode: 401 });
      return { accessToken: newAccessToken, refreshToken: currentRefreshToken, isGraceWindow: true };
    }

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      isGraceWindow: false,
    };
  });
};

/**
 * Đăng xuất: Thu hồi phiên tương ứng
 */
export const logout = async ({ userId, refreshToken, ip = null, userAgent = null }) => {
  if (!userId) return;

  const user = await User.findById(userId).setOptions({ skipTenant: true });
  if (!user) return;

  if (refreshToken) {
    await User.updateOne(
      { _id: userId },
      { $pull: { refreshTokens: { token: refreshToken } } },
      { skipTenant: true }
    );
  }

  await AuditLog.create({
    companyId: user.companyId,
    userId,
    action: AUDIT_ACTIONS.LOGOUT,
    ipAddress: ip,
    userAgent,
    details: { refreshTokenRevoked: !!refreshToken },
  });
};

/**
 * Lấy thông tin tài khoản hiện tại (Protected)
 */
export const getMe = async (userId, companyId) => {
  return await tenantStore.run({ companyId }, async () => {
    const user = await User.findById(userId)
      .select('+roleAssignments')
      .populate('departmentId', 'name code')
      .populate('managerId', 'fullName employeeCode');

    if (!user) {
      const error = new Error('User not found');
      error.statusCode = 404;
      throw error;
    }

    return user;
  });
};

/**
 * Đổi mật khẩu tài khoản (Yêu cầu đang đăng nhập)
 */
export const changePassword = async ({ userId, currentPassword, newPassword, ip = null, userAgent = null }) => {
  const user = await User.findById(userId)
    .select('+passwordHash')
    .setOptions({ skipTenant: true });

  if (!user) {
    const error = new Error('Tài khoản người dùng không tồn tại');
    error.statusCode = 404;
    throw error;
  }

  // 1. Kiểm tra mật khẩu hiện tại
  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    const error = new Error('Mật khẩu hiện tại không chính xác');
    error.statusCode = 400;
    throw error;
  }

  // 2. Không cho phép trùng mật khẩu cũ
  const isSame = await bcrypt.compare(newPassword, user.passwordHash);
  if (isSame) {
    const error = new Error('Mật khẩu mới không được trùng với mật khẩu hiện tại');
    error.statusCode = 400;
    throw error;
  }

  // 3. Hash mật khẩu mới và cập nhật nguyên tử (CẤM dùng .save())
  const newPasswordHash = await bcrypt.hash(newPassword, 10);
  await User.updateOne(
    { _id: user._id },
    {
      $set: { passwordHash: newPasswordHash, refreshTokens: [] }, // Thu hồi tất cả phiên để bắt đăng nhập lại an toàn
    },
    { skipTenant: true }
  );

  // 4. Ghi AuditLog
  await AuditLog.create({
    companyId: user.companyId,
    userId: user._id,
    action: AUDIT_ACTIONS.CHANGE_PASSWORD,
    ipAddress: ip,
    userAgent,
    details: { changedAt: new Date() },
  });

  return {
    success: true,
    message: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại với mật khẩu mới.',
  };
};

/**
 * Yêu cầu mã OTP đặt lại mật khẩu khi quên mật khẩu
 */
export const forgotPassword = async ({ email, ip = null, userAgent = null }) => {
  const normalizedEmail = (email || '').trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail, isActive: true }).setOptions({ skipTenant: true });
  const response = { success: true, message: 'Nếu email đã đăng ký, hãy mở thư để nhận liên kết hoặc mã xác nhận trong 15 phút.' };
  if (!user) return response;
  const token = crypto.randomBytes(32).toString('hex');
  const linkHash = crypto.createHash('sha256').update(token).digest('hex');
  const otp = crypto.randomInt(100000, 1000000).toString();
  const otpHash = await bcrypt.hash(otp, 8);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 phút

  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        passwordReset: {
          otpHash, linkHash,
          expiresAt,
        },
      },
    },
    { skipTenant: true }
  );

  const resetUrl = config.clientUrl.replace(/\/$/, '') + '/login#reset=' + token + '&email=' + encodeURIComponent(normalizedEmail);
  try {
    const delivery = await EmailService.sendPasswordResetOtpEmail({ to: normalizedEmail, employeeName: user.fullName, otp, resetUrl });
    if (!delivery?.sentRealEmail) console.warn('[AuthService] Password reset email was not accepted by SMTP.', delivery?.reason || 'UNKNOWN');
  } catch (error) {
    console.warn('[AuthService] Password reset email delivery failed.', typeof error?.code === 'string' ? error.code : 'UNKNOWN');
  }
  await AuditLog.create({
    companyId: user.companyId, userId: user._id, action: AUDIT_ACTIONS.FORGOT_PASSWORD_REQUEST,
    ipAddress: ip, userAgent, details: { requestedAt: new Date() },
  });
  return response;
};

// [nat] Đặt lại mật khẩu (resetPassword)
export const resetPassword = async ({ email, otp, newPassword, ip = null, userAgent = null }) => {
  const normalizedEmail = (email || '').trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail, isActive: true })
    .select('+passwordReset +passwordHash')
    .setOptions({ skipTenant: true });

  if (!user || !user.passwordReset || !user.passwordReset.otpHash) {
    const error = new Error('Yêu cầu đặt lại mật khẩu không hợp lệ hoặc không tồn tại');
    error.statusCode = 400;
    throw error;
  }

  // Kiểm tra thời hạn OTP
  if (new Date(user.passwordReset.expiresAt) < new Date()) {
    await User.updateOne(
      { _id: user._id },
      { $set: { passwordReset: null } },
      { skipTenant: true }
    );
    const error = new Error('Mã xác thực OTP đã hết hạn (quá 15 phút). Vui lòng yêu cầu mã mới.');
    error.statusCode = 400;
    throw error;
  }

  // So khớp mã OTP
  const isOtpValid = otp.length === 64
    ? crypto.createHash('sha256').update(otp).digest('hex') === user.passwordReset.linkHash
    : await bcrypt.compare(otp, user.passwordReset.otpHash);
  if (!isOtpValid) {
    const error = new Error('Mã OTP xác thực không chính xác');
    error.statusCode = 400;
    throw error;
  }

  // Hash mật khẩu mới và xóa mã OTP, thu hồi toàn bộ refreshTokens cũ
  const newPasswordHash = await bcrypt.hash(newPassword, 10);
  const changed = await User.updateOne(
    { _id: user._id, 'passwordReset.otpHash': user.passwordReset.otpHash, 'passwordReset.expiresAt': mongoose.trusted({ $gt: new Date() }) },
    {
      $set: {
        passwordHash: newPasswordHash,
        passwordReset: null, passkeys: [],
        refreshTokens: [],
      },
    },
    { skipTenant: true }
  );

  if (!changed.modifiedCount) throw Object.assign(new Error('Liên kết đã dùng hoặc hết hạn'), { statusCode: 400 });
  await AuditLog.create({
    companyId: user.companyId,
    userId: user._id,
    action: AUDIT_ACTIONS.RESET_PASSWORD_SUCCESS,
    ipAddress: ip,
    userAgent,
    details: { email: normalizedEmail, resetAt: new Date() },
  });

  return {
    success: true,
    message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập ngay với mật khẩu mới.',
  };
};

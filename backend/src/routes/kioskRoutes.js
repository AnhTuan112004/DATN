/**
 * [Chấm công & FaceID Kiosk] Định tuyến API riêng cho Kiosk FaceID: lấy thông tin thiết bị, cấp challenge nonce 60s và xác thực 2 vector khuôn mặt.
 * @author nat
 */
import express from 'express';
import { z } from 'zod';
import { authenticateKioskDevice } from '../middleware/kioskAuth.js';
import { kioskLimiter } from '../middleware/rateLimiter.js';
import { createKioskChallenge, verifyAndConsumeNonce } from '../services/kioskChallengeService.js';
import { getKioskReceipt, identifyKioskFace, processKioskFaceCheckIn } from '../services/kioskAttendanceService.js';
import { verifyAndProcessQrScan } from '../services/qrAttendanceService.js';
import { AuditLog, User } from '../models/index.js';
import { AUDIT_ACTIONS } from '../config/constants.js';

import { checkKioskLock, recordFaceResult } from '../middleware/kioskAttempts.js';

const router = express.Router();

/**
 * Schema Zod .strict() xác thực dữ liệu điểm danh Kiosk FaceID Tầng 2
 */
const kioskCheckInSchema = z.object({
  nonce: z.string().min(1, 'Nonce thử thách là bắt buộc'),
  vStart: z.array(z.number().finite()).length(128, 'vStart bắt buộc phải là vector embedding 128 chiều'),
  vEnd: z.array(z.number().finite()).length(128, 'vEnd bắt buộc phải là vector embedding 128 chiều'),
  padFrames: z.array(z.array(z.string().length(25600).regex(/^[A-Za-z0-9+/]+$/)).length(2)).length(3),
  mode: z.enum(['AUTO', 'CHECK_IN', 'CHECK_OUT']).optional(),
  faceCount: z.number().int().min(1).max(20),
}).strict();

const kioskIdentifySchema = z.object({
  descriptor: z.array(z.number().finite()).length(128, 'Vector khuôn mặt phải có 128 chiều'),
}).strict();

const kioskFaceFeedbackSchema = z.object({
  outcome: z.literal('MISMATCH_REPORTED'),
  eventId: z.string().uuid(),
  employeeId: z.string().regex(/^[a-f\d]{24}$/i),
  faceCount: z.number().int().min(1).max(20),
}).strict();

/**
 * GET /api/kiosk/info
 * Kiểm tra trạng thái kết nối và cấu hình của Kiosk
 */
router.get('/info', authenticateKioskDevice, (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      companyId: req.kiosk.companyId,
      companyName: req.kiosk.companyName,
      deviceId: req.kiosk.deviceId,
      description: req.kiosk.description,
      activeLocation: req.kiosk.activeLocation,
      status: 'ONLINE',
      serverTime: new Date().toISOString(),
    },
  });
});

/**
 * GET /api/kiosk/challenge
 * Cấp Nonce ngẫu nhiên kèm thử thách sinh trắc học Tầng 1 (TTL 60s)
 */
router.get('/challenge', authenticateKioskDevice, kioskLimiter, checkKioskLock, (req, res) => {
  const challenge = createKioskChallenge(
    req.kiosk.companyId,
    req.kiosk.deviceId,
    'PASSIVE_PAD'
  );

  res.status(200).json({
    success: true,
    data: challenge,
  });
});

/**
 * POST /api/kiosk/identify
 * Tìm nhân viên đã đăng ký trước khi chạy PAD; tuyệt đối không ghi chấm công.
 */
router.post('/identify', authenticateKioskDevice, kioskLimiter, checkKioskLock, async (req, res, next) => {
  try {
    const { descriptor } = kioskIdentifySchema.parse(req.body);
    const employee = await identifyKioskFace({ companyId: req.kiosk.companyId, descriptor });
    return res.status(200).json({ success: true, data: { employee } });
  } catch (error) {
    recordFaceResult(req.kiosk, error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, code: 'INVALID_FACE_DESCRIPTOR', message: 'Vector khuôn mặt không hợp lệ.' });
    }
    if (['NO_TEMPLATES_FOUND', 'NO_MATCH_FOUND', 'AMBIGUOUS_MATCH'].includes(error.code)) {
      return res.status(error.statusCode || 404).json({
        success: false,
        code: error.code,
        message: error.code === 'NO_MATCH_FOUND' || error.code === 'NO_TEMPLATES_FOUND'
          ? 'Khuôn mặt này chưa được đăng ký FaceID.'
          : error.message,
        fallbackTo1To1: Boolean(error.fallbackTo1To1),
      });
    }
    return next(error);
  }
});

// Kiosk từ chối tại camera cũng kết thúc một lượt thử, dù không gửi ảnh lên.
router.post('/pad-failed', authenticateKioskDevice, kioskLimiter, checkKioskLock, (req, res) => {
  const parsed = z.object({ nonce: z.string().length(48) }).strict().safeParse(req.body);
  if (!parsed.success) return res.sendStatus(400);
  verifyAndConsumeNonce(parsed.data.nonce, req.kiosk.companyId, req.kiosk.deviceId);
  recordFaceResult(req.kiosk, { code: 'PAD_FAILED' });
  return res.sendStatus(204);
});

// Chỉ đọc kết quả đã ghi bằng đúng thiết bị. Không xác thực lại hoặc chuyển ca.
router.post('/receipt', authenticateKioskDevice, kioskLimiter, async (req, res) => {
  const parsed = z.object({ nonce: z.string().regex(/^[a-f0-9]{48}$/) }).strict().safeParse(req.body);
  if (!parsed.success) return res.sendStatus(400);
  const data = await getKioskReceipt(req.kiosk, parsed.data.nonce);
  res.set('Cache-Control', 'no-store').json({ success: true, data });
});

/**
 * POST /api/kiosk/check-in
 * Điểm danh FaceID Tầng 2: So khớp 1:N & ghi nhận AttendanceLog
 */
router.post('/check-in', authenticateKioskDevice, kioskLimiter, checkKioskLock, async (req, res, next) => {
  let detectedFaceCount = null;
  try {
    const validatedData = kioskCheckInSchema.parse(req.body);
    detectedFaceCount = validatedData.faceCount ?? null;
    if (detectedFaceCount !== null && detectedFaceCount > 1) {
      return res.status(409).json({
        success: false,
        code: 'MULTIPLE_FACES_DETECTED',
        message: 'Có nhiều khuôn mặt trong khung hình. Mỗi lượt chỉ được xác minh một người.',
      });
    }

    const result = await processKioskFaceCheckIn({
      companyId: req.kiosk.companyId,
      deviceId: req.kiosk.deviceId,
      nonce: validatedData.nonce,
      vStart: validatedData.vStart,
      vEnd: validatedData.vEnd,
      faceCount: validatedData.faceCount ?? 1,
      padFrames: validatedData.padFrames,
      mode: validatedData.mode || 'AUTO',
    });

    recordFaceResult(req.kiosk);
    res.status(200).json({
      success: true,
      message: `Xác thực sinh trắc học thành công! Ghi nhận ${result.actionType} cho ${result.employee.fullName}`,
      data: result,
    });
  } catch (error) {
    recordFaceResult(req.kiosk, error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu điểm danh không hợp lệ',
        errors: error.errors,
      });
    }
    if (['NO_MATCH_FOUND', 'AMBIGUOUS_MATCH', 'NO_TEMPLATES_FOUND', 'NO_TEMPLATES_REGISTERED', 'NO_VALID_DESCRIPTORS'].includes(error.code)) {
      try {
        await AuditLog.create({
          companyId: req.kiosk.companyId,
          action: AUDIT_ACTIONS.KIOSK_FACE_DIAGNOSTIC,
          details: {
            outcome: error.code === 'AMBIGUOUS_MATCH' ? 'AMBIGUOUS_MATCH' : error.code === 'NO_MATCH_FOUND' ? 'NO_MATCH' : ['NO_TEMPLATES_FOUND', 'NO_TEMPLATES_REGISTERED'].includes(error.code) ? 'NO_ENROLLMENTS' : 'NO_VALID_DESCRIPTORS',
            faceCount: detectedFaceCount,
            deviceId: req.kiosk.deviceId,
          },
        });
      } catch (auditError) {
        console.error('Không ghi được chẩn đoán nhận diện kiosk:', auditError);
      }
    }
    // Trả mã chẩn đoán kiosk theo allowlist để giao diện phân biệt mặt chưa đăng ký
    // với lỗi camera/PAD; không để lộ mã lỗi nội bộ khác.
    if (['NO_MATCH_FOUND', 'NO_TEMPLATES_FOUND', 'NO_TEMPLATES_REGISTERED'].includes(error.code)) {
      return res.status(error.statusCode || 422).json({
        success: false,
        error: error.message,
        message: error.message,
        code: error.code,
      });
    }
    // Kiosk cần nhận diện xung đột ca đã ghi nhận để tự chuyển sang chờ
    // người hiện tại rời khung hình, thay vì hiện hộp thoại lỗi thao tác.
    if (error.code === 'ATTENDANCE_CONFLICT') {
      return res.status(error.statusCode || 409).json({
        success: false,
        error: error.message,
        message: error.message,
        code: error.code,
      });
    }
    next(error);
  }
});

router.post('/feedback', authenticateKioskDevice, kioskLimiter, async (req, res, next) => {
  try {
    const { eventId, employeeId, faceCount } = kioskFaceFeedbackSchema.parse(req.body);
    const employeeExists = await User.exists({ _id: employeeId, companyId: req.kiosk.companyId, isActive: true });
    if (!employeeExists) return res.status(404).json({ success: false, message: 'Không tìm thấy hồ sơ nhân viên trong công ty.' });

    await AuditLog.create({
      companyId: req.kiosk.companyId,
      targetUserId: employeeId,
      action: AUDIT_ACTIONS.KIOSK_FACE_DIAGNOSTIC,
      details: { outcome: 'MISMATCH_REPORTED', eventId, faceCount, deviceId: req.kiosk.deviceId },
    });
    res.status(201).json({ success: true, message: 'Đã ghi nhận phản hồi để quản trị viên kiểm tra.' });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, message: 'Thông tin phản hồi không hợp lệ.' });
    next(error);
  }
});

/**
 * POST /api/kiosk/qr-check-in
 * Điểm danh Kiosk bằng cách quét mã QR Động của nhân viên
 */
router.post('/qr-check-in', authenticateKioskDevice, kioskLimiter, async (req, res, next) => {
  try {
    const { qrData, referenceDate } = req.body;
    if (!qrData) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu mã QR (qrData) không được để trống',
      });
    }

    const result = await verifyAndProcessQrScan({
      scannerCompanyId: req.kiosk.companyId,
      qrData,
      deviceId: req.kiosk.deviceId,
      referenceDate: referenceDate ? new Date(referenceDate) : new Date(),
    });

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

export default router;

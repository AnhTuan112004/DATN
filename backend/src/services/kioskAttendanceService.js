/**
 * [Chấm công & FaceID Kiosk] Nghiệp vụ đối khớp 1:N khuôn mặt bằng 2 vector (V_start, V_end), kiểm tra biên an toàn 0.15 và khóa tạm sau 5 lần sai.
 * @author nat
 */
import { createHash } from 'node:crypto';
import { kioskPad } from './kioskPad.js';
import { shiftTiming, ATTENDANCE_ZONE } from './attendanceClock.js';
import { attendanceConflict, finishShift } from './attendanceTransition.js';
import { Company, User, FaceTemplate, AttendanceLog, Department } from '../models/index.js';
import { verifyAndConsumeNonce } from './kioskChallengeService.js';
import { verifyLivenessContinuity, matchFace1ToN } from './faceMatchingService.js';
import { ATTENDANCE_METHODS, ATTENDANCE_STATUS } from '../config/constants.js';

function receiptFor(companyId, deviceId, nonce) {
  return createHash('sha256').update(JSON.stringify([String(companyId), deviceId, nonce])).digest('hex');
}

export async function getKioskReceipt({ companyId, deviceId }, nonce) {
  const key = receiptFor(companyId, deviceId, nonce);
  const log = await AttendanceLog.findOne({
    companyId, $or: [{ kioskInReceipt: key }, { kioskOutReceipt: key }],
  }).select('checkInTime checkOutTime kioskInReceipt').lean();
  if (!log) return null;
  const isIn = log.kioskInReceipt === key;
  const time = isIn ? log.checkInTime : log.checkOutTime;
  return time ? { actionType: isIn ? 'CHECK_IN' : 'CHECK_OUT', time } : null;
}

/**
 * Đối chiếu khuôn mặt trước khi chạy PAD để Kiosk phân biệt người chưa đăng ký.
 * Hàm chỉ nhận diện, không tạo hay cập nhật bản ghi chấm công.
 */
export const identifyKioskFace = async ({ companyId, descriptor }) => {
  if (!Array.isArray(descriptor) || descriptor.length !== 128 || descriptor.some((value) => !Number.isFinite(value))) {
    const error = new Error('Vector khuôn mặt không hợp lệ.');
    error.statusCode = 400;
    error.code = 'INVALID_FACE_DESCRIPTOR';
    throw error;
  }

  const templates = await FaceTemplate.find({ companyId, hasConsent: true }).select('+descriptors');
  if (!templates?.length) {
    const error = new Error('Khuôn mặt này chưa được đăng ký FaceID.');
    error.statusCode = 404;
    error.code = 'NO_TEMPLATES_FOUND';
    throw error;
  }

  const match = matchFace1ToN(descriptor, templates);
  if (!match.success) {
    const error = new Error(match.message);
    error.statusCode = match.reason === 'AMBIGUOUS_MATCH' ? 409 : 404;
    error.code = match.reason;
    error.fallbackTo1To1 = match.fallbackTo1To1 || false;
    throw error;
  }

  const employee = await User.findOne({ _id: match.userId, companyId, isActive: true })
    .select('_id fullName employeeCode role');
  if (!employee) {
    const error = new Error('Hồ sơ khuôn mặt chưa gắn với nhân viên đang hoạt động.');
    error.statusCode = 404;
    error.code = 'NO_MATCH_FOUND';
    throw error;
  }

  return {
    userId: employee._id,
    fullName: employee.fullName,
    employeeCode: employee.employeeCode,
    role: employee.role,
  };
};

/**
 * Xử lý luồng Chấm Công Kiosk FaceID Tầng 2
 * @param {object} params
 * @param {string} params.companyId
 * @param {string} params.deviceId
 * @param {string} params.nonce
 * @param {number[]} params.vStart Vector 128D ban đầu
 * @param {number[]} params.vEnd Vector 128D kết thúc thử thách
 * @param {string[][]} params.padFrames
 */
export const processKioskFaceCheckIn = async ({
  companyId,
  deviceId,
  nonce,
  vStart,
  vEnd,
  faceCount = 1,
  padFrames,
  mode = 'AUTO',
}) => {
  if (Number.isFinite(faceCount) && faceCount > 1) {
    const error = new Error('Có nhiều khuôn mặt trong khung hình. Mỗi lượt chỉ được xác minh một người.');
    error.statusCode = 409;
    error.code = 'MULTIPLE_FACES_DETECTED';
    throw error;
  }
  const checkTime = new Date(Date.now());

  // Mỗi lượt phải hoàn tất thử thách PAD do máy chủ cấp.
  if (!nonce || nonce.startsWith('direct_') || nonce.startsWith('simulated_')) {
    const error = new Error('Cần hoàn tất thử thách xác thực khuôn mặt trước khi chấm công.');
    error.statusCode = 422;
    error.code = 'LIVENESS_CHALLENGE_REQUIRED';
    throw error;
  }
  const challenge = verifyAndConsumeNonce(nonce, companyId, deviceId);
  if (challenge.challengeType !== 'PASSIVE_PAD' || checkTime.getTime() - challenge.createdAt < 700) {
    throw Object.assign(new Error('Thử thách PAD chưa hoàn tất.'), { statusCode: 422, code: 'PAD_FAILED' });
  }

  if (!Array.isArray(vStart) || !Array.isArray(vEnd) || vStart.length !== 128 || vEnd.length !== 128) {
    const error = new Error('Cần gửi hai vector khuôn mặt hợp lệ cho thử thách.');
    error.statusCode = 422;
    error.code = 'LIVENESS_SAMPLES_REQUIRED';
    throw error;
  }
  const continuityCheck = verifyLivenessContinuity(vStart, vEnd);
  if (!continuityCheck.isValid) {
    const error = new Error(continuityCheck.message);
    error.statusCode = 422;
    error.code = 'LIVENESS_CONTINUITY_FAILED';
    throw error;
  }

  if (!await kioskPad.verify(padFrames)) {
    throw Object.assign(new Error('Không xác minh được người thật. Vui lòng thử lại.'), {
      statusCode: 422, code: 'PAD_FAILED',
    });
  }

  // 3. Lấy toàn bộ mẫu khuôn mặt của công ty (chỉ lấy mẫu có đồng ý BVDLCN)
  const faceTemplates = await FaceTemplate.find({
    companyId,
    hasConsent: true,
  }).select('+descriptors');

  if (!faceTemplates || faceTemplates.length === 0) {
    const error = new Error('Doanh nghiệp chưa có dữ liệu mẫu khuôn mặt nào được đăng ký');
    error.statusCode = 404;
    error.code = 'NO_TEMPLATES_FOUND';
    throw error;
  }

  // 4. So khớp 1:N với vector kết thúc thử thách (vEnd)
  const matchResult = matchFace1ToN(vEnd, faceTemplates);

  if (!matchResult.success) {
    const error = new Error(matchResult.message);
    error.statusCode = matchResult.fallbackTo1To1 ? 409 : 422;
    error.fallbackTo1To1 = matchResult.fallbackTo1To1 || false;
    error.code = matchResult.reason;
    error.data = matchResult;
    throw error;
  }

  const initial = matchFace1ToN(vStart, faceTemplates);
  if (!initial.success || String(initial.userId) !== String(matchResult.userId)) {
    throw Object.assign(new Error('Danh tính thay đổi trong khi quét. Vui lòng thử lại.'), {
      statusCode: 422, code: 'LIVENESS_CONTINUITY_FAILED',
    });
  }

  // 5. Lấy thông tin chi tiết nhân sự được nhận diện
  const user = await User.findById(matchResult.userId).select(
    '_id fullName employeeCode departmentId avatarUrl role isActive'
  );

  if (!user || !user.isActive) {
    const error = new Error('Nhân sự đã nghỉ việc hoặc tài khoản đã bị vô hiệu hóa');
    error.statusCode = 403;
    error.code = 'USER_DEACTIVATED';
    throw error;
  }

  // Lấy tên phòng ban
  let departmentName = 'Văn phòng chung';
  if (user.departmentId) {
    const dept = await Department.findById(user.departmentId).select('name');
    if (dept) departmentName = dept.name;
  }

  // 6. Kiểm tra ca làm việc & lấy địa điểm hiện tại của Kiosk
  const company = await Company.findById(companyId).select(
    'name settings.shifts settings.locations settings.activeLocationId'
  );
  const defaultShift = company?.settings?.shifts?.[0] || {
    startTime: '08:30',
    endTime: '17:30',
    gracePeriodMinutes: 15,
  };

  const locations = company?.settings?.locations || [];
  const activeLocId = company?.settings?.activeLocationId;
  const activeLocation =
    locations.find((l) => l.locationId === activeLocId) ||
    locations.find((l) => l.isPrimary) ||
    locations[0] ||
    null;

  const { todayStr, isLate, currentMinutes, shiftStartMinutes } = shiftTiming(checkTime, defaultShift);

  // 7. Ghi nhận hoặc cập nhật nhật ký điểm danh trong AttendanceLog
  let attendanceLog = await AttendanceLog.findOne({
    companyId,
    userId: user._id,
    date: todayStr,
  });

  const actionType = mode === 'AUTO'
    ? (attendanceLog?.checkInTime ? 'CHECK_OUT' : 'CHECK_IN')
    : mode;
  let workDurationMinutes = 0;

  if (attendanceLog?.checkOutTime || (actionType === 'CHECK_IN' && attendanceLog?.checkInTime)) {
    throw attendanceConflict(attendanceLog.checkOutTime ? 'Ca làm đã kết thúc.' : 'Bạn đã vào ca.');
  }
  if (mode === 'AUTO' && attendanceLog?.checkInTime) {
    const [hour, minute] = (defaultShift.endTime || '17:30').split(':').map(Number);
    if (checkTime - attendanceLog.checkInTime < 5 * 60_000 || currentMinutes < hour * 60 + minute) {
      throw attendanceConflict('Bạn đã vào ca. Nếu muốn ra ca ngay, hãy chọn chế độ Tan ca rồi quét lại.');
    }
  }
  const kioskLocationData = activeLocation
    ? {
        latitude: activeLocation.latitude,
        longitude: activeLocation.longitude,
        accuracy: 1,
        distanceMeters: 0,
      }
    : undefined;

  if (actionType === 'CHECK_IN') {
    const entry = {
      kioskInReceipt: receiptFor(companyId, deviceId, nonce),
      checkInTime: checkTime,
      checkOutTime: null,
      method: ATTENDANCE_METHODS.FACE,
      status: ATTENDANCE_STATUS.VALID,
      deviceId,
      location: kioskLocationData,
      isLate,
      lateMinutes: isLate ? Math.max(0, currentMinutes - shiftStartMinutes) : 0,
      workDurationMinutes: 0,
    };
    if (!attendanceLog) {
      try {
        attendanceLog = await AttendanceLog.create({ companyId, userId: user._id, date: todayStr, ...entry });
      } catch (error) {
        if (error.code === 11000) throw attendanceConflict('Đã có lượt chấm công khác. Hãy kiểm tra lại giờ vào.');
        throw error;
      }
    } else {
      // Chỉ thay bản ghi vắng trống. Không ghi đè điều chỉnh của HR hay một lượt vừa ghi ở máy khác.
      attendanceLog = await AttendanceLog.findOneAndUpdate({
        _id: attendanceLog._id, companyId, userId: user._id, date: todayStr,
        status: ATTENDANCE_STATUS.ABSENT, checkInTime: null, checkOutTime: null, adjustedBy: null,
      }, { $set: { ...entry, adjustmentReason: null } }, { new: true, runValidators: true });
      if (!attendanceLog) throw attendanceConflict('Bản ghi đã thay đổi hoặc cần HR đối soát.');
    }
  } else {
    attendanceLog = await finishShift(attendanceLog, checkTime, {
      kioskOutReceipt: receiptFor(companyId, deviceId, nonce),
      ...(kioskLocationData && attendanceLog?.location?.latitude == null ? { location: kioskLocationData } : {}),
    });
    workDurationMinutes = attendanceLog.workDurationMinutes;
  }

  const formattedTime = checkTime.toLocaleTimeString('vi-VN', {
    timeZone: ATTENDANCE_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const formatAttendanceClock = (value) => value
    ? new Date(value).toLocaleTimeString('vi-VN', {
        timeZone: ATTENDANCE_ZONE,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      })
    : null;

  return {
    success: true,
    actionType,
    employee: {
      userId: user._id,
      fullName: user.fullName,
      employeeCode: user.employeeCode,
      departmentName,
      role: user.role,
      avatarUrl: user.avatarUrl,
    },
    attendance: {
      date: todayStr,
      time: formattedTime,
      checkInTime: formatAttendanceClock(attendanceLog.checkInTime),
      checkOutTime: formatAttendanceClock(attendanceLog.checkOutTime),
      isLate: attendanceLog.isLate,
      lateMinutes: attendanceLog.lateMinutes || 0,
      workDurationMinutes,
      method: ATTENDANCE_METHODS.FACE,
      deviceId,
      locationName: activeLocation?.name || 'Văn phòng chính',
    },
    biometricVerification: {
      euclideanDistance: matchResult.euclideanDistance,
      cosineDistance: matchResult.cosineDistance,
      confidence: matchResult.confidence,
    },
  };
};

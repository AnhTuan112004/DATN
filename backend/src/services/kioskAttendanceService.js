/**
 * [Chấm công & FaceID Kiosk] Nghiệp vụ đối khớp 1:N khuôn mặt bằng 2 vector (V_start, V_end), kiểm tra biên an toàn 0.15 và khóa tạm sau 5 lần sai.
 * @author nat
 */
import { shiftTiming, ATTENDANCE_ZONE } from './attendanceClock.js';
import { attendanceConflict, finishShift } from './attendanceTransition.js';
import { Company, User, FaceTemplate, AttendanceLog, Department } from '../models/index.js';
import { verifyAndConsumeNonce } from './kioskChallengeService.js';
import { verifyLivenessContinuity, matchFace1ToN } from './faceMatchingService.js';
import { ATTENDANCE_METHODS, ATTENDANCE_STATUS } from '../config/constants.js';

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
 * @param {Date} params.referenceDate
 */
export const processKioskFaceCheckIn = async ({
  companyId,
  deviceId,
  nonce,
  vStart,
  vEnd,
  faceCount = 1,
  referenceDate = new Date(),
  mode = 'AUTO',
}) => {
  if (Number.isFinite(faceCount) && faceCount > 1) {
    const error = new Error('Có nhiều khuôn mặt trong khung hình. Mỗi lượt chỉ được xác minh một người.');
    error.statusCode = 409;
    error.code = 'MULTIPLE_FACES_DETECTED';
    throw error;
  }
  const checkTime = new Date(referenceDate);

  // 1. Xác thực Nonce một lần; chỉ luồng direct/simulated cũ mới được bỏ qua challenge.
  if (!nonce || nonce.startsWith('direct_') || nonce.startsWith('simulated_')) {
    const error = new Error('Cần hoàn tất thử thách xác thực khuôn mặt trước khi chấm công.');
    error.statusCode = 422;
    error.code = 'LIVENESS_CHALLENGE_REQUIRED';
    throw error;
  }
  verifyAndConsumeNonce(nonce, companyId, deviceId);

  // Chỉ nhận hai vector 128 chiều; luồng này không nhận/lưu tệp ảnh camera.
  // Kiosk tự lấy mẫu liên tiếp; máy chủ kiểm tra nonce dùng một lần và độ liên tục vector.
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

  let actionType = 'CHECK_IN';
  let workDurationMinutes = 0;

  // Quyết định actionType theo mode
  if (mode === 'CHECK_IN') {
    actionType = 'CHECK_IN';
  } else if (mode === 'CHECK_OUT') {
    actionType = 'CHECK_OUT';
  } else {
    // Mode 'AUTO': chưa có log -> CHECK_IN; đã có log -> CHECK_OUT
    actionType = !attendanceLog ? 'CHECK_IN' : 'CHECK_OUT';
  }

  if (attendanceLog?.checkOutTime || (actionType === 'CHECK_IN' && attendanceLog?.checkInTime)) {
    throw attendanceConflict(attendanceLog.checkOutTime ? 'Ca làm đã kết thúc.' : 'Bạn đã vào ca.');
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
    const lateMinutes = isLate ? Math.max(0, currentMinutes - shiftStartMinutes) : 0;
    if (!attendanceLog) {
      attendanceLog = await AttendanceLog.create({
        companyId,
        userId: user._id,
        date: todayStr,
        checkInTime: checkTime,
        checkOutTime: null,
        method: ATTENDANCE_METHODS.FACE,
        status: ATTENDANCE_STATUS.VALID,
        deviceId,
        location: kioskLocationData,
        isLate,
        lateMinutes,
        workDurationMinutes: 0,
      });
    } else {
      // Đã có bản ghi nhưng đang ở chế độ Check-In -> cập nhật lại giờ checkIn nếu chưa có hoặc giữ nguyên
      if (!attendanceLog.checkInTime) {
        attendanceLog.checkInTime = checkTime;
        attendanceLog.isLate = isLate;
        attendanceLog.lateMinutes = lateMinutes;
        if (kioskLocationData) attendanceLog.location = kioskLocationData;
        await attendanceLog.save();
      }
    }
  } else {
    attendanceLog = await finishShift(attendanceLog, checkTime,
      kioskLocationData && !attendanceLog?.location?.latitude ? { location: kioskLocationData } : {});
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

  const lateMinutes = isLate ? Math.max(0, currentMinutes - shiftStartMinutes) : 0;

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
      isLate: actionType === 'CHECK_IN' ? isLate : attendanceLog.isLate,
      lateMinutes: actionType === 'CHECK_IN' ? lateMinutes : (attendanceLog.lateMinutes || 0),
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

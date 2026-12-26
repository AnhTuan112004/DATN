/**
 * [Chấm công] Quản lý chuyển đổi trạng thái bản ghi chấm công và kiểm tra quy tắc khóa kỳ lương.
 * @author nat
 */
import { ATTENDANCE_METHODS } from '../config/constants.js';
import { AttendanceLog } from '../models/index.js';

// [nat] Xử lý chấm công conflict (attendanceConflict)
export function attendanceConflict(message) {
  return Object.assign(new Error(message), { statusCode: 409, code: 'ATTENDANCE_CONFLICT' });
}

// Thiết bị thứ hai không được phép ghi đè ca làm việc đã hoàn tất.
export async function finishShift(log, checkTime, changes = {}) {
  if (!log?.checkInTime || log.checkOutTime) {
    throw attendanceConflict(log?.checkOutTime ? 'Ca làm đã kết thúc.' : 'Chưa có giờ vào ca hợp lệ.');
  }
  if (log.adjustedBy || log.method === ATTENDANCE_METHODS.MANUAL_ADJUSTMENT) {
    throw attendanceConflict('Công đã được điều chỉnh thủ công. Hãy liên hệ HR để đối soát.');
  }
  if (!(checkTime > log.checkInTime)) {
    throw attendanceConflict('Giờ ra ca phải sau giờ vào ca. Vui lòng kiểm tra lại giờ vào.');
  }
  const workDurationMinutes = Math.round((checkTime - log.checkInTime) / 60000);
  const saved = await AttendanceLog.findOneAndUpdate(
    { _id: log._id, companyId: log.companyId, userId: log.userId, checkInTime: log.checkInTime, checkOutTime: null,
      adjustedBy: null, method: log.method, status: log.status, workDurationMinutes: log.workDurationMinutes },
    { $set: { ...changes, checkOutTime: checkTime, workDurationMinutes } },
    { new: true, runValidators: true }
  );
  if (!saved) throw attendanceConflict('Bản ghi đã thay đổi. Vui lòng tải lại.');
  return saved;
}

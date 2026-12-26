/**
 * [Cơ sở dữ liệu (11 Collections)] Collection 5/11 (attendanceLogs): nhật ký chấm công vào/ra ca (FACE/GPS/QR), thiết bị Kiosk, tọa độ và giờ làm thêm.
 * @author nat
 */
import mongoose from 'mongoose';
import { ATTENDANCE_METHODS, ATTENDANCE_STATUS } from '../config/constants.js';
import { tenantPlugin } from '../plugins/tenantPlugin.js';

const { Schema } = mongoose;

// Schema lưu nhật ký chấm công hàng ngày của từng nhân viên (FaceID Kiosk, GPS, hoặc mã QR)
const AttendanceLogSchema = new Schema({
  companyId: {
    type: Schema.Types.ObjectId,
    ref: 'Company',
    required: true,
    index: true,
    immutable: true, // Mã công ty không thể sửa đổi
  },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, // Nhân viên chấm công

  date: { type: String, required: true, index: true }, // Ngày chấm công (định dạng YYYY-MM-DD)
  checkInTime: { type: Date, default: null },          // Thời điểm vào ca
  checkOutTime: { type: Date, default: null },         // Thời điểm tan ca

  method: {                                            // Phương thức chấm công: FACE, GPS, QR
    type: String,
    enum: Object.values(ATTENDANCE_METHODS),
    required: true,
  },

  status: {                                            // Trạng thái bản ghi công (VALID, INVALID...)
    type: String,
    enum: Object.values(ATTENDANCE_STATUS),
    default: ATTENDANCE_STATUS.VALID,
    index: true,
  },

  // Tra cứu lượt Kiosk khi thiết bị mất phản hồi. Không lưu nonce gốc hay mẫu ảnh.
  kioskInReceipt: { type: String, select: false },
  kioskOutReceipt: { type: String, select: false },
  deviceId: { type: String, default: null },           // Mã thiết bị Kiosk hoặc trình duyệt
  location: {                                          // Thông tin vị trí GPS khi chấm công
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    accuracy: { type: Number, default: null },
    distanceMeters: { type: Number, default: null },   // Khoảng cách tới văn phòng (mét)
  },

  workDurationMinutes: { type: Number, default: 0 },   // Tổng số phút làm việc thực tế trong ngày
  overtimeMinutes: { type: Number, default: 0 },       // Số phút làm thêm giờ (OT)
  nightShiftMinutes: { type: Number, default: 0 },     // Số phút làm ca đêm (22h - 06h)
  lateMinutes: { type: Number, default: 0, min: 0 },
  isLate: { type: Boolean, default: false },           // Đánh dấu đi muộn (sau 08:45)
  isEarlyLeave: { type: Boolean, default: false },     // Đánh dấu về sớm

  adjustmentReason: { type: String, default: null },   // Lý do điều chỉnh công (nếu có giải trình được duyệt)
  adjustedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null }, // Người thực hiện điều chỉnh
}, { timestamps: true });

// Đảm bảo mỗi nhân viên chỉ có duy nhất 1 bản ghi chấm công cho mỗi ngày
AttendanceLogSchema.index({ companyId: 1, userId: 1, date: 1 }, { unique: true });
AttendanceLogSchema.index({ companyId: 1, date: 1, status: 1 });

// Áp dụng plugin cách ly dữ liệu theo từng công ty (Multi-tenant Fail-Closed)
AttendanceLogSchema.plugin(tenantPlugin);

export const AttendanceLog = mongoose.model('AttendanceLog', AttendanceLogSchema);

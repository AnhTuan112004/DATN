/**
 * [Cơ sở dữ liệu (11 Collections)] Collection 8/11 (notifications): lưu trữ thông báo hệ thống và trạng thái đã đọc/chưa đọc của từng nhân viên.
 * @author nat
 */
import mongoose from 'mongoose';
import { tenantPlugin } from '../plugins/tenantPlugin.js';

const { Schema } = mongoose;

// Schema lưu thông báo real-time (gửi qua Socket.io) và lịch sử thông báo của từng người dùng
const NotificationSchema = new Schema({
  companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true, immutable: true }, // Mã công ty (bất biến)
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },                        // Người nhận thông báo

  title: { type: String, required: true },   // Tiêu đề thông báo
  message: { type: String, required: true }, // Nội dung chi tiết thông báo
  type: {                                    // Phân loại thông báo theo nghiệp vụ
    type: String,
    enum: ['SYSTEM', 'LEAVE_REQUEST', 'ATTENDANCE_ALERT', 'CONTRACT_EXPIRY', 'PAYROLL_READY', 'ROLE_PROPOSAL', 'TRANSFER_PROPOSAL', 'INTERVIEW_RESPONSE', 'FACE_ENROLLMENT_REQUEST'],
    default: 'SYSTEM',
  },

  isRead: { type: Boolean, default: false },       // Trạng thái đã đọc / chưa đọc
  isImportant: { type: Boolean, default: false, index: true },
  remindAt: { type: Date, default: null, index: true },
  data: { type: Schema.Types.Mixed, default: {} }, // Dữ liệu đính kèm (VD: idempotencyKey để tránh gửi trùng thông báo nhắc hợp đồng)
}, { timestamps: true });

// Chỉ mục tối ưu truy vấn đếm thông báo chưa đọc và kiểm tra khóa chống trùng lặp
NotificationSchema.index({ userId: 1, isRead: 1 });
NotificationSchema.index({ companyId: 1, 'data.idempotencyKey': 1 });

// Bắt buộc cách ly dữ liệu theo từng công ty (Multi-tenant Fail-Closed)
NotificationSchema.plugin(tenantPlugin);

export const Notification = mongoose.model('Notification', NotificationSchema);

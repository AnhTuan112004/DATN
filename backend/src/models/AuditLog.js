/**
 * [Cơ sở dữ liệu (11 Collections)] Collection 9/11 (auditLogs): nhật ký kiểm toán mọi thao tác nhạy cảm (đăng nhập, xem lương, duyệt đơn, gọi AI, thay đổi cấu hình).
 * @author nat
 */
import mongoose from 'mongoose';
import { AUDIT_ACTIONS } from '../config/constants.js';
import { tenantPlugin } from '../plugins/tenantPlugin.js';

const { Schema } = mongoose;

// Schema lưu nhật ký kiểm toán mọi hành động nhạy cảm (xem lương người khác, duyệt đơn, đổi quyền, gọi AI)
const AuditLogSchema = new Schema({
  companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true, immutable: true }, // Mã công ty (bất biến)
  userId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },                         // Người thực hiện hành động
  targetUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },                   // Nhân sự bị tác động (nếu có)

  action: {                                  // Tên loại hành động kiểm toán
    type: String,
    enum: Object.values(AUDIT_ACTIONS),
    required: true,
  },

  ipAddress: { type: String, default: null },            // Địa chỉ IP thực hiện
  userAgent: { type: String, default: null },            // Trình duyệt / thiết bị
  details: { type: Schema.Types.Mixed, default: {} },    // Thông tin chi tiết bổ sung
  timestamp: { type: Date, default: Date.now, index: true }, // Thời điểm ghi nhận
}, { timestamps: false });

// Áp dụng plugin cách ly dữ liệu theo từng công ty (Multi-tenant Fail-Closed)
AuditLogSchema.plugin(tenantPlugin);

export const AuditLog = mongoose.model('AuditLog', AuditLogSchema);

/**
 * [Cơ sở dữ liệu (11 Collections)] Collection 6/11 (leaveRequests): đơn nghỉ phép, OT, WFH, giải trình công kèm lịch sử duyệt cố định 2 cấp (Manager → HR).
 * @author nat
 */
import mongoose from 'mongoose';
import { LEAVE_REQUEST_TYPES, APPROVAL_STATUS } from '../config/constants.js';
import { tenantPlugin } from '../plugins/tenantPlugin.js';

const { Schema } = mongoose;

// Schema lưu thông tin quyết định của từng cấp duyệt (Quản lý trực tiếp hoặc Nhân sự/CEO)
const ApprovalStepSchema = new Schema({
  approverId: { type: Schema.Types.ObjectId, ref: 'User', default: null },                             // Người phê duyệt
  decision: { type: String, enum: Object.values(APPROVAL_STATUS), default: APPROVAL_STATUS.PENDING },  // Quyết định (Duyệt / Từ chối / Chờ)
  comment: { type: String, default: '' },                                                              // Ghi chú phản hồi
  decidedAt: { type: Date, default: null },                                                            // Thời điểm duyệt
}, { _id: false });

// Schema chính quản lý đơn từ 5 loại (Nghỉ phép năm, Nghỉ ốm, OT, WFH, Quên chấm công)
const LeaveRequestSchema = new Schema({
  companyId: {
    type: Schema.Types.ObjectId,
    ref: 'Company',
    required: true,
    index: true,
    immutable: true, // Mã công ty không thể thay đổi
  },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, // Người gửi đơn

  type: {                                            // Loại đơn từ
    type: String,
    enum: Object.values(LEAVE_REQUEST_TYPES),
    required: true,
    index: true,
  },

  startDate: { type: Date, required: true },         // Ngày bắt đầu nghỉ / làm thêm
  endDate: { type: Date, required: true },           // Ngày kết thúc
  durationDays: { type: Number, required: true, default: 1 }, // Số ngày nghỉ (dùng để trừ phép)
  otHoursRequested: { type: Number, default: 0 },    // Số giờ làm thêm đăng ký (nếu là đơn OT)

  // Chi tiết dành riêng cho đơn giải trình quên chấm công (FORGOT_CHECKIN)
  forgotDetails: {
    targetDate: { type: String, default: null }, // Ngày quên chấm (YYYY-MM-DD)
    checkType: { type: String, enum: ['CHECK_IN', 'CHECK_OUT', 'BOTH', null], default: null }, // Quên giờ vào, giờ ra hay cả hai
    requestedTime: { type: String, default: null }, // Giờ đề nghị bổ sung (HH:mm, ví dụ: '08:30')
  },

  reason: { type: String, required: true, trim: true }, // Lý do nộp đơn

  // Luồng phê duyệt 2 cấp cố định: Quản lý (Cấp 1) -> Nhân sự/CEO (Cấp 2)
  status: {
    type: String,
    enum: Object.values(APPROVAL_STATUS),
    default: APPROVAL_STATUS.PENDING,
    index: true,
  },
  managerApproval: { type: ApprovalStepSchema, default: () => ({}) }, // Kết quả duyệt Cấp 1 (Manager)
  hrApproval: { type: ApprovalStepSchema, default: () => ({}) },      // Kết quả duyệt Cấp 2 (HR/CEO)

  attachmentUrl: { type: String, default: null },      // File đính kèm minh chứng (nếu có)
  attachmentName: { type: String, default: null },
  cancellationReason: { type: String, default: null }, // Lý do hủy đơn (nếu nhân viên hủy)
}, { timestamps: true });

// Chỉ mục tối ưu truy vấn danh sách đơn theo nhân viên, trạng thái và loại đơn
LeaveRequestSchema.index({ companyId: 1, userId: 1, createdAt: -1 });
LeaveRequestSchema.index({ companyId: 1, status: 1 });
LeaveRequestSchema.index({ companyId: 1, type: 1 });

// Áp dụng plugin cách ly dữ liệu theo từng công ty (Multi-tenant Fail-Closed)
LeaveRequestSchema.plugin(tenantPlugin);

export const LeaveRequest = mongoose.model('LeaveRequest', LeaveRequestSchema);


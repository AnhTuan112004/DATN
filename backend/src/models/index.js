/**
 * [Cơ sở dữ liệu (11 Collections)] Điểm xuất tập trung toàn bộ 11 Mongoose models chuẩn v6.1 FINAL FREEZE.
 * @author nat
 */
// 9 Collections P0 (Cốt lõi)
export { Company } from './Company.js';
export { User } from './User.js';
export { FaceTemplate } from './FaceTemplate.js';
export { Department } from './Department.js';
export { AttendanceLog } from './AttendanceLog.js';
export { LeaveRequest } from './LeaveRequest.js';
export { Payroll } from './Payroll.js';
export { Notification } from './Notification.js';
export { AuditLog } from './AuditLog.js';

// 2 Collections P1 (Chỉ kích hoạt nếu kịp sau Tuần 7)
export { PolicyChunk } from './PolicyChunk.js';
export { JobPosting } from './JobPosting.js';

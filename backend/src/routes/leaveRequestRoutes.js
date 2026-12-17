/**
 * [Đơn từ 2 cấp] Định tuyến API tạo đơn từ, hủy đơn hoàn phép và phê duyệt 2 cấp (Trưởng phòng → HR).
 * @author nat
 */
import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { requirePermission, requireRoles, PERMISSIONS } from '../middleware/rbac.js';
import { ROLES } from '../config/constants.js';
import { LeaveRequest } from '../models/LeaveRequest.js';
import { User } from '../models/User.js';
import {
  createLeaveRequest,
  approveStage1,
  approveStage2,
  cancelLeaveRequest,
  getLeaveRequests,
  getLeaveRequestById,
  uploadAttachment,
} from '../controllers/leaveRequestController.js';
import { documentUpload } from '../middleware/documentUpload.js';

const router = express.Router();

const requireHrLeaveReview = (req, res, next) => {
  if ([ROLES.HR_MANAGER, ROLES.CEO].includes(req.user?.role)) return next();
  return requirePermission(PERMISSIONS.LEAVE_REVIEW, async (request) => {
    const leaveRequest = await LeaveRequest.findOne({ _id: request.params.id, companyId: request.user.companyId }).select('userId');
    if (!leaveRequest) return null;
    const applicant = await User.findOne({ _id: leaveRequest.userId, companyId: request.user.companyId }).select('departmentId');
    if (!applicant?.departmentId) return null;
    return { targetDepartmentId: applicant.departmentId.toString(), companyId: request.user.companyId };
  })(req, res, next);
};

// Tất cả endpoints đều yêu cầu đăng nhập & inject Tenant context
router.use(authenticate);

// 0. Tải lên tệp văn bản Word/PDF đính kèm đơn
router.post('/upload-attachment', documentUpload.single('document'), uploadAttachment);

// 1. Nộp đơn từ (áp dụng cho mọi nhân viên)
router.post('/', createLeaveRequest);

// 2. Lấy danh sách đơn từ (có phân trang, bộ lọc và phân quyền theo vai trò)
router.get('/', getLeaveRequests);

// 3. Lấy chi tiết đơn từ theo ID
router.get('/:id', getLeaveRequestById);

// 4. Phê duyệt Cấp 1 (Chỉ Manager, HR Manager, CEO)
router.post(
  '/:id/approve-manager',
  requireRoles(ROLES.MANAGER, ROLES.HR_MANAGER, ROLES.CEO),
  approveStage1
);

// 5. Phê duyệt Cấp 2 (HR/CEO toàn công ty hoặc HRBP trong phạm vi được giao)
router.post(
  '/:id/approve-hr',
  requireHrLeaveReview,
  approveStage2
);

// 6. Hủy đơn (Người nộp hoặc HR Manager / CEO)
router.post('/:id/cancel', cancelLeaveRequest);

export default router;

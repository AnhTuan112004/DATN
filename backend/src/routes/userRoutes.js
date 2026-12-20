/**
 * [Nhân sự & Phòng ban] Định tuyến API quản lý hồ sơ 50+ nhân sự, cấu hình lương, đổi vai trò, tải avatar và đăng ký FaceID.
 * @author nat
 */
import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { authorize, requireRoles, requirePermission, resolveTargetUserScope, PERMISSIONS, RESOURCES, ACTIONS } from '../middleware/rbac.js';
import { ROLES } from '../config/constants.js';
import { User } from '../models/User.js';
import {
  getEmployeeBankAccountHandler,
  updateEmployeeBankAccountHandler,
} from '../controllers/bankAccountController.js';
import { uploadAvatarMiddleware } from '../middleware/upload.js';
import {
  getUsers,
  getMyWorkspacePreferences,
  updateMyWorkspacePreferences,
  getMyCelebrationPreferences,
  updateMyCelebrationPreferences,
  getUserById,
  createUser,
  updateUser,
  updateUserRole,
  proposeUserRole,
  approveUserRoleProposal,
  cancelUserRoleProposal,
  proposeUserTransfer,
  getUserSalary,
  updateUserSalary,
  addContract,
  deleteUser,
  uploadAvatar,
} from '../controllers/userController.js';
import {
  getFaceStatusHandler,
  enrollFaceHandler,
  reviewFaceEnrollmentHandler,
  revokeFaceConsentHandler,
} from '../controllers/faceEnrollmentController.js';
import {
  grantRoleAssignmentHandler,
  listRoleAssignmentsHandler,
  revokeRoleAssignmentHandler,
} from '../controllers/roleAssignmentController.js';

const router = express.Router();

// Tất cả endpoints đều cần đăng nhập & xác định Tenant context fail-closed
router.use(authenticate);

// Danh sách nhân sự (Projection an toàn tuyệt đối, phân trang, lọc)
router.get('/', getUsers);
// [nat] API GET /me/workspace-preferences
router.get('/me/workspace-preferences', getMyWorkspacePreferences);
// [nat] API PUT /me/workspace-preferences
router.put('/me/workspace-preferences', updateMyWorkspacePreferences);
// [nat] API GET /me/celebration-preferences
router.get('/me/celebration-preferences', getMyCelebrationPreferences);
// [nat] API PUT /me/celebration-preferences
router.put('/me/celebration-preferences', updateMyCelebrationPreferences);
router.get('/:id/bank-account', requirePermission(PERMISSIONS.BANK_ACCOUNT_READ, resolveTargetUserScope), getEmployeeBankAccountHandler);
router.put('/:id/bank-account', requirePermission(PERMISSIONS.BANK_ACCOUNT_UPDATE, resolveTargetUserScope), updateEmployeeBankAccountHandler);
// Quản trị quyền chuyên biệt theo phạm vi. Chỉ CEO có thể cấp/thu hồi để tránh tự nâng quyền.
router.get('/:id/role-assignments', requireRoles(ROLES.CEO), listRoleAssignmentsHandler);
router.post('/:id/role-assignments', requireRoles(ROLES.CEO), grantRoleAssignmentHandler);
router.delete('/:id/role-assignments/:assignmentId', requireRoles(ROLES.CEO), revokeRoleAssignmentHandler);

// Chi tiết nhân sự theo ID
router.get(
  '/:id',
  authorize(RESOURCES.USER, ACTIONS.READ, async (req) => {
    const target = await User.findById(req.params.id).select('managerId departmentId').lean();
    return {
      targetUserId: req.params.id,
      companyId: req.user.companyId,
      managerId: target?.managerId?.toString(),
      departmentId: target?.departmentId?.toString(),
      targetDepartmentId: target?.departmentId?.toString(),
    };
  }),
  getUserById
);

// Tạo nhân viên mới (Chỉ CEO & HR Manager)
router.post('/', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), createUser);

// Cập nhật thông tin nhân viên
router.patch(
  '/:id',
  authorize(RESOURCES.USER, ACTIONS.UPDATE, async (req) => {
    const target = await User.findOne({ _id: req.params.id, companyId: req.user.companyId }).select('_id departmentId').lean();
    return {
      targetUserId: req.params.id,
      companyId: req.user.companyId,
      departmentId: target?.departmentId?.toString(),
      isSelfBasicUpdate: (req.user.userId || req.user.id).toString() === req.params.id,
    };
  }),
  updateUser
);

// Upload ảnh đại diện Cloudinary (tối đa 2MB, định dạng an toàn JPG/PNG/WEBP)
router.post(
  '/:id/avatar',
  authorize(RESOURCES.USER, ACTIONS.UPDATE, async (req) => {
    const target = await User.findOne({ _id: req.params.id, companyId: req.user.companyId }).select('_id departmentId').lean();
    return {
      targetUserId: req.params.id,
      companyId: req.user.companyId,
      departmentId: target?.departmentId?.toString(),
      isSelfBasicUpdate: (req.user.userId || req.user.id).toString() === req.params.id,
    };
  }),
  uploadAvatarMiddleware,
  uploadAvatar
);

// Thay đổi vai trò (Role) - CHỈ CEO CÓ QUYỀN TRỰC TIẾP THAY ĐỔI
router.patch('/:id/role', requireRoles(ROLES.CEO), updateUserRole);

// Đề xuất thay đổi vai trò (HR Manager gửi lên CEO)
router.post('/:id/propose-role', requireRoles(ROLES.HR_MANAGER, ROLES.CEO), proposeUserRole);

// CEO phê duyệt hoặc từ chối đề xuất thay đổi vai trò
router.post('/:id/approve-role-proposal', requireRoles(ROLES.CEO), approveUserRoleProposal);

// Hủy bỏ đề xuất vai trò đang chờ duyệt
router.delete('/:id/cancel-role-proposal', requireRoles(ROLES.HR_MANAGER, ROLES.CEO), cancelUserRoleProposal);

// Đề xuất điều chuyển phòng ban / quản lý (HR Manager gửi lên CEO)
router.post('/:id/propose-transfer', requireRoles(ROLES.HR_MANAGER, ROLES.CEO), proposeUserTransfer);

// Xem cấu hình lương - Endpoint quản trị riêng (Manager cấm xem, tự xem được, CEO/HR xem có ghi AuditLog)
router.get(
  '/:id/salary',
  authorize(RESOURCES.SALARY, ACTIONS.READ, async (req) => {
    const target = await User.findOne({ _id: req.params.id, companyId: req.user.companyId }).select('_id departmentId').lean();
    return { targetUserId: req.params.id, companyId: req.user.companyId, targetDepartmentId: target?.departmentId?.toString() };
  }),
  getUserSalary
);

// Cập nhật cấu hình lương - Endpoint quản trị riêng
router.patch(
  '/:id/salary',
  requireRoles(ROLES.CEO, ROLES.HR_MANAGER),
  updateUserSalary
);

// Thêm hợp đồng lao động mới
router.post(
  '/:id/contracts',
  requireRoles(ROLES.CEO, ROLES.HR_MANAGER),
  addContract
);

// Chấm dứt hợp đồng / Vô hiệu hóa tài khoản nhân viên (CEO & HR Manager)
router.delete('/:id', requireRoles(ROLES.CEO), deleteUser);

// --- CÁC ENDPOINT SINH TRẮC HỌC & LUẬT BVDLCN 91/2025/QH15 ---
// 1. Kiểm tra trạng thái đăng ký FaceID & thông tin đồng ý (Projection an toàn)
router.get('/:id/face-status', getFaceStatusHandler);

// 2. Lấy mẫu khuôn mặt trực tiếp có HR giám sát tại văn phòng (Chỉ CEO & HR Manager)
router.post(
  '/:id/face-enrollment',
  enrollFaceHandler
);

// 2b. Nhân viên được gửi yêu cầu cho chính mình; CEO/HR có thể lấy mẫu trực tiếp.
router.post('/:id/face-enrollment/review', reviewFaceEnrollmentHandler);

// 3. Rút lại sự đồng ý & Xóa vĩnh viễn dữ liệu sinh trắc học theo Khoản 2 Điều 14 Luật BVDLCN
router.delete('/:id/face-template', revokeFaceConsentHandler);

export default router;

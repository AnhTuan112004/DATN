/**
 * [Bảng lương 2026] Định tuyến API tính lương hàng loạt, xem phiếu lương cá nhân, xuất Excel và khóa kỳ lương nguyên tử.
 * @author nat
 */
import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { requireRoles } from '../middleware/rbac.js';
import { ROLES } from '../config/constants.js';
import * as payrollController from '../controllers/payrollController.js';

const router = express.Router();

// Yêu cầu xác thực JWT cho mọi endpoint tính lương
router.use(authenticate);

// HR chuẩn bị dữ liệu và chạy tính lương; CEO không trực tiếp sửa bước chuẩn bị.
router.post(
  '/calculate',
  requireRoles(ROLES.HR_MANAGER),
  payrollController.calculatePayroll
);

// CEO duyệt và chốt kỳ sau khi HR kiểm tra bảng lương.
router.post(
  '/lock',
  requireRoles(ROLES.CEO),
  payrollController.lockPayroll
);

// Chỉ CEO mở khóa kỳ đã chốt; lý do được ghi vào audit log ở service.
router.post(
  '/unlock',
  requireRoles(ROLES.CEO),
  payrollController.unlockPayroll
);

// Xem phiếu lương của chính mình (Mọi nhân sự)
router.get(
  '/me/:period',
  payrollController.getMyPayslip
);

// Xem phiếu lương của người khác (IDOR guard: chặn Manager và Employee, ghi AuditLog đối với HR/CEO)
router.get(
  '/user/:userId/:period',
  payrollController.getUserPayslip
);

// Xem bảng lương tổng hợp toàn công ty theo kỳ (Chỉ CEO và HR Manager)
router.get(
  '/period/:period',
  requireRoles(ROLES.CEO, ROLES.HR_MANAGER),
  payrollController.getCompanyPayrolls
);

export default router;

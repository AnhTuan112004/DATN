/**
 * [Nhân sự & Phòng ban] Định tuyến API cây phòng ban 2 cấp, thêm/sửa/xóa phòng ban và gán trưởng phòng.
 * @author nat
 */
import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { requireRoles } from '../middleware/rbac.js';
import { ROLES } from '../config/constants.js';
import {
  getDepartmentTree,
  getAllDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from '../controllers/departmentController.js';

const router = express.Router();

// Tất cả endpoints đều cần đăng nhập & thiết lập Tenant context
router.use(authenticate);

// Xem sơ đồ tổ chức & danh sách phòng ban
router.get('/', getDepartmentTree);
// [nat] API GET /list
router.get('/list', getAllDepartments);
// [nat] API GET /:id
router.get('/:id', getDepartmentById);

// Thao tác quản trị phòng ban (Chỉ CEO & HR Manager)
router.post('/', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), createDepartment);
// [nat] API PATCH /:id
router.patch('/:id', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), updateDepartment);

// Xóa phòng ban (Chỉ CEO)
router.delete('/:id', requireRoles(ROLES.CEO), deleteDepartment);

export default router;

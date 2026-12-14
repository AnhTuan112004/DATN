/**
 * [Chatbot HR AI & RAG] Định tuyến API quản trị Kho Tri thức AI (RAG): tải tài liệu nội quy, xem và xóa đoạn tri thức.
 */
import express from 'express';
import multer from 'multer';
import {
  searchPolicies,
  createPolicy,
  uploadPolicyFile,
  updatePolicy,
  deletePolicy,
} from '../controllers/policyController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRoles } from '../middleware/rbac.js';
import { ROLES } from '../config/constants.js';

const router = express.Router();
const uploadMemory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // Giới hạn 10MB cho tài liệu nội quy
});

// Yêu cầu đăng nhập trước khi tra cứu hoặc quản lý nội quy
router.use(authenticate);

// Tra cứu điều khoản nội quy công ty (Tất cả nhân sự đều xem được)
router.get('/search', searchPolicies);

// Thêm, nạp file, sửa và xóa điều khoản nội quy trong kho tri thức RAG (Chỉ CEO và HR Manager)
router.post('/', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), createPolicy);
router.post('/upload', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), uploadMemory.single('file'), uploadPolicyFile);
router.patch('/:id', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), updatePolicy);
router.delete('/:id', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), deletePolicy);

export default router;

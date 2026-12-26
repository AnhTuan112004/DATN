/**
 * [Nhân sự & Phòng ban] Lược đồ Zod .strict() chống Mass Assignment khi tạo/sửa hồ sơ nhân viên, đổi vai trò và cập nhật lương.
 * @author nat
 */
import { z } from 'zod';
import { ROLES } from '../config/constants.js';

export const createUserSchema = z.object({
  fullName: z.string().trim().min(2, { message: 'Họ và tên phải có tối thiểu 2 ký tự' }),
  email: z.string().trim().toLowerCase().email({ message: 'Email không hợp lệ' }),
  personalEmail: z.union([z.string().trim().toLowerCase().email({ message: 'Email cá nhân không hợp lệ' }), z.literal('')]).optional(),
  employeeCode: z.string().trim().optional(),
  phone: z.string().trim().optional().default(''),
  departmentId: z.string().nullable().optional(),
  managerId: z.string().nullable().optional(),
  password: z.string().min(6).optional().default('Admin@123456'),
  hireDate: z.string().optional(),
  // Khởi tạo hợp đồng ban đầu (tùy chọn)
  contract: z.object({
    contractType: z.enum(['PROBATION', 'DEFINITE', 'INDEFINITE']).default('DEFINITE'),
    baseSalary: z.number().min(0, { message: 'Lương cơ bản không được âm' }),
    allowance: z.number().min(0).optional().default(0),
    effectiveFrom: z.string(),
    effectiveTo: z.string().nullable().optional(),
  }).optional(),
}).strict({ message: 'Cấm truyền trường dữ liệu ngoài phạm vi (Mass Assignment Prevention)' });

// Cập nhật thông tin thông thường (TUYỆT ĐỐI KHÔNG cho đổi role hoặc salaryConfig ở đây)
export const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).optional(),
  phone: z.string().trim().optional(),
  avatarUrl: z.string().url().nullable().optional(),
  departmentId: z.string().nullable().optional(),
  managerId: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
}).strict({ message: 'Chỉnh sửa role hoặc lương phải qua endpoint quản trị chuyên biệt' });

// Tuyến quản trị riêng để thay đổi vai trò nhân viên.
export const updateRoleSchema = z.object({
  role: z.nativeEnum(ROLES, { message: 'Vai trò chức vụ không hợp lệ' }),
}).strict();

export const proposeRoleSchema = z.object({
  proposedRole: z.nativeEnum(ROLES, { message: 'Vai trò đề xuất không hợp lệ' }),
  reason: z.string().max(500, 'Lý do tối đa 500 ký tự').optional().default(''),
}).strict();

export const approveRoleProposalSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT'], { message: 'Quyết định phải là APPROVE hoặc REJECT' }),
  comment: z.string().max(500, 'Nhận xét tối đa 500 ký tự').optional().default(''),
}).strict();

// Tuyến quản trị riêng để cập nhật cấu hình lương.
export const updateSalaryConfigSchema = z.object({
  baseSalary: z.number().min(0, { message: 'Lương cơ bản không được âm' }),
  positionAllowance: z.number().min(0).optional().default(0),
  mealAllowance: z.number().min(0).optional().default(0),
  dependentsCount: z.number().int().min(0).optional().default(0),
  isResident: z.boolean().optional().default(true),
  contractDurationMonths: z.number().int().min(1).optional().default(12),
}).strict();

// Thêm hợp đồng lao động mới vào contracts[]
export const addContractSchema = z.object({
  contractType: z.enum(['PROBATION', 'DEFINITE', 'INDEFINITE']),
  baseSalary: z.number().min(0),
  allowance: z.number().min(0).optional().default(0),
  effectiveFrom: z.string(),
  effectiveTo: z.string().nullable().optional(),
}).strict();

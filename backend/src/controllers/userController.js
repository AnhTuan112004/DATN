/**
 * [Nhân sự & Phòng ban] Xử lý API danh sách/chi tiết nhân sự, cập nhật lương/vai trò qua Zod .strict() và bảo vệ projection ẩn dữ liệu nhạy cảm.
 * @author nat
 */
import * as userService from '../services/userService.js';
import { z } from 'zod';
import { AuditLog } from '../models/AuditLog.js';
import { AUDIT_ACTIONS, ROLES } from '../config/constants.js';
import {
  createUserSchema,
  updateUserSchema,
  updateRoleSchema,
  proposeRoleSchema,
  approveRoleProposalSchema,
  updateSalaryConfigSchema,
  addContractSchema,
} from '../validations/userValidation.js';

const workspacePreferencesSchema = z.object({
  density: z.enum(['COMFORTABLE', 'COMPACT']),
  visibleWidgets: z.array(z.enum(['employeeHub', 'payroll', 'notifications', 'assistant', 'shortcuts', 'attendanceChart'])).max(6),
  widgetOrder: z.array(z.enum(['employeeHub', 'payroll', 'notifications', 'assistant', 'shortcuts', 'attendanceChart'])).max(6),
  favoriteShortcuts: z.array(z.enum(['leave', 'attendance', 'recruitment', 'payroll', 'settings', 'audit', 'knowledge'])).max(7),
}).strict().superRefine((preferences, context) => {
  for (const key of ['visibleWidgets', 'widgetOrder', 'favoriteShortcuts']) {
    if (new Set(preferences[key]).size !== preferences[key].length) context.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: 'Giá trị bị trùng lặp' });
  }
});

const validIsoDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value && parsed <= new Date();
};
const celebrationPreferencesSchema = z.object({
  dateOfBirth: z.string().refine(validIsoDate, 'Ngày sinh không hợp lệ').or(z.literal('')),
  showBirthdayInHub: z.boolean(),
  showWorkAnniversaryInHub: z.boolean(),
}).strict().refine((data) => !data.showBirthdayInHub || Boolean(data.dateOfBirth), {
  path: ['dateOfBirth'], message: 'Cần nhập ngày sinh trước khi bật hiển thị ngày sinh',
});

/**
 * GET /api/users
 */
export const getUsers = async (req, res, next) => {
  try {
    const { page, limit, departmentId, role, isActive, search } = req.query;
    const result = await userService.getUsers({
      page,
      limit,
      departmentId,
      role,
      isActive,
      search,
      currentUser: req.user,
    });
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

// [nat] Lấy dữ liệu my workspace preferences (getMyWorkspacePreferences)
export const getMyWorkspacePreferences = async (req, res, next) => {
  try {
    const data = await userService.getWorkspacePreferences(req.user.userId || req.user.id, req.user.companyId);
    res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
};

// [nat] Cập nhật my workspace preferences (updateMyWorkspacePreferences)
export const updateMyWorkspacePreferences = async (req, res, next) => {
  try {
    const preferences = workspacePreferencesSchema.parse(req.body);
    const data = await userService.updateWorkspacePreferences(req.user.userId || req.user.id, req.user.companyId, preferences);
    res.status(200).json({ success: true, data });
  } catch (error) {
    if (error.name === 'ZodError') return res.status(400).json({ success: false, error: 'Tùy chọn dashboard không hợp lệ' });
    next(error);
  }
};

// [nat] Lấy dữ liệu my celebration preferences (getMyCelebrationPreferences)
export const getMyCelebrationPreferences = async (req, res, next) => {
  try {
    const data = await userService.getCelebrationPreferences(req.user.userId || req.user.id, req.user.companyId);
    res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
};

// [nat] Cập nhật my celebration preferences (updateMyCelebrationPreferences)
export const updateMyCelebrationPreferences = async (req, res, next) => {
  try {
    const preferences = celebrationPreferencesSchema.parse(req.body);
    const data = await userService.updateCelebrationPreferences(req.user.userId || req.user.id, req.user.companyId, preferences);
    res.status(200).json({ success: true, data });
  } catch (error) {
    if (error.name === 'ZodError') return res.status(400).json({ success: false, error: 'Tùy chọn ngày kỷ niệm không hợp lệ' });
    next(error);
  }
};

/**
 * GET /api/users/:id
 */
export const getUserById = async (req, res, next) => {
  try {
    const user = await userService.getUserById(req.params.id);
    const data = user.toObject ? user.toObject() : { ...user };
    const actorId = (req.user.userId || req.user.id).toString();
    const isSelf = actorId === req.params.id.toString();
    const isPrivileged = [ROLES.CEO, ROLES.HR_MANAGER].includes(req.user.role);

    if (!isSelf && !isPrivileged) {
      // Hồ sơ cấp dưới có thể xem thông tin công việc, nhưng không xem hợp đồng, lương hoặc số dư phép.
      delete data.contracts;
      delete data.leaveBalance;
      delete data.salaryConfig;
      delete data.dateOfBirth;
      delete data.profilePrivacy;
    } else if (!isSelf && isPrivileged && Array.isArray(data.contracts) && data.contracts.length) {
      // Hợp đồng nhúng có lương cơ bản, vì vậy phải ghi vết như các lần xem lương khác.
      await AuditLog.create({
        companyId: req.user.companyId,
        userId: actorId,
        action: AUDIT_ACTIONS.VIEW_SALARY_OTHER,
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.headers['user-agent'],
        details: { targetUserId: req.params.id, reason: 'Xem hợp đồng có thông tin lương' },
      });
    }

    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/users
 */
export const createUser = async (req, res, next) => {
  try {
    const validatedData = createUserSchema.parse(req.body);
    const newUser = await userService.createUser(validatedData, req.user);
    res.status(201).json({
      success: true,
      message: 'Tạo hồ sơ nhân viên thành công',
      data: newUser,
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        error: 'Dữ liệu không hợp lệ',
        details: error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      });
    }
    next(error);
  }
};

/**
 * PATCH /api/users/:id
 */
export const updateUser = async (req, res, next) => {
  try {
    const validatedData = updateUserSchema.parse(req.body);
    const updated = await userService.updateUser(req.params.id, validatedData, req.user);
    res.status(200).json({
      success: true,
      message: 'Cập nhật hồ sơ nhân viên thành công',
      data: updated,
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        error: 'Dữ liệu không hợp lệ',
        details: error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      });
    }
    next(error);
  }
};

/**
 * PATCH /api/users/:id/role - Chỉ CEO trực tiếp thay đổi vai trò
 */
export const updateUserRole = async (req, res, next) => {
  try {
    const { role } = updateRoleSchema.parse(req.body);
    const updated = await userService.updateUserRole(req.params.id, role, req.user);
    res.status(200).json({
      success: true,
      message: `Đã thay đổi vai trò thành ${role}`,
      data: updated,
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        error: 'Vai trò không hợp lệ',
        details: error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      });
    }
    next(error);
  }
};

/**
 * POST /api/users/:id/propose-role - HR Manager gửi đề xuất vai trò lên CEO
 */
export const proposeUserRole = async (req, res, next) => {
  try {
    const validatedData = proposeRoleSchema.parse(req.body);
    const updated = await userService.proposeUserRole(req.params.id, validatedData, req.user);
    res.status(200).json({
      success: true,
      message: `Đã gửi đề xuất bổ nhiệm vai trò ${validatedData.proposedRole} lên Tổng Giám Đốc (CEO)`,
      data: updated,
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        error: 'Dữ liệu đề xuất vai trò không hợp lệ',
        details: error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      });
    }
    next(error);
  }
};

/**
 * POST /api/users/:id/approve-role-proposal - CEO phê duyệt hoặc từ chối đề xuất vai trò
 */
export const approveUserRoleProposal = async (req, res, next) => {
  try {
    const validatedData = approveRoleProposalSchema.parse(req.body);
    const updated = await userService.approveUserRoleProposal(req.params.id, validatedData, req.user);
    res.status(200).json({
      success: true,
      message: validatedData.decision === 'APPROVE' ? 'Đã phê duyệt và chính thức bổ nhiệm vai trò mới' : 'Đã từ chối đề xuất bổ nhiệm vai trò',
      data: updated,
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        error: 'Dữ liệu quyết định không hợp lệ',
        details: error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      });
    }
    next(error);
  }
};

/**
 * DELETE /api/users/:id/cancel-role-proposal - Hủy đề xuất vai trò
 */
export const cancelUserRoleProposal = async (req, res, next) => {
  try {
    const updated = await userService.cancelUserRoleProposal(req.params.id, req.user);
    res.status(200).json({
      success: true,
      message: 'Đã hủy bỏ đề xuất điều chỉnh vai trò thành công',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/users/:id/salary
 */
export const getUserSalary = async (req, res, next) => {
  try {
    const salaryConfig = await userService.getUserSalaryConfig(req.params.id);
    res.status(200).json({
      success: true,
      data: salaryConfig,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/users/:id/salary
 */
export const updateUserSalary = async (req, res, next) => {
  try {
    const validatedSalary = updateSalaryConfigSchema.parse(req.body);
    const updatedSalary = await userService.updateUserSalaryConfig(req.params.id, validatedSalary, req.user);
    res.status(200).json({
      success: true,
      message: 'Cập nhật cấu hình lương thành công',
      data: updatedSalary,
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        error: 'Cấu hình lương không hợp lệ',
        details: error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      });
    }
    next(error);
  }
};

/**
 * POST /api/users/:id/contracts
 */
export const addContract = async (req, res, next) => {
  try {
    const validatedContract = addContractSchema.parse(req.body);
    const newContract = await userService.addContract(req.params.id, validatedContract, req.user);
    res.status(201).json({
      success: true,
      message: 'Thêm hợp đồng lao động mới thành công',
      data: newContract,
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        error: 'Thông tin hợp đồng không hợp lệ',
        details: error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      });
    }
    next(error);
  }
};

/**
 * DELETE /api/users/:id
 */
export const deleteUser = async (req, res, next) => {
  try {
    const result = await userService.deleteUser(req.params.id, req.user, { reason: req.body?.reason });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/users/:id/propose-transfer - HR Manager gửi đề xuất điều chuyển phòng ban / quản lý lên CEO
 */
export const proposeUserTransfer = async (req, res, next) => {
  try {
    const { proposedDepartmentId, proposedManagerId, reason } = req.body;
    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Vui lòng cung cấp lý do đề xuất điều chuyển nhân sự',
      });
    }

    const result = await userService.proposeUserTransfer(
      req.params.id,
      { proposedDepartmentId, proposedManagerId, reason },
      req.user
    );

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/users/:id/avatar
 */
export const uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        error: 'Vui lòng chọn tệp ảnh đại diện để tải lên (tên trường: avatar)',
      });
    }

    const updatedUser = await userService.updateUserAvatar(req.params.id, req.file.buffer, req.user);
    res.status(200).json({
      success: true,
      message: 'Tải lên và cập nhật ảnh đại diện thành công',
      data: {
        avatarUrl: updatedUser.avatarUrl,
        user: updatedUser,
      },
    });
  } catch (error) {
    next(error);
  }
};

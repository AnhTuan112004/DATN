/**
 * [Bảo mật & Multi-tenant] Kiểm soát phân quyền theo vai trò (CEO, HR_MANAGER, MANAGER, EMPLOYEE) và hàm canAccess() chống lỗ hổng IDOR.
 * @author nat
 */
import { ENTERPRISE_ROLES, ROLES, AUDIT_ACTIONS } from '../config/constants.js';
import { AuditLog } from '../models/AuditLog.js';
import { User } from '../models/User.js';

export const PERMISSIONS = Object.freeze({
  USER_READ_SCOPED: 'USER_READ_SCOPED',
  USER_UPDATE_SCOPED: 'USER_UPDATE_SCOPED',
  SALARY_READ: 'SALARY_READ',
  PAYROLL_READ: 'PAYROLL_READ',
  PAYROLL_PREPARE: 'PAYROLL_PREPARE',
  PAYROLL_APPROVE: 'PAYROLL_APPROVE',
  PAYROLL_UNLOCK: 'PAYROLL_UNLOCK',
  BANK_ACCOUNT_READ: 'BANK_ACCOUNT_READ',
  BANK_ACCOUNT_UPDATE: 'BANK_ACCOUNT_UPDATE',
  RECRUITMENT_READ: 'RECRUITMENT_READ',
  RECRUITMENT_MANAGE: 'RECRUITMENT_MANAGE',
  AUDIT_READ: 'AUDIT_READ',
  ATTENDANCE_READ_SCOPED: 'ATTENDANCE_READ_SCOPED',
  LEAVE_REVIEW: 'LEAVE_REVIEW',
});

const LEGACY_PERMISSIONS = Object.freeze({
  CEO: Object.values(PERMISSIONS).filter((permission) => permission !== PERMISSIONS.PAYROLL_PREPARE),
  HR_MANAGER: [
    PERMISSIONS.USER_READ_SCOPED, PERMISSIONS.USER_UPDATE_SCOPED,
    PERMISSIONS.SALARY_READ, PERMISSIONS.PAYROLL_READ, PERMISSIONS.PAYROLL_PREPARE,
    PERMISSIONS.BANK_ACCOUNT_READ, PERMISSIONS.BANK_ACCOUNT_UPDATE,
    PERMISSIONS.RECRUITMENT_READ, PERMISSIONS.RECRUITMENT_MANAGE,
    PERMISSIONS.ATTENDANCE_READ_SCOPED, PERMISSIONS.LEAVE_REVIEW,
  ],
  MANAGER: [PERMISSIONS.USER_READ_SCOPED, PERMISSIONS.ATTENDANCE_READ_SCOPED],
  EMPLOYEE: [],
});

const ENTERPRISE_ROLE_PERMISSIONS = Object.freeze({
  [ENTERPRISE_ROLES.HR_BUSINESS_PARTNER]: [
    PERMISSIONS.USER_READ_SCOPED, PERMISSIONS.USER_UPDATE_SCOPED,
    PERMISSIONS.ATTENDANCE_READ_SCOPED, PERMISSIONS.LEAVE_REVIEW,
  ],
  [ENTERPRISE_ROLES.PAYROLL_SPECIALIST]: [
    PERMISSIONS.SALARY_READ, PERMISSIONS.PAYROLL_READ, PERMISSIONS.PAYROLL_PREPARE,
    PERMISSIONS.BANK_ACCOUNT_READ, PERMISSIONS.BANK_ACCOUNT_UPDATE,
  ],
  [ENTERPRISE_ROLES.PAYROLL_APPROVER]: [
    PERMISSIONS.PAYROLL_READ, PERMISSIONS.PAYROLL_APPROVE,
  ],
  [ENTERPRISE_ROLES.RECRUITER]: [PERMISSIONS.RECRUITMENT_READ, PERMISSIONS.RECRUITMENT_MANAGE],
  [ENTERPRISE_ROLES.AUDITOR]: [PERMISSIONS.PAYROLL_READ, PERMISSIONS.AUDIT_READ],
});

const assignmentIsActive = (assignment) => assignment?.active !== false &&
  (!assignment?.expiresAt || new Date(assignment.expiresAt).getTime() > Date.now());

function assignmentCovers(assignment, context = {}) {
  if (context.companyWide) return assignment.scopeType === 'COMPANY';
  if (context.targetDepartmentId) {
    if (assignment.scopeType === 'COMPANY') return true;
    return (assignment.departmentIds || []).some((id) => id.toString() === context.targetDepartmentId.toString());
  }
  return assignment.scopeType === 'COMPANY';
}

export function hasPermission(user, permission, context = {}) {
  if (!user?.role || !permission) return false;
  if (context.companyId && user.companyId && context.companyId.toString() !== user.companyId.toString()) return false;
  // Tài khoản ngân hàng chỉ do HR/Payroll cập nhật theo quy trình PeopleInsight.
  if (user.role === ROLES.CEO && permission === PERMISSIONS.BANK_ACCOUNT_UPDATE) return false;
  if ((LEGACY_PERMISSIONS[user.role] || []).includes(permission)) return true;

  return (user.roleAssignments || []).some((assignment) =>
    assignmentIsActive(assignment) &&
    (ENTERPRISE_ROLE_PERMISSIONS[assignment.role] || []).includes(permission) &&
    assignmentCovers(assignment, context)
  );
}

export function getPermissionsForUser(user) {
  const permissions = new Set(LEGACY_PERMISSIONS[user?.role] || []);
  if (user?.role === ROLES.CEO) permissions.delete(PERMISSIONS.BANK_ACCOUNT_UPDATE);
  for (const assignment of user?.roleAssignments || []) {
    if (!assignmentIsActive(assignment)) continue;
    for (const permission of ENTERPRISE_ROLE_PERMISSIONS[assignment.role] || []) permissions.add(permission);
  }
  return [...permissions];
}

/** Permission middleware for specialized roles. Context is explicit and scope checks fail closed. */
export const requirePermission = (permission, getContext = () => ({ companyWide: true })) => async (req, res, next) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, error: 'Unauthorized: User context missing' });
    const context = await getContext(req);
    if (!context || (context.companyId && context.companyId.toString() !== req.user.companyId?.toString())) {
      return res.status(403).json({ success: false, error: 'Forbidden: Phạm vi dữ liệu không hợp lệ' });
    }
    if (!hasPermission(req.user, permission, { ...context, companyId: req.user.companyId })) {
      return res.status(403).json({ success: false, error: `Forbidden: Thiếu quyền ${permission} hoặc phạm vi không bao gồm dữ liệu này` });
    }
    req.permissionContext = context;
    next();
  } catch (error) { next(error); }
};

/** Resolve a read scope for summary endpoints that aggregate records across users. */
export const requireScopedPermission = (permission, { companyRoles = [ROLES.CEO] } = {}) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ success: false, error: 'Unauthorized: User context missing' });
  if (companyRoles.includes(req.user.role)) {
    req.permissionContext = { companyWide: true, companyId: req.user.companyId };
    return next();
  }

  const activeAssignments = (req.user.roleAssignments || []).filter((assignment) =>
    assignmentIsActive(assignment) && (ENTERPRISE_ROLE_PERMISSIONS[assignment.role] || []).includes(permission)
  );
  if (activeAssignments.some((assignment) => assignment.scopeType === 'COMPANY')) {
    req.permissionContext = { companyWide: true, companyId: req.user.companyId };
    return next();
  }

  const departmentIds = [...new Set([
    ...(req.user.role === ROLES.MANAGER && req.user.departmentId ? [req.user.departmentId] : []),
    ...activeAssignments.flatMap((assignment) => (assignment.departmentIds || []).map((id) => id.toString())),
  ])];
  if (!departmentIds.length || !departmentIds.some((targetDepartmentId) =>
    hasPermission(req.user, permission, { targetDepartmentId, companyId: req.user.companyId })
  )) {
    return res.status(403).json({ success: false, error: `Forbidden: Thiếu quyền ${permission} hoặc phạm vi không bao gồm dữ liệu này` });
  }
  req.permissionContext = { departmentIds, companyId: req.user.companyId };
  return next();
};

export const resolveTargetUserScope = async (req) => {
  const targetId = req.params.id || req.params.userId || req.params.targetUserId;
  if (!targetId) return null;
  const target = await User.findOne({ _id: targetId, companyId: req.user.companyId }).select('_id departmentId').lean();
  if (!target) return null;
  return { targetUserId: target._id.toString(), targetDepartmentId: target.departmentId?.toString(), companyId: req.user.companyId };
};

export const RESOURCES = {
  USER: 'USER',
  SALARY: 'SALARY',
  ATTENDANCE: 'ATTENDANCE',
  LEAVE_REQUEST: 'LEAVE_REQUEST',
  PAYROLL: 'PAYROLL',
  RETENTION: 'RETENTION',
  AUDIT_LOG: 'AUDIT_LOG',
};

export const ACTIONS = {
  CREATE: 'CREATE',
  READ: 'READ',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  APPROVE_STAGE_1: 'APPROVE_STAGE_1',
  APPROVE_STAGE_2: 'APPROVE_STAGE_2',
  LOCK: 'LOCK',
};

/**
 * Hàm phân quyền tập trung canAccess(user, resource, action, context)
 * Tuân thủ tuyệt đối quy tắc Hiến pháp v6.1 FINAL FREEZE
 */
export const canAccess = (user, resource, action, context = {}) => {
  if (!user || !user.role) return false;

  const role = user.role;
  const currentUserId = (user.userId || user.id || '').toString();
  const targetUserId = (context.targetUserId || '').toString();

  // Kiểm tra cách ly Tenant (Fail-Closed)
  if (context.companyId && user.companyId) {
    if (context.companyId.toString() !== user.companyId.toString()) {
      return false;
    }
  }

  // =========================================================================
  // 1. TÀI NGUYÊN SALARY / LƯƠNG BỔNG (BẢO VỆ TỐI MẬT)
  // =========================================================================
  if (resource === RESOURCES.SALARY) {
    if (action === ACTIONS.READ) {
      // Bản thân luôn được xem lương của chính mình
      if (targetUserId && targetUserId === currentUserId) {
        return true;
      }
      // QUY TẮC BẤT BIẾN: Quản lý (MANAGER) TUYỆT ĐỐI KHÔNG ĐƯỢC XEM LƯƠNG NHÂN VIÊN
      if (role === ROLES.MANAGER) {
        return false;
      }
      // Nhân viên không được xem lương người khác
      if (role === ROLES.EMPLOYEE) {
        return false;
      }
      // CEO và HR Manager được xem lương người khác
      if (role === ROLES.CEO || role === ROLES.HR_MANAGER) {
        return true;
      }
      if (hasPermission(user, PERMISSIONS.SALARY_READ, { targetDepartmentId: context.targetDepartmentId, companyId: context.companyId })) return true;
      return false;
    }

    if (action === ACTIONS.UPDATE) {
      // Chỉ HR Manager và CEO mới được cập nhật salaryConfig
      return role === ROLES.HR_MANAGER || role === ROLES.CEO;
    }

    return false;
  }

  // =========================================================================
  // 2. TÀI NGUYÊN HỒ SƠ NHÂN SỰ (USER)
  // =========================================================================
  if (resource === RESOURCES.USER) {
    if (action === ACTIONS.READ) {
      if (role === ROLES.CEO || role === ROLES.HR_MANAGER) return true;
      if (targetUserId === currentUserId) return true;
      if (hasPermission(user, PERMISSIONS.USER_READ_SCOPED, { targetDepartmentId: context.departmentId, companyId: context.companyId })) return true;
      if (role === ROLES.MANAGER) {
        // Manager được xem hồ sơ nhân viên cấp dưới trực tiếp
        if (context.isDirectReport || (context.managerId && context.managerId.toString() === currentUserId)) {
          return true;
        }
        // Xem danh bạ phòng ban
        if (context.departmentId && user.departmentId && context.departmentId.toString() === user.departmentId.toString()) {
          return true;
        }
      }
      // Nhân viên xem danh bạ chung (chỉ các trường công khai)
      if (action === ACTIONS.READ && context.isPublicDirectory) return true;
      return false;
    }

    if (action === ACTIONS.UPDATE) {
      // Cập nhật thông tin cơ bản của chính mình
      if (targetUserId === currentUserId && context.isSelfBasicUpdate) return true;
      if (hasPermission(user, PERMISSIONS.USER_UPDATE_SCOPED, { targetDepartmentId: context.departmentId, companyId: context.companyId })) return true;
      // HR và CEO quản lý hồ sơ nhân viên
      return role === ROLES.HR_MANAGER || role === ROLES.CEO;
    }

    if (action === ACTIONS.DELETE) {
      return role === ROLES.CEO;
    }
  }

  // =========================================================================
  // 3. TÀI NGUYÊN ĐƠN TỪ (LEAVE_REQUEST)
  // =========================================================================
  if (resource === RESOURCES.LEAVE_REQUEST) {
    if (action === ACTIONS.CREATE) return true; // Ai cũng tạo đơn được cho mình

    if (action === ACTIONS.READ) {
      if (role === ROLES.CEO || role === ROLES.HR_MANAGER) return true;
      if (targetUserId === currentUserId) return true;
      if (role === ROLES.MANAGER) {
        return context.isDirectReport || (context.managerId && context.managerId.toString() === currentUserId);
      }
      return false;
    }

    if (action === ACTIONS.APPROVE_STAGE_1) {
      // CẤM TỰ DUYỆT ĐƠN CỦA CHÍNH MÌNH
      if (context.applicantId && context.applicantId.toString() === currentUserId) {
        return false;
      }
      // Manager duyệt cho cấp dưới trực tiếp
      if (role === ROLES.MANAGER) {
        return context.isDirectReport || (context.managerId && context.managerId.toString() === currentUserId);
      }
      return role === ROLES.HR_MANAGER || role === ROLES.CEO;
    }

    if (action === ACTIONS.APPROVE_STAGE_2) {
      // HR Manager hoặc CEO duyệt cấp cuối
      if (context.applicantId && context.applicantId.toString() === currentUserId) {
        // Nếu chính HR nộp đơn thì CEO duyệt cấp 2
        return role === ROLES.CEO;
      }
      return role === ROLES.HR_MANAGER || role === ROLES.CEO;
    }
  }

  // =========================================================================
  // 4. CHẤM CÔNG (ATTENDANCE)
  // =========================================================================
  if (resource === RESOURCES.ATTENDANCE) {
    if (action === ACTIONS.READ) {
      if (role === ROLES.CEO || role === ROLES.HR_MANAGER) return true;
      if (targetUserId === currentUserId) return true;
      if (hasPermission(user, PERMISSIONS.ATTENDANCE_READ_SCOPED, { targetDepartmentId: context.departmentId, companyId: context.companyId })) return true;
      if (role === ROLES.MANAGER) {
        return context.isDirectReport || (context.managerId && context.managerId.toString() === currentUserId);
      }
      return false;
    }

    if (action === ACTIONS.UPDATE) {
      // Chỉ HR Manager được chỉnh sửa công thủ công (giải trình công)
      return role === ROLES.HR_MANAGER || role === ROLES.CEO;
    }
  }

  // =========================================================================
  // 5. BẢNG LƯƠNG KỲ & ML DỰ BÁO NGHỈ VIỆC
  // =========================================================================
  if (resource === RESOURCES.PAYROLL || resource === RESOURCES.RETENTION) {
    return role === ROLES.HR_MANAGER || role === ROLES.CEO;
  }

  // =========================================================================
  // 6. NHẬT KÝ KIỂM TOÁN (AUDIT_LOG)
  // =========================================================================
  if (resource === RESOURCES.AUDIT_LOG) {
    // Khớp với API và giao diện hiện hành: chỉ CEO xem nhật ký kiểm toán toàn công ty.
    return role === ROLES.CEO;
  }

  return false;
};

/**
 * Middleware phân quyền tập trung kết hợp kiểm tra IDOR và ghi AuditLog
 */
export const authorize = (resource, action, getContext = null) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: 'Unauthorized: User context missing' });
      }

      // Tạo ngữ cảnh phân quyền từ thông tin của yêu cầu hiện tại.
      let context = {};
      if (typeof getContext === 'function') {
        context = await getContext(req);
      } else {
        context = {
          targetUserId: req.params.userId || req.params.id || req.query.userId || req.body.userId,
          companyId: req.user.companyId,
          ...req.rbacContext,
        };
      }

      const allowed = canAccess(req.user, resource, action, context);

      if (!allowed) {
        return res.status(403).json({
          success: false,
          error: `Forbidden: Bạn không có quyền thực hiện hành động ${action} trên tài nguyên ${resource}`,
        });
      }

      // Quy tắc bất biến: Ghi auditLogs khi HR/CEO xem lương của người khác
      if (
        resource === RESOURCES.SALARY &&
        action === ACTIONS.READ &&
        context.targetUserId &&
        context.targetUserId.toString() !== (req.user.userId || req.user.id).toString()
      ) {
        await AuditLog.create({
          companyId: req.user.companyId,
          userId: req.user.id || req.user.userId,
          action: AUDIT_ACTIONS.VIEW_SALARY_OTHER,
          ipAddress: req.ip || req.socket.remoteAddress,
          userAgent: req.headers['user-agent'],
          details: {
            targetUserId: context.targetUserId,
            reason: 'Xem lương nhân sự',
          },
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Middleware kiểm tra Role trực tiếp
 */
export const requireRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json({ success: false, error: 'Unauthorized: User context missing' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Forbidden: Yêu cầu một trong các quyền [${allowedRoles.join(', ')}]`,
      });
    }

    next();
  };
};

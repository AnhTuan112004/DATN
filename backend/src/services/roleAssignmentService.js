import mongoose from 'mongoose';
import { z } from 'zod';
import { ENTERPRISE_ROLES, AUDIT_ACTIONS } from '../config/constants.js';
import { AuditLog, Department, User } from '../models/index.js';

// Nghiệp vụ gán và thu hồi vai trò chuyên biệt, có giới hạn phạm vi và ghi nhật ký kiểm toán.
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Mã định danh không hợp lệ');
export const roleAssignmentInput = z.object({
  role: z.nativeEnum(ENTERPRISE_ROLES),
  scopeType: z.enum(['COMPANY', 'DEPARTMENT']),
  departmentIds: z.array(objectId).max(100).default([]),
  reason: z.string().trim().min(8).max(300),
  expiresAt: z.string().datetime().nullable().optional(),
}).strict().superRefine((value, ctx) => {
  if (value.scopeType === 'DEPARTMENT' && value.departmentIds.length === 0) {
    ctx.addIssue({ code: 'custom', path: ['departmentIds'], message: 'Chọn ít nhất một phòng ban cho quyền có phạm vi phòng ban.' });
  }
  if (value.scopeType === 'COMPANY' && value.departmentIds.length > 0) {
    ctx.addIssue({ code: 'custom', path: ['departmentIds'], message: 'Quyền toàn công ty không nhận danh sách phòng ban.' });
  }
  if (value.role !== ENTERPRISE_ROLES.HR_BUSINESS_PARTNER && value.scopeType !== 'COMPANY') {
    ctx.addIssue({ code: 'custom', path: ['scopeType'], message: 'Vai trò này hiện chỉ hỗ trợ phạm vi toàn công ty.' });
  }
  if (value.expiresAt && new Date(value.expiresAt).getTime() <= Date.now()) {
    ctx.addIssue({ code: 'custom', path: ['expiresAt'], message: 'Ngày hết hạn phải nằm trong tương lai.' });
  }
});

const requestInfo = (info = {}) => ({ ipAddress: info.ipAddress || null, userAgent: info.userAgent || null });

export async function listRoleAssignments(targetUserId, companyId) {
  const user = await User.findOne({ _id: targetUserId, companyId }).select('_id +roleAssignments').lean();
  if (!user) throw Object.assign(new Error('Không tìm thấy nhân viên trong công ty.'), { statusCode: 404 });
  return user.roleAssignments || [];
}

export async function grantRoleAssignment(targetUserId, companyId, actor, input, info) {
  const parsed = roleAssignmentInput.parse(input);
  const actorId = actor?.userId || actor?.id;
  if (!actorId || actorId.toString() === targetUserId.toString()) {
    throw Object.assign(new Error('Không thể tự gán quyền chuyên biệt cho chính mình.'), { statusCode: 400 });
  }

  const target = await User.findOne({ _id: targetUserId, companyId }).select('_id +roleAssignments');
  if (!target) throw Object.assign(new Error('Không tìm thấy nhân viên trong công ty.'), { statusCode: 404 });

  const departmentIds = parsed.departmentIds.map((id) => new mongoose.Types.ObjectId(id));
  if (departmentIds.length) {
    const found = await Department.countDocuments({ companyId, _id: mongoose.trusted({ $in: departmentIds }) });
    if (found !== departmentIds.length) throw Object.assign(new Error('Danh sách phòng ban có dữ liệu ngoài công ty hoặc không tồn tại.'), { statusCode: 400 });
  }

  if ((target.roleAssignments || []).some((assignment) => assignment.role === parsed.role && assignment.active !== false && (!assignment.expiresAt || assignment.expiresAt > new Date()))) {
    throw Object.assign(new Error('Nhân viên đang có vai trò này. Thu hồi vai trò cũ trước khi gán lại.'), { statusCode: 409 });
  }

  const assignment = {
    _id: new mongoose.Types.ObjectId(), role: parsed.role, scopeType: parsed.scopeType,
    departmentIds, reason: parsed.reason, grantedBy: actorId, grantedAt: new Date(),
    expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null, active: true,
  };
  await User.updateOne({ _id: targetUserId, companyId }, { $push: { roleAssignments: assignment } }, { runValidators: true });
  await AuditLog.create({
    companyId, userId: actorId, targetUserId,
    action: AUDIT_ACTIONS.ASSIGN_ENTERPRISE_ROLE,
    ...requestInfo(info),
    details: { assignmentId: assignment._id, role: assignment.role, scopeType: assignment.scopeType, departmentIds, reason: assignment.reason, expiresAt: assignment.expiresAt },
  });
  return assignment;
}

export async function revokeRoleAssignment(targetUserId, assignmentId, companyId, actor, info) {
  const actorId = actor?.userId || actor?.id;
  const target = await User.findOne({ _id: targetUserId, companyId }).select('_id +roleAssignments');
  if (!target) throw Object.assign(new Error('Không tìm thấy nhân viên trong công ty.'), { statusCode: 404 });
  const assignment = target.roleAssignments.id(assignmentId);
  if (!assignment || !assignment.active) throw Object.assign(new Error('Không tìm thấy quyền đang hoạt động.'), { statusCode: 404 });

  const revokedAt = new Date();
  await User.updateOne(
    { _id: targetUserId, companyId },
    { $set: { 'roleAssignments.$[grant].active': false, 'roleAssignments.$[grant].revokedBy': actorId, 'roleAssignments.$[grant].revokedAt': revokedAt } },
    { arrayFilters: [{ 'grant._id': new mongoose.Types.ObjectId(assignmentId), 'grant.active': true }] },
  );
  await AuditLog.create({
    companyId, userId: actorId, targetUserId,
    action: AUDIT_ACTIONS.REVOKE_ENTERPRISE_ROLE,
    ...requestInfo(info),
    details: { assignmentId: assignment._id, role: assignment.role, scopeType: assignment.scopeType, departmentIds: assignment.departmentIds },
  });
  return { assignmentId: assignment._id, active: false, revokedAt };
}

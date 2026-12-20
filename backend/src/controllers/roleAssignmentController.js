import { ZodError } from 'zod';
import { grantRoleAssignment, listRoleAssignments, revokeRoleAssignment } from '../services/roleAssignmentService.js';

// Tiếp nhận yêu cầu phân quyền chuyên biệt, gọi tầng nghiệp vụ và chuẩn hóa phản hồi HTTP.
const requestInfo = (req) => ({ ipAddress: req.ip || req.socket.remoteAddress, userAgent: req.headers['user-agent'] });

export async function listRoleAssignmentsHandler(req, res, next) {
  try {
    const data = await listRoleAssignments(req.params.id, req.user.companyId);
    res.set('Cache-Control', 'no-store').json({ success: true, data });
  } catch (error) { next(error); }
}

export async function grantRoleAssignmentHandler(req, res, next) {
  try {
    const data = await grantRoleAssignment(req.params.id, req.user.companyId, req.user, req.body, requestInfo(req));
    res.status(201).json({ success: true, data, message: 'Đã gán quyền chuyên biệt.' });
  } catch (error) {
    if (error instanceof ZodError) return res.status(400).json({ success: false, error: 'Thông tin phân quyền chưa hợp lệ', details: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })) });
    next(error);
  }
}

export async function revokeRoleAssignmentHandler(req, res, next) {
  try {
    const data = await revokeRoleAssignment(req.params.id, req.params.assignmentId, req.user.companyId, req.user, requestInfo(req));
    res.json({ success: true, data, message: 'Đã thu hồi quyền chuyên biệt.' });
  } catch (error) { next(error); }
}

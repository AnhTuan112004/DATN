/**
 * [Xác thực & Bảo mật] Middleware kiểm tra JWT Access Token, nạp thông tin người dùng và khởi tạo ngữ cảnh Multi-tenant (AsyncLocalStorage).
 * @author nat
 */
import mongoose from 'mongoose';
import { User } from '../models/User.js';
/**
 * [Bảo mật & Multi-tenant] Xác thực JWT Access Token, kiểm tra phiên hợp lệ và khởi tạo ngữ cảnh tenantStore.run theo companyId.
 */
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { tenantStore } from '../plugins/tenantPlugin.js';
import { getPermissionsForUser } from './rbac.js';

/**
 * Middleware xác thực bắt buộc bằng JWT (Access Token)
 * - Đọc token từ tiêu đề Bearer hoặc cookie HttpOnly.
 * - Giải mã thông tin người dùng và kích hoạt ngữ cảnh Multi-tenant (cô lập dữ liệu công ty).
 */
export const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    let token = null;

    // Ưu tiên lấy token từ tiêu đề Authorization; nếu không có thì đọc cookie.
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Authentication token missing or invalid',
      });
    }

    // Xác minh chữ ký JWT và trích xuất thông tin định danh nhân sự
    const decoded = jwt.verify(token, config.jwt.accessSecret);
    // Access token đời trước không có sessionId. Cho phép chúng hết hạn tự nhiên để tránh ngắt phiên đang chạy;
    // token mới luôn có sessionId và được đối chiếu user/phiên/grants trực tiếp trong DB.
    if (!decoded.sessionId) {
      return tenantStore.run({ companyId: decoded.companyId }, () => {
        req.user = {
          id: decoded.userId,
          userId: decoded.userId,
          companyId: decoded.companyId,
          role: decoded.role,
          employeeCode: decoded.employeeCode,
          departmentId: decoded.departmentId || null,
          managerId: decoded.managerId || null,
          roleAssignments: [],
        };
        req.user.permissions = getPermissionsForUser(req.user);
        next();
      });
    }
    // Tự động kích hoạt ngữ cảnh công ty (Multi-tenant Fail-Closed) cho mọi truy vấn DB phía sau
    return tenantStore.run({ companyId: decoded.companyId }, async () => {
      try {
        const sessionFilter = decoded.sessionId ? {
          refreshTokens: mongoose.trusted({
            $elemMatch: {
              family: decoded.sessionId,
              rotatedAt: null,
              expiresAt: { $gt: new Date() },
            },
          }),
        } : {};
        const currentUser = await User.findOne({
          _id: decoded.userId,
          isActive: true,
          ...sessionFilter,
        }).select('+roleAssignments companyId role employeeCode departmentId managerId');
        if (!currentUser) return res.status(401).json({ success: false, error: 'Phiên đã kết thúc.' });
        req.user = {
          sessionId: decoded.sessionId,
          id: currentUser._id.toString(),
          userId: currentUser._id.toString(),
          companyId: currentUser.companyId.toString(),
          role: currentUser.role,
          employeeCode: currentUser.employeeCode,
          departmentId: currentUser.departmentId?.toString() || null,
          managerId: currentUser.managerId?.toString() || null,
          roleAssignments: currentUser.roleAssignments || [],
        };
        req.user.permissions = getPermissionsForUser(req.user);
        next();
      } catch (error) { next(error); }
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'Token expired',
        code: 'TOKEN_EXPIRED',
      });
    }
    return res.status(401).json({
      success: false,
      error: 'Invalid authentication token',
    });
  }
};

/**
 * Middleware xác thực tùy chọn: không chặn khi thiếu token, nhưng vẫn giải mã nếu token được gửi lên.
 */
export const optionalAuthenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    let token = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    }

    if (token) {
      try {
        const decoded = jwt.verify(token, config.jwt.accessSecret);
        req.user = {
          id: decoded.userId,
          userId: decoded.userId,
          companyId: decoded.companyId,
          role: decoded.role,
          employeeCode: decoded.employeeCode,
        };
        return tenantStore.run({ companyId: decoded.companyId }, () => {
          next();
        });
      } catch {
        // Token lỗi/hết hạn thì bỏ qua ở middleware tùy chọn
      }
    }
    next();
  } catch {
    next();
  }
};

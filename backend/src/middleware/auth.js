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

/**
 * Middleware xác thực bắt buộc bằng JWT (Access Token)
 * - Đọc token từ Header (Bearer) hoặc Cookie HttpOnly.
 * - Giải mã thông tin người dùng và kích hoạt ngữ cảnh Multi-tenant (cô lập dữ liệu công ty).
 */
export const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    let token = null;

    // Ưu tiên lấy token từ Authorization Header, nếu không có thì lấy từ cookie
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
    req.user = {
      sessionId: decoded.sessionId,
      id: decoded.userId,
      userId: decoded.userId,
      companyId: decoded.companyId,
      role: decoded.role,
      employeeCode: decoded.employeeCode,
      departmentId: decoded.departmentId || null,
    };

    // Tự động kích hoạt ngữ cảnh công ty (Multi-tenant Fail-Closed) cho mọi truy vấn DB phía sau
    return tenantStore.run({ companyId: decoded.companyId }, async () => {
      try {
        if (decoded.sessionId && !await User.exists({
          _id: decoded.userId,
          isActive: true,
          refreshTokens: mongoose.trusted({
            $elemMatch: {
              family: decoded.sessionId,
              rotatedAt: null,
              expiresAt: { $gt: new Date() },
            },
          }),
        })) return res.status(401).json({ success: false, error: 'Phiên đã kết thúc.' });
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
 * Middleware xác thực tùy chọn (Không chặn nếu thiếu token, nhưng giải mã nếu có)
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

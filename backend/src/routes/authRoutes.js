/**
 * [Xác thực & Phiên] Định tuyến API đăng nhập, làm mới token (Rotation), đăng xuất, đổi mật khẩu và quên mật khẩu.
 */
import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';

import { authLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Endpoint công khai có giới hạn chống Brute-force (tối đa 5 lần / 15 phút)
router.post('/login', authLimiter, authController.login);
router.post('/refresh', authController.refresh);

// Quên mật khẩu & Đặt lại mật khẩu
router.post('/forgot-password', authLimiter, authController.forgotPassword);
router.post('/reset-password', authLimiter, authController.resetPassword);

// Endpoint đăng xuất (hỗ trợ cả có token và đã hết hạn access token)
router.post('/logout', optionalAuthenticate, authController.logout);

// Endpoint đổi mật khẩu (yêu cầu Access Token)
router.post('/change-password', authenticate, authController.changePassword);

// Endpoint thông tin tài khoản hiện tại (yêu cầu Access Token)
router.get('/me', authenticate, authController.getMe);

export default router;

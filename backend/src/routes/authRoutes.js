/**
 * [Xác thực & Bảo mật] Định nghĩa các tuyến API đăng nhập, làm mới token, đăng xuất, quên mật khẩu OTP và thiết bị tin cậy.
 * @author nat
 */
import security from './securityRoutes.js';
/**
 * [Xác thực & Phiên] Định tuyến API đăng nhập, làm mới token (Rotation), đăng xuất, đổi mật khẩu và quên mật khẩu.
 */
import deviceAuth from './deviceAuth.js';
import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';

import { authLimiter } from '../middleware/rateLimiter.js';

const router = Router();
router.use('/security', security);
router.use('/device', deviceAuth);

// Endpoint công khai có giới hạn chống Brute-force (tối đa 5 lần / 15 phút)
router.post('/login', authLimiter, authController.login);
// [nat] API POST /refresh
router.post('/refresh', authController.refresh);

// Quên mật khẩu & Đặt lại mật khẩu
router.post('/forgot-password', authLimiter, authController.forgotPassword);
// [nat] API POST /reset-password
router.post('/reset-password', authLimiter, authController.resetPassword);

// Tuyến đăng xuất vẫn xử lý được khi access token còn hiệu lực hoặc đã hết hạn.
router.post('/logout', optionalAuthenticate, authController.logout);

// Endpoint đổi mật khẩu (yêu cầu Access Token)
router.post('/change-password', authenticate, authController.changePassword);

// Endpoint thông tin tài khoản hiện tại (yêu cầu Access Token)
router.get('/me', authenticate, authController.getMe);

export default router;

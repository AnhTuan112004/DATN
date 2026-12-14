/**
 * [Xác thực & Phiên] Lược đồ Zod .strict() kiểm tra dữ liệu đầu vào cho đăng nhập, đổi mật khẩu và khôi phục mật khẩu.
 */
import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email({ message: 'Email không hợp lệ' }),
  password: z.string().min(6, { message: 'Mật khẩu phải có tối thiểu 6 ký tự' }),
  deviceId: z.string().optional().default('web'),
}).strict({ message: 'Request chứa trường dữ liệu không được phép (Mass Assignment Prevention)' });

export const refreshTokenSchema = z.object({
  refreshToken: z.string().optional(),
  deviceId: z.string().optional().default('web'),
}).strict({ message: 'Request chứa trường dữ liệu không được phép' }).default({});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, { message: 'Mật khẩu hiện tại phải có tối thiểu 6 ký tự' }),
  newPassword: z.string().min(6, { message: 'Mật khẩu mới phải có tối thiểu 6 ký tự' }),
}).strict({ message: 'Request chứa trường dữ liệu không được phép' });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email({ message: 'Email không hợp lệ' }),
}).strict({ message: 'Request chứa trường dữ liệu không được phép' });

export const resetPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email({ message: 'Email không hợp lệ' }),
  otp: z.string().length(6, { message: 'Mã OTP phải có đúng 6 chữ số' }),
  newPassword: z.string().min(6, { message: 'Mật khẩu mới phải có tối thiểu 6 ký tự' }),
}).strict({ message: 'Request chứa trường dữ liệu không được phép' });

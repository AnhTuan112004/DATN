/**
 * [Thông báo & Kiểm toán] Middleware tự động ghi nhận nhật ký kiểm toán (AuditLog) cho các hành động quản trị nhạy cảm.
 * @author nat
 */
import { AuditLog } from '../models/AuditLog.js';

/**
 * Hàm tiện ích ghi lại nhật ký kiểm toán (AuditLog) cho các thao tác nhạy cảm
 * Giúp truy vết: ai đã làm gì, vào lúc nào, từ địa chỉ IP và thiết bị nào.
 */
export const logAudit = async ({
  companyId,
  userId = null,
  action,
  details = {},
  req = null,
}) => {
  try {
    // Lấy IP và thông tin trình duyệt của người gửi yêu cầu (nếu có)
    const ipAddress = req?.ip || req?.headers['x-forwarded-for'] || null;
    const userAgent = req?.headers['user-agent'] || null;

    await AuditLog.create({
      companyId,
      userId,
      action,
      ipAddress,
      userAgent,
      details,
      timestamp: new Date(),
    });
  } catch (error) {
    // Không làm gián đoạn luồng chính nếu việc ghi log gặp sự cố
    console.error(`[AuditLog Error] Không thể ghi nhật ký kiểm toán: ${error.message}`);
  }
};

/**
 * [Tuyển dụng & Cổng công khai] Xử lý API tải lên và quản lý hình ảnh doanh nghiệp đã duyệt cho Trang Tuyển dụng & Cổng nhân viên.
 * @author nat
 */
import { z } from 'zod';
import { AUDIT_ACTIONS } from '../config/constants.js';
import { uploadCompanyAssetToCloudinary } from '../config/cloudinary.js';
import { AuditLog } from '../models/AuditLog.js';

const assetRoleSchema = z.enum(['team', 'office', 'culture', 'product', 'department', 'benefits', 'recruitment', 'banner', 'event', 'onboarding']);

// [nat] Tải tệp lên trang tuyển dụng tài nguyên (uploadCareerAsset)
export const uploadCareerAsset = async (req, res, next) => {
  try {
    if (!req.file?.buffer) return res.status(400).json({ success: false, error: 'Vui lòng chọn một ảnh để tải lên.' });
    const parsedRole = assetRoleSchema.safeParse(req.body?.assetRole);
    if (!parsedRole.success) return res.status(400).json({ success: false, error: 'Nhóm ảnh không hợp lệ.' });

    const companyId = req.user.companyId.toString();
    const upload = await uploadCompanyAssetToCloudinary(req.file.buffer, req.file.mimetype, {
      companyId,
      assetRole: parsedRole.data,
    });
    if (!/^(?:https:\/\/|\/uploads\/career-assets\/)/i.test(upload.url || '') || upload.url.length > 1200) {
      return res.status(502).json({ success: false, error: 'Kho ảnh không trả về URL an toàn. Ảnh chưa được lưu vào Careers CMS.' });
    }

    await AuditLog.create({
      companyId: req.user.companyId,
      userId: req.user.userId || req.user.id,
      action: AUDIT_ACTIONS.UPLOAD_COMPANY_ASSET,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      details: { assetRole: parsedRole.data, publicId: upload.publicId, format: upload.format, bytes: upload.bytes },
    });

    return res.status(201).json({ success: true, data: { url: upload.url, assetRole: parsedRole.data } });
  } catch (error) {
    return next(error);
  }
};

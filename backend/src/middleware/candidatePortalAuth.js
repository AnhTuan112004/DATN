/**
 * [Tuyển dụng & Cổng công khai] Xác thực cookie phiên riêng cho ứng viên truy cập Candidate Portal xem tiến độ hồ sơ & lịch phỏng vấn.
 * @author nat
 */
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { tenantStore } from '../plugins/tenantPlugin.js';

// [nat] Xử lý ứng viên cổng thông tin auth (candidatePortalAuth)
export const candidatePortalAuth = (req, res, next) => {
  try {
    const token = req.cookies?.candidatePortalToken;
    if (!token) return res.status(401).json({ success: false, error: 'CANDIDATE_SESSION_REQUIRED' });

    const decoded = jwt.verify(token, config.jwt.accessSecret);
    if (decoded.tokenType !== 'candidate_portal' || !decoded.companyId || !decoded.candidateId || !decoded.email) {
      return res.status(401).json({ success: false, error: 'CANDIDATE_SESSION_INVALID' });
    }

    req.candidate = {
      candidateId: decoded.candidateId,
      companyId: decoded.companyId,
      email: decoded.email,
    };
    tenantStore.run({ companyId: decoded.companyId }, () => next());
  } catch {
    return res.status(401).json({ success: false, error: 'CANDIDATE_SESSION_INVALID' });
  }
};

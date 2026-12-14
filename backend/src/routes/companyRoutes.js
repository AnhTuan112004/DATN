/**
 * [Quản trị Doanh nghiệp] Định tuyến API cấu hình tham số công ty 2026, địa điểm GPS, nội dung Careers CMS và Cổng nhân viên (Employee Hub).
 */
import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { requireRoles } from '../middleware/rbac.js';
import { ROLES } from '../config/constants.js';
import { anonymousFeedbackLimiter } from '../middleware/rateLimiter.js';
import { careerAssetUpload } from '../middleware/careerAssetUpload.js';
import { uploadCareerAsset } from '../controllers/careerAssetController.js';
import {
  getCompanyProfile,
  updateCompanyProfile,
  getCompanySettings,
  updateCompanySettings,
  getCareerContent,
  getEmployeeHub,
  voteEmployeeHubSurvey,
  getEmployeeHubContent,
  updateEmployeeHubContent,
  updateEmployeeLearningProgress,
  submitAnonymousEmployeeFeedback,
  updateCareerContent,
  getCareerCampaignBanners,
  updateCareerCampaignBanners,
  getAuditLogs,
  getLocations,
  addLocation,
  updateLocation,
  deleteLocation,
  setActiveLocation,
  seedDefenseLocation,
} from '../controllers/companyController.js';

const router = express.Router();

// Yêu cầu xác thực tài khoản & tenant fail-closed
router.use(authenticate);

// Xem & Cập nhật thông tin doanh nghiệp (Tên công ty thật)
router.get('/profile', getCompanyProfile);
router.patch('/profile', requireRoles(ROLES.CEO), updateCompanyProfile);

// Cấu hình Tham số hệ thống (Thuế, Bảo hiểm, OT, Ca làm việc - CEO & HR Manager)
router.get('/settings', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), getCompanySettings);
router.patch('/settings', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), updateCompanySettings);

// Careers CMS & Newsroom (nội dung chỉ công khai sau khi được HR/CEO xuất bản)
router.get('/career-content', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), getCareerContent);
router.put('/career-content', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), updateCareerContent);
router.get('/career-content/campaign-banners', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), getCareerCampaignBanners);
router.put('/career-content/campaign-banners', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), updateCareerCampaignBanners);
router.post('/assets', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), careerAssetUpload, uploadCareerAsset);
// Backwards-compatible path for existing Careers CMS clients.
router.post('/career-content/assets', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), careerAssetUpload, uploadCareerAsset);
router.get('/employee-hub', getEmployeeHub);
router.patch('/employee-hub/learning-progress', updateEmployeeLearningProgress);
router.post('/employee-hub/feedback', anonymousFeedbackLimiter, submitAnonymousEmployeeFeedback);
router.post('/employee-hub/surveys/:surveyId/vote', voteEmployeeHubSurvey);
router.get('/employee-hub/content', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), getEmployeeHubContent);
router.put('/employee-hub/content', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), updateEmployeeHubContent);

// Nhật ký kiểm toán hệ thống (Chỉ Tổng Giám Đốc - CEO)
router.get('/audit-logs', requireRoles(ROLES.CEO), getAuditLogs);

// Xem danh sách địa điểm (Tất cả nhân viên để phục vụ chấm công GPS Geofencing)
router.get('/locations', getLocations);

// Quản trị địa điểm GPS (Chỉ CEO & HR Manager)
router.post('/locations', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), addLocation);
router.patch('/locations/:locationId', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), updateLocation);
router.patch('/locations/:locationId/set-active', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), setActiveLocation);
router.delete('/locations/:locationId', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), deleteLocation);

// Nạp nhanh địa điểm «Phòng Bảo vệ ĐATN»
router.post('/locations/seed-defense-room', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), seedDefenseLocation);

export default router;

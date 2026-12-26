/**
 * [Quản trị Doanh nghiệp] Định tuyến API cấu hình tham số công ty 2026, địa điểm GPS, nội dung Careers CMS và Cổng nhân viên (Employee Hub).
 * @author nat
 */
import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { requirePermission, requireRoles, PERMISSIONS } from '../middleware/rbac.js';
import { ROLES } from '../config/constants.js';
import { anonymousFeedbackLimiter } from '../middleware/rateLimiter.js';
import { careerAssetUpload } from '../middleware/careerAssetUpload.js';
import { uploadCareerAsset } from '../controllers/careerAssetController.js';
import {
  getCompanyProfile,
  updateCompanyProfile,
  getCompanySettings,
  manageKioskDevice,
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
// [nat] API PATCH /profile
router.patch('/profile', requireRoles(ROLES.CEO), updateCompanyProfile);

// Cấu hình Tham số hệ thống (Thuế, Bảo hiểm, OT, Ca làm việc - CEO & HR Manager)
router.get('/settings', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), getCompanySettings);
// [nat] API PATCH /settings
router.patch('/settings', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), updateCompanySettings);

router.post('/kiosk-devices', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), manageKioskDevice);
router.patch('/kiosk-devices/:deviceId', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), manageKioskDevice);

// Careers CMS & Newsroom (nội dung chỉ công khai sau khi được HR/CEO xuất bản)
router.get('/career-content', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), getCareerContent);
// [nat] API PUT /career-content
router.put('/career-content', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), updateCareerContent);
// [nat] API GET /career-content/campaign-banners
router.get('/career-content/campaign-banners', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), getCareerCampaignBanners);
// [nat] API PUT /career-content/campaign-banners
router.put('/career-content/campaign-banners', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), updateCareerCampaignBanners);
// [nat] API POST /assets
router.post('/assets', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), careerAssetUpload, uploadCareerAsset);
// Đường dẫn tương thích ngược cho giao diện CMS Tuyển dụng cũ.
router.post('/career-content/assets', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), careerAssetUpload, uploadCareerAsset);
// [nat] API GET /employee-hub
router.get('/employee-hub', getEmployeeHub);
// [nat] API PATCH /employee-hub/learning-progress
router.patch('/employee-hub/learning-progress', updateEmployeeLearningProgress);
// [nat] API POST /employee-hub/feedback
router.post('/employee-hub/feedback', anonymousFeedbackLimiter, submitAnonymousEmployeeFeedback);
// [nat] API POST /employee-hub/surveys/:surveyId/vote
router.post('/employee-hub/surveys/:surveyId/vote', voteEmployeeHubSurvey);
// [nat] API GET /employee-hub/content
router.get('/employee-hub/content', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), getEmployeeHubContent);
// [nat] API PUT /employee-hub/content
router.put('/employee-hub/content', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), updateEmployeeHubContent);

// Nhật ký kiểm toán hệ thống (Chỉ Tổng Giám Đốc - CEO)
router.get('/audit-logs', requirePermission(PERMISSIONS.AUDIT_READ, () => ({ companyWide: true })), getAuditLogs);

// Xem danh sách địa điểm (Tất cả nhân viên để phục vụ chấm công GPS Geofencing)
router.get('/locations', getLocations);

// Quản trị địa điểm GPS (Chỉ CEO & HR Manager)
router.post('/locations', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), addLocation);
// [nat] API PATCH /locations/:locationId
router.patch('/locations/:locationId', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), updateLocation);
// [nat] API PATCH /locations/:locationId/set-active
router.patch('/locations/:locationId/set-active', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), setActiveLocation);
// [nat] API DELETE /locations/:locationId
router.delete('/locations/:locationId', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), deleteLocation);

// Nạp nhanh địa điểm «Phòng Bảo vệ ĐATN»
router.post('/locations/seed-defense-room', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), seedDefenseLocation);

export default router;

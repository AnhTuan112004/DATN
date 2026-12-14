/**
 * [Tuyển dụng & Cổng công khai] Định tuyến API tuyển dụng nội bộ (ATS, AI chấm CV, mời phỏng vấn) và cổng công khai (/careers, /newsroom, Candidate Portal).
 */
import express from 'express';
import {
  getJobPostings,
  getInterviewSuggestions,
  getPublicJobPostings,
  getPublicJobById,
  askPublicCareerAssistant,
  getPublicCareerContent,
  requestCandidatePortalAccess,
  exchangeCandidatePortalToken,
  getCandidatePortalApplications,
  updateCandidatePortalProfile,
  respondToCandidateInterview,
  logoutCandidatePortal,
  downloadCandidateCv,
  getPublicLocations,
  createJobPosting,
  updateWorkDetails,
  getCandidateCvHighlights,
  applyJob,
  applyJobPublic,
  smartFillCandidateCv,
  updateCandidateStatus,
  deleteCandidate,
  toggleJobStatus,
  deleteJobPosting,
} from '../controllers/recruitmentController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRoles } from '../middleware/rbac.js';
import { ROLES } from '../config/constants.js';
import { cvUpload } from '../middleware/cvUpload.js';
import { candidatePortalAuth } from '../middleware/candidatePortalAuth.js';
import { candidateCvSmartFillLimiter, candidatePortalRequestLimiter } from '../middleware/rateLimiter.js';
import { cvSmartFillUpload } from '../middleware/cvSmartFillUpload.js';

const router = express.Router();

// ==========================================
// 1. PUBLIC ROUTES (Ứng viên bên ngoài nộp CV)
// ==========================================
router.get('/public/locations', getPublicLocations);
router.get('/public/content', getPublicCareerContent);
router.post('/public/career-assistant', candidatePortalRequestLimiter, askPublicCareerAssistant);
router.get('/public/jobs', getPublicJobPostings);
router.get('/public/jobs/:id', getPublicJobById);
router.post('/public/jobs/:id/smart-fill', candidateCvSmartFillLimiter, cvSmartFillUpload, smartFillCandidateCv);
router.post('/public/jobs/:id/apply', cvUpload.single('cvFile'), applyJobPublic);
router.post('/public/portal/request-access', candidatePortalRequestLimiter, requestCandidatePortalAccess);
router.post('/public/portal/session', exchangeCandidatePortalToken);
router.post('/public/portal/logout', logoutCandidatePortal);
router.get('/public/portal/applications', candidatePortalAuth, getCandidatePortalApplications);
router.get('/public/portal/applications/:jobId/:candidateId/cv', candidatePortalAuth, downloadCandidateCv);
router.patch('/public/portal/applications/:jobId/:candidateId/profile', candidatePortalAuth, updateCandidatePortalProfile);
router.patch('/public/portal/applications/:jobId/:candidateId/interview-response', candidatePortalAuth, respondToCandidateInterview);

// ==========================================
// 2. PROTECTED ROUTES (Yêu cầu đăng nhập nội bộ)
// ==========================================
router.use(authenticate);

// Lấy danh sách tin tuyển dụng nội bộ
router.get('/jobs', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), getJobPostings);
router.get('/jobs/:id/interview-suggestions', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), getInterviewSuggestions);
router.get('/jobs/:jobId/candidates/:candidateId/cv-highlights', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), getCandidateCvHighlights);
router.get('/jobs/:jobId/candidates/:candidateId/cv', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), downloadCandidateCv);

// Tạo tin tuyển dụng (CEO, HR_MANAGER)
router.post('/jobs', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), createJobPosting);
router.patch('/jobs/:id/work-details', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), updateWorkDetails);

// Nộp hồ sơ ứng tuyển nội bộ
router.post('/jobs/:id/apply', applyJob);

// Đổi trạng thái ứng viên & Lên lịch gửi email phỏng vấn (CEO, HR_MANAGER)
router.patch('/jobs/:id/candidates/:candidateId/status', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), updateCandidateStatus);

// Xóa ứng viên (CEO, HR_MANAGER)
router.delete('/jobs/:id/candidates/:candidateId', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), deleteCandidate);

// Đổi trạng thái tin tuyển dụng (Đóng / Mở lại tuyển dụng) (CEO, HR_MANAGER)
router.patch('/jobs/:id/status', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), toggleJobStatus);

// Gỡ bỏ / Xóa tin tuyển dụng hoàn toàn (CEO, HR_MANAGER)
router.delete('/jobs/:id', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), deleteJobPosting);

export default router;

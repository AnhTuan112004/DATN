/**
 * [Tuyển dụng & Cổng công khai] Định tuyến API tuyển dụng nội bộ (ATS, AI chấm CV, mời phỏng vấn) và cổng công khai (/careers, /newsroom, Candidate Portal).
 * @author nat
 */
import express from 'express';
import mongoose from 'mongoose';
import { requestAlert, manageAlert } from '../services/jobAlerts.js';
import { careerMatch } from '../services/careerMatch.js';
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
import { requirePermission, requireRoles, PERMISSIONS } from '../middleware/rbac.js';
import { ROLES } from '../config/constants.js';
import { cvUpload } from '../middleware/cvUpload.js';
import { candidatePortalAuth } from '../middleware/candidatePortalAuth.js';
import { createRateLimiter, candidateCvSmartFillLimiter, candidatePortalRequestLimiter } from '../middleware/rateLimiter.js';
import { cvSmartFillUpload } from '../middleware/cvSmartFillUpload.js';

const router = express.Router();

// ==========================================
// 1. PUBLIC ROUTES (Ứng viên bên ngoài nộp CV)
// ==========================================
router.get('/public/locations', getPublicLocations);
// [nat] API GET /public/content
router.get('/public/content', getPublicCareerContent);
// [nat] API POST /public/career-assistant
router.post('/public/career-assistant', candidatePortalRequestLimiter, askPublicCareerAssistant);
const alertLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, max: 5, keyGenerator: req => req.ip,
  message: 'Bạn đã đăng ký nhiều lần. Vui lòng thử lại sau 15 phút.',
});
const manageAlertLimiter = createRateLimiter({ windowMs: 60000, max: 15, keyGenerator: req => req.ip });
// [nat] API POST /public/alerts
router.post('/public/alerts', alertLimiter, requestAlert);
// [nat] API POST /public/alerts/manage
router.post('/public/alerts/manage', manageAlertLimiter, manageAlert);
// [nat] API POST /public/career-match
router.post('/public/career-match', candidateCvSmartFillLimiter, cvSmartFillUpload, careerMatch);
import { searchRoles } from '../services/jobSearch.js';
// [nat] API POST /public/search
router.post('/public/search', createRateLimiter({windowMs:60000,max:10,keyGenerator:req=>req.ip}),searchRoles);
// [nat] API GET /public/jobs
router.get('/public/jobs', getPublicJobPostings);
// [nat] API GET /public/jobs/:id
router.get('/public/jobs/:id', getPublicJobById);
// [nat] API POST /public/jobs/:id/smart-fill
router.post('/public/jobs/:id/smart-fill', candidateCvSmartFillLimiter, cvSmartFillUpload, smartFillCandidateCv);
// [nat] API POST /public/jobs/:id/apply
router.post('/public/jobs/:id/apply', cvUpload.single('cvFile'), applyJobPublic);
// [nat] API POST /public/portal/request-access
router.post('/public/portal/request-access', candidatePortalRequestLimiter, requestCandidatePortalAccess);
const verifyCode = createRateLimiter({ windowMs: 5 * 60000, max: 5,
  keyGenerator: req => req.body.challenge, message: 'Vui lòng yêu cầu mã mới.' });
// [nat] API POST /public/portal/session
router.post('/public/portal/session', (req,res,next) => req.body?.code !== undefined &&
  typeof req.body.challenge === 'string' && /^[a-f0-9]{48}$/.test(req.body.challenge)
  ? verifyCode(req,res,next) : next(), exchangeCandidatePortalToken);
// [nat] API POST /public/portal/logout
router.post('/public/portal/logout', logoutCandidatePortal);
// [nat] API GET /public/portal/applications
router.get('/public/portal/applications', candidatePortalAuth, getCandidatePortalApplications);
// [nat] API GET /public/portal/applications/:jobId/:candidateId/cv
router.get('/public/portal/applications/:jobId/:candidateId/cv', candidatePortalAuth, downloadCandidateCv);
const draftsPath = '/public/portal/applications/:jobId/:candidateId/drafts';
const drafts = async (req, res, next) => {
  try {
    const { RecruitmentService } = await import('../services/recruitmentService.js');
    const { jobId, candidateId, draftId } = req.params;
    const data = await RecruitmentService.portalDrafts(req.candidate, jobId, candidateId, req.method, draftId ?? req.body?.intro);
    res.set('Cache-Control','no-store').json({success:true, data});
  } catch (error) { next(error); }
};
router.get(draftsPath, candidatePortalAuth, drafts);
router.post(draftsPath, candidatePortalAuth, drafts);
router.delete(draftsPath+'/:draftId', candidatePortalAuth, drafts);

// [nat] API PATCH /public/portal/applications/:jobId/:candidateId/decision
router.patch('/public/portal/applications/:jobId/:candidateId/decision', candidatePortalAuth, async (req, res, next) => {
  try {
    const { RecruitmentService } = await import('../services/recruitmentService.js');
    const data = await RecruitmentService.portalDecision(req.candidate, req.params.jobId, req.params.candidateId, req.body?.decision);
    res.json({ success: true, data });
  } catch (error) { next(error); }
});
// [nat] API PATCH /public/portal/applications/:jobId/:candidateId/profile
router.patch('/public/portal/applications/:jobId/:candidateId/profile', candidatePortalAuth, updateCandidatePortalProfile);
// [nat] API PATCH /public/portal/applications/:jobId/:candidateId/interview-response
router.patch('/public/portal/applications/:jobId/:candidateId/interview-response', candidatePortalAuth, respondToCandidateInterview);

// ==========================================
// 2. PROTECTED ROUTES (Yêu cầu đăng nhập nội bộ)
// ==========================================
router.use(authenticate);
// [nat] API GET /presentation
router.get('/presentation', requireRoles(ROLES.CEO, ROLES.HR_MANAGER), async (req,res,next)=>{
  try {
    const {JobPosting, User, AttendanceLog, Payroll, LeaveRequest}=await import('../models/index.js');
    const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'});
    const [jobs,active,attendance,locked,waiting]=await Promise.all([
      JobPosting.countDocuments({status:'OPEN'}), User.countDocuments({isActive:true}),
      AttendanceLog.countDocuments({date:today,status:'VALID'}),
      Payroll.countDocuments({period:today.slice(0,7),periodLockedAt:mongoose.trusted({$ne:null})}),
      LeaveRequest.countDocuments({status:'PENDING'})
    ]);
    res.set('Cache-Control','no-store');
    if(req.query.format==='xlsx'){
      const XLSX=await import('xlsx');
      const workbook=XLSX.utils.book_new();
      const sheet=XLSX.utils.aoa_to_sheet([
        ['PeopleInsight AI',today],
        ['Tin đang mở',jobs],['Nhân sự đang làm việc',active],['Công hợp lệ hôm nay',attendance],
        ['Đơn chờ duyệt',waiting],['Phiếu lương đã khóa tháng này',locked]
      ]);
      sheet['!cols']=[{wch:36},{wch:18}];
      XLSX.utils.book_append_sheet(workbook,sheet,'Tổng quan');
      return res.attachment('peopleinsight-'+today+'.xlsx').send(XLSX.write(workbook,{type:'buffer',bookType:'xlsx'}));
    }
    res.json({jobs,active,attendance,locked,waiting,today});
  } catch(error) {next(error);}
});

// Lấy danh sách tin tuyển dụng nội bộ
router.get('/jobs', requirePermission(PERMISSIONS.RECRUITMENT_READ, () => ({ companyWide: true })), getJobPostings);
// [nat] API GET /jobs/:id/interview-suggestions
router.get('/jobs/:id/interview-suggestions', requirePermission(PERMISSIONS.RECRUITMENT_READ, () => ({ companyWide: true })), getInterviewSuggestions);
// [nat] API GET /jobs/:jobId/candidates/:candidateId/cv-highlights
router.get('/jobs/:jobId/candidates/:candidateId/cv-highlights', requirePermission(PERMISSIONS.RECRUITMENT_READ, () => ({ companyWide: true })), getCandidateCvHighlights);
// [nat] API GET /jobs/:jobId/candidates/:candidateId/cv
router.get('/jobs/:jobId/candidates/:candidateId/cv', requirePermission(PERMISSIONS.RECRUITMENT_READ, () => ({ companyWide: true })), downloadCandidateCv);

// Tạo tin tuyển dụng (CEO, HR_MANAGER)
router.post('/jobs', requirePermission(PERMISSIONS.RECRUITMENT_MANAGE, () => ({ companyWide: true })), createJobPosting);
// [nat] API PATCH /jobs/:id/work-details
router.patch('/jobs/:id/work-details', requirePermission(PERMISSIONS.RECRUITMENT_MANAGE, () => ({ companyWide: true })), updateWorkDetails);

// Nộp hồ sơ ứng tuyển nội bộ
router.post('/jobs/:id/apply', applyJob);

// Đổi trạng thái ứng viên & Lên lịch gửi email phỏng vấn (CEO, HR_MANAGER)
router.patch('/jobs/:id/candidates/:candidateId/status', requirePermission(PERMISSIONS.RECRUITMENT_MANAGE, () => ({ companyWide: true })), updateCandidateStatus);

// Xóa ứng viên (CEO, HR_MANAGER)
router.delete('/jobs/:id/candidates/:candidateId', requirePermission(PERMISSIONS.RECRUITMENT_MANAGE, () => ({ companyWide: true })), deleteCandidate);

// Đổi trạng thái tin tuyển dụng (Đóng / Mở lại tuyển dụng) (CEO, HR_MANAGER)
router.patch('/jobs/:id/status', requirePermission(PERMISSIONS.RECRUITMENT_MANAGE, () => ({ companyWide: true })), toggleJobStatus);

// Gỡ bỏ / Xóa tin tuyển dụng hoàn toàn (CEO, HR_MANAGER)
router.delete('/jobs/:id', requirePermission(PERMISSIONS.RECRUITMENT_MANAGE, () => ({ companyWide: true })), deleteJobPosting);

export default router;

/**
 * [Tuyển dụng & Cổng công khai] Định tuyến API tuyển dụng nội bộ (ATS, AI chấm CV, mời phỏng vấn) và cổng công khai (/careers, /newsroom, Candidate Portal).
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
import { requireRoles } from '../middleware/rbac.js';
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
router.get('/public/content', getPublicCareerContent);
router.post('/public/career-assistant', candidatePortalRequestLimiter, askPublicCareerAssistant);
const alertLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, max: 5, keyGenerator: req => req.ip,
  message: 'Bạn đã đăng ký nhiều lần. Vui lòng thử lại sau 15 phút.',
});
const manageAlertLimiter = createRateLimiter({ windowMs: 60000, max: 15, keyGenerator: req => req.ip });
router.post('/public/alerts', alertLimiter, requestAlert);
router.post('/public/alerts/manage', manageAlertLimiter, manageAlert);
router.post('/public/career-match', candidateCvSmartFillLimiter, cvSmartFillUpload, careerMatch);
import { searchRoles } from '../services/jobSearch.js';
router.post('/public/search', createRateLimiter({windowMs:60000,max:10,keyGenerator:req=>req.ip}),searchRoles);
router.get('/public/jobs', getPublicJobPostings);
router.get('/public/jobs/:id', getPublicJobById);
router.post('/public/jobs/:id/smart-fill', candidateCvSmartFillLimiter, cvSmartFillUpload, smartFillCandidateCv);
router.post('/public/jobs/:id/apply', cvUpload.single('cvFile'), applyJobPublic);
router.post('/public/portal/request-access', candidatePortalRequestLimiter, requestCandidatePortalAccess);
const verifyCode = createRateLimiter({ windowMs: 5 * 60000, max: 5,
  keyGenerator: req => req.body.challenge, message: 'Vui lòng yêu cầu mã mới.' });
router.post('/public/portal/session', (req,res,next) => req.body?.code !== undefined &&
  typeof req.body.challenge === 'string' && /^[a-f0-9]{48}$/.test(req.body.challenge)
  ? verifyCode(req,res,next) : next(), exchangeCandidatePortalToken);
router.post('/public/portal/logout', logoutCandidatePortal);
router.get('/public/portal/applications', candidatePortalAuth, getCandidatePortalApplications);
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

router.patch('/public/portal/applications/:jobId/:candidateId/decision', candidatePortalAuth, async (req, res, next) => {
  try {
    const { RecruitmentService } = await import('../services/recruitmentService.js');
    const data = await RecruitmentService.portalDecision(req.candidate, req.params.jobId, req.params.candidateId, req.body?.decision);
    res.json({ success: true, data });
  } catch (error) { next(error); }
});
router.patch('/public/portal/applications/:jobId/:candidateId/profile', candidatePortalAuth, updateCandidatePortalProfile);
router.patch('/public/portal/applications/:jobId/:candidateId/interview-response', candidatePortalAuth, respondToCandidateInterview);

// ==========================================
// 2. PROTECTED ROUTES (Yêu cầu đăng nhập nội bộ)
// ==========================================
router.use(authenticate);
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

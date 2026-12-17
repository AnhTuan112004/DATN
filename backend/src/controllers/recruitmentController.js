/**
 * [Tuyển dụng AI] Controller xử lý API tuyển dụng công khai & nội bộ: tin tuyển dụng, nộp CV, chấm điểm AI, CMS nội dung Web & Cổng ứng viên.
 * @author nat
 */
import { randomBytes as portalRandomBytes } from 'node:crypto';
/**
 * [Tuyển dụng & Cổng công khai] Xử lý toàn bộ API tuyển dụng nội bộ, công khai (/careers, /newsroom), Smart Fill CV và trợ lý PeopleAI Career.
 */
import { RecruitmentService } from '../services/recruitmentService.js';
import { EmailService } from '../services/emailService.js';
import { z } from 'zod';
import { config } from '../config/env.js';

const workDetailsSchema = z.object({
  mode: z.enum(['', 'ONSITE', 'HYBRID', 'REMOTE']),
  location: z.string().trim().max(160),
  growth: z.string().trim().max(600),
}).strict();

// [nat] Cập nhật work details (updateWorkDetails)
export const updateWorkDetails = async (req, res, next) => {
  try {
    const id = z.string().regex(/^[a-f0-9]{24}$/i).parse(req.params.id);
    const details = workDetailsSchema.partial().refine(value => Object.keys(value).length > 0).parse(req.body);
    const job = await RecruitmentService.updateWorkDetails(id, details);
    if (!job) return res.status(404).json({ success: false, message: 'Tin tuyển dụng không tồn tại' });
    res.json({ success: true, data: job });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: 'Thông tin công việc không hợp lệ' });
    next(error);
  }
};

const portalEmail = z.string().trim().email().max(254);
const portalAccessSchema = z.object({ email: portalEmail, method: z.enum(['link','otp']).optional() }).strict();
const portalOtpSchema = z.object({ email: portalEmail, code: z.string().regex(/^\d{6}$/), challenge: z.string().regex(/^[a-f0-9]{48}$/) }).strict();
const portalExchangeSchema = z.object({ token: z.string().min(80).max(512) }).strict();
const portalProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  summary: z.string().trim().max(2000).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(40).optional(),
  portfolioUrl: z.string().trim().max(1200).refine((value) => value === '' || /^https:\/\//i.test(value), 'Portfolio phải dùng HTTPS').optional(),
  portfolioLinks: z.array(z.object({
    label: z.string().trim().min(1).max(120),
    type: z.enum(['WEBSITE', 'GITHUB', 'VIDEO', 'PRODUCT', 'OTHER']),
    url: z.string().trim().min(1).max(1200).refine((value) => /^https:\/\//i.test(value), 'Liên kết portfolio phải dùng HTTPS'),
  }).strict()).max(10).optional(),
  experience: z.array(z.object({
    organization: z.string().trim().min(1).max(120), title: z.string().trim().min(1).max(120),
    startDate: z.string().trim().max(30), endDate: z.string().trim().max(30), description: z.string().trim().max(1000),
  }).strict()).max(10).optional(),
  projects: z.array(z.object({
    name: z.string().trim().min(1).max(120), description: z.string().trim().max(1000),
    url: z.string().trim().max(1200).refine((value) => value === '' || /^https:\/\//i.test(value), 'Liên kết dự án phải dùng HTTPS'),
  }).strict()).max(10).optional(),
}).strict();
const candidateResponseSchema = z.object({
  scheduledAt: z.string().datetime().nullable().optional(),
  response: z.enum(['ACCEPTED', 'RESCHEDULE_REQUESTED']),
  message: z.string().trim().max(1000).optional().default(''),
}).strict();

/**
 * Lấy danh sách địa điểm làm việc công khai (Public)
 */
export const getPublicLocations = async (req, res, next) => {
  try {
    const locations = await RecruitmentService.getPublicCompanyLocations();
    res.status(200).json({ success: true, data: locations });
  } catch (error) {
    next(error);
  }
};

/**
 * Lấy danh sách việc làm công khai (Public)
 */
export const getPublicJobPostings = async (req, res, next) => {
  try {
    const jobs = await RecruitmentService.getPublicJobPostings();
    res.status(200).json({ success: true, data: jobs });
  } catch (error) {
    next(error);
  }
};

// [nat] Lấy dữ liệu public tin tuyển dụng by id (getPublicJobById)
export const getPublicJobById = async (req, res, next) => {
  try {
    const job = await RecruitmentService.getPublicJobById(req.params.id);
    res.status(200).json({ success: true, data: job });
  } catch (error) {
    next(error);
  }
};

const careerAssistantSchema = z.object({
  question: z.string().trim().min(1, 'Vui lòng nhập câu hỏi').max(400, 'Câu hỏi tối đa 400 ký tự'),
}).strict();

// [nat] Xử lý ask public trang tuyển dụng assistant (askPublicCareerAssistant)
export const askPublicCareerAssistant = async (req, res, next) => {
  try {
    const { question } = careerAssistantSchema.parse(req.body);
    const data = await RecruitmentService.askPublicCareerAssistant(question);
    res.status(200).json({ success: true, data });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, error: error.errors[0]?.message || 'Câu hỏi không hợp lệ' });
    }
    next(error);
  }
};

// [nat] Xử lý smart fill ứng viên cv (smartFillCandidateCv)
export const smartFillCandidateCv = async (req, res, next) => {
  try {
    const data = await RecruitmentService.smartFillCandidateCv(req.params.id, req.file.buffer, req.file.originalname);
    res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
};

// [nat] Lấy dữ liệu public trang tuyển dụng content (getPublicCareerContent)
export const getPublicCareerContent = async (req, res, next) => {
  try {
    const content = await RecruitmentService.getPublicCareerContent();
    res.status(200).json({ success: true, data: content });
  } catch (error) {
    next(error);
  }
};

// [nat] Xử lý yêu cầu ứng viên cổng thông tin quyền truy cập (requestCandidatePortalAccess)
export const requestCandidatePortalAccess = async (req, res, next) => {
  try {
    const { email, method } = portalAccessSchema.parse(req.body);
    // Keep candidate existence private, but do not show a fake OTP form when
    // this deployment has no SMTP credentials at all.
    if (!EmailService.isCandidatePortalDeliveryConfigured()) {
      return res.status(503).json({
        success: false,
        error: 'Hệ thống gửi email chưa được cấu hình nên hiện chưa thể gửi mã hoặc liên kết đăng nhập. Vui lòng liên hệ bộ phận tuyển dụng.',
      });
    }
    const challenge = method === 'otp' ? portalRandomBytes(24).toString('hex') : null;
    await RecruitmentService.requestCandidatePortalAccess(email, challenge);
    if (challenge) return res.json({ success: true, challenge, message: 'Yêu cầu đã được tiếp nhận. Nếu email khớp hồ sơ và hệ thống gửi thư hoạt động, mã sẽ đến trong vài phút. Hãy kiểm tra Thư rác hoặc Quảng cáo; nếu vẫn chưa nhận được, vui lòng xác nhận với bộ phận tuyển dụng email bạn đã dùng khi ứng tuyển.' });
    res.status(200).json({
      success: true,
      message: 'Yêu cầu đã được tiếp nhận. Nếu email khớp hồ sơ và hệ thống gửi thư hoạt động, liên kết sẽ đến trong vài phút. Hãy kiểm tra Thư rác hoặc Quảng cáo; nếu vẫn chưa nhận được, vui lòng xác nhận với bộ phận tuyển dụng email bạn đã dùng khi ứng tuyển.',
    });
  } catch (error) {
    if (error.name === 'ZodError') return res.status(400).json({ success: false, error: 'Email không hợp lệ' });
    next(error);
  }
};

// [nat] Xử lý exchange ứng viên cổng thông tin token xác thực (exchangeCandidatePortalToken)
export const exchangeCandidatePortalToken = async (req, res, next) => {
  try {
    const otp = req.body?.code !== undefined;
    const session = otp ? await RecruitmentService.consumeCandidateOtp(portalOtpSchema.parse(req.body))
      : await RecruitmentService.consumeCandidatePortalToken(portalExchangeSchema.parse(req.body).token);
    if (otp && !session) return res.status(401).json({ success:false, error:'Mã không đúng, đã dùng hoặc hết hạn.' });
    if (!session) return res.status(401).json({ success: false, error: 'Liên kết không hợp lệ, đã dùng hoặc hết hạn.' });
    res.cookie('candidatePortalToken', session.sessionToken, {
      httpOnly: true,
      secure: config.env === 'production',
      sameSite: 'strict',
      maxAge: 2 * 60 * 60 * 1000,
      path: '/api/recruitment/public/portal',
    });
    res.status(200).json({ success: true });
  } catch (error) {
    if (error.name === 'ZodError') return res.status(400).json({ success: false, error: 'Liên kết không hợp lệ.' });
    next(error);
  }
};

// [nat] Lấy dữ liệu ứng viên cổng thông tin applications (getCandidatePortalApplications)
export const getCandidatePortalApplications = async (req, res, next) => {
  try {
    const data = await RecruitmentService.getCandidatePortalApplications(req.candidate);
    res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
};

// [nat] Cập nhật ứng viên cổng thông tin hồ sơ cá nhân (updateCandidatePortalProfile)
export const updateCandidatePortalProfile = async (req, res, next) => {
  try {
    const payload = portalProfileSchema.parse(req.body);
    const data = await RecruitmentService.updateCandidatePortalProfile(req.candidate, req.params.jobId, req.params.candidateId, payload, { ipAddress: req.ip, userAgent: req.get('user-agent') });
    res.status(200).json({ success: true, data });
  } catch (error) {
    if (error.name === 'ZodError') return res.status(400).json({ success: false, error: 'Thông tin hồ sơ không hợp lệ' });
    next(error);
  }
};

// [nat] Xử lý respond to ứng viên interview (respondToCandidateInterview)
export const respondToCandidateInterview = async (req, res, next) => {
  try {
    const payload = candidateResponseSchema.parse(req.body);
    const data = await RecruitmentService.respondToCandidateInterview(req.candidate, req.params.jobId, req.params.candidateId, payload, { ipAddress: req.ip, userAgent: req.get('user-agent') });
    res.status(200).json({ success: true, data });
  } catch (error) {
    if (error.name === 'ZodError') return res.status(400).json({ success: false, error: 'Phản hồi lịch phỏng vấn không hợp lệ' });
    next(error);
  }
};

// [nat] Đăng xuất ứng viên cổng thông tin (logoutCandidatePortal)
export const logoutCandidatePortal = (req, res) => {
  res.clearCookie('candidatePortalToken', {
    httpOnly: true, secure: config.env === 'production', sameSite: 'strict', path: '/api/recruitment/public/portal',
  });
  res.status(200).json({ success: true });
};

// [nat] Lấy dữ liệu ứng viên cv highlights (getCandidateCvHighlights)
export const getCandidateCvHighlights = async (req, res, next) => {
  try {
    const objectId = z.string().regex(/^[a-f0-9]{24}$/i);
    const { jobId, candidateId } = z.object({ jobId: objectId, candidateId: objectId }).strict().parse(req.params);
    res.set('Cache-Control', 'private, no-store');
    const data = await RecruitmentService.getCandidateCvHighlights(jobId, candidateId);
    res.json({ success: true, data });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: 'Mã hồ sơ không hợp lệ' });
    next(error);
  }
};

// [nat] Tải tệp xuống ứng viên cv (downloadCandidateCv)
export const downloadCandidateCv = async (req, res, next) => {
  try {
    const resource = await RecruitmentService.getCandidateCvResource(
      req.params.jobId,
      req.params.candidateId,
      req.candidate?.email,
    );
    if (resource.externalUrl) return res.redirect(resource.externalUrl);
    return res.download(resource.filePath, resource.filename, (error) => {
      if (error && !res.headersSent) next(error);
    });
  } catch (error) { next(error); }
};

/**
 * Ứng tuyển công khai từ bên ngoài (Public Apply)
 */
export const applyJobPublic = async (req, res, next) => {
  try {
    const { id } = req.params;
    const candidatePayload = { ...req.body };
    if (req.file) {
      candidatePayload.file = req.file;
    }
    const result = await RecruitmentService.applyJobPublic(id, candidatePayload);
    res.status(201).json({
      success: true,
      message: 'Nộp hồ sơ ứng tuyển thành công! Hệ thống đã đối chiếu từ khóa sơ bộ; nhà tuyển dụng sẽ xem xét hồ sơ.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Lấy danh sách tin tuyển dụng nội bộ (Dành cho HR/CEO)
 */
export const getJobPostings = async (req, res, next) => {
  try {
    const jobs = await RecruitmentService.getJobPostings({ companyId: req.user.companyId });
    res.status(200).json({ success: true, data: jobs });
  } catch (error) {
    next(error);
  }
};

// [nat] Lấy dữ liệu interview suggestions (getInterviewSuggestions)
export const getInterviewSuggestions = async (req, res, next) => {
  try {
    const data = await RecruitmentService.getInterviewSuggestions(req.params.id, req.query.excludeCandidateId || '');
    res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
};

/**
 * Tạo tin tuyển dụng mới (CEO, HR_MANAGER)
 */
export const createJobPosting = async (req, res, next) => {
  try {
    const payload = z.object({
      title: z.string().trim().min(1),
      departmentId: z.string().regex(/^[a-f0-9]{24}$/i).optional(),
      jobDescription: z.string().trim().min(1),
      workDetails: workDetailsSchema.partial().optional(),
      requirements: z.object({
        skills: z.array(z.string()).optional(),
        minYearsOfExp: z.number().nonnegative().optional(),
        passingScore: z.number().min(0).max(100).optional(),
      }).optional(),
      salaryRange: z.object({
        min: z.number().nonnegative().optional(),
        max: z.number().nonnegative().optional(),
      }).refine(({min,max}) => min === undefined || max === undefined || min <= max).optional(),
      status: z.enum(['OPEN','CLOSED']).optional(),
    }).parse(req.body);
    const job = await RecruitmentService.createJobPosting(payload);
    res.status(201).json({ success: true, data: job });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ success: false, error: 'Thông tin công việc không hợp lệ' });
    next(error);
  }
};

/**
 * Ứng tuyển nội bộ
 */
export const applyJob = async (req, res, next) => {
  try {
    const { id } = req.params;
    const candidate = await RecruitmentService.applyJob(id, req.body);
    res.status(201).json({ success: true, data: candidate });
  } catch (error) {
    next(error);
  }
};

/**
 * Cập nhật trạng thái ứng viên & Lên lịch gửi email phỏng vấn (CEO, HR_MANAGER)
 */
export const updateCandidateStatus = async (req, res, next) => {
  try {
    const { id, candidateId } = req.params;
    const { status, interviewDetails } = req.body;
    const candidate = await RecruitmentService.updateCandidateStatus(
      id,
      candidateId,
      status,
      interviewDetails,
      req.user
    );
    res.status(200).json({
      success: true,
      message: status === 'INTERVIEW' && interviewDetails
        ? candidate.invitationSent
          ? 'Đã lưu lịch và gửi email mời phỏng vấn.'
          : 'Đã lưu lịch nhưng chưa gửi được email. Hãy liên hệ ứng viên để thông báo lịch mới.'
        : 'Cập nhật trạng thái ứng viên thành công.',
      data: candidate,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Xóa ứng viên (CEO, HR_MANAGER)
 */
export const deleteCandidate = async (req, res, next) => {
  try {
    const { id, candidateId } = req.params;
    const result = await RecruitmentService.deleteCandidate(id, candidateId);
    res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    next(error);
  }
};

/**
 * Đổi trạng thái tin tuyển dụng (Đóng / Mở lại tuyển dụng) (CEO, HR_MANAGER)
 */
export const toggleJobStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (status !== undefined && !['OPEN', 'CLOSED'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Trạng thái tin tuyển dụng không hợp lệ' });
    }
    const job = await RecruitmentService.toggleJobStatus(id, status);
    res.status(200).json({
      success: true,
      message: job.status === 'CLOSED'
        ? 'Đã đóng tuyển dụng vị trí này (Đã tuyển đủ nhân sự).'
        : 'Đã mở lại tuyển dụng vị trí này thành công.',
      data: job,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Gỡ / Xóa tin tuyển dụng (CEO, HR_MANAGER)
 */
export const deleteJobPosting = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await RecruitmentService.deleteJobPosting(id);
    res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    next(error);
  }
};

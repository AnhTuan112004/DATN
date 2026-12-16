/**
 * [Cơ sở dữ liệu (11 Collections)] Collection 11/11 (jobPostings - P1): tin tuyển dụng công khai, danh sách ứng viên nhúng, điểm AI sàng lọc và lịch phỏng vấn.
 * @author nat
 */
import mongoose from 'mongoose';
import { tenantPlugin } from '../plugins/tenantPlugin.js';

const { Schema } = mongoose;

const CandidateExperienceSchema = new Schema({
  organization: { type: String, required: true, trim: true, maxlength: 120 },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  startDate: { type: String, trim: true, maxlength: 30, default: '' },
  endDate: { type: String, trim: true, maxlength: 30, default: '' },
  description: { type: String, trim: true, maxlength: 1000, default: '' },
}, { _id: false });

const CandidateProjectSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 1000, default: '' },
  url: { type: String, trim: true, maxlength: 1200, default: '' },
}, { _id: false });

const CandidatePortfolioLinkSchema = new Schema({
  label: { type: String, required: true, trim: true, maxlength: 120 },
  type: { type: String, enum: ['WEBSITE', 'GITHUB', 'VIDEO', 'PRODUCT', 'OTHER'], default: 'OTHER' },
  url: { type: String, required: true, trim: true, maxlength: 1200 },
}, { _id: false });

const CandidateStatusHistorySchema = new Schema({
  status: { type: String, enum: ['APPLIED', 'SCREENED', 'INTERVIEW', 'OFFER', 'REJECTED'], required: true },
  changedAt: { type: Date, required: true },
}, { _id: false });

// Schema nhúng lưu thông tin từng ứng viên nộp CV vào tin tuyển dụng
const CandidateSchema = new Schema({
  fullName: { type: String, required: true },      // Họ và tên ứng viên
  email: { type: String, required: true },         // Email liên hệ
  phone: { type: String, default: '' },            // Số điện thoại
  cvUrl: { type: String, required: true },         // Đường dẫn file CV (PDF)
  skills: { type: [String], default: [] },
  summary: { type: String, default: '', maxlength: 2000 },
  portfolioUrl: { type: String, default: '', maxlength: 1200 },
  portfolioLinks: { type: [CandidatePortfolioLinkSchema], default: [] },
  experience: { type: [CandidateExperienceSchema], default: [] },
  projects: { type: [CandidateProjectSchema], default: [] },
  cvDrafts: { type: [new Schema({
    intro: { type: String, required: true, maxlength: 3000 },
    savedAt: { type: Date, default: Date.now }
  })], select: false, default: undefined },
  portalAccessTokenHash: { type: String, default: '' },
  portalAccessTokenExpiresAt: { type: Date, default: null },
  candidateResponse: {
    status: { type: String, enum: ['PENDING', 'ACCEPTED', 'RESCHEDULE_REQUESTED'], default: 'PENDING' },
    respondedAt: { type: Date, default: null },
    message: { type: String, default: '', maxlength: 1000 },
  },
  aiScore: { type: Number, default: 0 },           // Điểm phù hợp tổng thể do AI chấm (0 - 100)
  aiSummary: { type: String, default: '' },        // Tóm tắt đánh giá của AI
  aiScreening: {                                   // Kết quả sàng lọc chi tiết của AI ATS-lite
    score: { type: Number, default: 0 },
    decision: { type: String, enum: ['ACCEPTED', 'REJECTED', 'NEEDS_REVIEW', 'RECOMMENDED', 'PENDING'], default: 'PENDING' }, // Gợi ý để HR tham khảo
    matchedSkills: [String],                       // Kỹ năng đáp ứng yêu cầu
    missingSkills: [String],                       // Kỹ năng còn thiếu
    strengths: { type: String, default: '' },      // Điểm mạnh nổi bật
    weaknesses: { type: String, default: '' },     // Điểm hạn chế
    evaluatedAt: { type: Date },                   // Thời điểm AI chấm điểm
  },
  offerReply: { type: String, enum: ['ACCEPT','DECLINE'] },
  deletionRequestedAt: Date,
  status: { type: String, enum: ['APPLIED', 'SCREENED', 'INTERVIEW', 'OFFER', 'REJECTED'], default: 'APPLIED' }, // Trạng thái xử lý của HR
  statusHistory: { type: [CandidateStatusHistorySchema], default: [] },
  interviewDetails: {                              // Thông tin lịch hẹn phỏng vấn (nếu HR mời phỏng vấn)
    interviewDate: { type: String, default: '' },
    interviewTime: { type: String, default: '' },
    interviewLocation: { type: String, default: '' },
    interviewType: { type: String, default: 'Trực tiếp tại văn phòng' },
    notes: { type: String, default: '' },
    scheduledAt: { type: Date },
    scheduledBy: { type: String, default: '' },
    publicInterviewer: { type: String, trim: true, maxlength: 120, default: '' },
  },
  appliedAt: { type: Date, default: Date.now },    // Ngày nộp hồ sơ
}, { _id: true });

// Schema chính của collection 'jobPostings' (Tin tuyển dụng & Danh sách ứng viên)
const JobPostingSchema = new Schema({
  companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true }, // Mã công ty
  title: { type: String, required: true },                                                 // Tiêu đề vị trí tuyển dụng
  departmentId: { type: Schema.Types.ObjectId, ref: 'Department', required: true },        // Phòng ban cần tuyển
  workDetails: {
    mode: { type: String, enum: ['', 'ONSITE', 'HYBRID', 'REMOTE'] },
    location: { type: String, trim: true, maxlength: 160 },
    growth: { type: String, trim: true, maxlength: 600 },
  },
  jobDescription: { type: String, required: true },                                        // Mô tả công việc
  requirements: {                                                                          // Tiêu chí đánh giá tự động
    skills: [String],                                                                      // Danh sách kỹ năng yêu cầu
    minYearsOfExp: { type: Number, default: 0 },                                           // Số năm kinh nghiệm tối thiểu
    passingScore: { type: Number, default: 70 },                                           // Ngưỡng điểm đạt (mặc định 70%)
  },
  salaryRange: {                                                                           // Mức lương dự kiến
    min: Number,
    max: Number,
  },
  status: { type: String, enum: ['OPEN', 'CLOSED'], default: 'OPEN' },                     // Trạng thái tin (Đang mở / Đã đóng)
  candidates: [CandidateSchema],                                                           // Mảng ứng viên đã nộp hồ sơ
}, { timestamps: true });

JobPostingSchema.plugin(tenantPlugin);
JobPostingSchema.index({ companyId: 1, 'candidates.status': 1 });

export const JobPosting = mongoose.model('JobPosting', JobPostingSchema);

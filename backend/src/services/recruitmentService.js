/**
 * [Tuyển dụng & Cổng công khai] Nghiệp vụ ATS tuyển dụng, đối chiếu kỹ năng CV, quản trị Careers/Newsroom CMS, Candidate Portal và trợ lý Career AI.
 * @author nat
 */
import fs from 'fs';
import { notifyOpening } from './jobAlerts.js';
import path from 'path';
import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { JobPosting } from '../models/JobPosting.js';
import { Department } from '../models/Department.js';
import { Company } from '../models/Company.js';
import { AuditLog } from '../models/AuditLog.js';
import { AUDIT_ACTIONS } from '../config/constants.js';
import { tenantStore } from '../plugins/tenantPlugin.js';
import { EmailService } from './emailService.js';
import { notifyInterviewResponse } from './notificationService.js';
import { CvParserService } from './cvParserService.js';
import { config } from '../config/env.js';
import { isBundledConceptAsset } from '../validations/assetSources.js';
import { suggestInterviewSlots } from './interviewScheduling.js';

const otpDigest = (email, challenge, code) => createHmac('sha256', config.jwt.accessSecret)
  .update(JSON.stringify(['portal-otp', email, challenge, code])).digest('hex');
const hashPortalToken = (token) => createHash('sha256').update(token).digest('hex');
const normalizeMatchText = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('vi')
  .replace(/[^\p{L}\p{N}+#.]+/gu, ' ')
  .trim()
  .replace(/\s+/g, ' ');

const includesSkillPhrase = (normalizedText, skill) => {
  const normalizedSkill = normalizeMatchText(skill);
  if (!normalizedSkill) return false;
  const escapedSkill = normalizedSkill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^| )${escapedSkill}(?: |$)`, 'u').test(normalizedText);
};

const safeCandidate = (candidate, job) => ({
  candidateId: String(candidate._id), jobId: String(job._id), jobTitle: job.title, jobStatus: job.status,
  fullName: candidate.fullName, email: candidate.email, phone: candidate.phone || '', cvUrl: candidate.cvUrl || '',
  skills: candidate.skills || [], summary: candidate.summary || '', portfolioUrl: candidate.portfolioUrl || '',
  portfolioLinks: candidate.portfolioLinks || [],
  experience: candidate.experience || [], projects: candidate.projects || [],
  offerReply: candidate.offerReply, deletionRequestedAt: candidate.deletionRequestedAt,
  status: candidate.status, appliedAt: candidate.appliedAt,
  statusHistory: candidate.statusHistory || [],
  interviewDetails: candidate.interviewDetails?.interviewDate ? {
    interviewDate: candidate.interviewDetails.interviewDate, interviewTime: candidate.interviewDetails.interviewTime,
    interviewLocation: candidate.interviewDetails.interviewLocation, interviewType: candidate.interviewDetails.interviewType,
    notes: candidate.interviewDetails.notes, scheduledAt: candidate.interviewDetails.scheduledAt ?? null,
    publicInterviewer: candidate.interviewDetails.publicInterviewer || '',
  } : null,
  response: candidate.candidateResponse || { status: 'PENDING', respondedAt: null, message: '' },
});

export class RecruitmentService {
  static async smartFillCandidateCv(jobId, buffer, originalname) {
    const rawJob = await JobPosting.findById(jobId, null, { skipTenant: true }).select('companyId status requirements.skills');
    if (!rawJob || rawJob.status !== 'OPEN') {
      const error = new Error('Vị trí tuyển dụng không tồn tại hoặc đã đóng'); error.statusCode = 404; throw error;
    }
    const companyId = rawJob.companyId?._id || rawJob.companyId;
    return tenantStore.run({ companyId }, async () => {
      const job = await JobPosting.findById(jobId).select('status requirements.skills').lean();
      if (!job || job.status !== 'OPEN') {
        const error = new Error('Vị trí tuyển dụng không tồn tại hoặc đã đóng'); error.statusCode = 404; throw error;
      }
      const parsed = await CvParserService.parseCvBuffer(buffer, originalname, { suppressErrors: true });
      const text = String(parsed.text || '').slice(0, 100_000);
      const printable = text.replace(/[^\x20-\x7E\u00A0-\uFFFF\n\t]/g, '').length;
      if (text.length < 40 || printable / text.length < 0.85) {
        const error = new Error('Không trích xuất được nội dung CV. Hãy kiểm tra tệp hoặc nhập thông tin thủ công.'); error.statusCode = 422; throw error;
      }
      const lines = text.split('\n').map((line) => line.trim()).filter((line) => line.length >= 3 && line.length <= 80);
      const reserved = /^(curriculum vitae|resume|cv|hồ sơ|thông tin cá nhân|personal profile|kinh nghiệm|experience|education|học vấn|skills|kỹ năng)$/i;
      const nameLine = lines.find((line) => /\p{L}/u.test(line) && !/@|https?:\/\/|\d{4}/.test(line) && !reserved.test(line) && line.split(/\s+/).length >= 2);
      const normalizedText = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('vi');
      const requiredSkills = job.requirements?.skills || [];
      const matchedSkills = requiredSkills.filter((skill) => {
        const normalizedSkill = String(skill).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('vi').trim();
        return normalizedSkill && normalizedText.includes(normalizedSkill);
      });
      const missingSkills = requiredSkills.filter((skill) => !matchedSkills.includes(skill));
      const reviewNotes = [];
      if (!nameLine) reviewNotes.push('Chưa nhận diện được họ tên; hãy kiểm tra trường họ và tên trong biểu mẫu.');
      if (!parsed.email) reviewNotes.push('Chưa tìm thấy email trong CV; hãy kiểm tra email liên hệ.');
      if (!parsed.phone) reviewNotes.push('Chưa tìm thấy số điện thoại trong CV; hãy bổ sung nếu muốn nhà tuyển dụng liên hệ qua điện thoại.');
      if (missingSkills.length) reviewNotes.push(`CV chưa nhắc đến từ khóa: ${missingSkills.join(', ')}. Chỉ bổ sung vào hồ sơ nếu đúng với kinh nghiệm của bạn.`);
      if (!reviewNotes.length) reviewNotes.push('Các thông tin nhận diện và từ khóa yêu cầu đã được tìm thấy. Hãy tự kiểm tra nội dung và minh chứng kinh nghiệm trước khi gửi.');
      return {
        suggestions: {
          fullName: nameLine ? nameLine.slice(0, 120) : '',
          email: parsed.email || '',
          phone: parsed.phone || '',
          skills: matchedSkills,
        },
        reviewNotes,
        matchingMode: 'KEYWORD',
        reviewRequired: true,
      };
    });
  }

  /**
   * Lấy danh sách địa điểm làm việc công khai của doanh nghiệp
   */
  static async getPublicCompanyLocations() {
    const company = await Company.findOne().select('name settings.locations').lean();
    if (!company) return [];
    const locations = company.settings?.locations || [];
    return locations.map((loc) => ({
      locationId: loc.locationId,
      name: loc.name,
      radiusMeters: loc.radiusMeters,
      isPrimary: loc.isPrimary,
    }));
  }

  static async getPublicCareerContent() {
    const company = await Company.findOne().select('name settings.careerContent').lean();
    const content = company?.settings?.careerContent || {};
    return {
      companyName: company?.name || '',
      brand: {
        logoUrl: content.brandLogoUrl && !isBundledConceptAsset(content.brandLogoUrl) ? content.brandLogoUrl : '',
        accentColor: /^#[a-f\d]{6}$/i.test(content.brandAccentColor || '') ? content.brandAccentColor : '#635BFF',
      },
      hero: {
        kicker: content.heroKicker || '',
        title: content.heroTitle || '',
        description: content.heroDescription || '',
        imageUrl: content.heroImageApprovedForPublic && !isBundledConceptAsset(content.heroImageUrl) ? (content.heroImageUrl || '') : '',
      },
      departmentHighlights: (content.departmentHighlights || []).map((team) => ({
        departmentId: team.departmentId, introduction: team.introduction,
        accent: team.accent, artworkUrl: team.artworkUrl,
        productsSummary: team.productsSummary || '', workEnvironment: team.workEnvironment || '',
        ...(team.storyConsent === true && team.memberStory ? { memberStory: team.memberStory } : {}),
      })),
      mediaGallery: (content.mediaGallery || [])
        .filter((item) => item.approvedForPublic)
        .sort((a, b) => a.order - b.order)
        .map(({ id, category, source, title, altText, imageUrl }) => ({ id, category, source: isBundledConceptAsset(imageUrl) ? 'CONCEPT' : source, title, altText, imageUrl })),
      officeTour: (content.officeTour || [])
        .filter((stop) => stop.approvedForPublic && !isBundledConceptAsset(stop.imageUrl))
        .map(({ id, title, description, imageUrl }) => ({ id, title, description, imageUrl })),
      products: (content.products || [])
        .filter((product) => product.status === 'PUBLISHED')
        .sort((a, b) => a.order - b.order)
        .map(({ id, title, category, description, imageUrl, source, externalUrl, technologies, teamName, videoUrl, videoApproved }) => ({
          id, title, category, description, imageUrl: imageUrl || '',
          ...(technologies?.length ? { technologies } : {}),
          ...(teamName ? { teamName } : {}),
          ...(videoApproved === true && /^https:\/\//i.test(videoUrl || '') ? { videoUrl } : {}),
          source: isBundledConceptAsset(imageUrl) ? 'CONCEPT' : source,
          externalUrl: /^https:\/\//i.test(externalUrl || '') ? externalUrl : '',
        })),
      benefits: (content.benefits || [])
        .filter((benefit) => benefit.published)
        .sort((a, b) => a.order - b.order)
        .map(({ id, title, description, icon }) => ({ id, title, description, icon })),
      faqs: (content.faqs || [])
        .filter((faq) => faq.published)
        .sort((a, b) => a.order - b.order)
        .map(({ id, question, answer }) => ({ id, question, answer })),
      newsArticles: (content.newsArticles || [])
        .filter((article) => article.status === 'PUBLISHED')
        .sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0))
        .map(({ _id, title, slug, category, excerpt, body, coverImageUrl, authorName, publishedAt }) => ({
          id: String(_id), title, slug, category, excerpt, body, coverImageUrl, authorName, publishedAt,
        })),
    };
  }

  /**
   * Lấy danh sách tin tuyển dụng công khai cho ứng viên xem bên ngoài (Public Career Portal)
   */
  static async getPublicJobPostings() {
    // Public careers runs without a tenant token. Resolve the deployment's most recently
    // provisioned company instead of depending on MongoDB's unspecified findOne order.
    const company = await Company.findOne().sort({ createdAt: -1, _id: -1 }).lean();
    if (!company) return [];

    return tenantStore.run({ companyId: company._id }, async () => {
      const jobs = await JobPosting.find({ status: 'OPEN' })
        .populate('departmentId', 'name code')
        .populate('companyId', 'name code')
        .select('title jobDescription requirements salaryRange workDetails status createdAt departmentId companyId')
        .sort({ createdAt: -1 })
        .lean();

      return jobs;
    });
  }

  /**
   * Lấy chi tiết 1 tin tuyển dụng công khai theo ID hoặc slug kết thúc bằng ObjectId (EX04)
   */
  static async getPublicJobById(idOrSlug) {
    const match = String(idOrSlug || '').trim().match(/([a-f0-9]{24})$/i);
    if (!match) {
      const error = new Error('Không tìm thấy vị trí tuyển dụng');
      error.statusCode = 404;
      throw error;
    }
    const jobId = match[1];
    const company = await Company.findOne().lean();
    if (!company) {
      const error = new Error('Không tìm thấy vị trí tuyển dụng');
      error.statusCode = 404;
      throw error;
    }
    return tenantStore.run({ companyId: company._id }, async () => {
      const job = await JobPosting.findOne({ _id: jobId, status: 'OPEN' })
        .populate('departmentId', 'name code')
        .populate('companyId', 'name code')
        .select('title jobDescription requirements salaryRange workDetails status createdAt departmentId companyId')
        .lean();
      if (!job) {
        const error = new Error('Vị trí tuyển dụng không tồn tại hoặc đã đóng');
        error.statusCode = 404;
        throw error;
      }
      return job;
    });
  }

  /**
   * PeopleAI Career Assistant công khai (EX05): tách biệt hoàn toàn khỏi AI & dữ liệu nội bộ.
   * Chỉ đọc tin tuyển dụng OPEN, nội dung Careers đã xuất bản và địa điểm công khai.
   */
  static async askPublicCareerAssistant(rawQuestion) {
    const question = String(rawQuestion || '').trim();
    const norm = question.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

    // Chặn tuyệt đối câu hỏi yêu cầu dữ liệu nội bộ / cá nhân (lương nhân viên, phép, hồ sơ người khác)
    if (/(bang luong|phieu luong|so du phep|nghi phep|cham cong|du lieu noi bo|ho so ung vien khac|danh sach nhan vien|audit log|thue tncn|bhxh)/.test(norm)) {
      return {
        scope: 'PUBLIC_CAREERS',
        answer: 'Trợ lý nghề nghiệp công khai chỉ hỗ trợ thông tin tuyển dụng công khai (việc làm đang mở, phúc lợi đã công bố, quy trình phỏng vấn và hướng dẫn ứng tuyển). Dữ liệu nội bộ như lương, phép năm hay hồ sơ cá nhân yêu cầu đăng nhập tài khoản nhân sự.',
        links: [
          { label: 'Xem vị trí đang tuyển', href: '/careers#jobs' },
          { label: 'Đăng nhập nhân viên', href: '/login' },
        ],
      };
    }

    const [jobs, content, locations] = await Promise.all([
      this.getPublicJobPostings(),
      this.getPublicCareerContent(),
      this.getPublicCompanyLocations(),
    ]);

    const toSlug = (job) => {
      const base = String(job.title || 'vi-tri')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 60) || 'vi-tri';
      return `/careers/${base}-${job._id}`;
    };

    // 1. Tra cứu hồ sơ / Candidate Portal
    if (/(tra cuu|theo doi ho so|trang thai ho so|candidate portal|ho so cua toi|otp)/.test(norm)) {
      return {
        scope: 'PUBLIC_CAREERS',
        answer: 'Để bảo vệ thông tin cá nhân, bạn cần xác thực qua email đã dùng khi nộp đơn tại Candidate Portal. Sau khi xác thực phiên, bạn có thể xem tiến trình tuyển dụng, cập nhật portfolio, xem lịch phỏng vấn và kiểm tra camera/micro.',
        links: [{ label: 'Mở Candidate Portal', href: '/candidate-portal' }],
      };
    }

    // 2. Chế độ phúc lợi
    if (/(phuc loi|dai ngo|quyen loi|bao hiem|thuong|benefit|perk)/.test(norm)) {
      if (content.benefits.length > 0) {
        const lines = content.benefits.map((b) => `- **${b.title}**: ${b.description}`).join('\n');
        return {
          scope: 'PUBLIC_CAREERS',
          answer: `Các chế độ phúc lợi do ${content.companyName || 'doanh nghiệp'} công bố:\n${lines}`,
          links: [{ label: 'Xem mục Phúc lợi', href: '/careers#benefits' }],
        };
      }
      return {
        scope: 'PUBLIC_CAREERS',
        answer: 'Hiện tại doanh nghiệp chưa công bố danh mục phúc lợi riêng trên cổng tuyển dụng. Bạn có thể xem chi tiết đãi ngộ trong từng tin tuyển dụng hoặc trao đổi trực tiếp với đội ngũ HR khi phỏng vấn.',
        links: [{ label: 'Xem vị trí đang tuyển', href: '/careers#jobs' }],
      };
    }

    // 3. Chuẩn bị phỏng vấn / quy trình
    if (/(phong van|chuan bi|quy trinh|interview|camera|micro)/.test(norm)) {
      return {
        scope: 'PUBLIC_CAREERS',
        answer: 'Quy trình tuyển dụng minh bạch gồm các bước: Tiếp nhận hồ sơ → Xem xét tiêu chí → Phỏng vấn cùng HR/Chuyên môn → Đề nghị nhận việc. Khi có lịch phỏng vấn trực tuyến, bạn có thể kiểm tra sẵn camera, micro và tải tệp lịch `.ics` ngay trong Candidate Portal.',
        links: [
          { label: 'Mở Candidate Portal', href: '/candidate-portal' },
          { label: 'Xem vị trí đang tuyển', href: '/careers#jobs' },
        ],
      };
    }

    // 4. Khớp FAQ đã xuất bản từ CMS
    if (content.faqs.length > 0) {
      const tokens = norm.split(/[^a-z0-9]+/).filter((t) => t.length >= 3);
      let bestFaq = null;
      let bestScore = 0;
      for (const faq of content.faqs) {
        const faqNorm = `${faq.question} ${faq.answer}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
        const score = tokens.reduce((acc, t) => acc + (faqNorm.includes(t) ? 1 : 0), 0);
        if (score > bestScore && score >= 2) {
          bestScore = score;
          bestFaq = faq;
        }
      }
      if (bestFaq) {
        return {
          scope: 'PUBLIC_CAREERS',
          answer: `**${bestFaq.question}**\n${bestFaq.answer}`,
          links: [{ label: 'Xem tất cả FAQ', href: '/careers#faq' }],
        };
      }
    }

    // 5. Tìm việc theo kỹ năng / vị trí
    const stopWords = new Set(['tim', 'viec', 'phu', 'hop', 'voi', 'ky', 'nang', 'cho', 'toi', 'co', 'vi', 'tri', 'nao', 'dang', 'tuyen', 'khong', 'cua', 'cong', 'ty', 'can', 'lam']);
    const searchTokens = norm.split(/[^a-z0-9+#.]+/).filter((t) => t.length >= 2 && !stopWords.has(t));
    const matchedJobs = searchTokens.length
      ? jobs.filter((job) => {
        const hay = `${job.title} ${job.departmentId?.name || ''} ${(job.requirements?.skills || []).join(' ')} ${job.jobDescription || ''}`
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
        return searchTokens.some((token) => hay.includes(token));
      })
      : jobs;

    if (matchedJobs.length > 0) {
      const top = matchedJobs.slice(0, 5);
      const intro = searchTokens.length
        ? `Tìm thấy **${matchedJobs.length} vị trí đang mở** có liên quan:`
        : `Hiện có **${jobs.length} vị trí đang mở**${locations[0]?.name ? ` (văn phòng: ${locations[0].name})` : ''}:`;
      const list = top.map((job) => {
        const skills = (job.requirements?.skills || []).slice(0, 4).join(', ');
        return `- **${job.title}** (${job.departmentId?.name || 'PeopleInsight AI'})${skills ? ` — Kỹ năng: ${skills}` : ''}`;
      }).join('\n');
      return {
        scope: 'PUBLIC_CAREERS',
        answer: `${intro}\n${list}\n\nBạn có thể mở chi tiết từng vị trí bên dưới để xem yêu cầu đầy đủ và nộp CV.`,
        links: top.map((job) => ({ label: `Chi tiết: ${job.title}`, href: toSlug(job) })),
      };
    }

    return {
      scope: 'PUBLIC_CAREERS',
      answer: jobs.length > 0
        ? `Chưa tìm thấy vị trí khớp trực tiếp với từ khóa của bạn. Hiện hệ thống đang có ${jobs.length} vị trí mở — bạn có thể xem toàn bộ danh sách hoặc dùng bộ lọc trên trang Careers.`
        : 'Hiện tại chưa có vị trí tuyển dụng nào đang mở. Bạn có thể quay lại sau hoặc xem thêm tin tức doanh nghiệp tại Newsroom.',
      links: [
        { label: 'Xem danh sách việc làm', href: '/careers#jobs' },
        { label: 'Đọc Newsroom', href: '/newsroom' },
      ],
    };
  }

  /**
   * Ứng tuyển công khai từ bên ngoài (Không yêu cầu đăng nhập)
   */
  static async applyJobPublic(jobId, candidateData) {
    const rawJob = await JobPosting.findById(jobId, null, { skipTenant: true }).populate('companyId', 'name');
    if (!rawJob) {
      throw new Error('Vị trí tuyển dụng không tồn tại hoặc đã đóng');
    }

    const companyId = rawJob.companyId?._id || rawJob.companyId;

    return tenantStore.run({ companyId }, async () => {
      const job = await JobPosting.findById(jobId).populate('companyId', 'name');

      // Tự động bóc tách nội dung file CV (.pdf, .docx) nếu có tải lên tệp thật
      let parsedCvText = '';
      let uploadedCvUrl = candidateData.cvUrl || '';

      if (candidateData.file) {
        try {
          const buffer = fs.readFileSync(candidateData.file.path);
          const parsed = await CvParserService.parseCvBuffer(buffer, candidateData.file.originalname);
          parsedCvText = parsed.text || '';
          uploadedCvUrl = `/uploads/cvs/${candidateData.file.filename}`;
          if (!candidateData.email && parsed.email) candidateData.email = parsed.email;
          if (!candidateData.phone && parsed.phone) candidateData.phone = parsed.phone;
          console.log(`[CvParserService] Đã trích xuất ${parsedCvText.length} ký tự từ file CV thực tế: ${candidateData.file.originalname}`);
        } catch (fileErr) {
          console.warn('[CvParserService] Không thể phân tích file buffer:', fileErr.message);
        }
      }

      // Hỗ trợ cả fullName/email và candidateName/candidateEmail từ form upload
      const fullName = (candidateData.fullName || candidateData.candidateName || '').trim();
      const email = (candidateData.email || candidateData.candidateEmail || '').trim().toLowerCase();
      const phone = (candidateData.phone || candidateData.candidatePhone || '').trim();
      const finalCvUrl = uploadedCvUrl || candidateData.cvUrl || (candidateData.file ? `/uploads/cvs/${candidateData.file.filename}` : '');

      if (!fullName) {
        throw new Error('Vui lòng nhập Họ và tên ứng viên');
      }
      if (!email) {
        throw new Error('Vui lòng nhập Email liên hệ của ứng viên');
      }
      if (!finalCvUrl) {
        throw new Error('Vui lòng tải CV lên hoặc cung cấp liên kết CV hợp lệ');
      }
      if (!candidateData.file && !/^https:\/\//i.test(finalCvUrl)) {
        const error = new Error('Liên kết CV phải dùng HTTPS'); error.statusCode = 400; throw error;
      }
      const portfolioUrl = String(candidateData.portfolioUrl || '').trim();
      if (portfolioUrl && !/^https:\/\//i.test(portfolioUrl)) {
        const error = new Error('Liên kết portfolio phải dùng HTTPS'); error.statusCode = 400; throw error;
      }
      const portfolioLinks = this.normalizePortfolioLinks(candidateData.portfolioLinks);
      if (job.status !== 'OPEN') {
        const error = new Error('Vị trí tuyển dụng đã đóng'); error.statusCode = 409; throw error;
      }
      if (job.candidates.some((candidate) => candidate.email.toLowerCase() === email)) {
        const error = new Error('Email này đã ứng tuyển vị trí. Hãy mở Candidate Portal để xem hồ sơ hiện có.'); error.statusCode = 409; throw error;
      }

      // Sàng lọc ATS minh bạch: đếm số cụm kỹ năng cấu hình xuất hiện trong hồ sơ hoặc CV ứng viên.
      // Đây chỉ là đối khớp từ khóa, không phải đánh giá năng lực hay quyết định tuyển dụng tự động.
      const requiredSkills = [...new Map((job.requirements?.skills || [])
        .map((skill) => String(skill || '').trim())
        .filter(Boolean)
        .map((skill) => [normalizeMatchText(skill), skill]))
        .values()];
      const submittedSkills = Array.isArray(candidateData.skills)
        ? candidateData.skills.join(' ')
        : String(candidateData.skills || '');
      const experienceText = Array.isArray(candidateData.experience)
        ? candidateData.experience.map((item) => [item?.title, item?.organization, item?.description].filter(Boolean).join(' ')).join(' ')
        : String(candidateData.experience || '');
      const candidateText = normalizeMatchText(`${candidateData.summary || ''} ${experienceText} ${submittedSkills} ${parsedCvText.slice(0, 100_000)}`);

      const matchedSkills = requiredSkills.filter((skill) => includesSkillPhrase(candidateText, skill));
      const missingSkills = requiredSkills.filter((skill) => !includesSkillPhrase(candidateText, skill));
      const skillScore = requiredSkills.length > 0
        ? Math.round((matchedSkills.length / requiredSkills.length) * 100)
        : null;

      const configuredPassingScore = Number(job.requirements?.passingScore);
      const passingScore = Number.isFinite(configuredPassingScore) ? configuredPassingScore : 70;
      const isAccepted = skillScore !== null && skillScore >= passingScore;
      const evaluatedAt = new Date();
      const screeningSummary = skillScore === null
        ? 'Chưa chấm điểm: vị trí chưa cấu hình kỹ năng yêu cầu. HR cần xem xét hồ sơ thủ công.'
        : `So khớp từ khóa: tìm thấy ${matchedSkills.length}/${requiredSkills.length} kỹ năng (${matchedSkills.join(', ') || 'chưa tìm thấy'}), đạt ${skillScore}%. Đây chỉ là đối chiếu cụm từ trong hồ sơ, không xác nhận năng lực hoặc số năm kinh nghiệm.${parsedCvText ? ' Nội dung CV được trích xuất để đối chiếu.' : ''}`;

      const candidate = job.candidates.create({
        fullName,
        email,
        phone,
        cvUrl: finalCvUrl,
        skills: (Array.isArray(candidateData.skills) ? candidateData.skills : String(candidateData.skills || '').split(','))
          .map((skill) => String(skill).trim()).filter(Boolean).slice(0, 40),
        summary: String(candidateData.summary || '').trim().slice(0, 2000),
        portfolioUrl: portfolioUrl.slice(0, 1200),
        portfolioLinks,
        aiScore: skillScore,
        aiSummary: screeningSummary,
        aiScreening: {
          score: skillScore,
          decision: isAccepted ? 'RECOMMENDED' : 'NEEDS_REVIEW',
          matchedSkills,
          missingSkills,
          strengths: matchedSkills.length > 0 ? `Từ khóa có trong hồ sơ: ${matchedSkills.join(', ')}. Cần HR xác minh minh chứng.` : 'Chưa tìm thấy từ khóa kỹ năng yêu cầu trong nội dung được cung cấp.',
          weaknesses: skillScore === null
            ? 'Vị trí chưa cấu hình danh sách kỹ năng để đối chiếu.'
            : missingSkills.length > 0
              ? `Chưa tìm thấy từ khóa: ${missingSkills.join(', ')}. Điều này không đồng nghĩa ứng viên không có các kỹ năng đó.`
              : 'Đã thấy các từ khóa yêu cầu; HR cần đánh giá ngữ cảnh và minh chứng.',
          evaluatedAt,
        },
        status: 'APPLIED',
        appliedAt: evaluatedAt,
        statusHistory: [{ status: 'APPLIED', changedAt: evaluatedAt }],
      });

      // Kiểm tra lại trạng thái tin đang mở và điều kiện chống nộp trùng ngay trong cùng một lệnh ghi.
      const inserted = await JobPosting.updateOne(
        { _id: job._id, companyId, status: 'OPEN', 'candidates.email': mongoose.trusted({ $ne: email }) },
        { $push: { candidates: candidate.toObject() }, $inc: { __v: 1 } },
        { runValidators: true },
      );
      if (!inserted.matchedCount) {
        const stillOpen = await JobPosting.exists({ _id: job._id, companyId, status: 'OPEN' });
        const error = new Error(stillOpen
          ? 'Email này đã ứng tuyển vị trí. Hãy mở Candidate Portal để xem hồ sơ hiện có.'
          : 'Vị trí tuyển dụng đã đóng');
        error.statusCode = 409;
        throw error;
      }

      return {
        success: true,
        candidateId: candidate._id,
        fullName: candidate.fullName,
        aiScore: skillScore,
        decision: candidate.aiScreening.decision,
        status: candidate.status,
        cvUrl: candidate.cvUrl,
      };
    });
  }


  /**
   * Lấy danh sách tin tuyển dụng nội bộ của công ty (CEO & HR Manager)
   */
  static async getJobPostings(filter = {}) {
    const tenant = tenantStore.getStore();
    const query = tenant?.companyId
      ? { ...filter, companyId: tenant.companyId }
      : filter;
    return JobPosting.find(query)
      .select('-candidates.cvDrafts -candidates.portalAccessTokenHash -candidates.portalAccessTokenExpiresAt')
      .populate('departmentId', 'name code')
      .sort({ createdAt: -1 });
  }

  static async getInterviewSuggestions(jobId, excludeCandidateId = '') {
    const job = await JobPosting.findById(jobId).select('_id').lean();
    if (!job) {
      const error = new Error('Tin tuyển dụng không tồn tại'); error.statusCode = 404; throw error;
    }

    const jobsWithInterviews = await JobPosting.find({ 'candidates.status': 'INTERVIEW' })
      .select('candidates._id candidates.status candidates.interviewDetails.interviewDate candidates.interviewDetails.interviewTime')
      .lean();
    const interviews = [];
    for (const posting of jobsWithInterviews) {
      for (const candidate of posting.candidates || []) {
        if (candidate.status !== 'INTERVIEW' || String(candidate._id) === String(excludeCandidateId)) continue;
        const details = candidate.interviewDetails || {};
        interviews.push({ date: details.interviewDate, time: details.interviewTime });
      }
    }

    return {
      timezone: 'Asia/Ho_Chi_Minh',
      durationMinutes: 60,
      source: 'SAVED_INTERNAL_INTERVIEWS',
      suggestions: suggestInterviewSlots({ interviews }),
    };
  }

  static async requestCandidatePortalAccess(email, challenge = null) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail || normalizedEmail.length > 254) return;
    const company = await Company.findOne().select('name').lean();
    if (!company) return;

    return tenantStore.run({ companyId: company._id }, async () => {
      const escapedEmail = normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const job = await JobPosting.findOne({ 'candidates.email': new RegExp('^' + escapedEmail + '$', 'i') }).sort({ createdAt: -1, _id: -1 });
      if (!job) return;
      const candidate = job.candidates.find((item) => item.email.toLowerCase() === normalizedEmail);
      if (!candidate) return;

      const token = `${job._id}.${candidate._id}.${randomBytes(32).toString('base64url')}`;
      const code = challenge ? String(randomInt(1000000)).padStart(6, '0') : null;
      const hash = code ? otpDigest(normalizedEmail, challenge, code) : hashPortalToken(token);
      const expires = new Date(Date.now() + (code ? 5 : 15) * 60000);
      const filter = { _id: job._id, 'candidates._id': candidate._id };
      const result = await JobPosting.updateOne(filter, { $set: {
        'candidates.$.portalAccessTokenHash': hash,
        'candidates.$.portalAccessTokenExpiresAt': expires,
      } });
      if (!result.matchedCount) return;
      const portalUrl = config.clientUrl.replace(/\/$/, '') + '/candidate-portal#token=' + encodeURIComponent(token);
      let sent = false;
      try {
        const delivery = await EmailService.sendCandidatePortalAccessEmail({
          candidateEmail: candidate.email, candidateName: candidate.fullName,
          companyName: company.name, ...(code ? { code } : { portalUrl }),
        });
        sent = delivery.sentRealEmail;
      } catch { /* Keep the public response identical for all addresses. */ }
      if (!sent) {
        await JobPosting.updateOne({ _id: job._id, candidates: mongoose.trusted({ $elemMatch: {
          _id: candidate._id, portalAccessTokenHash: hash,
        } }) }, { $set: { 'candidates.$.portalAccessTokenHash': '', 'candidates.$.portalAccessTokenExpiresAt': null } });
      }
    });
  }

  static async consumePortalAccess(companyId, filter, hash) {
    return tenantStore.run({ companyId }, async () => {
      const match = { portalAccessTokenHash: hash, portalAccessTokenExpiresAt: { $gt: new Date() } };
      if (filter.candidateId) match._id = filter.candidateId;
      const job = await JobPosting.findOneAndUpdate({
        ...(filter.jobId ? { _id: filter.jobId } : {}), candidates: mongoose.trusted({ $elemMatch: match }),
      }, { $set: { 'candidates.$.portalAccessTokenHash': '', 'candidates.$.portalAccessTokenExpiresAt': null } },
      { new: false }).select('candidates').lean();
      const candidate = job?.candidates.find(row => row.portalAccessTokenHash === hash);
      if (!candidate || (filter.email && candidate.email.toLowerCase() !== filter.email)) return null;
      return { sessionToken: jwt.sign({
        tokenType: 'candidate_portal', candidateId: String(candidate._id),
        companyId: String(companyId), email: candidate.email.toLowerCase(),
      }, config.jwt.accessSecret, { expiresIn: '2h' }) };
    });
  }

  static async consumeCandidateOtp({email, challenge, code}) {
    const company = await Company.findOne().select('_id').lean();
    if (!company) return null;
    const normalized = email.trim().toLowerCase();
    return this.consumePortalAccess(company._id, {email: normalized}, otpDigest(normalized, challenge, code));
  }

  static async consumeCandidatePortalToken(token) {
    if (typeof token !== 'string' || token.length > 512) return null;
    const parts = token.split('.');
    if (parts.length !== 3 || !/^[a-f\d]{24}$/i.test(parts[0]) || !/^[a-f\d]{24}$/i.test(parts[1]) || parts[2].length < 32) return null;
    const [jobId, candidateId] = parts;
    const rawJob = await JobPosting.findById(jobId, null, { skipTenant: true }).select('companyId').lean();
    if (!rawJob?.companyId) return null;

    return this.consumePortalAccess(rawJob.companyId, { jobId, candidateId }, hashPortalToken(token));
  }

  static async getCandidatePortalApplications(candidateContext) {
    const jobs = await JobPosting.find({ 'candidates.email': candidateContext.email })
      .select('title status candidates')
      .sort({ updatedAt: -1 })
      .lean();
    return jobs.flatMap((job) => (job.candidates || [])
      .filter((candidate) => candidate.email.toLowerCase() === candidateContext.email)
      .map((candidate) => safeCandidate(candidate, job)));
  }

  static async portalDrafts(context, jobId, candidateId, operation, value) {
    const valid = id => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id);
    if (!valid(jobId) || !valid(candidateId) || (operation === 'DELETE' && !valid(value)) ||
        (operation === 'POST' && (typeof value !== 'string' || !value.trim() || value.length > 3000))) {
      throw Object.assign(new Error('Bản nháp không hợp lệ'), { statusCode: 400 });
    }
    const filter = { _id: jobId, candidates: mongoose.trusted({ $elemMatch: { _id: candidateId, email: context.email } }) };
    let query;
    if (operation === 'POST') {
      query = JobPosting.findOneAndUpdate(filter, { $push: {
        'candidates.$.cvDrafts': { $each: [{ intro: value.trim(), savedAt: new Date() }], $slice: -10 },
      } }, { new: true, runValidators: true });
    } else if (operation === 'DELETE') {
      query = JobPosting.findOneAndUpdate(filter, { $pull: { 'candidates.$.cvDrafts': { _id: value } } }, { new: true });
    } else query = JobPosting.findOne(filter);
    const job = await query.select('candidates._id candidates.cvDrafts').lean();
    const row = job?.candidates.find(c => String(c._id) === candidateId);
    if (!row) throw Object.assign(new Error('Không tìm thấy hồ sơ'), { statusCode: 404 });
    return row.cvDrafts || [];
  }

  static async portalDecision(context, jobId, candidateId, decision) {
    if (!['ACCEPT','DECLINE','DELETE_REQUEST'].includes(decision) ||
        ![jobId,candidateId].every(id => /^[a-f0-9]{24}$/i.test(id))) {
      throw Object.assign(new Error('Yêu cầu không hợp lệ'), { statusCode: 400 });
    }
    const deletion = decision === 'DELETE_REQUEST';
    const filter = deletion ? { deletionRequestedAt: null } : { status: 'OFFER', offerReply: null };
    const change = deletion ? { 'candidates.$.deletionRequestedAt': new Date() } : { 'candidates.$.offerReply': decision };
    const updated = await JobPosting.findOneAndUpdate(
      { _id: jobId, candidates: mongoose.trusted({ $elemMatch: { _id: candidateId, email: context.email, ...filter } }) },
      { $set: change }, { new: true, runValidators: true });
    if (!updated) throw Object.assign(new Error('Hồ sơ đã thay đổi. Hãy tải lại trang.'), { statusCode: 409 });
    await AuditLog.create({ companyId: context.companyId, userId: null,
      action: AUDIT_ACTIONS.CANDIDATE_PORTAL_PROFILE_UPDATE, details: { jobId, candidateId, decision } });
    await notifyInterviewResponse({ companyId: context.companyId, jobId, candidateId, status: decision })
      .catch(() => console.warn('Candidate decision notification unavailable'));
    return safeCandidate(updated.candidates.id(candidateId), updated);
  }

  static async updateCandidatePortalProfile(candidateContext, jobId, candidateId, payload, requestMeta = {}) {
    const job = await JobPosting.findOne({ _id: jobId, 'candidates._id': candidateId });
    const candidate = job?.candidates.id(candidateId);
    if (!candidate || candidate.email.toLowerCase() !== candidateContext.email) {
      const error = new Error('Không tìm thấy hồ sơ ứng tuyển'); error.statusCode = 404; throw error;
    }
    if (payload.fullName !== undefined) candidate.fullName = payload.fullName;
    if (payload.phone !== undefined) candidate.phone = payload.phone;
    if (payload.summary !== undefined) candidate.summary = payload.summary;
    if (payload.skills !== undefined) candidate.skills = payload.skills;
    if (payload.portfolioUrl !== undefined) candidate.portfolioUrl = payload.portfolioUrl;
    if (payload.portfolioLinks !== undefined) candidate.portfolioLinks = this.normalizePortfolioLinks(payload.portfolioLinks);
    if (payload.experience !== undefined) candidate.experience = payload.experience;
    if (payload.projects !== undefined) candidate.projects = payload.projects;
    await job.save();
    await AuditLog.create({
      companyId: candidateContext.companyId, userId: null, action: AUDIT_ACTIONS.CANDIDATE_PORTAL_PROFILE_UPDATE,
      ipAddress: requestMeta.ipAddress || null, userAgent: requestMeta.userAgent || null,
      details: { jobId: String(job._id), candidateId: String(candidate._id), updatedFields: Object.keys(payload) },
    });
    return safeCandidate(candidate, job);
  }

  static async respondToCandidateInterview(candidateContext, jobId, candidateId, payload, requestMeta = {}) {
    const job = await JobPosting.findOne({ _id: jobId, 'candidates._id': candidateId });
    const candidate = job?.candidates.id(candidateId);
    if (!candidate || candidate.email.toLowerCase() !== candidateContext.email) {
      const error = new Error('Không tìm thấy hồ sơ ứng tuyển'); error.statusCode = 404; throw error;
    }
    if (candidate.status !== 'INTERVIEW' || !candidate.interviewDetails?.interviewDate) {
      const error = new Error('Hồ sơ chưa có lịch phỏng vấn để phản hồi'); error.statusCode = 409; throw error;
    }
    const candidateResponse = {
      status: payload.response === 'ACCEPTED' ? 'ACCEPTED' : 'RESCHEDULE_REQUESTED',
      respondedAt: new Date(),
      message: payload.message || '',
    };
    // Client cũ có thể không gửi scheduledAt; vẫn bảo vệ chống ghi đè nếu lịch đã thay đổi sau lần đọc.
    const expected = payload.scheduledAt === undefined
      ? candidate.interviewDetails.scheduledAt ?? null
      : payload.scheduledAt;
    const updated = await JobPosting.findOneAndUpdate({
      _id: jobId, companyId: candidateContext.companyId,
      candidates: mongoose.trusted({ $elemMatch: {
        _id: candidateId, email: candidate.email, status: 'INTERVIEW',
        'interviewDetails.scheduledAt': expected,
      } }),
    }, { $set: { 'candidates.$.candidateResponse': candidateResponse } }, { new: true, runValidators: true });
    if (!updated) {
      const error = new Error('Lịch phỏng vấn đã thay đổi. Hãy xem lại lịch mới trước khi phản hồi.');
      error.statusCode = 409;
      throw error;
    }
    await AuditLog.create({
      companyId: candidateContext.companyId, userId: null, action: AUDIT_ACTIONS.CANDIDATE_INTERVIEW_RESPONSE,
      ipAddress: requestMeta.ipAddress || null, userAgent: requestMeta.userAgent || null,
      details: { jobId: String(job._id), candidateId: String(candidate._id), response: candidateResponse.status },
    });
    if (candidate.candidateResponse?.status !== candidateResponse.status ||
        candidate.candidateResponse?.message !== candidateResponse.message) {
      await notifyInterviewResponse({
        companyId: candidateContext.companyId, jobId, candidateId, status: candidateResponse.status,
      }).catch(() => console.warn('Đã lưu phản hồi phỏng vấn nhưng chưa gửi được thông báo nội bộ.'));
    }
    return safeCandidate(updated.candidates.id(candidateId), updated);
  }

  static async getCandidateCvHighlights(jobId, candidateId) {
    const resource = await this.getCandidateCvResource(jobId, candidateId);
    if (resource.externalUrl) return { source: 'external', excerpts: [] };
    const file = await fs.promises.readFile(resource.filePath);
    const parsed = await CvParserService.parseCvBuffer(file, resource.filename, { suppressErrors: true, strict: true });
    const text = String(parsed.text || '').slice(0, 100000);
    const lines = text.split(/\n|(?<=[.!?])\s+/u).map(line => line.trim());
    const relevant = /dự án|kinh nghiệm|phụ trách|xây dựng|thiết kế|triển khai|phát triển|tối ưu|quản lý|hợp tác|phân tích|project|developed|built|designed|implemented|managed|delivered|experience|engineer/iu;
    const excerpts = [...new Set(lines.filter(line => line.length >= 20 && relevant.test(line) &&
      !/[@\u0000-\u001f\ufffd]|https?:\/\/|(?:\d[ .-]?){9}/i.test(line)))].slice(0, 3)
      .map(line => line.length > 300 ? line.slice(0, 299) + '…' : line);
    return { source: 'upload', excerpts };
  }

  static async getCandidateCvResource(jobId, candidateId, expectedEmail) {
    const job = await JobPosting.findOne({ _id: jobId, 'candidates._id': candidateId });
    const candidate = job?.candidates.id(candidateId);
    if (!candidate || (expectedEmail && candidate.email.toLowerCase() !== expectedEmail.toLowerCase())) {
      const error = new Error('Không tìm thấy tệp CV'); error.statusCode = 404; throw error;
    }
    const cvUrl = candidate.cvUrl || '';
    if (/^https:\/\//i.test(cvUrl)) return { externalUrl: cvUrl };

    const prefix = '/uploads/cvs/';
    if (!cvUrl.startsWith(prefix)) {
      const error = new Error('Đường dẫn CV không hợp lệ'); error.statusCode = 404; throw error;
    }
    const filename = path.basename(cvUrl.slice(prefix.length));
    if (!/^[a-zA-Z0-9_-]+\.(pdf|docx?|txt)$/i.test(filename)) {
      const error = new Error('Tệp CV không hợp lệ'); error.statusCode = 404; throw error;
    }
    const directory = path.resolve(process.cwd(), 'uploads', 'cvs');
    const filePath = path.resolve(directory, filename);
    if (!filePath.startsWith(`${directory}${path.sep}`)) {
      const error = new Error('Tệp CV không hợp lệ'); error.statusCode = 404; throw error;
    }
    try { await fs.promises.access(filePath, fs.constants.R_OK); }
    catch { const error = new Error('Không tìm thấy tệp CV'); error.statusCode = 404; throw error; }
    return { filePath, filename };
  }

  /**
   * Tạo tin tuyển dụng mới
   */
  static async createJobPosting(data) {
    const tenant = tenantStore.getStore();
    const department = await Department.findOne({
      companyId: tenant?.companyId,
      ...(data.departmentId ? { _id: data.departmentId } : {}),
    }).select('_id').lean();
    if (!department) {
      throw Object.assign(new Error('Phòng ban không tồn tại. Hãy tải lại danh sách phòng ban.'), { status: 400 });
    }
    const deptId = department._id;
    const job = new JobPosting({
      ...data,
      departmentId: deptId,
      companyId: tenant?.companyId,
    });
    await job.save();
    if (job.status === 'OPEN') void notifyOpening(job).catch(() => console.warn('Job alert dispatch failed', job._id));
    return job;
  }

  static async updateWorkDetails(jobId, details) {
    const companyId = tenantStore.getStore()?.companyId;
    if (!companyId) throw new Error('Thiếu ngữ cảnh doanh nghiệp');
    const updates = {};
    for (const field of ['mode', 'location', 'growth']) {
      if (details[field] !== undefined) updates['workDetails.' + field] = details[field];
    }
    return JobPosting.findOneAndUpdate({ _id: jobId, companyId }, { $set: updates }, {
      new: true, runValidators: true,
    }).select('_id workDetails').lean();
  }

  /**
   * Đổi trạng thái tin tuyển dụng (Đóng tuyển khi đủ người / Mở lại tuyển dụng)
   */
  static async toggleJobStatus(jobId, status) {
    const tenant = tenantStore.getStore();
    const filter = tenant?.companyId ? { _id: jobId, companyId: tenant.companyId } : { _id: jobId };
    const job = await JobPosting.findOne(filter);
    if (!job) throw new Error('Tin tuyển dụng không tồn tại');
    const wasClosed = job.status === 'CLOSED';
    job.status = status || (job.status === 'OPEN' ? 'CLOSED' : 'OPEN');
    await job.save();
    if (wasClosed && job.status === 'OPEN') void notifyOpening(job).catch(() => console.warn('Job alert dispatch failed', job._id));
    return job;
  }

  /**
   * Gỡ bỏ / Xóa tin tuyển dụng hoàn toàn (CEO & HR Manager)
   */
  static async deleteJobPosting(jobId) {
    const tenant = tenantStore.getStore();
    const filter = tenant?.companyId ? { _id: jobId, companyId: tenant.companyId } : { _id: jobId };
    const job = await JobPosting.findOneAndDelete(filter);
    if (!job) throw new Error('Tin tuyển dụng không tồn tại');
    return { success: true, message: 'Đã gỡ tin tuyển dụng thành công' };
  }

  /**
   * Ứng tuyển vào tin tuyển dụng (Nội bộ)
   */
  static async applyJob(jobId, candidateData) {
    return this.applyJobPublic(jobId, candidateData);
  }

  static normalizePortfolioLinks(value) {
    if (value === undefined || value === null || value === '') return [];
    let links = value;
    if (typeof links === 'string') {
      try { links = JSON.parse(links); } catch { const error = new Error('Danh sách portfolio không hợp lệ'); error.statusCode = 400; throw error; }
    }
    if (!Array.isArray(links) || links.length > 10) {
      const error = new Error('Portfolio tối đa 10 liên kết'); error.statusCode = 400; throw error;
    }
    const allowedTypes = new Set(['WEBSITE', 'GITHUB', 'VIDEO', 'PRODUCT', 'OTHER']);
    return links.map((entry) => {
      const label = String(entry?.label || '').trim();
      const url = String(entry?.url || '').trim();
      const type = allowedTypes.has(entry?.type) ? entry.type : 'OTHER';
      let parsed;
      try { parsed = new URL(url); } catch { parsed = null; }
      if (!label || label.length > 120 || !url || url.length > 1200 || parsed?.protocol !== 'https:' || parsed.username || parsed.password) {
        const error = new Error('Mỗi liên kết portfolio cần tên và URL HTTPS hợp lệ'); error.statusCode = 400; throw error;
      }
      return { label, type, url };
    });
  }

  /**
   * Cập nhật trạng thái ứng viên & Tự động gửi Email mời phỏng vấn nếu duyệt
   */
  static async updateCandidateStatus(jobId, candidateId, status, interviewDetails = null, currentUser = null) {
    const tenant = tenantStore.getStore();
    const filter = tenant?.companyId ? { _id: jobId, companyId: tenant.companyId } : { _id: jobId };
    const job = await JobPosting.findOne(filter).populate('companyId', 'name');
    if (!job) throw new Error('Tin tuyển dụng không tồn tại');

    const candidate = job.candidates.id(candidateId);
    if (!candidate) throw new Error('Ứng viên không tồn tại trong danh sách');

    const previousStatus = candidate.status;
    if (!candidate.statusHistory?.length) {
      const appliedAt = candidate.appliedAt || job.createdAt || new Date();
      candidate.statusHistory = [{ status: 'APPLIED', changedAt: appliedAt }];
      if (candidate.aiScreening?.decision === 'ACCEPTED' && candidate.aiScreening?.evaluatedAt) {
        candidate.statusHistory.push({ status: 'SCREENED', changedAt: candidate.aiScreening.evaluatedAt });
      }
    }
    if (previousStatus !== status) candidate.offerReply = undefined;
    candidate.status = status;
    if (status !== previousStatus) candidate.statusHistory.push({ status, changedAt: new Date() });

    let invitationSent;
    if (status === 'INTERVIEW' && interviewDetails) {
      const publicInterviewer = interviewDetails.publicInterviewer ?? '';
      if (typeof publicInterviewer !== 'string' || publicInterviewer.trim().length > 120 || /[\r\n]/.test(publicInterviewer)) {
        const error = new Error('Tên người phỏng vấn cần nằm trên một dòng và tối đa 120 ký tự.');
        error.statusCode = 400;
        throw error;
      }
      candidate.candidateResponse = { status: 'PENDING', respondedAt: null, message: '' };
      candidate.markModified('candidateResponse');
      candidate.interviewDetails = {
        interviewDate: interviewDetails.interviewDate || '',
        interviewTime: interviewDetails.interviewTime || '09:00 AM',
        interviewLocation: interviewDetails.interviewLocation || 'Văn phòng Công ty',
        interviewType: interviewDetails.interviewType || 'Trực tiếp tại văn phòng',
        notes: interviewDetails.notes || '',
        scheduledAt: new Date(),
        scheduledBy: currentUser?.fullName || 'Hội đồng Tuyển dụng',
        publicInterviewer: publicInterviewer.trim(),
      };

    }
    const companyName = job.companyId?.name;
    job.depopulate('companyId');
    await job.save();
    if (status === 'INTERVIEW' && interviewDetails) {
      invitationSent = false;
      try {
        const delivery = await EmailService.sendInterviewInvitationEmail({
          candidateEmail: candidate.email,
          candidateName: candidate.fullName,
          jobTitle: job.title,
          interviewDate: candidate.interviewDetails.interviewDate,
          interviewTime: candidate.interviewDetails.interviewTime,
          interviewLocation: candidate.interviewDetails.interviewLocation,
          interviewType: interviewDetails.interviewType || 'Trực tiếp tại văn phòng',
          interviewerName: candidate.interviewDetails.publicInterviewer,
          notes: interviewDetails.notes,
          candidatePortalUrl: `${config.clientUrl.replace(/\/$/, '')}/candidate-portal`,
          companyName: companyName || 'PeopleInsight AI Corporation',
        });
        invitationSent = delivery?.sentRealEmail === true;
      } catch (emailErr) {
        console.warn('[Email Warning] Không thể gửi email thực tế:', emailErr.message);
      }
    }

    const safe = candidate.toObject();
    if (invitationSent !== undefined) safe.invitationSent = invitationSent;
    delete safe.cvDrafts;
    delete safe.portalAccessTokenHash;
    delete safe.portalAccessTokenExpiresAt;
    return safe;
  }

  /**
   * Xóa hồ sơ ứng viên (CEO & HR Manager)
   */
  static async deleteCandidate(jobId, candidateId) {
    const tenant = tenantStore.getStore();
    const filter = tenant?.companyId ? { _id: jobId, companyId: tenant.companyId } : { _id: jobId };
    const job = await JobPosting.findOne(filter);
    if (!job) throw new Error('Tin tuyển dụng không tồn tại');

    job.candidates.pull({ _id: candidateId });
    await job.save();
    return { success: true, message: 'Đã xóa ứng viên thành công' };
  }
}

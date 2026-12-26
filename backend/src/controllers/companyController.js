/**
 * [Quản trị Doanh nghiệp] Xử lý API cấu hình thuế/bảo hiểm 2026, quản trị địa điểm GPS, Employee Hub CMS, Góc học tập và khảo sát nội bộ.
 * @author nat
 */
import { z } from 'zod';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import * as companyService from '../services/companyService.js';
import { locationSchema, updateLocationSchema } from '../validations/companyValidation.js';
import { config } from '../config/env.js';
import { isBundledConceptAsset } from '../validations/assetSources.js';

const createKioskSchema = z.object({ description: z.string().trim().min(1).max(100) }).strict();
const changeKioskSchema = z.object({ operation: z.enum(['ROTATE', 'LOCK', 'UNLOCK']) }).strict();

export const manageKioskDevice = async (req, res) => {
  const creating = req.method === 'POST';
  const parsed = (creating ? createKioskSchema : changeKioskSchema).safeParse(req.body);
  if (!parsed.success || (!creating && !/^[a-zA-Z0-9_-]{1,128}$/.test(req.params.deviceId))) {
    return res.status(400).json({ success: false, message: 'Thông tin thiết bị Kiosk không hợp lệ.' });
  }
  const data = await companyService.manageKioskDevice(req.user, req.params.deviceId, parsed.data);
  res.set('Cache-Control', 'no-store').status(creating ? 201 : 200).json({ success: true, data });
};

const SURVEY_VOTER_COOKIE = 'employeeHubSurveyVoter';
const getSurveyVoterNonce = (req, res) => {
  const token = req.cookies?.[SURVEY_VOTER_COOKIE];
  if (token) {
    try {
      const decoded = jwt.verify(token, config.jwt.accessSecret);
      if (decoded?.tokenType === 'employee_hub_survey' && typeof decoded.nonce === 'string') return decoded.nonce;
    } catch { /* Issue a fresh anonymous browser token below. */ }
  }
  const nonce = crypto.randomBytes(32).toString('hex');
  const signed = jwt.sign({ tokenType: 'employee_hub_survey', nonce }, config.jwt.accessSecret, { expiresIn: '365d' });
  res.cookie(SURVEY_VOTER_COOKIE, signed, {
    httpOnly: true, secure: config.env === 'production', sameSite: 'strict',
    maxAge: 365 * 24 * 60 * 60 * 1000, path: '/api/companies/employee-hub',
  });
  return nonce;
};

// Schema Zod kiểm tra dữ liệu cập nhật tham số hệ thống (chặt chẽ .strict())
const updateSettingsSchema = z.object({
  region: z.enum(['I', 'II', 'III', 'IV']).optional(),
  nightShiftRate: z.number().min(0).max(2).optional(),
  otNightAdditionalRate: z.number().min(0).max(2).optional(),
  otMaxHoursPerYear: z.number().min(0).max(500).optional(),
  otDailyMaxHours: z.number().min(1).max(12).optional(),
  otRates: z.object({
    weekday: z.number().min(1).max(5).optional(),
    weekend: z.number().min(1).max(5).optional(),
    holiday: z.number().min(1).max(5).optional(),
  }).strict().optional(),
  activeTaxPolicy: z.object({
    personalDeduction: z.number().min(0).optional(),
    dependentDeduction: z.number().min(0).optional(),
    mealAllowanceExemptCap: z.number().min(0).optional(),
    otExemption: z.boolean().optional(),
  }).strict().optional(),
  activeInsuranceRate: z.object({
    employeeRate: z.number().min(0).max(1).optional(),
    employerRate: z.number().min(0).max(1).optional(),
    capBhxhBhyt: z.number().min(0).optional(),
  }).strict().optional(),
  primaryShift: z.object({
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    gracePeriodMinutes: z.number().min(0).max(120).optional(),
  }).strict().optional(),
}).strict();

const assetUrlSchema = z.string().max(1200).refine(
  (value) => value === '' || value.startsWith('/images/') || value.startsWith('/uploads/') || /^https:\/\//i.test(value),
  'Tài nguyên phải dùng đường dẫn nội bộ hoặc HTTPS',
);
const hasAccessibleWhiteTextContrast = (hexColor) => {
  const channels = hexColor.slice(1).match(/.{2}/g)?.map((channel) => parseInt(channel, 16) / 255);
  if (!channels || channels.length !== 3) return false;
  const luminance = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
  return 1.05 / (luminance + 0.05) >= 4.5;
};
const careerCampaignBannerSchema = z.object({
  id: z.string().trim().min(1).max(60).regex(/^[a-zA-Z0-9_-]+$/),
  templateId: z.enum(['hiring', 'culture', 'learning-week', 'townhall', 'wellbeing', 'inclusion', 'product-update', 'recognition', 'community', 'year-end']),
  campaignName: z.string().trim().max(32).default(''),
  headline: z.string().trim().min(4).max(40),
  description: z.string().trim().min(10).max(84),
  dateLabel: z.string().trim().max(60).default(''),
  actionLabel: z.string().trim().min(2).max(32),
  createdAt: z.coerce.date().optional(),
  updatedAt: z.coerce.date().optional(),
}).strict();
const careerContentSchema = z.object({
  brandLogoUrl: assetUrlSchema.default(''),
  brandAccentColor: z.string().regex(/^#[a-f\d]{6}$/i).refine(hasAccessibleWhiteTextContrast, 'Màu nhấn cần đạt tương phản tối thiểu 4.5:1 với chữ trắng trên nền Careers').default('#635BFF'),
  heroKicker: z.string().trim().max(100).default(''),
  heroTitle: z.string().trim().max(180).default(''),
  heroDescription: z.string().trim().max(500).default(''),
  heroImageUrl: assetUrlSchema.default(''),
  heroImageApprovedForPublic: z.boolean().default(false),
  departmentHighlights: z.array(z.object({
    productsSummary: z.string().trim().max(800).optional(),
    workEnvironment: z.string().trim().max(800).optional(),
    memberStory: z.string().trim().max(800).optional(),
    storyConsent: z.boolean().optional(),
    departmentId: z.string().regex(/^[a-f\d]{24}$/i),
    introduction: z.string().max(800).default(''),
    accent: z.string().regex(/^$|^#[a-f\d]{6}$/i).default(''),
    artworkUrl: assetUrlSchema.default(''),
  }).strict()).max(40).optional(),
  officeTour: z.array(z.object({
    id: z.string().trim().min(1).max(60),
    title: z.string().trim().min(1).max(100),
    description: z.string().trim().min(1).max(500),
    imageUrl: assetUrlSchema.default(''),
    approvedForPublic: z.boolean().default(false),
  }).strict()).max(20).default([]),
  mediaGallery: z.array(z.object({
    id: z.string().trim().min(1).max(60).regex(/^[a-zA-Z0-9_-]+$/),
    category: z.enum(['TEAM', 'OFFICE', 'CULTURE']),
    source: z.enum(['COMPANY', 'CONCEPT']).default('CONCEPT'),
    title: z.string().trim().min(1).max(100),
    altText: z.string().trim().min(5).max(180),
    imageUrl: assetUrlSchema.refine((value) => value.length > 0, 'Ảnh không được để trống'),
    approvedForPublic: z.boolean().default(false),
    order: z.number().int().min(0).max(100).default(0),
  }).strict()).max(40).default([]),
  products: z.array(z.object({
    teamName: z.string().trim().max(120).optional(),
    technologies: z.array(z.string().trim().min(1).max(50)).max(16).optional(),
    videoUrl: z.string().trim().max(1200).refine(value => {
      if (!value) return true;
      try {
        const url = new URL(value);
        return url.protocol === 'https:' && !url.username && !url.password;
      } catch { return false; }
    }, 'Video phải dùng liên kết HTTPS hợp lệ').optional(),
    videoApproved: z.boolean().optional(),
    id: z.string().trim().min(1).max(60).regex(/^[a-zA-Z0-9_-]+$/),
    title: z.string().trim().min(2).max(120),
    category: z.string().trim().min(2).max(60),
    description: z.string().trim().min(10).max(600),
    imageUrl: assetUrlSchema.default(''),
    source: z.enum(['COMPANY', 'CONCEPT']).default('CONCEPT'),
    externalUrl: z.string().max(1200).refine((value) => value === '' || /^https:\/\//i.test(value), 'Liên kết sản phẩm phải dùng HTTPS').default(''),
    status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
    order: z.number().int().min(0).max(100).default(0),
  }).strict()).max(12).optional(),
  benefits: z.array(z.object({
    id: z.string().trim().min(1).max(60).regex(/^[a-zA-Z0-9_-]+$/),
    title: z.string().trim().min(2).max(100),
    description: z.string().trim().min(5).max(400),
    icon: z.enum(['wellbeing', 'flexible-work', 'learning', 'family-support', 'time-off', 'financial-wellness', 'career-growth', 'equipment', 'community', 'recognition', 'mental-health', 'workplace-comfort']).default('wellbeing'),
    published: z.boolean().default(false),
    order: z.number().int().min(0).max(100).default(0),
  }).strict()).max(12).optional(),
  faqs: z.array(z.object({
    id: z.string().trim().min(1).max(60).regex(/^[a-zA-Z0-9_-]+$/),
    question: z.string().trim().min(5).max(200),
    answer: z.string().trim().min(5).max(1000),
    published: z.boolean().default(false),
    order: z.number().int().min(0).max(100).default(0),
  }).strict()).max(15).optional(),
  campaignBanners: z.array(careerCampaignBannerSchema).max(30).optional(),
  newsArticles: z.array(z.object({
    _id: z.string().regex(/^[a-f\d]{24}$/i).optional(),
    title: z.string().trim().min(3).max(160),
    slug: z.string().trim().toLowerCase().min(3).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    category: z.string().trim().min(2).max(60),
    excerpt: z.string().trim().min(10).max(360),
    body: z.string().trim().min(20).max(12000),
    coverImageUrl: assetUrlSchema.default(''),
    authorName: z.string().trim().max(100).default(''),
    status: z.enum(['DRAFT', 'PUBLISHED']),
    publishedAt: z.coerce.date().nullable().optional(),
  }).strict()).max(50).default([]),
}).strict().superRefine((content, context) => {
  if (content.brandLogoUrl && isBundledConceptAsset(content.brandLogoUrl)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['brandLogoUrl'], message: 'Logo thương hiệu phải là tài sản doanh nghiệp, không dùng ảnh concept' });
  }
  const slugs = new Set();
  content.newsArticles.forEach((article, index) => {
    if (slugs.has(article.slug)) context.addIssue({ code: z.ZodIssueCode.custom, path: ['newsArticles', index, 'slug'], message: 'Slug bài viết phải là duy nhất' });
    slugs.add(article.slug);
  });
  const mediaIds = new Set();
  content.mediaGallery.forEach((item, index) => {
    if (mediaIds.has(item.id)) context.addIssue({ code: z.ZodIssueCode.custom, path: ['mediaGallery', index, 'id'], message: 'Mã ảnh Careers phải là duy nhất' });
    mediaIds.add(item.id);
    if (item.source === 'COMPANY' && isBundledConceptAsset(item.imageUrl)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['mediaGallery', index, 'source'], message: 'Ảnh trong thư viện thiết kế phải giữ nhãn concept, không thể công khai như ảnh doanh nghiệp thật' });
    }
  });
  const productIds = new Set();
  content.products?.forEach((product, index) => {
    if (productIds.has(product.id)) context.addIssue({ code: z.ZodIssueCode.custom, path: ['products', index, 'id'], message: 'Mã sản phẩm Careers phải là duy nhất' });
    productIds.add(product.id);
    if (product.source === 'COMPANY' && isBundledConceptAsset(product.imageUrl)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['products', index, 'source'], message: 'Ảnh concept không thể được công bố như ảnh sản phẩm doanh nghiệp thật' });
    }
  });
  if (content.heroImageApprovedForPublic && isBundledConceptAsset(content.heroImageUrl)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['heroImageApprovedForPublic'], message: 'Ảnh concept trong thư viện không thể được duyệt như ảnh doanh nghiệp thật' });
  }
  content.officeTour.forEach((stop, index) => {
    if (stop.approvedForPublic && isBundledConceptAsset(stop.imageUrl)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['officeTour', index, 'approvedForPublic'], message: 'Ảnh concept không thể được duyệt như hình ảnh địa điểm doanh nghiệp thật' });
    }
  });
  const departments = new Set();
  content.departmentHighlights?.forEach((highlight, index) => {
    if (departments.has(highlight.departmentId)) context.addIssue({ code: z.ZodIssueCode.custom, path: ['departmentHighlights', index, 'departmentId'], message: 'Mỗi phòng ban chỉ có một điểm nhấn' });
    departments.add(highlight.departmentId);
  });
  const campaignIds = new Set();
  (content.campaignBanners || []).forEach((campaign, index) => {
    if (campaignIds.has(campaign.id)) context.addIssue({ code: z.ZodIssueCode.custom, path: ['campaignBanners', index, 'id'], message: 'Mã chiến dịch phải là duy nhất' });
    campaignIds.add(campaign.id);
  });
});

const employeeHubContentSchema = z.object({
  events: z.array(z.object({
    id: z.string().trim().min(1).max(60), title: z.string().trim().min(2).max(140),
    description: z.string().trim().max(800).default(''), startsAt: z.coerce.date(),
    imageUrl: assetUrlSchema.default(''),
    endsAt: z.coerce.date().nullable().optional(), location: z.string().trim().max(160).default(''),
    published: z.boolean().default(false),
  }).strict()).max(100).default([]),
  onboardingGuides: z.array(z.object({
    id: z.string().trim().min(1).max(60), title: z.string().trim().min(2).max(140),
    description: z.string().trim().max(800).default(''),
    url: z.string().trim().max(1200).refine((value) => value === '' || value.startsWith('/uploads/') || value.startsWith('/docs/') || /^https:\/\//i.test(value), 'Tài liệu phải dùng đường dẫn nội bộ hoặc HTTPS').default(''),
    imageUrl: assetUrlSchema.default(''),
    order: z.number().int().min(0).max(100).default(0), published: z.boolean().default(false),
  }).strict()).max(100).default([]),
  learningPaths: z.array(z.object({
    id: z.string().trim().regex(/^[A-Za-z0-9_-]{1,60}$/), title: z.string().trim().min(2).max(140),
    description: z.string().trim().max(800).default(''), category: z.string().trim().min(2).max(80).default('Phát triển kỹ năng'),
    order: z.number().int().min(0).max(100).default(0), published: z.boolean().default(false),
    items: z.array(z.object({
      id: z.string().trim().regex(/^[A-Za-z0-9_-]{1,60}$/), title: z.string().trim().min(2).max(140),
      description: z.string().trim().max(500).default(''),
      url: z.string().trim().min(1).max(1200).refine((value) => value.startsWith('/uploads/') || value.startsWith('/docs/') || /^https:\/\//i.test(value), 'Bài học phải dùng đường dẫn nội bộ hoặc HTTPS'),
      durationMinutes: z.number().int().min(1).max(600).default(10), order: z.number().int().min(0).max(100).default(0),
    }).strict()).max(100).default([]),
  }).strict()).max(50).optional(),
  surveys: z.array(z.object({
    id: z.string().trim().min(1).max(60), question: z.string().trim().min(5).max(300),
    options: z.array(z.object({ id: z.string().trim().min(1).max(60), label: z.string().trim().min(1).max(120) }).strict()).min(2).max(8),
    published: z.boolean().default(false), closesAt: z.coerce.date().nullable().optional(),
  }).strict()).max(30).default([]),
}).strict().superRefine((content, context) => {
  for (const key of ['events', 'onboardingGuides', 'learningPaths', 'surveys']) {
    const ids = new Set();
    (content[key] || []).forEach((item, index) => {
      if (ids.has(item.id)) context.addIssue({ code: z.ZodIssueCode.custom, path: [key, index, 'id'], message: 'Mã nội dung phải là duy nhất' });
      ids.add(item.id);
    });
  }
  content.onboardingGuides.forEach((guide, index) => {
    if (guide.published && !guide.url) context.addIssue({ code: z.ZodIssueCode.custom, path: ['onboardingGuides', index, 'url'], message: 'Tài liệu cần có liên kết trước khi xuất bản' });
  });
  (content.learningPaths || []).forEach((path, pathIndex) => {
    if (path.published && path.items.length === 0) context.addIssue({ code: z.ZodIssueCode.custom, path: ['learningPaths', pathIndex, 'items'], message: 'Lộ trình cần có ít nhất một bài học trước khi xuất bản' });
    const itemIds = new Set();
    path.items.forEach((item, itemIndex) => {
      if (itemIds.has(item.id)) context.addIssue({ code: z.ZodIssueCode.custom, path: ['learningPaths', pathIndex, 'items', itemIndex, 'id'], message: 'Mã bài học trong lộ trình phải là duy nhất' });
      itemIds.add(item.id);
    });
  });
  content.events.forEach((event, index) => {
    if (event.endsAt && event.endsAt < event.startsAt) context.addIssue({ code: z.ZodIssueCode.custom, path: ['events', index, 'endsAt'], message: 'Thời điểm kết thúc phải sau thời điểm bắt đầu' });
  });
  content.surveys.forEach((survey, index) => {
    const optionIds = new Set();
    survey.options.forEach((option, optionIndex) => {
      if (optionIds.has(option.id)) context.addIssue({ code: z.ZodIssueCode.custom, path: ['surveys', index, 'options', optionIndex, 'id'], message: 'Mã lựa chọn trong khảo sát phải là duy nhất' });
      optionIds.add(option.id);
    });
    if (survey.published && survey.closesAt && survey.closesAt <= new Date()) context.addIssue({ code: z.ZodIssueCode.custom, path: ['surveys', index, 'closesAt'], message: 'Khảo sát đã xuất bản phải có thời điểm đóng trong tương lai' });
  });
});
const anonymousFeedbackSchema = z.object({
  category: z.enum(['IDEA', 'WORKPLACE', 'OTHER']),
  message: z.string().trim().min(10).max(1500),
}).strict();

/**
 * GET /api/companies/profile
 */
export const getCompanyProfile = async (req, res, next) => {
  try {
    const profile = await companyService.getCompanyProfile(req.user.companyId);
    res.status(200).json({ success: true, data: profile });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/companies/profile
 */
export const updateCompanyProfile = async (req, res, next) => {
  try {
    const updated = await companyService.updateCompanyProfile(req.user.companyId, req.body, req.user);
    res.status(200).json({
      success: true,
      message: 'Cập nhật thông tin doanh nghiệp thành công',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/companies/locations
 */
export const getLocations = async (req, res, next) => {
  try {
    const locations = await companyService.getLocations(req.user.companyId);
    res.status(200).json({ success: true, data: locations });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/companies/locations
 */
export const addLocation = async (req, res, next) => {
  try {
    const validatedData = locationSchema.parse(req.body);
    const newLocation = await companyService.addLocation(req.user.companyId, validatedData, req.user);
    res.status(201).json({
      success: true,
      message: 'Thêm địa điểm GPS Geofencing thành công',
      data: newLocation,
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        error: 'Dữ liệu địa điểm không hợp lệ',
        details: error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      });
    }
    next(error);
  }
};

/**
 * PATCH /api/companies/locations/:locationId
 */
export const updateLocation = async (req, res, next) => {
  try {
    const validatedData = updateLocationSchema.parse(req.body);
    const updated = await companyService.updateLocation(
      req.user.companyId,
      req.params.locationId,
      validatedData,
      req.user
    );
    res.status(200).json({
      success: true,
      message: 'Cập nhật địa điểm GPS Geofencing thành công',
      data: updated,
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        error: 'Dữ liệu địa điểm không hợp lệ',
        details: error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      });
    }
    next(error);
  }
};

/**
 * DELETE /api/companies/locations/:locationId
 */
export const deleteLocation = async (req, res, next) => {
  try {
    const result = await companyService.deleteLocation(req.user.companyId, req.params.locationId, req.user);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/companies/locations/:locationId/set-active
 */
export const setActiveLocation = async (req, res, next) => {
  try {
    const result = await companyService.setActiveLocation(
      req.user.companyId,
      req.params.locationId,
      req.user
    );
    res.status(200).json({
      success: true,
      message: 'Đã chọn địa điểm hiện tại cho công ty & máy Kiosk thành công',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/companies/locations/seed-defense-room
 */
export const seedDefenseLocation = async (req, res, next) => {
  try {
    const location = await companyService.seedDefenseLocation(req.user.companyId, req.user);
    res.status(200).json({
      success: true,
      message: 'Đã thiết lập địa điểm «Phòng Bảo vệ ĐATN - Hội đồng K23» thành công',
      data: location,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/companies/settings - Lấy cấu hình tham số công ty
 */
export const getCompanySettings = async (req, res, next) => {
  try {
    const data = await companyService.getCompanySettings(req.user.companyId);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/companies/settings - Cập nhật cấu hình tham số công ty
 */
export const updateCompanySettings = async (req, res, next) => {
  try {
    const validated = updateSettingsSchema.parse(req.body);
    const data = await companyService.updateCompanySettings(req.user.companyId, validated, req.user);
    res.status(200).json({
      success: true,
      message: 'Đã lưu cấu hình tham số hệ thống thành công',
      data,
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        error: 'Tham số cấu hình không hợp lệ',
        details: error.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
      });
    }
    next(error);
  }
};

// [nat] Lấy dữ liệu trang tuyển dụng content (getCareerContent)
export const getCareerContent = async (req, res, next) => {
  try {
    const data = await companyService.getCareerContent(req.user.companyId);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

// [nat] Lấy dữ liệu nhân viên cổng nhân viên (getEmployeeHub)
export const getEmployeeHub = async (req, res, next) => {
  try {
    const voterNonce = getSurveyVoterNonce(req, res);
    const data = await companyService.getEmployeeHub(req.user.companyId, voterNonce, req.user.userId || req.user.id);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const employeeLearningProgressSchema = z.object({
  pathId: z.string().trim().regex(/^[A-Za-z0-9_-]{1,60}$/),
  itemId: z.string().trim().regex(/^[A-Za-z0-9_-]{1,60}$/),
  completed: z.boolean(),
}).strict();

// [nat] Cập nhật nhân viên đào tạo tiến độ (updateEmployeeLearningProgress)
export const updateEmployeeLearningProgress = async (req, res, next) => {
  try {
    const payload = employeeLearningProgressSchema.parse(req.body);
    const data = await companyService.updateEmployeeLearningProgress(
      req.user.companyId, req.user.userId || req.user.id, payload,
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    if (error.name === 'ZodError') return res.status(400).json({ success: false, error: 'Cập nhật tiến độ học không hợp lệ.' });
    next(error);
  }
};

const employeeHubVoteSchema = z.object({ optionId: z.string().trim().min(1).max(60) }).strict();
// [nat] Xử lý vote nhân viên cổng nhân viên khảo sát nội bộ (voteEmployeeHubSurvey)
export const voteEmployeeHubSurvey = async (req, res, next) => {
  try {
    const { optionId } = employeeHubVoteSchema.parse(req.body);
    const voterNonce = getSurveyVoterNonce(req, res);
    const data = await companyService.voteEmployeeHubSurvey(req.user.companyId, req.params.surveyId, optionId, voterNonce);
    res.status(200).json({ success: true, data: data.surveys.find((survey) => survey.id === req.params.surveyId) || null });
  } catch (error) {
    if (error.name === 'ZodError') return res.status(400).json({ success: false, error: 'Lựa chọn khảo sát không hợp lệ.' });
    next(error);
  }
};

// [nat] Lấy dữ liệu nhân viên cổng nhân viên content (getEmployeeHubContent)
export const getEmployeeHubContent = async (req, res, next) => {
  try {
    const data = await companyService.getEmployeeHubContent(req.user.companyId);
    res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
};

// [nat] Cập nhật nhân viên cổng nhân viên content (updateEmployeeHubContent)
export const updateEmployeeHubContent = async (req, res, next) => {
  try {
    const content = employeeHubContentSchema.parse(req.body);
    const data = await companyService.updateEmployeeHubContent(req.user.companyId, content, req.user);
    res.status(200).json({ success: true, data });
  } catch (error) {
    if (error.name === 'ZodError') return res.status(400).json({ success: false, error: 'Nội dung Employee Hub không hợp lệ', details: error.errors });
    next(error);
  }
};

// [nat] Gửi anonymous nhân viên góp ý ẩn danh (submitAnonymousEmployeeFeedback)
export const submitAnonymousEmployeeFeedback = async (req, res, next) => {
  try {
    const payload = anonymousFeedbackSchema.parse(req.body);
    await companyService.submitAnonymousEmployeeFeedback(req.user.companyId, payload);
    res.status(201).json({ success: true, message: 'Góp ý đã được gửi ẩn danh.' });
  } catch (error) {
    if (error.name === 'ZodError') return res.status(400).json({ success: false, error: 'Góp ý cần có danh mục và 10–1500 ký tự.' });
    next(error);
  }
};

// [nat] Cập nhật trang tuyển dụng content (updateCareerContent)
export const updateCareerContent = async (req, res, next) => {
  try {
    const payload = careerContentSchema.parse(req.body);
    const data = await companyService.updateCareerContent(req.user.companyId, payload, req.user);
    res.status(200).json({ success: true, message: 'Đã lưu nội dung Careers và Newsroom.', data });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        error: 'Nội dung Careers không hợp lệ',
        details: error.errors.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
      });
    }
    next(error);
  }
};

const campaignBannersSchema = z.object({
  campaignBanners: z.array(careerCampaignBannerSchema).max(30),
}).strict().superRefine(({ campaignBanners }, context) => {
  const ids = new Set();
  campaignBanners.forEach((campaign, index) => {
    if (ids.has(campaign.id)) context.addIssue({ code: z.ZodIssueCode.custom, path: ['campaignBanners', index, 'id'], message: 'Mã chiến dịch phải là duy nhất' });
    ids.add(campaign.id);
  });
});

// [nat] Lấy dữ liệu trang tuyển dụng campaign banners (getCareerCampaignBanners)
export const getCareerCampaignBanners = async (req, res, next) => {
  try {
    const data = await companyService.getCareerCampaignBanners(req.user.companyId);
    res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
};

// [nat] Cập nhật trang tuyển dụng campaign banners (updateCareerCampaignBanners)
export const updateCareerCampaignBanners = async (req, res, next) => {
  try {
    const { campaignBanners } = campaignBannersSchema.parse(req.body);
    const data = await companyService.updateCareerCampaignBanners(req.user.companyId, campaignBanners, req.user);
    res.status(200).json({ success: true, message: 'Đã lưu các bản nháp banner theo doanh nghiệp.', data });
  } catch (error) {
    if (error.name === 'ZodError') return res.status(400).json({ success: false, error: 'Bản nháp banner không hợp lệ.', details: error.errors.map((issue) => ({ field: issue.path.join('.'), message: issue.message })) });
    next(error);
  }
};

/**
 * GET /api/companies/audit-logs - Lấy nhật ký kiểm toán (Chỉ CEO)
 */
export const getAuditLogs = async (req, res, next) => {
  try {
    const data = await companyService.getCompanyAuditLogs(req.user.companyId, req.query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

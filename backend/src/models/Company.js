/**
 * [Cơ sở dữ liệu (11 Collections)] Collection 1/11 (companies): cấu hình toàn công ty — ca làm, GPS, Kiosk, thuế/BH 2026, Careers CMS và Employee Hub.
 * @author nat
 */
import mongoose from 'mongoose';

const { Schema } = mongoose;

// Cấu trúc ca làm việc chuẩn của công ty (giờ vào, giờ ra, thời gian ân hạn đi muộn)
const ShiftSchema = new Schema({
  shiftCode: { type: String, required: true },      // Mã ca (VD: "HC" - Hành chính)
  startTime: { type: String, required: true },      // Giờ bắt đầu ca (VD: "08:30")
  endTime: { type: String, required: true },        // Giờ kết thúc ca (VD: "17:30")
  gracePeriodMinutes: { type: Number, default: 15 }, // Số phút cho phép đi muộn không bị tính lỗi
}, { _id: false });

// Cấu trúc địa điểm văn phòng dùng cho chấm công GPS Geofencing và Kiosk
const LocationSchema = new Schema({
  locationId: { type: String, required: true },     // Mã định danh địa điểm
  name: { type: String, required: true },           // Tên văn phòng / chi nhánh
  latitude: { type: Number, required: true },       // Vĩ độ GPS
  longitude: { type: Number, required: true },      // Kinh độ GPS
  radiusMeters: { type: Number, default: 100 },     // Bán kính cho phép chấm công (tính bằng mét)
  isPrimary: { type: Boolean, default: false },     // Đánh dấu địa điểm đang kích hoạt chính
}, { _id: false });

// Cấu trúc lưu thiết bị Kiosk FaceID đã được ủy quyền và mã token băm SHA-256.
const DeviceSchema = new Schema({
  deviceId: { type: String, required: true },            // Mã thiết bị Kiosk
  kioskSecretTokenHash: { type: String, required: true }, // Chuỗi băm SHA-256 của token thiết bị
  description: { type: String },                          // Mô tả vị trí đặt máy
  isActive: { type: Boolean, default: true },             // Trạng thái hoạt động
}, { _id: false });

// Cấu trúc mức lương tối thiểu vùng theo ngày hiệu lực (dùng tính trần Bảo hiểm thất nghiệp)
const MinWageByRegionSchema = new Schema({
  effectiveFrom: { type: String, required: true }, // Ngày bắt đầu áp dụng (YYYY-MM-DD)
  effectiveTo: { type: String, default: null },    // Ngày kết thúc (null nếu còn hiệu lực)
  wages: {
    I: { type: Number, default: 5310000 },         // Vùng I (5.310.000đ năm 2026)
    II: { type: Number, default: 4730000 },        // Vùng II
    III: { type: Number, default: 4140000 },       // Vùng III
    IV: { type: Number, default: 3700000 },        // Vùng IV
  },
}, { _id: false });

// Từng bậc trong biểu thuế thu nhập cá nhân lũy tiến (5 bậc năm 2026)
const TaxBracketSchema = new Schema({
  bracket: { type: Number, required: true },       // Số thứ tự bậc (1 -> 5)
  maxIncome: { type: Number, required: true },     // Ngưỡng thu nhập tính thuế tối đa của bậc
  rate: { type: Number, required: true },          // Thuế suất (VD: 0.05 = 5%)
}, { _id: false });

// Chính sách thuế TNCN động theo thời điểm chi trả (không hard-code trong code tính lương)
const TaxPolicySchema = new Schema({
  effectiveFrom: { type: String, required: true },             // Ngày bắt đầu áp dụng
  effectiveTo: { type: String, default: null },                // Ngày hết hiệu lực
  personalDeduction: { type: Number, default: 15500000 },      // Giảm trừ bản thân (15,5 triệu)
  dependentDeduction: { type: Number, default: 6200000 },      // Giảm trừ mỗi người phụ thuộc (6,2 triệu)
  otExemption: { type: Boolean, default: true },               // Miễn thuế toàn bộ tiền OT trong hạn mức 2026
  nightShiftExemption: { type: Boolean, default: true },       // Miễn thuế phụ cấp làm đêm
  unusedLeaveExemption: { type: Boolean, default: true },      // Miễn thuế tiền bồi thường phép chưa nghỉ
  mealAllowanceExemptCap: { type: Number, default: 730000 },   // Trần ăn ca miễn thuế: 730k trước 1/7/2026, 1.2M từ 1/7/2026
  brackets: [TaxBracketSchema],                                // Danh sách 5 bậc thuế lũy tiến
}, { _id: false });

// Tỷ lệ đóng bảo hiểm bắt buộc (BHXH, BHYT, BHTN) và mức trần theo từng giai đoạn 2026
const InsuranceRateSchema = new Schema({
  effectiveFrom: { type: String, required: true },      // Ngày bắt đầu áp dụng
  effectiveTo: { type: String, default: null },         // Ngày kết thúc
  employeeRate: { type: Number, default: 0.105 },       // Tỷ lệ người lao động đóng (10,5%)
  employerRate: { type: Number, default: 0.215 },       // Tỷ lệ doanh nghiệp đóng (21,5%)
  capBhxhBhyt: { type: Number, default: 46800000 },     // Trần BHXH/BHYT: 46,8M trước 1/7, 50,6M từ 1/7/2026
  capBhtn: { type: String, default: 'LOOKUP_MIN_WAGE' }, // Trần BHTN: tra theo 20x lương tối thiểu vùng
}, { _id: false });

const CareerNewsArticleSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 180 },
  category: { type: String, required: true, trim: true, maxlength: 60 },
  excerpt: { type: String, required: true, trim: true, maxlength: 360 },
  body: { type: String, required: true, maxlength: 12000 },
  coverImageUrl: { type: String, default: '', maxlength: 1200 },
  authorName: { type: String, default: '', trim: true, maxlength: 100 },
  status: { type: String, enum: ['DRAFT', 'PUBLISHED'], default: 'DRAFT' },
  publishedAt: { type: Date, default: null },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  updatedAt: { type: Date, default: Date.now },
}, { _id: true });

const CareerDepartmentHighlightSchema = new Schema({
  productsSummary: { type: String, default: '', maxlength: 800 },
  workEnvironment: { type: String, default: '', maxlength: 800 },
  memberStory: { type: String, default: '', maxlength: 800 },
  storyConsent: { type: Boolean, default: false },
  departmentId: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
  introduction: { type: String, default: '', maxlength: 800 },
  accent: { type: String, default: '' },
  artworkUrl: { type: String, default: '', maxlength: 1200 },
}, { _id: false });

const CareerOfficeStopSchema = new Schema({
  id: { type: String, required: true, trim: true, maxlength: 60 },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, required: true, maxlength: 500 },
  imageUrl: { type: String, default: '', maxlength: 1200 },
  approvedForPublic: { type: Boolean, default: false },
}, { _id: false });

const CareerMediaSchema = new Schema({
  id: { type: String, required: true, trim: true, maxlength: 60 },
  category: { type: String, enum: ['TEAM', 'OFFICE', 'CULTURE'], required: true },
  source: { type: String, enum: ['COMPANY', 'CONCEPT'], default: 'CONCEPT' },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  altText: { type: String, required: true, trim: true, maxlength: 180 },
  imageUrl: { type: String, required: true, maxlength: 1200 },
  approvedForPublic: { type: Boolean, default: false },
  order: { type: Number, default: 0, min: 0, max: 100 },
}, { _id: false });

const CareerProductSchema = new Schema({
  teamName: { type: String, trim: true, maxlength: 120 },
  technologies: [{ type: String, trim: true, maxlength: 50 }],
  videoUrl: { type: String, trim: true, maxlength: 1200 },
  videoApproved: { type: Boolean, default: false },
  id: { type: String, required: true, trim: true, maxlength: 60 },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, required: true, trim: true, maxlength: 60 },
  description: { type: String, required: true, trim: true, maxlength: 600 },
  imageUrl: { type: String, default: '', maxlength: 1200 },
  source: { type: String, enum: ['COMPANY', 'CONCEPT'], default: 'CONCEPT' },
  externalUrl: { type: String, default: '', maxlength: 1200 },
  status: { type: String, enum: ['DRAFT', 'PUBLISHED'], default: 'DRAFT' },
  order: { type: Number, default: 0, min: 0, max: 100 },
}, { _id: false });

const CareerCampaignBannerSchema = new Schema({
  id: { type: String, required: true, trim: true, maxlength: 60 },
  templateId: { type: String, required: true, enum: ['hiring', 'culture', 'learning-week', 'townhall', 'wellbeing', 'inclusion', 'product-update', 'recognition', 'community', 'year-end'] },
  campaignName: { type: String, default: '', trim: true, maxlength: 32 },
  headline: { type: String, required: true, trim: true, maxlength: 40 },
  description: { type: String, required: true, trim: true, maxlength: 84 },
  dateLabel: { type: String, default: '', trim: true, maxlength: 60 },
  actionLabel: { type: String, required: true, trim: true, maxlength: 32 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
}, { _id: false });

const CareerBenefitSchema = new Schema({
  id: { type: String, required: true, trim: true, maxlength: 60 },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, required: true, trim: true, maxlength: 400 },
  icon: {
    type: String,
    enum: ['wellbeing', 'flexible-work', 'learning', 'family-support', 'time-off', 'financial-wellness', 'career-growth', 'equipment', 'community', 'recognition', 'mental-health', 'workplace-comfort'],
    default: 'wellbeing',
  },
  published: { type: Boolean, default: false },
  order: { type: Number, default: 0, min: 0, max: 100 },
}, { _id: false });

const CareerFaqSchema = new Schema({
  id: { type: String, required: true, trim: true, maxlength: 60 },
  question: { type: String, required: true, trim: true, maxlength: 200 },
  answer: { type: String, required: true, trim: true, maxlength: 1000 },
  published: { type: Boolean, default: false },
  order: { type: Number, default: 0, min: 0, max: 100 },
}, { _id: false });

const CareerContentSchema = new Schema({
  brandLogoUrl: { type: String, default: '', maxlength: 1200 },
  brandAccentColor: { type: String, default: '#635BFF', match: /^#[a-f\d]{6}$/i },
  heroKicker: { type: String, default: '', maxlength: 100 },
  heroTitle: { type: String, default: '', maxlength: 180 },
  heroDescription: { type: String, default: '', maxlength: 500 },
  heroImageUrl: { type: String, default: '', maxlength: 1200 },
  heroImageApprovedForPublic: { type: Boolean, default: false },
  departmentHighlights: { type: [CareerDepartmentHighlightSchema], default: [] },
  officeTour: { type: [CareerOfficeStopSchema], default: [] },
  mediaGallery: { type: [CareerMediaSchema], default: [] },
  products: { type: [CareerProductSchema], default: [] },
  benefits: { type: [CareerBenefitSchema], default: [] },
  faqs: { type: [CareerFaqSchema], default: [] },
  campaignBanners: { type: [CareerCampaignBannerSchema], default: [] },
  newsArticles: { type: [CareerNewsArticleSchema], default: [] },
}, { _id: false });

const EmployeeHubEventSchema = new Schema({
  id: { type: String, required: true, trim: true, maxlength: 60 },
  title: { type: String, required: true, trim: true, maxlength: 140 },
  description: { type: String, default: '', maxlength: 800 },
  imageUrl: { type: String, default: '', maxlength: 1200 },
  startsAt: { type: Date, required: true },
  endsAt: { type: Date, default: null },
  location: { type: String, default: '', maxlength: 160 },
  published: { type: Boolean, default: false },
}, { _id: false });

const EmployeeOnboardingGuideSchema = new Schema({
  id: { type: String, required: true, trim: true, maxlength: 60 },
  title: { type: String, required: true, trim: true, maxlength: 140 },
  description: { type: String, default: '', maxlength: 800 },
  url: { type: String, default: '', maxlength: 1200 },
  imageUrl: { type: String, default: '', maxlength: 1200 },
  order: { type: Number, default: 0, min: 0, max: 100 },
  published: { type: Boolean, default: false },
}, { _id: false });

const EmployeeLearningItemSchema = new Schema({
  id: { type: String, required: true, trim: true, maxlength: 60 },
  title: { type: String, required: true, trim: true, maxlength: 140 },
  description: { type: String, default: '', maxlength: 500 },
  url: { type: String, required: true, maxlength: 1200 },
  durationMinutes: { type: Number, default: 10, min: 1, max: 600 },
  order: { type: Number, default: 0, min: 0, max: 100 },
}, { _id: false });

const EmployeeLearningPathSchema = new Schema({
  id: { type: String, required: true, trim: true, maxlength: 60 },
  title: { type: String, required: true, trim: true, maxlength: 140 },
  description: { type: String, default: '', maxlength: 800 },
  category: { type: String, default: 'Phát triển kỹ năng', maxlength: 80 },
  order: { type: Number, default: 0, min: 0, max: 100 },
  published: { type: Boolean, default: false },
  items: { type: [EmployeeLearningItemSchema], default: [] },
}, { _id: false });

const AnonymousFeedbackSchema = new Schema({
  id: { type: String, required: true, maxlength: 60 },
  category: { type: String, enum: ['IDEA', 'WORKPLACE', 'OTHER'], required: true },
  message: { type: String, required: true, maxlength: 1500 },
  receivedOn: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
}, { _id: false });

const EmployeeHubSurveyOptionSchema = new Schema({
  id: { type: String, required: true, maxlength: 60 },
  label: { type: String, required: true, maxlength: 120 },
  votes: { type: Number, default: 0, min: 0 },
}, { _id: false });

const EmployeeHubSurveySchema = new Schema({
  id: { type: String, required: true, maxlength: 60 },
  question: { type: String, required: true, maxlength: 300 },
  options: { type: [EmployeeHubSurveyOptionSchema], default: [] },
  published: { type: Boolean, default: false },
  closesAt: { type: Date, default: null },
  voterHashes: { type: [String], default: [] },
}, { _id: false });

const EmployeeHubSchema = new Schema({
  events: { type: [EmployeeHubEventSchema], default: [] },
  onboardingGuides: { type: [EmployeeOnboardingGuideSchema], default: [] },
  learningPaths: { type: [EmployeeLearningPathSchema], default: [] },
  anonymousFeedback: { type: [AnonymousFeedbackSchema], default: [] },
  surveys: { type: [EmployeeHubSurveySchema], default: [] },
}, { _id: false });

// Schema chính của collection 'companies' (lưu thông tin doanh nghiệp và toàn bộ cấu hình)
// Lưu ý: Collection này KHÔNG gắn tenantPlugin vì chính nó là gốc định danh từng công ty (tenant)
const CompanySchema = new Schema({
  faceWriteLease: {
    type: new Schema({ owner: String, until: Date }, { _id: false }),
    select: false, default: undefined,
  },
  jobAlerts: {
    select: false, default: undefined,
    type: [new Schema({
      email: String, keyword: String, hash: String, expires: Date, stop: String, stopHash: String,
    }, { _id: false })],
  },
  name: { type: String, required: true, trim: true },                             // Tên doanh nghiệp
  code: { type: String, required: true, unique: true, uppercase: true, trim: true }, // Mã viết tắt công ty
  settings: {
    region: { type: String, enum: ['I', 'II', 'III', 'IV'], default: 'I' },       // Vùng lương tối thiểu
    shifts: [ShiftSchema],                                                        // Danh sách ca làm việc
    locations: [LocationSchema],                                                  // Danh sách văn phòng GPS
    activeLocationId: { type: String, default: null },                            // ID văn phòng đang kích hoạt chính
    devices: [DeviceSchema],                                                      // Danh sách máy Kiosk
    minWageByRegion: [MinWageByRegionSchema],                                     // Bảng lương tối thiểu vùng
    taxPolicies: [TaxPolicySchema],                                               // Bảng chính sách thuế 2026
    insuranceRates: [InsuranceRateSchema],                                        // Bảng tỷ lệ & trần bảo hiểm
    otRates: {                                                                    // Hệ số làm thêm giờ theo Điều 98 BLLĐ
      weekday: { type: Number, default: 1.5 },                                    // Ngày thường: 150%
      weekend: { type: Number, default: 2.0 },                                    // Cuối tuần: 200%
      holiday: { type: Number, default: 3.0 },                                    // Ngày lễ, tết: 300%
    },
    otNightAdditionalRate: { type: Number, default: 0.2 },                        // Phụ trội OT đêm (+20%)
    nightShiftRate: { type: Number, default: 0.3 },                               // Phụ cấp làm đêm (+30%)
    otMaxHoursPerYear: { type: Number, default: 200 },                            // Trần OT tối đa 200 giờ/năm
    otDailyMaxHours: { type: Number, default: 4 },                                // Trần OT tối đa 4 giờ/ngày
    holidays: [{                                                                  // Danh sách ngày nghỉ lễ trong năm
      date: { type: String, required: true }, // Định dạng YYYY-MM-DD
      name: { type: String, required: true }, // Tên ngày lễ
    }],
    careerContent: { type: CareerContentSchema, default: () => ({}) },             // Careers CMS, newsroom và tour đã được duyệt
    employeeHub: { type: EmployeeHubSchema, default: () => ({}) },                 // Sự kiện và tài liệu onboarding nhân viên
  },
}, { timestamps: true });

export const Company = mongoose.model('Company', CompanySchema);

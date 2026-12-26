/**
 * [Cơ sở dữ liệu (11 Collections)] Collection 2/11 (users): hồ sơ nhân sự, hợp đồng nhúng contracts[], quỹ phép leaveBalance, cấu hình lương và phiên refreshTokens[].
 * @author nat
 */
import mongoose from 'mongoose';
import { ENTERPRISE_ROLES, ROLES } from '../config/constants.js';
import { tenantPlugin } from '../plugins/tenantPlugin.js';

const { Schema } = mongoose;

const ContractSchema = new Schema({
  contractNumber: { type: String, required: true },
  contractType: { type: String, enum: ['PROBATION', 'DEFINITE', 'INDEFINITE'], default: 'DEFINITE' },
  effectiveFrom: { type: Date, required: true },
  effectiveTo: { type: Date, default: null },
  baseSalary: { type: Number, required: true },
  allowance: { type: Number, default: 0 },
  status: { type: String, enum: ['ACTIVE', 'EXPIRED', 'TERMINATED'], default: 'ACTIVE' },
  signedDate: { type: Date, default: Date.now },
}, { _id: true });

const LeaveBalanceSchema = new Schema({
  annualTotal: { type: Number, default: 12 },
  annualUsed: { type: Number, default: 0 },
  annualRemaining: { type: Number, default: 12 },
  seniorityBonusDays: { type: Number, default: 0 }, // +1 ngày mỗi 5 năm (Điều 114 BLLĐ)
  sickUsed: { type: Number, default: 0 },
  sickRemaining: { type: Number, default: 30 },
}, { _id: false });

const SalaryConfigSchema = new Schema({
  baseSalary: { type: Number, required: true, default: 0 },
  positionAllowance: { type: Number, default: 0 },
  mealAllowance: { type: Number, default: 0 },
  dependentsCount: { type: Number, default: 0 },
  isResident: { type: Boolean, default: true }, // Cá nhân cư trú
  contractDurationMonths: { type: Number, default: 12 }, // HĐ >= 3 tháng
}, { _id: false });

const RefreshTokenSchema = new Schema({
  pushDevice: { type: new Schema({ endpoint: String, keys: { auth: String, p256dh: String } }, { _id: false }) },
  token: { type: String, required: true },
  family: { type: String, required: true }, // Family ID để phát hiện Token Reuse
  deviceId: { type: String, default: 'web' },
  userAgent: { type: String, default: null },
  ip: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
  rotatedAt: { type: Date, default: null }, // Grace window 20s
}, { _id: true });

const RoleProposalSchema = new Schema({
  proposedRole: { type: String, enum: Object.values(ROLES), required: true },
  reason: { type: String, default: '' },
  proposedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  proposedAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'], default: 'PENDING' },
  decidedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  decidedAt: { type: Date, default: null },
  comment: { type: String, default: '' },
}, { _id: false });

const RoleAssignmentSchema = new Schema({
  role: { type: String, enum: Object.values(ENTERPRISE_ROLES), required: true },
  scopeType: { type: String, enum: ['COMPANY', 'DEPARTMENT'], required: true },
  departmentIds: [{ type: Schema.Types.ObjectId, ref: 'Department' }],
  reason: { type: String, required: true, trim: true, maxlength: 300 },
  grantedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  grantedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, default: null },
  active: { type: Boolean, default: true },
  revokedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  revokedAt: { type: Date, default: null },
}, { _id: true });

const PasswordResetSchema = new Schema({
  linkHash: String,
  otpHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
}, { _id: false });

const WorkspacePreferencesSchema = new Schema({
  density: { type: String, enum: ['COMFORTABLE', 'COMPACT'], default: 'COMFORTABLE' },
  visibleWidgets: { type: [String], default: ['employeeHub', 'payroll', 'notifications', 'assistant', 'shortcuts', 'attendanceChart'] },
  widgetOrder: { type: [String], default: ['employeeHub', 'payroll', 'notifications', 'assistant', 'shortcuts'] },
  favoriteShortcuts: { type: [String], default: [] },
}, { _id: false });

const ProfilePrivacySchema = new Schema({
  showBirthdayInHub: { type: Boolean, default: false },
  showWorkAnniversaryInHub: { type: Boolean, default: false },
}, { _id: false });

const BankAccountSchema = new Schema({
  bankName: { type: String, required: true, trim: true, maxlength: 80 },
  accountNumberCipher: { type: String, required: true },
  accountHolderCipher: { type: String, required: true },
  last4: { type: String, required: true, match: /^\d{4}$/ },
  updatedAt: { type: Date, default: Date.now },
}, { _id: false });

const UserSchema = new Schema({
  companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true, immutable: true },
  departmentId: { type: Schema.Types.ObjectId, ref: 'Department', default: null, index: true },
  managerId: { type: Schema.Types.ObjectId, ref: 'User', default: null },

  employeeCode: { type: String, required: true, trim: true },
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  personalEmail: { type: String, default: null, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: Object.values(ROLES), default: ROLES.EMPLOYEE, index: true },

  avatarUrl: { type: String, default: null },
  phone: { type: String, default: null },
  hireDate: { type: Date, default: Date.now },
  dateOfBirth: { type: Date, default: null, select: false },
  profilePrivacy: { type: ProfilePrivacySchema, default: () => ({}), select: false },
  bankAccount: { type: BankAccountSchema, default: undefined, select: false },
  isActive: { type: Boolean, default: true },

  // Embedded Subdocuments - Projection bảo vệ dữ liệu nhạy cảm
  contracts: [ContractSchema],
  leaveBalance: { type: LeaveBalanceSchema, default: () => ({}) },
  salaryConfig: { type: SalaryConfigSchema, default: () => ({}), select: false },
  refreshTokens: { type: [RefreshTokenSchema], default: [], select: false },
  factor: {
    type: new Schema({ cipher: String, step: Number, recovery: [String] }, { _id: false }),
    default: undefined, select: false,
  },
  passkeys: {
    type: [new Schema({ credential: String, key: String, counter: Number }, { _id: false })],
    select: false, default: undefined,
  },
  passwordReset: { type: PasswordResetSchema, default: null, select: false },
  workspacePreferences: { type: WorkspacePreferencesSchema, default: () => ({}), select: false },
  completedLearningItems: { type: [String], default: [], select: false },
  roleProposal: { type: RoleProposalSchema, default: null },
  roleAssignments: { type: [RoleAssignmentSchema], default: [], select: false },

  // ML Retention Feature Support
  totalWorkingYears: { type: Number, default: 1 },
  numCompaniesWorked: { type: Number, default: 1 },
}, { timestamps: true });

// Composite index
UserSchema.index({ companyId: 1, employeeCode: 1 }, { unique: true });

// Quy tắc bất biến: không gọi .save() để cập nhật User; phải dùng toán tử nguyên tử ($set, $push, $pull, $inc).
UserSchema.pre('save', function (next) {
  if (!this.isNew) {
    return next(new Error('FORBIDDEN_OPERATION: Cấm gọi .save() để cập nhật User. Hãy dùng toán tử nguyên tử ($set, $push, $pull, $inc) theo quy tắc v6.1.'));
  }
  next();
});

// Áp dụng plugin Multi-tenant Fail-Closed
UserSchema.plugin(tenantPlugin);

export const User = mongoose.model('User', UserSchema);

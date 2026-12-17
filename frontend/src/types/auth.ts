/**
 * [Kiểu dữ liệu TypeScript] Định nghĩa kiểu dữ liệu Vai trò (Role), Người dùng đăng nhập và phản hồi xác thực.
 * @author nat
 */
export type Role = 'CEO' | 'HR_MANAGER' | 'MANAGER' | 'EMPLOYEE';
export type EnterpriseRole = 'HR_BUSINESS_PARTNER' | 'PAYROLL_SPECIALIST' | 'PAYROLL_APPROVER' | 'RECRUITER' | 'AUDITOR';
export type Permission =
  | 'USER_READ_SCOPED' | 'USER_UPDATE_SCOPED' | 'SALARY_READ'
  | 'PAYROLL_READ' | 'PAYROLL_PREPARE' | 'PAYROLL_APPROVE' | 'PAYROLL_UNLOCK'
  | 'BANK_ACCOUNT_READ' | 'BANK_ACCOUNT_UPDATE'
  | 'RECRUITMENT_READ' | 'RECRUITMENT_MANAGE' | 'AUDIT_READ'
  | 'ATTENDANCE_READ_SCOPED' | 'LEAVE_REVIEW';

export interface RoleAssignment {
  _id: string;
  role: EnterpriseRole;
  scopeType: 'COMPANY' | 'DEPARTMENT';
  departmentIds: string[];
  reason: string;
  grantedAt: string;
  expiresAt: string | null;
  active: boolean;
  revokedAt?: string | null;
}

export interface User {
  _id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  role: Role;
  permissions?: Permission[];
  roleAssignments?: RoleAssignment[];
  companyId: string;
  departmentId?: {
    _id: string;
    name: string;
    code: string;
  } | string | null;
  managerId?: string | null;
  avatarUrl?: string | null;
  phone?: string | null;
  hireDate?: string;
  isActive: boolean;
  totalWorkingYears?: number;
  numCompaniesWorked?: number;
  leaveBalance?: {
    annualTotal: number;
    annualRemaining: number;
    annualUsed: number;
    seniorityBonusDays?: number;
    sickRemaining: number;
    sickUsed: number;
  };
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  data: {
    user: User;
    accessToken: string;
  };
}

export interface RefreshResponse {
  success: boolean;
  message?: string;
  data: {
    accessToken: string;
  };
}

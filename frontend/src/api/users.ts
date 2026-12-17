/**
 * [Tầng gọi API] Các hàm gọi API hồ sơ nhân sự, đổi vai trò, cấu hình lương và tải ảnh đại diện.
 * @author nat
 */
import { apiClient } from './client';
import {
  UsersResponse,
  UserItem,
  CreateUserInput,
  UpdateUserInput,
  SalaryConfig,
  Contract,
} from '../types/user';
import { EnterpriseRole, Role, RoleAssignment } from '../types/auth';

export interface RoleAssignmentInput {
  role: EnterpriseRole;
  scopeType: 'COMPANY' | 'DEPARTMENT';
  departmentIds: string[];
  reason: string;
  expiresAt?: string | null;
}

export interface GetUsersParams {
  page?: number;
  limit?: number;
  departmentId?: string;
  role?: string;
  isActive?: boolean | string;
  search?: string;
}

export interface WorkspacePreferences {
  density: 'COMFORTABLE' | 'COMPACT';
  visibleWidgets: string[];
  widgetOrder: string[];
  favoriteShortcuts: string[];
}

export interface CelebrationPreferences {
  dateOfBirth: string;
  showBirthdayInHub: boolean;
  showWorkAnniversaryInHub: boolean;
}

export interface BankAccountDetails {
  exists: boolean;
  bankName: string;
  accountHolderName: string;
  accountNumber: string;
  last4: string;
  updatedAt: string | null;
}

export const usersApi = {
  getRoleAssignments: async (id: string): Promise<RoleAssignment[]> => (
    await apiClient.get<{ success: boolean; data: RoleAssignment[] }>(`/users/${id}/role-assignments`, { headers: { 'Cache-Control': 'no-store' } })
  ).data.data,
  grantRoleAssignment: async (id: string, assignment: RoleAssignmentInput): Promise<RoleAssignment> => (
    await apiClient.post<{ success: boolean; data: RoleAssignment }>(`/users/${id}/role-assignments`, assignment)
  ).data.data,
  revokeRoleAssignment: async (id: string, assignmentId: string): Promise<void> => {
    await apiClient.delete(`/users/${id}/role-assignments/${assignmentId}`);
  },
  getEmployeeBankAccount: async (id: string): Promise<BankAccountDetails> => (
    await apiClient.get<{ success: boolean; data: BankAccountDetails }>(`/users/${id}/bank-account`)
  ).data.data,
  updateEmployeeBankAccount: async (id: string, details: Pick<BankAccountDetails, 'bankName' | 'accountHolderName' | 'accountNumber'>): Promise<BankAccountDetails> => (
    await apiClient.put<{ success: boolean; data: BankAccountDetails }>(`/users/${id}/bank-account`, details)
  ).data.data,
  getWorkspacePreferences: async (): Promise<WorkspacePreferences> => (
    await apiClient.get<{ success: boolean; data: WorkspacePreferences }>('/users/me/workspace-preferences')
  ).data.data,
  saveWorkspacePreferences: async (preferences: WorkspacePreferences): Promise<WorkspacePreferences> => (
    await apiClient.put<{ success: boolean; data: WorkspacePreferences }>('/users/me/workspace-preferences', preferences)
  ).data.data,
  getCelebrationPreferences: async (): Promise<CelebrationPreferences> => (
    await apiClient.get<{ success: boolean; data: CelebrationPreferences }>('/users/me/celebration-preferences')
  ).data.data,
  saveCelebrationPreferences: async (preferences: CelebrationPreferences): Promise<CelebrationPreferences> => (
    await apiClient.put<{ success: boolean; data: CelebrationPreferences }>('/users/me/celebration-preferences', preferences)
  ).data.data,
  getUsers: async (params?: GetUsersParams): Promise<UsersResponse> => {
    const res = await apiClient.get<UsersResponse>('/users', { params });
    return res.data;
  },

  getUserById: async (id: string): Promise<{ success: boolean; data: UserItem }> => {
    const res = await apiClient.get<{ success: boolean; data: UserItem }>(`/users/${id}`);
    return res.data;
  },

  createUser: async (data: CreateUserInput): Promise<{ success: boolean; message: string; data: UserItem }> => {
    const res = await apiClient.post<{ success: boolean; message: string; data: UserItem }>('/users', data);
    return res.data;
  },

  updateUser: async (
    id: string,
    data: UpdateUserInput
  ): Promise<{ success: boolean; message: string; data: UserItem }> => {
    const res = await apiClient.patch<{ success: boolean; message: string; data: UserItem }>(`/users/${id}`, data);
    return res.data;
  },

  updateUserRole: async (
    id: string,
    role: Role
  ): Promise<{ success: boolean; message: string; data: UserItem }> => {
    const res = await apiClient.patch<{ success: boolean; message: string; data: UserItem }>(`/users/${id}/role`, {
      role,
    });
    return res.data;
  },

  proposeUserRole: async (
    id: string,
    proposedRole: Role,
    reason: string
  ): Promise<{ success: boolean; message: string; data: UserItem }> => {
    const res = await apiClient.post<{ success: boolean; message: string; data: UserItem }>(
      `/users/${id}/propose-role`,
      { proposedRole, reason }
    );
    return res.data;
  },

  approveRoleProposal: async (
    id: string,
    decision: 'APPROVE' | 'REJECT',
    comment?: string
  ): Promise<{ success: boolean; message: string; data: UserItem }> => {
    const res = await apiClient.post<{ success: boolean; message: string; data: UserItem }>(
      `/users/${id}/approve-role-proposal`,
      { decision, comment }
    );
    return res.data;
  },

  cancelRoleProposal: async (
    id: string
  ): Promise<{ success: boolean; message: string; data: UserItem }> => {
    const res = await apiClient.delete<{ success: boolean; message: string; data: UserItem }>(
      `/users/${id}/cancel-role-proposal`
    );
    return res.data;
  },

  proposeUserTransfer: async (
    id: string,
    payload: { proposedDepartmentId?: string | null; proposedManagerId?: string | null; reason: string }
  ): Promise<{ success: boolean; message: string }> => {
    const res = await apiClient.post<{ success: boolean; message: string }>(
      `/users/${id}/propose-transfer`,
      payload
    );
    return res.data;
  },

  getUserSalary: async (id: string): Promise<{ success: boolean; data: SalaryConfig }> => {
    const res = await apiClient.get<{ success: boolean; data: SalaryConfig }>(`/users/${id}/salary`);
    return res.data;
  },

  updateUserSalary: async (
    id: string,
    data: SalaryConfig
  ): Promise<{ success: boolean; message: string; data: SalaryConfig }> => {
    const res = await apiClient.patch<{ success: boolean; message: string; data: SalaryConfig }>(
      `/users/${id}/salary`,
      data
    );
    return res.data;
  },

  addContract: async (
    id: string,
    data: Omit<Contract, '_id' | 'status'>
  ): Promise<{ success: boolean; message: string; data: Contract }> => {
    const res = await apiClient.post<{ success: boolean; message: string; data: Contract }>(
      `/users/${id}/contracts`,
      data
    );
    return res.data;
  },

  uploadAvatar: async (
    id: string,
    file: File
  ): Promise<{ success: boolean; message: string; data: { avatarUrl: string; user: UserItem } }> => {
    const formData = new FormData();
    formData.append('avatar', file);
    const res = await apiClient.post<{ success: boolean; message: string; data: { avatarUrl: string; user: UserItem } }>(
      `/users/${id}/avatar`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return res.data;
  },

  deleteUser: async (id: string, reason?: string): Promise<{ success: boolean; message: string }> => {
    const res = await apiClient.delete<{ success: boolean; message: string }>(`/users/${id}`, {
      data: { reason },
    });
    return res.data;
  },
};

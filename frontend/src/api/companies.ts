/**
 * [Tầng gọi API] Các hàm gọi API cấu hình công ty 2026, địa điểm GPS, Cổng nhân viên (Employee Hub) và tiến độ học tập.
 */
import { apiClient } from './client';

export interface LocationItem {
  locationId: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  isPrimary?: boolean;
}

export type GpsLocation = LocationItem;

export interface CompanyProfile {
  _id: string;
  name: string;
  code: string;
  settings?: {
    locations?: LocationItem[];
  };
}

export interface EmployeeHubData {
  companyName: string;
  newsArticles: Array<{ id: string; title: string; slug: string; category: string; excerpt: string; publishedAt?: string | null }>;
  holidays: Array<{ date: string; name: string }>;
  events: Array<{ id: string; title: string; description: string; imageUrl: string; startsAt: string; endsAt?: string | null; location: string }>;
  onboardingGuides: Array<{ id: string; title: string; description: string; url: string; imageUrl: string }>;
  learningPaths: Array<{ id: string; title: string; description: string; category: string; items: Array<{ id: string; title: string; description: string; url: string; durationMinutes: number; completed: boolean }> }>;
  celebrations: Array<{ name: string; kind: 'BIRTHDAY' | 'WORK_ANNIVERSARY'; label: string; date: string; daysUntil: number }>;
  surveys: EmployeeHubSurvey[];
}

export type EmployeeHubSurvey = {
  id: string; question: string; options: Array<{ id: string; label: string; votes: number | null }>;
  resultsVisible: boolean; responseCount: number | null; hasVoted: boolean; closesAt: string | null;
};

export type EmployeeHubContent = {
  events: Array<{ id: string; title: string; description: string; imageUrl: string; startsAt: string; endsAt?: string | null; location: string; published: boolean }>;
  onboardingGuides: Array<{ id: string; title: string; description: string; url: string; imageUrl: string; order: number; published: boolean }>;
  learningPaths: Array<{
    id: string; title: string; description: string; category: string; order: number; published: boolean;
    items: Array<{ id: string; title: string; description: string; url: string; durationMinutes: number; order: number }>;
  }>;
  surveys: Array<{ id: string; question: string; options: Array<{ id: string; label: string }>; published: boolean; closesAt: string | null }>;
};

export type EmployeeHubAdminData = Omit<EmployeeHubContent, 'surveys'> & {
  surveys: Array<{ id: string; question: string; options: Array<{ id: string; label: string; votes: number | null }>; published: boolean; closesAt: string | null; resultsVisible: boolean; responseCount: number | null }>;
  anonymousFeedback: Array<{ id: string; category: 'IDEA' | 'WORKPLACE' | 'OTHER'; message: string; receivedOn: string }>;
};

export interface CreateLocationInput {
  locationId?: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters?: number;
}

export interface UpdateLocationInput {
  name?: string;
  latitude?: number;
  longitude?: number;
  radiusMeters?: number;
}

export const companiesApi = {
  getEmployeeHub: async (): Promise<{ success: boolean; data: EmployeeHubData }> => {
    const res = await apiClient.get<{ success: boolean; data: EmployeeHubData }>('/companies/employee-hub');
    return res.data;
  },
  getEmployeeHubContent: async (): Promise<{ success: boolean; data: EmployeeHubAdminData }> => {
    const res = await apiClient.get<{ success: boolean; data: EmployeeHubAdminData }>('/companies/employee-hub/content');
    return res.data;
  },
  updateEmployeeHubContent: async (content: EmployeeHubContent): Promise<{ success: boolean; data: EmployeeHubData }> => {
    const res = await apiClient.put<{ success: boolean; data: EmployeeHubData }>('/companies/employee-hub/content', content);
    return res.data;
  },
  updateEmployeeLearningProgress: async (payload: { pathId: string; itemId: string; completed: boolean }): Promise<void> => {
    await apiClient.patch('/companies/employee-hub/learning-progress', payload);
  },
  voteEmployeeHubSurvey: async (surveyId: string, optionId: string): Promise<EmployeeHubSurvey> => (
    await apiClient.post<{ success: boolean; data: EmployeeHubSurvey }>(`/companies/employee-hub/surveys/${encodeURIComponent(surveyId)}/vote`, { optionId })
  ).data.data,
  submitAnonymousFeedback: async (payload: { category: 'IDEA' | 'WORKPLACE' | 'OTHER'; message: string }): Promise<{ success: boolean; message: string }> => (
    await apiClient.post('/companies/employee-hub/feedback', payload)
  ).data,
  getLocations: async (): Promise<{ success: boolean; data: LocationItem[] }> => {
    const res = await apiClient.get<{ success: boolean; data: LocationItem[] }>('/companies/locations');
    return res.data;
  },

  addLocation: async (
    data: CreateLocationInput
  ): Promise<{ success: boolean; message: string; data: LocationItem }> => {
    const res = await apiClient.post<{ success: boolean; message: string; data: LocationItem }>(
      '/companies/locations',
      data
    );
    return res.data;
  },

  updateLocation: async (
    locationId: string,
    data: UpdateLocationInput
  ): Promise<{ success: boolean; message: string; data: LocationItem }> => {
    const res = await apiClient.patch<{ success: boolean; message: string; data: LocationItem }>(
      `/companies/locations/${locationId}`,
      data
    );
    return res.data;
  },

  deleteLocation: async (locationId: string): Promise<{ success: boolean; message: string }> => {
    const res = await apiClient.delete<{ success: boolean; message: string }>(
      `/companies/locations/${locationId}`
    );
    return res.data;
  },

  seedDefenseLocation: async (): Promise<{ success: boolean; message: string; data: LocationItem }> => {
    const res = await apiClient.post<{ success: boolean; message: string; data: LocationItem }>(
      '/companies/locations/seed-defense-room'
    );
    return res.data;
  },

  setActiveLocation: async (
    locationId: string
  ): Promise<{ success: boolean; message: string; data: any }> => {
    const res = await apiClient.patch<{ success: boolean; message: string; data: any }>(
      `/companies/locations/${locationId}/set-active`
    );
    return res.data;
  },

  getProfile: async (): Promise<{ success: boolean; data: CompanyProfile }> => {
    const res = await apiClient.get<{ success: boolean; data: CompanyProfile }>('/companies/profile');
    return res.data;
  },

  updateProfile: async (data: { name?: string; code?: string }): Promise<{ success: boolean; data: CompanyProfile; message: string }> => {
    const res = await apiClient.patch<{ success: boolean; data: CompanyProfile; message: string }>(
      '/companies/profile',
      data
    );
    return res.data;
  },

  // Lấy toàn bộ tham số cấu hình công ty (Thuế, Bảo hiểm, OT, Ca làm việc)
  getSettings: async (): Promise<{ success: boolean; data: { name: string; code: string; settings: any } }> => {
    const res = await apiClient.get('/companies/settings');
    return res.data;
  },

  // Cập nhật tham số cấu hình công ty
  updateSettings: async (payload: any): Promise<{ success: boolean; message: string; data: any }> => {
    const res = await apiClient.patch('/companies/settings', payload);
    return res.data;
  },

  // Lấy Nhật ký kiểm toán hệ thống (Chỉ CEO)
  getAuditLogs: async (params?: { from?: string; to?: string; employeeCode?: string; page?: number; limit?: number; action?: string }): Promise<{ success: boolean; data: { items: any[]; pagination: any } }> => {
    const res = await apiClient.get('/companies/audit-logs', { params });
    return res.data;
  },
};

export const companyApi = companiesApi;

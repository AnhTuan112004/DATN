/**
 * [Tầng gọi API] Các hàm gọi API Cổng ứng viên (Candidate Portal): xác thực email, xem tiến độ và phản hồi lịch phỏng vấn.
 */
import axios from 'axios';

export interface CandidatePortalApplication {
  candidateId: string;
  jobId: string;
  jobTitle: string;
  jobStatus: string;
  fullName: string;
  email: string;
  phone: string;
  cvUrl: string;
  skills: string[];
  summary: string;
  portfolioUrl: string;
  portfolioLinks: Array<{ label: string; type: 'WEBSITE' | 'GITHUB' | 'VIDEO' | 'PRODUCT' | 'OTHER'; url: string }>;
  experience: Array<{ organization: string; title: string; startDate: string; endDate: string; description: string }>;
  projects: Array<{ name: string; description: string; url: string }>;
  status: string;
  appliedAt: string;
  statusHistory: Array<{ status: string; changedAt: string }>;
  interviewDetails: null | {
    scheduledAt?: string | null;
    publicInterviewer?: string;
    interviewDate: string;
    interviewTime: string;
    interviewLocation: string;
    interviewType: string;
    notes: string;
  };
  response: { status: 'PENDING' | 'ACCEPTED' | 'RESCHEDULE_REQUESTED'; respondedAt: string | null; message: string };
}

const client = axios.create({
  baseURL: '/api/recruitment/public/portal',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

export const candidatePortalApi = {
  requestAccess: async (email: string) => (await client.post('/request-access', { email })).data,
  exchange: async (token: string) => (await client.post('/session', { token })).data,
  getApplications: async () => (await client.get<{ success: boolean; data: CandidatePortalApplication[] }>('/applications')).data.data,
  updateProfile: async (jobId: string, candidateId: string, payload: {
    fullName?: string; phone: string; summary: string; skills: string[]; portfolioUrl: string;
    portfolioLinks: CandidatePortalApplication['portfolioLinks'];
    experience: CandidatePortalApplication['experience']; projects: CandidatePortalApplication['projects'];
  }) => (
    await client.patch(`/applications/${jobId}/${candidateId}/profile`, payload)
  ).data.data as CandidatePortalApplication,
  respondToInterview: async (jobId: string, candidateId: string, response: 'ACCEPTED' | 'RESCHEDULE_REQUESTED', message = '', scheduledAt?: string | null) => (
    await client.patch(`/applications/${jobId}/${candidateId}/interview-response`, { response, message, scheduledAt })
  ).data.data as CandidatePortalApplication,
  logout: async () => { await client.post('/logout'); },
};

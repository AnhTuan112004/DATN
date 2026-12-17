/**
 * [Tầng gọi API] Các hàm gọi API Cổng ứng viên (Candidate Portal): xác thực email, xem tiến độ và phản hồi lịch phỏng vấn.
 * @author nat
 */
import axios from 'axios';

export interface CandidatePortalApplication {
  offerReply?: 'ACCEPT' | 'DECLINE';
  deletionRequestedAt?: string;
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
  timeout: 30000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

export type CvDraft = { _id:string; intro:string; savedAt:string };
export const candidatePortalApi = {
  drafts: async (item: CandidatePortalApplication, change?: {intro:string} | {remove:string}) => {
    const path = '/applications/'+item.jobId+'/'+item.candidateId+'/drafts';
    const response = await client.request<{data:CvDraft[]}>({
      method: !change?'GET':'intro' in change?'POST':'DELETE',
      url: change && 'remove' in change ? path+'/'+change.remove : path,
      data: change && 'intro' in change ? change : undefined,
    });
    if(!Array.isArray(response.data.data)) throw new Error('Invalid draft response');
    return response.data.data;
  },
  requestAccess: async (email: string, method: 'otp' | 'link' = 'link') =>
    (await client.post<{ challenge?: string; message: string }>('/request-access', { email, method }, { timeout: 20000 })).data,
  verifyCode: async (email:string, challenge:string, code:string) =>
    client.post('/session', { email, challenge, code }, { timeout: 20000 }),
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
  decide: async (item: CandidatePortalApplication, decision: string) =>
    (await client.patch('/applications/' + item.jobId + '/' + item.candidateId + '/decision', { decision })).data.data as CandidatePortalApplication,
  logout: async () => { await client.post('/logout'); },
};

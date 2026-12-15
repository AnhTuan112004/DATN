/**
 * [Tầng gọi API] Các hàm gọi API tuyển dụng AI (ATS), nộp CV công khai, Smart Fill và trợ lý PeopleAI Career.
 */
import { apiClient } from './client';

export interface CandidateInterviewDetails {
  interviewDate?: string;
  interviewTime?: string;
  interviewLocation?: string;
  interviewType?: string;
  notes?: string;
  scheduledAt?: string;
  scheduledBy?: string;
  publicInterviewer?: string;
}

export interface InterviewSlotSuggestion {
  date: string;
  time: string;
  durationMinutes: number;
}

export interface Candidate {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  cvUrl?: string;
  summary?: string;
  skills?: string[];
  projects?: Array<{ name: string; description: string }>;
  experience?: Array<{ title: string; organization: string }>;
  aiScore: number | null;
  aiSummary: string;
  aiScreening?: {
    score: number | null;
    decision: 'ACCEPTED' | 'REJECTED' | 'NEEDS_REVIEW' | 'PENDING';
    matchedSkills: string[];
    missingSkills: string[];
    strengths: string;
    weaknesses: string;
  };
  interviewDetails?: CandidateInterviewDetails;
  offerReply?: 'ACCEPT' | 'DECLINE';
  deletionRequestedAt?: string;
  candidateResponse?: { status: 'PENDING' | 'ACCEPTED' | 'RESCHEDULE_REQUESTED'; respondedAt?: string | null; message?: string };
  status: string;
  appliedAt: string;
}

export const workModes = { ONSITE: 'Tại văn phòng', HYBRID: 'Kết hợp', REMOTE: 'Từ xa' };
export interface WorkDetails {
  mode?: keyof typeof workModes | '';
  location?: string;
  growth?: string;
}
export const workModeLabel = (mode: WorkDetails['mode']) => {
  if (localStorage.getItem('pi-language')==='en' && location.pathname.startsWith('/careers')) return mode ? {ONSITE:'On site', HYBRID:'Hybrid',REMOTE:'Remote'}[mode] : 'Undisclosed';
  return mode ? workModes[mode] : 'Chưa công bố';
};

export interface JobPosting {
  workDetails?: WorkDetails;
  _id: string;
  title: string;
  departmentId?: { _id: string; name: string };
  jobDescription: string;
  requirements: {
    skills: string[];
    minYearsOfExp: number;
    passingScore: number;
  };
  salaryRange?: { min: number; max: number };
  status: string;
  candidates: Candidate[];
}

export const recruitmentApi = {
  getJobs: async () => {
    const res = await apiClient.get<{ success: boolean; data: JobPosting[] }>('/recruitment/jobs');
    return res.data;
  },

  getInterviewSuggestions: async (jobId: string, excludeCandidateId?: string) => {
    const res = await apiClient.get<{
      success: boolean;
      data: { timezone: string; durationMinutes: number; source: string; suggestions: InterviewSlotSuggestion[] };
    }>(`/recruitment/jobs/${jobId}/interview-suggestions`, {
      params: excludeCandidateId ? { excludeCandidateId } : undefined,
    });
    return res.data;
  },

  updateCandidateStatus: async (
    jobId: string,
    candidateId: string,
    payload: {
      status: string;
      interviewDetails?: CandidateInterviewDetails;
    }
  ) => {
    const res = await apiClient.patch<{ success: boolean; message?: string; data?: any }>(
      `/recruitment/jobs/${jobId}/candidates/${candidateId}/status`,
      payload
    );
    return res.data;
  },

  applyCandidate: async (jobId: string, data: any) => {
    const res = await apiClient.post<{ success: boolean; message?: string; data?: any }>(
      `/recruitment/jobs/${jobId}/apply`,
      data
    );
    return res.data;
  },

  getCvHighlights: async (jobId: string, candidateId: string) => {
    const res = await apiClient.get<{ data: { source: 'external' | 'upload'; excerpts: string[] } }>(
      '/recruitment/jobs/' + jobId + '/candidates/' + candidateId + '/cv-highlights',
    );
    return res.data.data;
  },

  updateWorkDetails: async (id: string, details: WorkDetails) => {
    const res = await apiClient.patch<{ data: Pick<JobPosting, '_id' | 'workDetails'> }>('/recruitment/jobs/' + id + '/work-details', details);
    return res.data.data;
  },

  createJob: async (data: any) => {
    const res = await apiClient.post<{ success: boolean; data: JobPosting }>('/recruitment/jobs', data);
    return res.data;
  },

  deleteCandidate: async (jobId: string, candidateId: string) => {
    const res = await apiClient.delete<{ success: boolean; message?: string }>(
      `/recruitment/jobs/${jobId}/candidates/${candidateId}`
    );
    return res.data;
  },

  toggleJobStatus: async (jobId: string, status?: string) => {
    const res = await apiClient.patch<{ success: boolean; message?: string; data: JobPosting }>(
      `/recruitment/jobs/${jobId}/status`,
      { status }
    );
    return res.data;
  },

  deleteJob: async (jobId: string) => {
    const res = await apiClient.delete<{ success: boolean; message?: string }>(
      `/recruitment/jobs/${jobId}`
    );
    return res.data;
  },
};

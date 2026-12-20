/**
 * [Tuyển dụng & Cổng công khai] Trang Tuyển dụng AI (/recruitment): đăng tin tuyển dụng, sàng lọc CV bằng AI và lên lịch phỏng vấn ứng viên.
 * @author nat
 */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import {
  ChevronRight,
  Plus,
  UserRound,
  X,
  Mail,
  Calendar,
  CalendarDays,
  Send,
  ExternalLink,
  CheckCircle2,
  Trash2,
  AlertTriangle,
  FileText,
  Printer,
  Check,
  Briefcase,
  GraduationCap,
  Globe,
  Lock,
  Unlock,
  Building2,
  Kanban,
  LayoutList,
  List,
  Sparkles,
} from 'lucide-react';
import { EmptyState } from '../components/common/UiStates';
import { CandidateBrief } from '../components/careers/CandidateBrief';
import { WorkDetailsEditor, WorkDetailsFields } from '../components/careers/WorkDetailsEditor';
import type { WorkDetails } from '../api/recruitment';
import { recruitmentApi, Candidate, CandidateInterviewDetails, JobPosting } from '../api/recruitment';
import { departmentsApi } from '../api/departments';
import { apiClient } from '../api/client';
import { DepartmentItem } from '../types/user';
import { downloadInterviewCalendar } from '../utils/interviewCalendar';
import { useDialogA11y } from '../hooks/useDialogA11y';

// Chuẩn hóa ngày theo múi giờ máy, tránh lệch ngày khi tạo lịch phỏng vấn.
const localDateValue = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

// Chuyển mã trạng thái lưu trong dữ liệu thành nhãn tiếng Việt để HR đọc nhanh.
const statusLabel = (status: string) =>
  ({
    OPEN: 'Đang tuyển',
    CLOSED: 'Đã đóng tuyển (Đủ người)',
    SCREENED: 'Đã so khớp từ khóa',
    INTERVIEW: 'Đã mời phỏng vấn',
    OFFER: 'Đề nghị tuyển dụng',
    REJECTED: 'Từ chối',
    APPLIED: 'Chờ xử lý',
  }[status] || status);

// Tính số ngày từ lúc nộp hồ sơ để hiển thị thời điểm ứng tuyển tương đối.
const relativeDate = (date: string) => {
  const days = Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 86400000));
  return days === 0 ? 'Hôm nay' : `${days} ngày trước`;
};

// Chỉ coi điểm hợp lệ khi là số hữu hạn; hồ sơ chưa được AI chấm sẽ hiện “Chưa chấm”.
const hasMatchScore = (score: number | null | undefined): score is number => typeof score === 'number' && Number.isFinite(score);
const scoreLabel = (score: number | null | undefined) => hasMatchScore(score) ? `${score}%` : 'Chưa chấm';
const scoreTone = (score: number | null | undefined) => !hasMatchScore(score)
  ? 'text-muted font-medium'
  : score >= 75
    ? 'text-emerald-700 dark:text-emerald-400 font-black'
    : score >= 50
    ? 'text-amber-700 dark:text-amber-400 font-bold'
    : 'text-rose-700 dark:text-rose-400 font-bold';

// Màu trạng thái giúp phân biệt trực quan hồ sơ bị từ chối, phỏng vấn, đề nghị và đã sàng lọc.
const statusTone = (status: string) => {
  if (status === 'REJECTED') {
    return 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-line font-bold';
  }
  if (status === 'INTERVIEW') {
    return 'bg-primary text-white border border-line font-black';
  }
  if (status === 'OFFER') {
    return 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-line font-black';
  }
  if (status === 'SCREENED') {
    return 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border border-line font-bold';
  }
  return 'bg-surface-2 text-fg border border-line font-medium';
};

// Tải CV qua API có kiểm tra quyền, nhận nội dung nhị phân rồi mở hộp thoại lưu của trình duyệt.
const downloadCandidateCv = async (jobId: string, candidateId: string) => {
  try {
    const response = await apiClient.get(`/recruitment/jobs/${jobId}/candidates/${candidateId}/cv`, { responseType: 'blob' });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'candidate-cv';
    link.click();
    URL.revokeObjectURL(url);
  } catch {
    window.alert('Không tải được CV. Hãy kiểm tra quyền truy cập hoặc thử lại.');
  }
};

// [nat] Component giao diện RecruitmentPage (Recruitment trang giao diện)
export const RecruitmentPage: React.FC = () => {
  const location = useLocation();
  const [loadNotice, setLoadNotice] = useState('');
  const jobRequest = useRef(0);
  // Danh sách vị trí và ứng viên lấy từ backend; selectedJob là vị trí đang xem chi tiết.
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);
  const [loading, setLoading] = useState(true);
  const [departmentError, setDepartmentError] = useState(false);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);

  // Modal Chi tiết & Đánh giá ứng viên
  const [activeCandidate, setActiveCandidate] = useState<Candidate | null>(null);

  // Modal Xem Bản Số Hóa CV Ứng Viên
  const [previewCvCandidate, setPreviewCvCandidate] = useState<Candidate | null>(null);

  // Modal Lên lịch phỏng vấn & Gửi Email
  const [interviewCandidate, setInterviewCandidate] = useState<Candidate | null>(null);
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewTime, setInterviewTime] = useState('09:30 AM');
  const [interviewLocation, setInterviewLocation] = useState('Phòng Họp 502, Tầng 5 - Trụ sở Doanh nghiệp PeopleInsight');
  const [interviewType, setInterviewType] = useState('Trực tiếp tại văn phòng');
  const [interviewNotes, setInterviewNotes] = useState('');
  const [publicInterviewer, setPublicInterviewer] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [interviewSuggestions, setInterviewSuggestions] = useState<Array<{ date: string; time: string; durationMinutes: number }>>([]);
  const [loadingInterviewSuggestions, setLoadingInterviewSuggestions] = useState(false);
  const [interviewSuggestionsError, setInterviewSuggestionsError] = useState('');
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);
  const interviewDialogRef = useRef<HTMLDivElement | null>(null);
  const interviewOpenerRef = useRef<HTMLElement | null>(null);
  const candidateReviewDialogRef = useRef<HTMLDivElement | null>(null);
  const candidateReviewOpenerRef = useRef<HTMLElement | null>(null);
  const candidateReviewWasOpenRef = useRef(false);
  const recruitmentHeadingRef = useRef<HTMLHeadingElement | null>(null);

  // Modal Thêm ứng viên nội bộ
  const [isApplyOpen, setIsApplyOpen] = useState(false);
  const [showScoring, setShowScoring] = useState(false);
  const [skillFilter, setSkillFilter] = useState('');
  // Lọc ứng viên ngay trên danh sách vị trí đang mở; chuỗi rỗng sẽ giữ lại toàn bộ hồ sơ.
  const visibleCandidates = (selectedJob?.candidates || []).filter(c=>!skillFilter.trim() ||
    c.skills?.some(skill=>skill.toLowerCase().includes(skillFilter.trim().toLowerCase())));
  const [candidateViewMode, setCandidateViewMode] = useState<'table' | 'kanban' | 'interviews'>('kanban');
  const [applyTargetJobId, setApplyTargetJobId] = useState('');
  const [applicantName, setApplicantName] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [applicantCVText, setApplicantCVText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [applyMessage, setApplyMessage] = useState<string | null>(null);

  // Modal Tạo Tin Tuyển Dụng Thật
  const [isCreateJobOpen, setIsCreateJobOpen] = useState(false);
  const [newWorkDetails, setNewWorkDetails] = useState<WorkDetails>({});
  const [newJobTitle, setNewJobTitle] = useState('');
  const [newJobDeptId, setNewJobDeptId] = useState('');
  const [newJobDesc, setNewJobDesc] = useState('');
  const [newJobSkills, setNewJobSkills] = useState('');
  const [newJobExp, setNewJobExp] = useState(1);
  const [newJobMinSalary, setNewJobMinSalary] = useState(15000000);
  const [newJobMaxSalary, setNewJobMaxSalary] = useState(25000000);
  const [newJobScore, setNewJobScore] = useState(70);
  const [isCreatingJob, setIsCreatingJob] = useState(false);
  const closeApply = () => {
    setIsApplyOpen(false);
    setApplyMessage(null);
  };
  const applyDialogRef = useDialogA11y<HTMLDivElement>(isApplyOpen, closeApply);
  const scoringDialogRef = useDialogA11y<HTMLDivElement>(showScoring, () => setShowScoring(false));
  const createJobDialogRef = useDialogA11y<HTMLDivElement>(isCreateJobOpen, () => setIsCreateJobOpen(false));

  // Gợi ý lịch chỉ tải khi đã chọn đồng thời một vị trí và một ứng viên để phỏng vấn.
  useEffect(() => {
    const jobId = selectedJob?._id;
    const candidateId = interviewCandidate?._id;
    if (!jobId || !candidateId) {
      setInterviewSuggestions([]);
      setInterviewSuggestionsError('');
      return;
    }

    let active = true;
    setLoadingInterviewSuggestions(true);
    setInterviewSuggestionsError('');
    recruitmentApi.getInterviewSuggestions(jobId, candidateId)
      .then((res) => {
        if (active) setInterviewSuggestions(res.data?.suggestions || []);
      })
      .catch(() => {
        if (active) setInterviewSuggestionsError('Không tải được gợi ý lịch nội bộ. Bạn vẫn có thể tự chọn ngày và giờ.');
      })
      .finally(() => {
        if (active) setLoadingInterviewSuggestions(false);
      });

    return () => { active = false; };
  }, [selectedJob?._id, interviewCandidate?._id]);

  // Tải vị trí và phòng ban song song; mã request ngăn phản hồi cũ ghi đè lần tải mới.
  const fetchJobs = async (target?: { jobId: string; candidateId: string }) => {
    const request = ++jobRequest.current;
    try {
      setLoading(true);
      setLoadNotice('');
      if (target) setActiveCandidate(null);
      const [resJobs, resDepts] = await Promise.all([
        recruitmentApi.getJobs(),
        departmentsApi.getAllDepartments().catch(() => ({ success: false, data: [] })),
      ]);
      if (request !== jobRequest.current) return;
      const available = resDepts.success ? resDepts.data : [];
      setDepartmentError(!resDepts.success);
      setDepartments(available);
      setNewJobDeptId(current => available.some(dept => dept._id === current) ? current : '');
      if (target) {
        const opening = resJobs?.success && resJobs.data?.find(job => job._id === target.jobId);
        const applicant = opening && opening.candidates?.find(candidate => candidate._id === target.candidateId);
        if (opening && applicant) {
          setJobs(resJobs.data);
          setSelectedJob(opening);
          setCandidateViewMode('interviews');
          setActiveCandidate(applicant);
          return;
        }
        setLoadNotice('Hồ sơ trong thông báo không còn khả dụng hoặc bạn không có quyền xem.');
      }
      if (resJobs?.success && resJobs.data?.length) {
        setJobs(resJobs.data);
        if (location.state?.skill && !selectedJob) {
          const skill = String(location.state.skill).toLowerCase();
          setSelectedJob(resJobs.data.find(j=>j.candidates?.some(c=>c.skills?.some(s=>s.toLowerCase().includes(skill)))) || resJobs.data[0]);
        } else if (!selectedJob) {
          setSelectedJob(resJobs.data[0]);
        } else {
          const updatedSelected = resJobs.data.find((j: JobPosting) => j._id === selectedJob._id);
          if (updatedSelected) setSelectedJob(updatedSelected);
          else setSelectedJob(resJobs.data[0]);
        }
      } else {
        setJobs([]);
        setSelectedJob(null);
      }
    } catch {
      if (request === jobRequest.current) setLoadNotice('Không tải được dữ liệu tuyển dụng. Hãy thử lại.');
    } finally {
      if (request === jobRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    if (!interviewCandidate) {
      const opener = interviewOpenerRef.current;
      interviewOpenerRef.current = null;
      if (opener) {
        if (opener.isConnected) opener.focus();
        else recruitmentHeadingRef.current?.focus();
      }
      return;
    }

    const dialog = interviewDialogRef.current;
    if (!dialog) return;
    const firstControl = dialog.querySelector<HTMLElement>('#interview-date');
    if (!dialog.contains(document.activeElement)) firstControl?.focus();

    const onDialogKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (!isSendingEmail) setInterviewCandidate(null);
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onDialogKeyDown);
    return () => document.removeEventListener('keydown', onDialogKeyDown);
  }, [interviewCandidate, isSendingEmail]);

  useEffect(() => {
    if (!activeCandidate) {
      if (!candidateReviewWasOpenRef.current) return;
      candidateReviewWasOpenRef.current = false;
      const opener = candidateReviewOpenerRef.current;
      candidateReviewOpenerRef.current = null;
      if (interviewCandidate || previewCvCandidate) return;
      if (opener?.isConnected && opener !== document.body) opener.focus();
      else if (opener || document.activeElement === document.body) recruitmentHeadingRef.current?.focus();
      return;
    }

    const dialog = candidateReviewDialogRef.current;
    if (!dialog) return;
    candidateReviewWasOpenRef.current = true;
    const activeElement = document.activeElement;
    candidateReviewOpenerRef.current = activeElement instanceof HTMLElement && activeElement !== document.body
      ? activeElement
      : null;
    dialog.querySelector<HTMLElement>('[aria-label="Đóng chi tiết ứng viên"]')?.focus();

    const onDialogKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setActiveCandidate(null);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'))
        .filter((element) => element.getAttribute('aria-hidden') !== 'true' && element.offsetParent !== null);
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onDialogKeyDown);
    return () => document.removeEventListener('keydown', onDialogKeyDown);
  }, [activeCandidate?._id, interviewCandidate?._id, previewCvCandidate?._id]);

  useEffect(() => {
    setSkillFilter(location.state?.skill || '');
    if(location.state?.agenda) setCandidateViewMode('interviews');
    void fetchJobs(location.state?.interview);
    return () => { jobRequest.current++; };
  }, [location.key]);

  // Bật/tắt trạng thái tin tuyển dụng (Đóng tuyển khi đủ người / Mở lại)
  const handleToggleJobStatus = async (job: JobPosting) => {
    const isCurrentlyOpen = job.status === 'OPEN';
    const targetStatus = isCurrentlyOpen ? 'CLOSED' : 'OPEN';
    const confirmText = isCurrentlyOpen
      ? `Bạn có chắc muốn ĐÓNG tuyển dụng cho vị trí "${job.title}"?\n\n(Hệ thống sẽ ghi nhận đã đủ chỉ tiêu nhân sự và chuyển trạng thái tin sang Đã đóng tuyển)`
      : `Bạn có muốn MỞ LẠI tuyển dụng cho vị trí "${job.title}"?`;
    if (!window.confirm(confirmText)) return;

    try {
      await recruitmentApi.toggleJobStatus(job._id, targetStatus);
      await fetchJobs();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Có lỗi khi cập nhật trạng thái tin tuyển dụng.');
    }
  };

  // Gỡ tin tuyển dụng vĩnh viễn (CEO / HR Manager)
  const handleDeleteJob = async (job: JobPosting) => {
    if (
      !window.confirm(
        `⚠️ CẢNH BÁO QUAN TRỌNG:\n\nBạn có chắc chắn muốn GỠ / XÓA VĨNH VIỄN tin tuyển dụng "${job.title}"?\nToàn bộ danh sách ứng viên liên quan sẽ bị xóa khỏi hệ thống.`
      )
    ) {
      return;
    }
    try {
      await recruitmentApi.deleteJob(job._id);
      setSelectedJob(null);
      await fetchJobs();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Có lỗi khi gỡ tin tuyển dụng.');
    }
  };

  // Mở modal lên lịch phỏng vấn
  const handleOpenInterviewModal = (cand: Candidate) => {
    const activeElement = document.activeElement;
    interviewOpenerRef.current = candidateReviewOpenerRef.current ?? (activeElement instanceof HTMLElement ? activeElement : null);
    setInterviewCandidate(cand);
    // Gợi ý ngày phỏng vấn là ngày mai
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const current = cand.status === 'INTERVIEW' ? cand.interviewDetails : undefined;
    setInterviewDate(current?.interviewDate || localDateValue(tomorrow));
    setInterviewTime(current?.interviewTime || '09:30 AM');
    setInterviewType(current?.interviewType || 'Trực tiếp tại văn phòng');
    setInterviewLocation(current?.interviewLocation || '');
    setInterviewNotes(current?.notes || '');
    setPublicInterviewer(current?.publicInterviewer || '');
    setActionSuccessMessage(null);
  };

  const preparationSuggestion = [
    'Bạn vui lòng chuẩn bị một ví dụ thực tế về công việc đã thực hiện' +
      (selectedJob?.requirements?.skills?.length ? ' liên quan đến ' + selectedJob.requirements.skills.slice(0, 2).join(' hoặc ') : '') + '.',
    interviewType.startsWith('Trực tuyến') ? 'Hãy kiểm tra kết nối, camera và micro trước giờ hẹn.' :
      'Vui lòng đến trước giờ hẹn ít phút để làm thủ tục.',
  ].join(' ');

  const askPeopleAIAboutScreening = () => {
    const draft = 'Giải thích cách đọc kết quả so khớp từ khóa ATS-lite: điểm phần trăm được tính thế nào, dữ liệu nào chưa được xác minh, và vì sao không nên dùng điểm này để tự động tuyển hoặc từ chối. Không phân tích hồ sơ hay dữ liệu ứng viên cụ thể.';
    setActiveCandidate(null);
    window.setTimeout(() => window.dispatchEvent(new CustomEvent('peopleai:open', { detail: { draft } })), 0);
  };

  // Xác nhận mời phỏng vấn & Gửi Email
  const handleConfirmInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob || !interviewCandidate) return;

    setIsSendingEmail(true);
    try {
      const res = await recruitmentApi.updateCandidateStatus(
        selectedJob._id,
        interviewCandidate._id,
        {
          status: 'INTERVIEW',
          interviewDetails: {
            interviewDate,
            interviewTime,
            interviewLocation,
            interviewType,
            notes: interviewNotes,
            publicInterviewer: publicInterviewer.trim(),
          },
        }
      );

      if (res?.success) {
        setActionSuccessMessage(res.message || 'Đã lưu lịch phỏng vấn.');
        void fetchJobs();
      }
    } catch (err: any) {
      const timedOut = err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT';
      alert(err.response?.data?.message || (timedOut
        ? 'Máy chủ phản hồi quá chậm. Lịch có thể đã được lưu; hãy tải lại danh sách trước khi gửi lại để tránh gửi trùng thư.'
        : 'Lỗi khi lưu lịch hoặc gửi thư mời phỏng vấn.'));
    } finally {
      setIsSendingEmail(false);
    }
  };

  // Đổi trạng thái nhanh (REJECTED / OFFER / APPLIED / SCREENED)
  const handleQuickStatusChange = async (candidateId: string, status: string, candScore?: number | null) => {
    if (!selectedJob) return;
    const passingScore = selectedJob.requirements?.passingScore || 70;
    if (status === 'OFFER' && hasMatchScore(candScore) && candScore < passingScore) {
      const confirmSpecial = window.confirm(
        `⚠️ Xác nhận quyết định tuyển dụng:\n\nHồ sơ hiện có ${candScore}% từ khóa được tìm thấy (ngưỡng tham khảo ${passingScore}%). Kết quả này không đánh giá năng lực thực tế.\n\nBạn vẫn muốn chuyển hồ sơ sang Đề nghị tuyển dụng (OFFER) không?`
      );
      if (!confirmSpecial) return;
    }

    try {
      await recruitmentApi.updateCandidateStatus(selectedJob._id, candidateId, { status });
      await fetchJobs();
      if (activeCandidate?._id === candidateId) {
        setActiveCandidate((prev) => (prev ? { ...prev, status } : null));
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Có lỗi khi cập nhật trạng thái.');
    }
  };

  // Xóa hồ sơ ứng viên
  const handleDeleteCandidate = async (candidateId: string, candidateName: string) => {
    if (!selectedJob) return;
    if (!window.confirm(`Bạn có chắc chắn muốn xóa vĩnh viễn hồ sơ ứng viên "${candidateName}" không?`)) {
      return;
    }
    try {
      await recruitmentApi.deleteCandidate(selectedJob._id, candidateId);
      if (activeCandidate?._id === candidateId) {
        setActiveCandidate(null);
      }
      await fetchJobs();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Có lỗi khi xóa ứng viên.');
    }
  };

  // Thêm ứng viên mới nội bộ
  const openApply = (jobId = selectedJob?._id || '') => {
    setApplyTargetJobId(jobId);
    setIsApplyOpen(true);
  };
  const handleApplyCandidate = async (event: React.FormEvent) => {
    event.preventDefault();
    const jobId = applyTargetJobId || selectedJob?._id;
    if (!jobId || !applicantName || !applicantEmail) return;

    try {
      setSubmitting(true);
      setApplyMessage(null);
      const res = await recruitmentApi.applyCandidate(jobId, {
        fullName: applicantName,
        email: applicantEmail,
        phone: applicantPhone,
        summary: applicantCVText,
        experience: applicantCVText,
      });

      if (res?.success) {
        setApplyMessage('Đã tiếp nhận hồ sơ. Hệ thống đã đối chiếu từ khóa sơ bộ; HR sẽ xem xét hồ sơ.');
        await fetchJobs();
        setApplicantName('');
        setApplicantEmail('');
        setApplicantPhone('');
        setApplicantCVText('');
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Lỗi thêm ứng viên.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateNewJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJobTitle.trim() || !newJobDeptId || isCreatingJob) return;
    if (newJobMinSalary < 0 || newJobMaxSalary < newJobMinSalary) return;
    setIsCreatingJob(true);
    try {
      const skillsArr = newJobSkills.split(',').map((s) => s.trim()).filter(Boolean);
      await recruitmentApi.createJob({
        title: newJobTitle.trim(),
        workDetails: newWorkDetails,
        departmentId: newJobDeptId,
        jobDescription: newJobDesc.trim() || 'Tuyển dụng nhân sự cho dự án mới.',
        requirements: {
          skills: skillsArr.length ? skillsArr : ['Chuyên môn'],
          minYearsOfExp: Number(newJobExp),
          passingScore: Number(newJobScore),
        },
        salaryRange: {
          min: Number(newJobMinSalary),
          max: Number(newJobMaxSalary),
        },
        status: 'OPEN',
      });
      await fetchJobs();
      setIsCreateJobOpen(false);
      setNewJobTitle('');
      setNewWorkDetails({});
      setNewJobDesc('');
      setNewJobSkills('');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Lỗi khi tạo tin tuyển dụng.');
    } finally {
      setIsCreatingJob(false);
    }
  };

  // Bố cục chính: thanh tiêu đề, danh sách vị trí, bảng ứng viên và các hộp thoại thao tác.
  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-14 font-sans select-none animate-fadeIn text-fg">
      {loadNotice && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm">
        {loadNotice}
        <button type="button" className="min-h-11 px-3 font-semibold text-primary" onClick={() => void fetchJobs(location.state?.interview)}>Thử lại</button>
      </div>}
      {/* Header - Asymmetric Text Dominant */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-line">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted bg-surface-2 border border-line px-2 py-0.5 rounded shadow-xs">
              Tuyển dụng · Hỗ trợ sàng lọc CV
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-surface-2 text-fg border border-line font-mono font-bold">
              CEO &amp; HR
            </span>
          </div>
          <h1 id="recruitment-page-title" ref={recruitmentHeadingRef} tabIndex={-1} className="text-2xl font-bold text-fg tracking-tight flex items-center gap-2 font-display">
            <span>Quản trị tuyển dụng &amp; So khớp kỹ năng</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted max-w-2xl leading-relaxed font-medium">
            Theo dõi vị trí đang tuyển và kết quả so khớp từ khóa trong hồ sơ. Điểm số chỉ hỗ trợ HR xem xét; kinh nghiệm và năng lực cần được đánh giá riêng.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <a
            href="/landing#jobs"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-black bg-surface hover:bg-surface-2 text-fg border border-line shadow-sm transition cursor-pointer"
            title="Mở Cổng thông tin nghề nghiệp công khai để ứng viên nộp hồ sơ"
          >
            <Globe className="w-4 h-4 text-accent" />
            <span>Cổng tuyển dụng ngoài</span>
            <ExternalLink className="w-3 h-3 text-muted" />
          </a>
          <button
            onClick={() => setIsCreateJobOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-black bg-surface hover:bg-surface-2 text-fg border border-line shadow-sm transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-accent" strokeWidth={2.5} />
            <span>Tạo tin tuyển dụng</span>
          </button>
          <button
            onClick={() => openApply()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-black bg-primary text-white border border-line shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4 text-current" strokeWidth={2.5} />
            <span>Thêm ứng viên</span>
          </button>
        </div>
      </div>

      {/* Main Content Layout */}
      {/* Cột trái chọn vị trí tuyển dụng; cột phải hiển thị vị trí đang chọn và ứng viên. */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-5">
        {/* Cột trái: Danh sách vị trí tuyển dụng */}
        {/* Thao tác tạo, chọn, đóng/mở hoặc xóa vị trí tuyển dụng nằm trong danh sách này. */}
        <aside className="bg-surface rounded-2xl border border-line shadow-sm p-3.5 h-fit space-y-2">
          <div className="px-2 py-1.5 text-xs font-black text-fg uppercase tracking-wider flex items-center justify-between font-display">
            <span>Vị trí tuyển dụng ({jobs.length})</span>
            {jobs.some((j) => j.status === 'CLOSED') && (
              <span className="text-[10px] text-muted font-normal font-sans">Có tin đã đóng</span>
            )}
          </div>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-xl bg-surface-2 animate-pulse border border-line" />
              ))}
            </div>
          ) : (
            jobs.map((job) => {
              const active = selectedJob?._id === job._id;
              const candCount = job.candidates?.length || 0;
              const interviewCount = (job.candidates || []).filter((c) => c.status === 'INTERVIEW').length;
              const isClosed = job.status === 'CLOSED';

              return (
                <button
                  key={job._id}
                  onClick={() => setSelectedJob(job)}
                  className={`w-full text-left p-3.5 rounded-xl transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border border-line text-fg font-black shadow-sm translate-x-1'
                      : 'bg-surface border border-line hover:bg-surface-2 text-fg shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="text-xs font-bold leading-5 line-clamp-1">{job.title}</div>
                    {isClosed ? (
                      <span className="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded bg-surface-2 border border-line text-muted">
                        ĐÃ ĐÓNG
                      </span>
                    ) : (
                      <span className="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded bg-primary text-white border border-line">
                        MỞ
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted font-medium">
                    <span className="line-clamp-1">{job.departmentId?.name || 'Phòng ban'}</span>
                    <span
                      className={`font-mono px-2 py-0.5 rounded-lg border border-line text-[10px] font-black ${
                        candCount > 0 ? 'bg-surface-2 text-fg shadow-xs' : 'bg-surface text-muted'
                      }`}
                    >
                      {candCount} hồ sơ {interviewCount > 0 && `(${interviewCount} PV)`}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </aside>

        {/* Cột phải: Chi tiết vị trí & Danh sách ứng viên đã lọc */}
        {/* Chi tiết tin tuyển dụng và các chế độ xem hồ sơ: bảng, Kanban hoặc lịch phỏng vấn. */}
        <section className="bg-surface min-w-0 rounded-2xl border border-line shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 rounded-xl bg-surface-2 animate-pulse border border-line" />
              ))}
            </div>
          ) : selectedJob ? (
            <>
              {/* Banner Vị trí Tuyển Dụng */}
              <div className="p-6 border-b border-line bg-surface space-y-4">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div className="space-y-1.5 max-w-xl">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold bg-surface-2 text-fg border border-line">
                        <Building2 className="w-3.5 h-3.5 text-accent" />
                        {selectedJob.departmentId?.name || 'Phòng ban'}
                      </span>
                      {selectedJob.status === 'OPEN' ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary text-white text-xs font-black border border-line shadow-sm">
                          <Check className="w-3.5 h-3.5 text-fg" />
                          Đang tuyển dụng
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-2 text-muted text-xs font-black border border-line shadow-sm">
                          <Lock className="w-3.5 h-3.5 text-muted" />
                          Đã đóng tuyển (Đủ người)
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl font-black text-fg font-display">{selectedJob.title}</h2>
                    <p className="text-xs text-muted leading-relaxed font-medium">
                      {selectedJob.jobDescription}
                    </p>
                  </div>

                  {/* Các nút quản trị tuyển dụng của CEO & HR Manager */}
                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <a
                      href="/landing#jobs"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-line bg-surface hover:bg-surface-2 text-fg shadow-sm transition cursor-pointer"
                      title="Xem tin này hiển thị trên Cổng tuyển dụng công khai"
                    >
                      <Globe className="w-3.5 h-3.5 text-accent" />
                      <span>Cổng ứng viên</span>
                      <ExternalLink className="w-3 h-3 text-muted" />
                    </a>

                    {selectedJob.status === 'OPEN' ? (
                      <button
                        type="button"
                        onClick={() => handleToggleJobStatus(selectedJob)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black border border-line bg-amber-400 text-fg hover:bg-amber-500 shadow-sm transition cursor-pointer"
                        title="Đóng nhận hồ sơ vị trí này khi đã tuyển đủ người"
                      >
                        <Lock className="w-3.5 h-3.5 text-fg" />
                        <span>Đóng tuyển (Đủ người)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleJobStatus(selectedJob)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black border border-line bg-primary text-white hover:bg-primary/90 shadow-sm transition cursor-pointer"
                        title="Mở lại đợt tuyển dụng cho vị trí này"
                      >
                        <Unlock className="w-3.5 h-3.5 text-fg" />
                        <span>Mở lại tuyển</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDeleteJob(selectedJob)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-line bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 shadow-sm transition cursor-pointer"
                      title="Gỡ vĩnh viễn tin tuyển dụng này khỏi hệ thống"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      <span className="hidden sm:inline">Gỡ tin</span>
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-fg">Kỹ năng yêu cầu:</span>
                    {(selectedJob.requirements?.skills ?? []).map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-0.5 rounded-lg border border-line text-[11px] font-bold bg-surface-2 text-fg shadow-xs"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-3">
                    {selectedJob.salaryRange && (
                      <span className="font-bold font-mono text-fg bg-surface-2 px-2.5 py-1 rounded-xl border border-line shadow-xs">
                        💰 {selectedJob.salaryRange.min.toLocaleString('vi-VN')} - {selectedJob.salaryRange.max.toLocaleString('vi-VN')} đ
                      </span>
                    )}
                    <span className="px-3 py-1 rounded-xl bg-primary text-white font-mono font-black text-xs border border-line shadow-sm">
                      Ngưỡng từ khóa: {selectedJob.requirements.passingScore}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-4 sm:px-6">
                <WorkDetailsEditor key={selectedJob._id} job={selectedJob} onSaved={result => {
                  setJobs(current => current.map(job => job._id === result._id ? { ...job, ...result } : job));
                  setSelectedJob(current => current?._id === result._id ? { ...current, ...result } : current);
                }} />
              </div>
              {/* Bảng Danh Sách Ứng Viên */}
              <div className="p-4 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-fg uppercase tracking-wider font-display">
                    Danh sách ứng viên ({visibleCandidates.length})
                  </h3>
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center p-0.5 rounded-xl bg-surface-2 border border-line">
                      <button
                        type="button"
                        onClick={() => setCandidateViewMode('table')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition ${
                          candidateViewMode === 'table' ? 'bg-surface text-fg shadow-xs' : 'text-muted hover:text-fg'
                        }`}
                      >
                        <LayoutList className="w-3.5 h-3.5" />
                        Bảng
                      </button>
                      <button
                        type="button"
                        onClick={() => setCandidateViewMode('kanban')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition ${
                          candidateViewMode === 'kanban' ? 'bg-surface text-primary shadow-xs' : 'text-muted hover:text-fg'
                        }`}
                      >
                        <Kanban className="w-3.5 h-3.5" />
                        Kanban
                      </button>
                      <button
                        type="button"
                        onClick={() => setCandidateViewMode('interviews')}
                        aria-pressed={candidateViewMode === 'interviews'}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition ${
                          candidateViewMode === 'interviews' ? 'bg-surface text-primary shadow-xs' : 'text-muted hover:text-fg'
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        Phỏng vấn
                      </button>
                    </div>
                    <button
                      onClick={() => setShowScoring(true)}
                      className="text-xs text-accent hover:underline font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <span>Quy tắc so khớp từ khóa</span>
                    </button>
                  </div>
                </div>

                <label className="mb-4 block text-sm">Lọc theo kỹ năng trong vị trí này
                  <input className="app-input ml-2 max-w-full" placeholder="Ví dụ · React" value={skillFilter} onChange={e=>setSkillFilter(e.target.value)}/>
                </label>
                {/* Lịch có giao diện riêng; bảng và Kanban dùng cùng danh sách đã lọc kỹ năng. */}
                {visibleCandidates.length ? (
                  candidateViewMode === 'interviews' ? <InterviewAgenda candidates={visibleCandidates} onSelect={setActiveCandidate} /> : <>
                    {/* Giao diện điện thoại: hiển thị dạng thẻ xếp dọc */}
                    <div className="space-y-3 sm:hidden">
                      {visibleCandidates.map((cand) => {
                        const passingScore = selectedJob.requirements?.passingScore || 70;
                        const score = hasMatchScore(cand.aiScore) ? cand.aiScore : null;
                        const hasScore = score !== null;
                        const meetsThreshold = score !== null && score >= passingScore;

                        return (
                          <div
                            key={cand._id}
                            onClick={() => setActiveCandidate(cand)}
                            className="p-4 rounded-2xl bg-surface border border-line space-y-3 border-l-4 cursor-pointer hover:bg-surface-2 transition shadow-sm"
                            style={{
                              borderLeftColor: meetsThreshold ? '#10b981' : hasScore ? '#f59e0b' : '#94a3b8',
                            }}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h4 className="font-black text-sm text-fg font-display">{cand.fullName}</h4>
                                <p className="text-xs text-muted font-mono">{cand.email}</p>
                                {cand.phone && <p className="text-[11px] text-muted font-mono">{cand.phone}</p>}
                              </div>
                              <div className="text-right shrink-0">
                                <span className={`text-base font-black font-mono ${scoreTone(cand.aiScore)}`}>{scoreLabel(cand.aiScore)}</span>
                                <span className="block text-[10px] text-muted font-bold">Từ khóa</span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-xs pt-2 border-t border-line">
                              <div>
                                {!hasScore ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-surface-2 text-muted border border-line">Chưa đủ dữ liệu</span>
                                ) : meetsThreshold ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black bg-primary text-white border border-line shadow-xs">
                                    <Check className="w-3 h-3 text-current" /> Đạt ngưỡng từ khóa
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-400/15 text-amber-800 border border-line shadow-xs">
                                    <AlertTriangle className="w-3 h-3" /> HR cần xem xét
                                  </span>
                                )}
                              </div>
                              <div>
                                {cand.status === 'INTERVIEW' ? (
                                  <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-primary text-white border border-line shadow-xs">
                                    Đã mời PV
                                  </span>
                                ) : cand.status === 'REJECTED' ? (
                                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-surface-2 text-muted border border-line">
                                    Đã từ chối
                                  </span>
                                ) : cand.status === 'OFFER' ? (
                                  <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-line shadow-xs">
                                    Đã chốt tuyển
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold text-fg bg-surface-2 border border-line">
                                    Chờ HR xem xét
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
                              {cand.status !== 'INTERVIEW' && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenInterviewModal(cand);
                                  }}
                                  className="px-3 py-1.5 rounded-xl text-xs font-black bg-primary text-white border border-line shadow-sm cursor-pointer hover:translate-x-0.5 hover:translate-y-0.5 transition"
                                >
                                  Mời PV
                                </button>
                              )}
                              <button
                                type="button"
                                aria-label={`Xem chi tiết hồ sơ ${cand.fullName}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveCandidate(cand);
                                }}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold border border-line hover:bg-surface-2 text-fg shadow-sm cursor-pointer transition"
                              >
                                Chi tiết
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop View: Kanban Pipeline (Hình E1) hoặc Full Data Table */}
                    {/* Kanban gom hồ sơ theo trạng thái tuyển dụng để HR theo dõi tiến độ từng người. */}
                    {candidateViewMode === 'kanban' ? (
                      <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {[
                          { key: 'APPLIED', title: 'Hồ sơ mới', dot: 'bg-slate-400', tone: 'text-fg' },
                          { key: 'SCREENED', title: 'Đạt ngưỡng từ khóa', dot: 'bg-[#635BFF]', tone: 'text-primary' },
                          { key: 'INTERVIEW', title: 'Phỏng vấn', dot: 'bg-amber-500', tone: 'text-amber-600 dark:text-amber-400' },
                          { key: 'OFFER', title: 'Đã tuyển', dot: 'bg-emerald-500', tone: 'text-emerald-600 dark:text-emerald-400' },
                        ].map((col) => {
                          const colItems = (visibleCandidates).filter((c) => c.status === col.key);
                          return (
                            <div key={col.key} className="rounded-2xl border border-line bg-surface-2/60 p-3.5 space-y-3 min-h-[280px]">
                              <div className="flex items-center justify-between px-1">
                                <span className={`inline-flex items-center gap-2 text-xs font-bold ${col.tone}`}>
                                  <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                                  {col.title}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-surface border border-line text-[11px] font-mono font-bold text-muted">
                                  {colItems.length}
                                </span>
                              </div>
                              <div className="space-y-2.5">
                                {colItems.length === 0 ? (
                                  <div className="py-8 text-center text-[11px] text-muted border border-dashed border-line rounded-xl">
                                    Trống
                                  </div>
                                ) : (
                                  colItems.map((cand) => {
                                    const score = hasMatchScore(cand.aiScore) ? cand.aiScore : null;
                                    const hasScore = score !== null;
                                    const barColor = !hasScore
                                      ? 'bg-slate-300'
                                      : score >= 85
                                        ? 'bg-emerald-500'
                                        : score >= 65
                                        ? 'bg-[#635BFF]'
                                        : 'bg-amber-500';
                                    return (
                                      <div
                                        key={cand._id}
                                        className="p-3.5 rounded-2xl bg-surface border border-line hover:border-primary/50 shadow-xs space-y-2.5 transition"
                                      >
                                        <div className="flex items-center gap-2.5">
                                          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                                            {(cand.fullName || 'U').charAt(0).toUpperCase()}
                                          </div>
                                          <div className="min-w-0 flex-1">
                                            <button
                                              type="button"
                                              aria-label={`Xem chi tiết hồ sơ ${cand.fullName}`}
                                              onClick={() => setActiveCandidate(cand)}
                                              className="block max-w-full truncate text-left text-xs font-bold text-fg hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                                            >{cand.fullName}</button>
                                            <div className="text-[10px] text-muted font-mono truncate">{cand.email}</div>
                                          </div>
                                        </div>

                                        {/* Điểm khớp từ khóa minh bạch, không phải khuyến nghị tuyển dụng tự động */}
                                        <div className="space-y-1">
                                          <div className="flex items-center justify-between text-[10px]">
                                            <span className="text-muted font-medium">So khớp từ khóa</span>
                                            <span className={`font-mono font-bold ${scoreTone(cand.aiScore)}`}>
                                              {scoreLabel(cand.aiScore)}
                                            </span>
                                          </div>
                                          <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
                                            <div
                                              className={`h-full rounded-full ${barColor}`}
                                              style={{ width: `${score !== null ? Math.min(100, Math.max(0, score)) : 0}%` }}
                                            />
                                          </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-line/60">
                                          <span className="text-[10px] text-muted">{relativeDate(cand.appliedAt)}</span>
                                          <div className="flex items-center gap-1">
                                            {col.key !== 'INTERVIEW' && col.key !== 'OFFER' && (
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleOpenInterviewModal(cand);
                                                }}
                                                className="px-2 py-0.5 rounded-md bg-primary text-on-primary text-[10px] font-semibold cursor-pointer"
                                              >
                                                Mời PV
                                              </button>
                                            )}
                                            {col.key === 'INTERVIEW' && (
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleQuickStatusChange(cand._id, 'OFFER', cand.aiScore);
                                                }}
                                                className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-semibold cursor-pointer"
                                              >
                                                Đề nghị
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                    <div className="hidden sm:block overflow-x-auto border border-line rounded-2xl bg-surface shadow-sm">
                      {/* Bảng cho phép so sánh điểm AI, thông tin ứng viên và thao tác trên từng hồ sơ. */}
                      <table className="w-full text-xs">
                        <thead className="bg-surface-2 border-b border-line text-left font-black text-fg uppercase tracking-wider text-[11px]">
                          <tr>
                            <th className="py-3 px-3.5 whitespace-nowrap">Ứng viên</th>
                            <th className="py-3 px-2.5 whitespace-nowrap">So khớp từ khóa</th>
                            <th className="py-3 px-2 whitespace-nowrap">Kết quả sơ bộ</th>
                            <th className="py-3 px-2 whitespace-nowrap">Trạng thái</th>
                            <th className="py-3 px-3.5 text-right whitespace-nowrap">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y-2 divide-line bg-surface">
                          {visibleCandidates.map((cand) => {
                            const passingScore = selectedJob.requirements?.passingScore || 70;
                            const score = hasMatchScore(cand.aiScore) ? cand.aiScore : null;
                            const hasScore = score !== null;
                            const meetsThreshold = score !== null && score >= passingScore;

                            return (
                              <tr
                                key={cand._id}
                                className="hover:bg-surface-2/60 transition-colors group"
                              >
                                <td className={`py-3 px-3.5 border-l-4 ${meetsThreshold ? 'border-l-emerald-500' : hasScore ? 'border-l-amber-400' : 'border-l-slate-300'}`}>
                                  <div className="font-black text-fg group-hover:text-accent transition-colors text-xs sm:text-sm flex items-center gap-1 font-display">
                                    <button type="button" aria-label={`Xem chi tiết hồ sơ ${cand.fullName}`} onClick={() => setActiveCandidate(cand)} className="truncate max-w-[170px] text-left hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">{cand.fullName}</button>
                                    <ChevronRight className="w-3.5 h-3.5 text-muted group-hover:text-accent transition-transform group-hover:translate-x-0.5 shrink-0" />
                                  </div>
                                  <div className="text-[11px] text-muted font-mono truncate max-w-[190px]">{cand.email}</div>
                                  <div className="text-[10px] text-muted font-mono mt-0.5">
                                    {cand.phone ? `${cand.phone} • ` : ''}Nộp: {relativeDate(cand.appliedAt)}
                                  </div>
                                </td>

                                <td className="py-3 px-2.5">
                                  <div className={`text-sm font-mono font-black ${scoreTone(cand.aiScore)}`}>{scoreLabel(cand.aiScore)}</div>
                                  <div className="text-[10px] text-muted line-clamp-1 max-w-[110px] font-medium" title={cand.aiSummary}>
                                    {cand.aiSummary || 'Chưa có kết quả đối chiếu'}
                                  </div>
                                </td>

                                {/* Ngưỡng từ khóa chỉ mang tính tham khảo; quyết định tuyển dụng thuộc về HR */}
                                <td className="py-3 px-2 whitespace-nowrap">
                                  {!hasScore ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-surface-2 text-muted border border-line">Chưa đủ dữ liệu</span>
                                  ) : meetsThreshold ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-black bg-primary text-white border border-line shadow-xs">
                                      <Check className="w-3 h-3 text-current" />
                                      <span>Đạt ngưỡng từ khóa</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-400/15 text-amber-800 border border-line shadow-xs">
                                      <AlertTriangle className="w-3 h-3" />
                                      <span>HR cần xem xét</span>
                                    </span>
                                  )}
                                </td>

                                {/* Trạng thái xử lý thực tế của HR */}
                                <td className="py-3 px-2 whitespace-nowrap">
                                  {cand.status === 'INTERVIEW' ? (
                                    <div className="space-y-0.5">
                                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-black bg-primary text-white border border-line shadow-xs">
                                        <Calendar className="w-3 h-3 text-current" />
                                        Đã mời PV
                                      </span>
                                      {cand.interviewDetails?.interviewDate && (
                                        <div className="text-[10px] text-muted font-mono font-medium">
                                          {cand.interviewDetails.interviewTime}
                                        </div>
                                      )}
                                    </div>
                                  ) : cand.status === 'REJECTED' ? (
                                    <span className="inline-flex px-2.5 py-1 rounded-lg text-[11px] font-bold bg-surface-2 text-muted border border-line">
                                      Đã từ chối
                                    </span>
                                  ) : cand.status === 'OFFER' ? (
                                    <span className="inline-flex px-2.5 py-1 rounded-lg text-[11px] font-black bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-line shadow-xs">
                                      Đã chốt tuyển
                                    </span>
                                  ) : (
                                    <span className="inline-flex px-2.5 py-1 rounded-lg text-[11px] font-bold text-fg bg-surface-2 border border-line">
                                      Chờ HR xem xét
                                    </span>
                                  )}
                                </td>

                                {/* Thao tác của HR: Mời, Từ chối, Xem chi tiết, Xóa */}
                                <td className="py-3 px-3.5 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                                    {cand.status !== 'INTERVIEW' && cand.status !== 'REJECTED' && cand.status !== 'OFFER' && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleOpenInterviewModal(cand);
                                        }}
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-black bg-primary text-white border border-line shadow-xs hover:translate-x-0.5 hover:translate-y-0.5 transition cursor-pointer"
                                        title="Gửi thư mời phỏng vấn"
                                      >
                                        <Mail className="w-3 h-3 text-current" />
                                        <span>Mời PV</span>
                                      </button>
                                    )}

                                    {cand.status !== 'REJECTED' && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                      handleQuickStatusChange(cand._id, 'REJECTED', cand.aiScore);
                                        }}
                                        className="px-2 py-1 rounded-lg text-[11px] font-bold border border-line text-rose-700 bg-rose-500/10 hover:bg-rose-500/20 shadow-xs transition cursor-pointer"
                                        title="Từ chối hồ sơ này"
                                      >
                                        Từ chối
                                      </button>
                                    )}

                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setActiveCandidate(cand);
                                      }}
                                      className="px-2 py-1 rounded-lg text-[11px] font-bold border border-line hover:bg-surface-2 text-fg shadow-xs transition cursor-pointer"
                                      title="Xem hồ sơ và kết quả so khớp từ khóa"
                                    >
                                      Chi tiết
                                    </button>

                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteCandidate(cand._id, cand.fullName);
                                      }}
                                      className="p-1 rounded-lg border border-line hover:bg-rose-500/20 text-muted hover:text-rose-600 shadow-xs transition cursor-pointer"
                                      title="Xóa vĩnh viễn hồ sơ này"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    )}
                  </>
                ) : (
                  <EmptyState
                    icon={<UserRound className="w-6 h-6" />}
                    title="Chưa có ứng viên nộp hồ sơ"
                    description='Ứng viên có thể nộp CV trực tiếp tại Cổng thông tin tuyển dụng công khai hoặc HR thêm thủ công bằng nút "Thêm ứng viên".'
                  />
                )}
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-sm text-[var(--text-muted)]">
              Vui lòng chọn một vị trí tuyển dụng ở cột bên trái.
            </div>
          )}
        </section>
      </div>

      {/* Modal 1: Lên Lịch Phỏng Vấn & Tự Động Gửi Email */}
      {interviewCandidate && selectedJob && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn" role="dialog" aria-modal="true" aria-labelledby="interview-dialog-title">
          <div ref={interviewDialogRef} className="bg-surface border border-line rounded-3xl max-w-lg w-full max-h-[calc(100dvh-2rem)] shadow-md overflow-hidden flex flex-col text-xs text-fg [overflow-wrap:anywhere]">
            <div className="px-6 py-4 border-b border-line bg-surface flex items-center justify-between">
              <div>
                <h3 id="interview-dialog-title" className="text-base font-black text-fg font-display">Lên lịch & Gửi email mời phỏng vấn</h3>
                <div className="text-xs text-muted font-bold mt-0.5">
                  Ứng viên: <span className="text-fg">{interviewCandidate.fullName}</span> ({interviewCandidate.email})
                </div>
              </div>
              <button
                type="button"
                aria-label={'\u0110\u00f3ng bi\u1ec3u m\u1eabu l\u00ean l\u1ecbch ph\u1ecfng v\u1ea5n'}
                disabled={isSendingEmail}
                onClick={() => setInterviewCandidate(null)}
                className="p-1.5 text-fg hover:bg-surface-2 border border-line rounded-xl transition cursor-pointer shadow-sm disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form lưu lịch phỏng vấn; các gợi ý bên dưới đến từ dịch vụ lịch nội bộ. */}
            <form onSubmit={handleConfirmInterview} className="min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
              {actionSuccessMessage ? (
                <div role="status" aria-live="polite" className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-line text-fg text-center space-y-2 py-6 shadow-sm">
                  <CheckCircle2 className="w-10 h-10 text-fg mx-auto" />
                  <div className="font-black text-base text-fg font-display">Đã lưu lịch phỏng vấn</div>
                  <p className="text-xs leading-relaxed text-fg font-medium">{actionSuccessMessage}</p>
                  <button type="button" autoFocus className="min-h-11 rounded-xl border border-line bg-surface px-4 text-sm font-semibold" onClick={() => setInterviewCandidate(null)}>Hoàn tất</button>
                </div>
              ) : (
                <>
                  <div className="p-3.5 rounded-2xl bg-surface-2 border border-line text-fg leading-relaxed font-medium shadow-sm">
                    {interviewCandidate.status === 'INTERVIEW' ? 'Lịch mới sẽ thay lịch hiện tại và cần ứng viên xác nhận lại.' : 'Hồ sơ sẽ chuyển sang bước phỏng vấn.'} Thư mời sẽ được gửi đến <strong>{interviewCandidate.email}</strong>.
                    {interviewCandidate.candidateResponse?.status === 'RESCHEDULE_REQUESTED' && <p className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere]">Đề nghị của ứng viên · {interviewCandidate.candidateResponse.message || 'Vui lòng đổi lịch'}</p>}
                  </div>

                  {/* Chọn một khung giờ AI gợi ý sẽ điền ngày, giờ và thời lượng vào biểu mẫu. */}
                  <section className="rounded-2xl border border-line bg-surface-2 p-3.5" aria-labelledby="interview-suggestions-title">
                    <div id="interview-suggestions-title" className="text-sm font-bold text-fg">Khung giờ gợi ý · 60 phút</div>
                    <p className="mt-1 text-xs leading-relaxed text-muted">Dựa trên các buổi phỏng vấn đã lưu trong hệ thống. Lịch ngoài PeopleInsight chưa được đồng bộ; hãy kiểm tra lịch người phỏng vấn trước khi gửi.</p>
                    {loadingInterviewSuggestions ? (
                      <p className="mt-2 text-xs text-muted" role="status">Đang kiểm tra lịch nội bộ…</p>
                    ) : interviewSuggestionsError ? (
                      <p className="mt-2 text-xs text-amber-800 dark:text-amber-300" role="status">{interviewSuggestionsError}</p>
                    ) : interviewSuggestions.length ? (
                      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Chọn một khung giờ gợi ý">
                        {interviewSuggestions.map((slot) => {
                          const selected = interviewDate === slot.date && interviewTime === slot.time;
                          const dateLabel = new Date(`${slot.date}T12:00:00`).toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' });
                          return (
                            <button
                              key={`${slot.date}-${slot.time}`}
                              type="button"
                              aria-pressed={selected}
                              disabled={isSendingEmail}
                              onClick={() => { setInterviewDate(slot.date); setInterviewTime(slot.time); }}
                              className={`min-h-10 rounded-xl border px-3 py-2 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${selected ? 'border-primary bg-primary text-white' : 'border-line bg-surface text-fg hover:border-primary/50'}`}
                            >
                              {dateLabel} · {slot.time}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-muted" role="status">Chưa tìm thấy khung giờ trống trong lịch nội bộ 3 tuần tới. Bạn vẫn có thể nhập lịch phù hợp.</p>
                    )}
                  </section>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="interview-date" className="font-bold text-fg">Ngày phỏng vấn <span className="text-rose-500">*</span></label>
                      <input
                        id="interview-date"
                        type="date"
                        min={localDateValue(new Date())}
                        required
                        value={interviewDate}
                        onChange={(e) => setInterviewDate(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-fg focus:outline-none focus:border-accent font-bold shadow-sm cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="interview-time" className="font-bold text-fg">Giờ phỏng vấn <span className="text-rose-500">*</span></label>
                      <input
                        id="interview-time"
                        type="text"
                        required
                        value={interviewTime}
                        onChange={(e) => setInterviewTime(e.target.value)}
                        placeholder="Ví dụ: 09:30 AM"
                        className="w-full px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-fg focus:outline-none focus:border-accent font-bold shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="interview-type" className="font-bold text-fg">Hình thức phỏng vấn</label>
                    <select
                      id="interview-type"
                      value={interviewType}
                      onChange={(e) => setInterviewType(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-fg focus:outline-none focus:border-accent font-medium shadow-sm cursor-pointer"
                    >
                      <option value="Trực tiếp tại văn phòng">Trực tiếp tại văn phòng công ty</option>
                      <option value="Trực tuyến qua Google Meet">Trực tuyến qua Google Meet / Zoom</option>
                      <option value="Phỏng vấn chuyên sâu vòng 2">Phỏng vấn chuyên sâu vòng 2 cùng Ban Giám Đốc</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="interview-location" className="font-bold text-fg">Địa điểm / Link phỏng vấn</label>
                    <input
                      id="interview-location"
                      type="text"
                      required
                      value={interviewLocation}
                      onChange={(e) => setInterviewLocation(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-fg focus:outline-none focus:border-accent font-medium shadow-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="interview-public-name" className="font-bold text-fg">Người phỏng vấn (tùy chọn)</label>
                    <input id="interview-public-name" aria-describedby="interview-public-hint" maxLength={120}
                      className="app-input min-h-11 w-full" value={publicInterviewer}
                      onChange={event => setPublicInterviewer(event.target.value)} />
                    <p id="interview-public-hint" className="text-xs leading-5 text-muted">Chỉ nhập tên hoặc chức danh được phép chia sẻ với ứng viên. Thông tin này sẽ có trong thư mời, hồ sơ và tệp lịch.</p>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="interview-notes" className="font-bold text-fg">Hướng dẫn chuẩn bị cho ứng viên</label>
                    <textarea
                      id="interview-notes"
                      rows={2}
                      value={interviewNotes}
                      onChange={(e) => setInterviewNotes(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-fg focus:outline-none focus:border-accent font-medium shadow-sm resize-none"
                    />
                  </div>

                  <details className="rounded-xl border border-line bg-bg p-3 text-sm [overflow-wrap:anywhere]">
                    <summary className="cursor-pointer py-2 font-semibold">PeopleAI · Soạn và xem trước thư mời</summary>
                    <p className="mt-2 text-xs leading-5 text-muted">Bản xem trước dùng thông tin lịch hiện tại. Bạn có thể sửa hướng dẫn trước khi duyệt gửi.</p>
                    <div className="my-3 space-y-2 rounded-xl bg-surface p-3" aria-label="Nội dung thư dự kiến" role="group">
                      <p>Kính gửi {interviewCandidate.fullName},</p>
                      <p>Chúng tôi trân trọng kính mời bạn tham dự buổi phỏng vấn cho vị trí {selectedJob?.title}.</p>
                      <p>{interviewTime} · {interviewDate} · Giờ Việt Nam (UTC+7)</p>
                      <p>{interviewType} · {interviewLocation || 'Chưa điền địa điểm'}</p>
                      {publicInterviewer.trim() && <p>Người phỏng vấn · {publicInterviewer.trim()}</p>}
                      {interviewNotes && <p className="whitespace-pre-line">{interviewNotes}</p>}
                      <p>Bạn vui lòng phản hồi email này để xác nhận tham dự.</p>
                    </div>
                    <p className="text-xs leading-5 text-muted">Gợi ý theo yêu cầu vị trí và hình thức phỏng vấn</p>
                    <p className="mt-1">{preparationSuggestion}</p>
                    <button type="button" disabled={interviewNotes.includes(preparationSuggestion)}
                      onClick={() => {
                        setInterviewNotes(current => [current.trim(), preparationSuggestion].filter(Boolean).join('\n'));
                        document.getElementById('interview-notes')?.focus();
                      }}
                      className="mt-2 min-h-11 rounded-lg border border-line px-3 font-semibold text-primary disabled:opacity-60">Thêm vào hướng dẫn</button>
                  </details>
                  <div className="pt-3 border-t border-line flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setInterviewCandidate(null)}
                      className="px-4 py-2.5 rounded-xl border border-line hover:bg-surface-2 text-fg font-bold transition cursor-pointer shadow-sm"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={isSendingEmail}
                      className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-primary text-white font-black border border-line shadow-sm uppercase tracking-wider disabled:opacity-50 transition cursor-pointer"
                    >
                      {isSendingEmail ? (
                        <span>Đang gửi thư mời…</span>
                      ) : (
                        <>
                          <Send className="w-4 h-4 text-current" />
                          <span>Duyệt & Gửi Email thư mời</span>
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Đánh giá ứng viên: bằng chứng từ khóa chỉ để tham khảo, HR tự quyết định */}
      {activeCandidate && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn" role="dialog" aria-modal="true" aria-labelledby="candidate-review-title">
          <div ref={candidateReviewDialogRef} className="bg-surface border border-line rounded-3xl max-w-lg w-full shadow-md overflow-hidden flex flex-col text-xs max-h-[85vh] text-fg">
            <div className="px-6 py-4 border-b border-line bg-surface flex items-center justify-between">
              <div>
                <h3 id="candidate-review-title" className="text-base font-black text-fg font-display">{activeCandidate.fullName}</h3>
                {activeCandidate.offerReply && <p>{activeCandidate.offerReply === 'ACCEPT' ? 'Đã nhận lời mời' : 'Đã từ chối lời mời'}</p>}
                {activeCandidate.deletionRequestedAt && <p className="font-semibold text-status-rose">Yêu cầu xóa dữ liệu · {new Date(activeCandidate.deletionRequestedAt).toLocaleDateString('vi-VN')}</p>}
                <div className="text-xs text-muted font-medium mt-0.5">{activeCandidate.email} • {activeCandidate.phone || 'Chưa có SĐT'}</div>
              </div>
              <button type="button" aria-label="Đóng chi tiết ứng viên" onClick={() => setActiveCandidate(null)} className="p-1.5 text-fg hover:bg-surface-2 border border-line rounded-xl transition cursor-pointer shadow-sm">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="p-4 rounded-2xl bg-surface-2 border border-line flex items-center justify-between shadow-sm">
                <div>
                  <div className="text-xs font-bold text-muted">Mức so khớp từ khóa</div>
                  <div className="text-3xl font-black text-fg font-display">{scoreLabel(activeCandidate.aiScore)}</div>
                  <div className="text-[11px] text-muted mt-0.5 font-bold">Ngưỡng tham khảo: {selectedJob?.requirements?.passingScore || 70}%</div>
                </div>
                <div className="text-right space-y-1">
                  <div className="text-xs font-bold text-muted">Kết quả so khớp:</div>
                  {!hasMatchScore(activeCandidate.aiScore) ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl text-xs font-bold bg-surface-2 text-muted border border-line">Chưa đủ dữ liệu</span>
                  ) : activeCandidate.aiScore >= (selectedJob?.requirements?.passingScore || 70) ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl text-xs font-black bg-primary text-white border border-line shadow-sm">
                      <Check className="w-3.5 h-3.5 text-fg" />
                      Đạt ngưỡng từ khóa
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl text-xs font-bold bg-amber-400/15 text-amber-800 border border-line shadow-sm">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      HR cần xem xét
                    </span>
                  )}
                </div>
              </div>
              <div className="space-y-2 rounded-2xl border border-line bg-surface p-3.5">
                <p className="text-xs leading-relaxed text-muted">Điểm này chỉ đếm cụm kỹ năng có trong tiêu chí vị trí và nội dung hồ sơ. Nó không xác minh mức độ thành thạo, số năm kinh nghiệm hay chất lượng công việc; HR cần xem CV và tự quyết định.</p>
                <button
                  type="button"
                  onClick={askPeopleAIAboutScreening}
                  aria-label="Hỏi PeopleAI về cách đọc thang so khớp từ khóa"
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs font-semibold text-fg transition hover:border-primary/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <Sparkles size={15} /> Hỏi PeopleAI về cách đọc điểm
                </button>
              </div>

              {/* Thiếu từ khóa không đồng nghĩa ứng viên thiếu kỹ năng thực tế */}
              {hasMatchScore(activeCandidate.aiScore) && activeCandidate.aiScore < (selectedJob?.requirements?.passingScore || 70) && (
                <div className="p-3.5 rounded-2xl bg-amber-400/20 border border-line text-fg flex items-start gap-2.5 shadow-sm font-medium">
                  <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-black text-fg font-display">Chưa đạt ngưỡng từ khóa</div>
                    <div className="text-[11px] leading-relaxed text-fg">
                      Tìm thấy <strong>{activeCandidate.aiScore}%</strong> số cụm từ yêu cầu (ngưỡng tham khảo: <strong>{selectedJob?.requirements?.passingScore || 70}%</strong>). Việc không thấy từ khóa không chứng minh ứng viên thiếu kỹ năng; hãy xem nội dung CV và đánh giá thủ công trước khi quyết định.
                    </div>
                  </div>
                </div>
              )}

              {activeCandidate.interviewDetails?.interviewDate && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-line text-fg space-y-1 shadow-sm font-medium">
                  <div className="font-black flex items-center gap-1.5 text-xs text-fg font-display">
                    <Calendar className="w-4 h-4 text-current" />
                    Lịch phỏng vấn đã xếp:
                  </div>
                  <div>Thời gian: <strong>{activeCandidate.interviewDetails.interviewTime} — Ngày {activeCandidate.interviewDetails.interviewDate}</strong></div>
                  <div>Địa điểm: <strong>{activeCandidate.interviewDetails.interviewLocation}</strong></div><button type="button" onClick={() => downloadInterviewCalendar({ jobId: selectedJob?._id || '', candidateId: activeCandidate._id, jobTitle: selectedJob?.title || '', candidateName: activeCandidate.fullName, candidateEmail: activeCandidate.email, interviewDate: activeCandidate.interviewDetails!.interviewDate || '', interviewTime: activeCandidate.interviewDetails!.interviewTime || '', interviewType: activeCandidate.interviewDetails!.interviewType, interviewLocation: activeCandidate.interviewDetails!.interviewLocation, publicInterviewer: activeCandidate.interviewDetails!.publicInterviewer, notes: activeCandidate.interviewDetails!.notes })} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold"><Calendar size={15} /> {'T\u1ea3i l\u1ecbch .ics'}</button>
                  {activeCandidate.interviewDetails.publicInterviewer && <p className="[overflow-wrap:anywhere]">Người phỏng vấn · {activeCandidate.interviewDetails.publicInterviewer}</p>}
                  {activeCandidate.interviewDetails.notes && <div>Ghi chú: {activeCandidate.interviewDetails.notes}</div>}
                  {activeCandidate.status === 'INTERVIEW' && <div className="mt-3 border-t border-line pt-3">
                    <strong>{activeCandidate.candidateResponse?.status === 'ACCEPTED' ? 'Ứng viên đã xác nhận' : activeCandidate.candidateResponse?.status === 'RESCHEDULE_REQUESTED' ? 'Ứng viên đề nghị đổi lịch' : 'Đang chờ ứng viên phản hồi'}</strong>
                    {activeCandidate.candidateResponse?.message && <p className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{activeCandidate.candidateResponse.message}</p>}
                  </div>}
                </div>
              )}

              {selectedJob && <CandidateBrief key={activeCandidate._id} job={selectedJob} candidate={activeCandidate} />}

              <div className="space-y-1.5">
                <div className="font-black text-fg font-display">Tóm tắt đối chiếu từ khóa:</div>
                <div className="p-3.5 rounded-2xl bg-surface-2 border border-line text-fg leading-relaxed font-medium shadow-sm">
                  {activeCandidate.aiSummary || 'Chưa có kết quả đối chiếu. Hãy xem CV gốc.'}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-black text-fg font-display">Kỹ năng phân tích:</div>
                <div className="flex flex-wrap gap-1.5">
                  {(activeCandidate.aiScreening?.matchedSkills || []).map((s, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-xl bg-primary text-white border border-line font-black text-xs shadow-sm">
                      ✓ {s}
                    </span>
                  ))}
                  {(activeCandidate.aiScreening?.missingSkills || []).map((s, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-xl bg-rose-100 text-rose-700 border border-line font-bold text-xs shadow-sm">
                      Chưa tìm thấy · {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-line">
                <div className="font-black text-fg flex items-center justify-between font-display">
                  <span>Hồ sơ & File CV đính kèm:</span>
                  {activeCandidate.cvUrl && !activeCandidate.cvUrl.includes('example.com') && (
                    <span className="text-[10px] text-white bg-primary px-2.5 py-0.5 rounded-md border border-line font-black">
                      Tệp tải lên
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setPreviewCvCandidate(activeCandidate)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black bg-primary text-white border border-line hover:translate-x-0.5 hover:translate-y-0.5 transition shadow-sm cursor-pointer uppercase tracking-wider"
                  >
                    <FileText className="w-4 h-4 text-current" />
                    <span>Xem CV và kết quả trích xuất</span>
                  </button>

                  {activeCandidate.cvUrl && /^https:\/\//i.test(activeCandidate.cvUrl) ? (
                    <a
                      href={activeCandidate.cvUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-surface-2 border border-line text-fg hover:bg-surface transition shadow-sm cursor-pointer"
                    >
                      <span>Mở liên kết CV</span>
                      <ExternalLink className="w-3.5 h-3.5 text-muted" />
                    </a>
                  ) : activeCandidate.cvUrl && !activeCandidate.cvUrl.includes('example.com') && selectedJob?._id ? (
                    <button
                      type="button"
                      onClick={() => void downloadCandidateCv(selectedJob._id, activeCandidate._id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-surface-2 border border-line text-fg hover:bg-surface transition shadow-sm cursor-pointer"
                    >
                      <span>Tải tệp gốc</span>
                      <ExternalLink className="w-3.5 h-3.5 text-muted" />
                    </button>
                  ) : (
                    <span className="text-xs text-muted italic font-medium">
                      (Ứng viên nộp bản tóm tắt hồ sơ trực tuyến)
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-line bg-surface-2 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                {activeCandidate.status !== 'REJECTED' && (
                  <button
                    type="button"
                    onClick={() => handleQuickStatusChange(activeCandidate._id, 'REJECTED')}
                    className="px-4 py-2 rounded-xl border border-line text-rose-700 bg-rose-500/10 hover:bg-rose-500/20 font-bold shadow-sm cursor-pointer"
                  >
                    Từ chối hồ sơ
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDeleteCandidate(activeCandidate._id, activeCandidate.fullName)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-line text-fg hover:bg-rose-500/10 hover:text-rose-700 shadow-sm cursor-pointer font-bold transition"
                  title="Xóa vĩnh viễn hồ sơ ứng viên"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>Xóa hồ sơ</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const c = activeCandidate;
                      setActiveCandidate(null);
                      handleOpenInterviewModal(c);
                    }}
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-black rounded-xl bg-primary text-white border border-line shadow-sm uppercase tracking-wider cursor-pointer"
                  >
                    <Mail className="w-4 h-4 text-current" />
                    <span>{activeCandidate.status === 'INTERVIEW' ? 'Đổi lịch phỏng vấn' : 'Lên lịch & Mời phỏng vấn'}</span>
                  </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal 3: Thêm ứng viên nội bộ */}
      {isApplyOpen && createPortal(
        <div ref={applyDialogRef} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn" role="dialog" aria-modal="true" aria-labelledby="internal-applicant-dialog-title">
          <div className="w-full max-w-lg bg-surface border border-line rounded-3xl shadow-md p-6 text-xs text-fg">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <h2 id="internal-applicant-dialog-title" className="text-base font-black text-fg font-display">Thêm hồ sơ ứng viên nội bộ</h2>
              <button type="button" onClick={closeApply} aria-label="Đóng thêm hồ sơ ứng viên nội bộ" className="min-h-10 min-w-10 grid place-items-center text-fg hover:bg-surface-2 border border-line rounded-xl transition cursor-pointer shadow-sm">
                <X className="w-5 h-5" />
              </button>
            </div>
            {/* Hồ sơ nội bộ nhập ở đây được gửi lên backend để lưu và chạy bước sàng lọc phù hợp. */}
            <form onSubmit={handleApplyCandidate} className="mt-4 space-y-3.5">
              <div>
                <label className="font-bold text-fg">Vị trí ứng tuyển</label>
                <select
                  value={applyTargetJobId || selectedJob?._id || ''}
                  onChange={(e) => setApplyTargetJobId(e.target.value)}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-line bg-surface-2 text-fg focus:outline-none focus:border-accent font-medium shadow-sm cursor-pointer"
                >
                  {jobs.map((j) => (
                    <option key={j._id} value={j._id}>{j.title}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-fg">Họ và tên <span className="text-rose-500">*</span></label>
                  <input
                    required
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent font-medium shadow-sm"
                    placeholder="Nguyễn Văn A"
                  />
                </div>
                <div>
                  <label className="font-bold text-fg">Email <span className="text-rose-500">*</span></label>
                  <input
                    required
                    type="email"
                    value={applicantEmail}
                    onChange={(e) => setApplicantEmail(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent font-mono font-medium shadow-sm"
                    placeholder="nguyenvana@gmail.com"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-fg">Số điện thoại</label>
                <input
                  value={applicantPhone}
                  onChange={(e) => setApplicantPhone(e.target.value)}
                  className="w-full mt-1 px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent font-mono font-medium shadow-sm"
                  placeholder="0912 345 678"
                />
              </div>
              <div>
                <label className="font-bold text-fg">Kỹ năng & Tóm tắt kinh nghiệm</label>
                <textarea
                  rows={3}
                  value={applicantCVText}
                  onChange={(e) => setApplicantCVText(e.target.value)}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-line bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent font-medium resize-none shadow-sm"
                  placeholder="Liệt kê kỹ năng và kinh nghiệm để đối chiếu từ khóa..."
                />
              </div>

              {applyMessage && (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-fg border border-line font-bold shadow-sm">
                  {applyMessage}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-line">
                <button type="button" onClick={closeApply} className="px-4 py-2.5 rounded-xl border border-line hover:bg-surface-2 text-fg font-bold transition cursor-pointer shadow-sm">
                  Hủy
                </button>
                <button disabled={submitting} className="px-6 py-2.5 rounded-xl bg-primary text-white font-black border border-line shadow-sm uppercase tracking-wider transition cursor-pointer disabled:opacity-50">
                  {submitting ? 'Đang lưu hồ sơ…' : 'Lưu hồ sơ'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Giải thích giới hạn của việc đối khớp từ khóa tự động */}
      {showScoring && createPortal(
        <div ref={scoringDialogRef} className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-fadeIn" role="dialog" aria-modal="true" aria-labelledby="keyword-scoring-dialog-title">
          <div className="h-full w-full max-w-sm bg-surface p-6 shadow-md border-l-2 border-line space-y-4 text-xs text-fg">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 id="keyword-scoring-dialog-title" className="text-sm font-black text-fg font-display">Cách hệ thống so khớp từ khóa</h2>
              <button type="button" onClick={() => setShowScoring(false)} aria-label="Đóng giải thích so khớp từ khóa" className="min-h-10 min-w-10 grid place-items-center text-fg hover:bg-surface-2 border border-line rounded-xl transition cursor-pointer shadow-sm">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3.5 text-fg leading-relaxed font-medium">
              <p className="p-3 bg-surface-2 border border-line rounded-xl shadow-sm">
                <strong className="text-accent font-bold">1. Đối chiếu cụm từ:</strong> Hệ thống kiểm tra cụm kỹ năng đã cấu hình trong tin tuyển dụng có xuất hiện trong phần giới thiệu, kinh nghiệm, kỹ năng hoặc nội dung CV trích xuất được hay không. Việc so khớp này không xác nhận ứng viên thành thạo kỹ năng.
              </p>
              <p className="p-3 bg-surface-2 border border-line rounded-xl shadow-sm">
                <strong className="text-accent font-bold">2. Tỷ lệ từ khóa tìm thấy:</strong> Điểm là tỷ lệ số cụm từ được tìm thấy trên tổng số kỹ năng cấu hình. Nếu vị trí chưa cấu hình kỹ năng, hệ thống không tự tạo điểm và giữ hồ sơ ở trạng thái cần HR xem xét. Số năm kinh nghiệm chưa được chấm tự động.
              </p>
              <p className="p-3 bg-surface-2 border border-line rounded-xl shadow-sm">
                <strong className="text-accent font-bold">3. Quyền quyết định:</strong> Điểm so khớp chỉ là tín hiệu hỗ trợ. HR cần xác minh minh chứng, kinh nghiệm và bối cảnh; quyết định phỏng vấn hoặc tuyển dụng vẫn do <strong>HR Manager và CEO</strong> thực hiện.
              </p>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal 5: Tạo Tin Tuyển Dụng Thật */}
      {isCreateJobOpen && createPortal(
        <div ref={createJobDialogRef} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn" role="dialog" aria-modal="true" aria-labelledby="create-job-dialog-title">
          <div className="bg-surface border border-line rounded-3xl max-w-lg w-full shadow-md overflow-hidden flex flex-col text-xs max-h-[90vh] text-fg">
            <div className="px-6 py-4 border-b border-line bg-surface-2 flex items-center justify-between">
              <div>
                <h3 id="create-job-dialog-title" className="text-base font-black text-fg flex items-center gap-2 font-display">
                  <Plus className="w-5 h-5 text-accent" />
                  Tạo Tin Tuyển Dụng Mới Thực Tế
                </h3>
                <p className="text-xs text-muted mt-0.5 font-medium">
                  Vị trí sẽ tự động hiển thị ra Cổng nghề nghiệp công khai để ứng viên nộp hồ sơ.
                </p>
              </div>
              <button type="button" onClick={() => setIsCreateJobOpen(false)} aria-label="Đóng tạo tin tuyển dụng" className="min-h-10 min-w-10 grid place-items-center text-fg hover:bg-surface border border-line rounded-xl transition cursor-pointer shadow-sm">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tạo tin tuyển dụng mới, gồm vị trí, phòng ban, yêu cầu, mức lương và ngưỡng phù hợp. */}
            <form onSubmit={handleCreateNewJob} className="p-6 overflow-y-auto space-y-4 font-medium">
              <div className="space-y-1">
                <label className="font-bold text-fg">Tiêu đề vị trí tuyển dụng <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  value={newJobTitle}
                  onChange={(e) => setNewJobTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent font-bold shadow-sm"
                  placeholder="Ví dụ: Kỹ Sư Trí Tuệ Nhân Tạo (AI Engineer)"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-fg">Phòng ban trực thuộc <span className="text-rose-500">*</span></label>
                <select
                  required
                  value={newJobDeptId}
                  onChange={(e) => setNewJobDeptId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-surface-2 text-fg focus:outline-none focus:border-accent font-bold shadow-sm cursor-pointer"
                >
                  <option value="">{departmentError ? 'Không tải được phòng ban. Hãy tải lại trang.' : departments.length ? 'Chọn phòng ban' : 'Hãy tạo phòng ban trước khi đăng tin'}</option>
                  {departments.length > 0 ? (
                    departments.map((dept) => (
                      <option key={dept._id} value={dept._id}>
                        {dept.name} ({dept.code})
                      </option>
                    ))
                  ) : (
                    null
                  )}
                </select>
              </div>

              <WorkDetailsFields value={newWorkDetails} onChange={setNewWorkDetails} />
              <div className="space-y-1">
                <label className="font-bold text-fg">Mô tả công việc (Job Description)</label>
                <textarea
                  rows={3}
                  value={newJobDesc}
                  onChange={(e) => setNewJobDesc(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent resize-none shadow-sm"
                  placeholder="Mô tả trách nhiệm công việc, yêu cầu dự án..."
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-fg">Kỹ năng chuyên môn yêu cầu (Phân cách bằng dấu phẩy)</label>
                <input
                  type="text"
                  value={newJobSkills}
                  onChange={(e) => setNewJobSkills(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-fg placeholder:text-muted focus:outline-none focus:border-accent font-mono shadow-sm"
                  placeholder="React, TypeScript, Python, PyTorch, MongoDB..."
                />
                <div className="text-[11px] text-muted font-medium">ATS chỉ đếm cụm kỹ năng xuất hiện trong nội dung hồ sơ; điểm không xác nhận mức độ thành thạo.</div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-fg">Kinh nghiệm tối thiểu (năm)</label>
                  <input
                    type="number"
                    min="0"
                    value={newJobExp}
                    onChange={(e) => setNewJobExp(parseInt(e.target.value) || 0)}
                    className="w-full px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-fg font-mono focus:outline-none focus:border-accent shadow-sm"
                  />
                  <p className="text-[11px] text-muted">ATS không tự xác minh số năm kinh nghiệm; HR cần đối chiếu CV và hồ sơ.</p>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-fg">Ngưỡng từ khóa tham khảo (%)</label>
                  <input
                    type="number"
                    min="10"
                    max="100"
                    value={newJobScore}
                    onChange={(e) => setNewJobScore(parseInt(e.target.value) || 70)}
                    className="w-full px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-fg font-mono font-bold focus:outline-none focus:border-accent shadow-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-fg">Lương tối thiểu (VNĐ)</label>
                  <input
                    type="number"
                    step="1000000"
                    min={0}
                    value={newJobMinSalary}
                    onChange={(e) => setNewJobMinSalary(parseInt(e.target.value) || 0)}
                    className="w-full px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-fg font-mono focus:outline-none focus:border-accent shadow-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-fg">Lương tối đa (VNĐ)</label>
                  <input
                    type="number"
                    step="1000000"
                    min={newJobMinSalary}
                    value={newJobMaxSalary}
                    onChange={(e) => setNewJobMaxSalary(parseInt(e.target.value) || 0)}
                    className="w-full px-3.5 py-2 rounded-xl border border-line bg-surface-2 text-fg font-mono focus:outline-none focus:border-accent shadow-sm"
                  />
                </div>
              </div>

              {(newJobMinSalary < 0 || newJobMaxSalary < newJobMinSalary) && <p role="alert" className="text-sm text-rose-600">Lương tối thiểu phải từ 0 đồng và không vượt quá lương tối đa.</p>}
              <div className="flex justify-end gap-2.5 pt-3 border-t border-line">
                <button
                  type="button"
                  onClick={() => setIsCreateJobOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-line hover:bg-surface-2 text-fg font-bold transition cursor-pointer shadow-sm"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isCreatingJob || !newJobDeptId || newJobMinSalary < 0 || newJobMaxSalary < newJobMinSalary}
                  className="px-6 py-2.5 rounded-xl bg-primary text-white font-black border border-line shadow-sm uppercase tracking-wider disabled:opacity-50 transition cursor-pointer"
                >
                  {isCreatingJob ? 'Đang tạo…' : 'Tạo vị trí tuyển dụng'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Modal 6: Xem Bản Số Hóa CV Ứng Viên */}
      {previewCvCandidate && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn" role="dialog" aria-modal="true" aria-labelledby="candidate-cv-preview-title">
          <div className="bg-surface border border-line rounded-3xl max-w-2xl w-full shadow-md overflow-hidden flex flex-col text-fg max-h-[90vh]">
            {/* Header thanh công cụ */}
            <div className="px-6 py-4 border-b border-line bg-surface-2 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary border border-line text-white flex items-center justify-center shadow-sm shrink-0">
                  <FileText className="w-5 h-5 text-current" />
                </div>
                <div>
                  <h3 id="candidate-cv-preview-title" className="text-base font-black text-fg font-display">Bản Số Hóa CV — {previewCvCandidate.fullName}</h3>
                  <div className="text-xs text-muted font-medium">Nội dung trích xuất từ CV và thông tin ứng tuyển</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-line bg-surface hover:bg-surface-2 text-fg shadow-sm transition cursor-pointer"
                  title="In hoặc lưu file PDF"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">In / Xuất PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewCvCandidate(null)}
                  aria-label="Đóng bản xem trước CV"
                  className="p-1.5 rounded-xl border border-line hover:bg-surface-2 text-fg cursor-pointer transition shadow-sm"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Nội dung CV chi tiết */}
            <div className="p-6 sm:p-8 overflow-y-auto space-y-5 text-xs sm:text-sm leading-relaxed font-medium">
              {/* Thẻ ứng viên */}
              <div className="p-5 rounded-2xl bg-surface-2 border border-line shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-black text-fg font-display">{previewCvCandidate.fullName}</h2>
                  <div className="text-xs text-muted mt-1 space-y-0.5">
                    <div>📧 Email: <span className="font-bold text-fg font-mono">{previewCvCandidate.email}</span></div>
                    <div>📱 Điện thoại: <span className="font-bold text-fg font-mono">{previewCvCandidate.phone || 'Chưa cung cấp'}</span></div>
                    <div>💼 Ứng tuyển: <span className="font-bold text-accent">{selectedJob?.title || 'Vị trí công việc'}</span></div>
                  </div>
                </div>
                <div className="text-right sm:border-l-2 sm:border-line sm:pl-6">
                  <div className="text-xs font-bold text-muted uppercase tracking-wider">So khớp từ khóa</div>
                  <div className="text-3xl font-black text-fg font-display">{scoreLabel(previewCvCandidate.aiScore)}</div>
                  <span className={`inline-block mt-1 px-3 py-1 rounded-xl text-xs font-black border border-line shadow-sm ${statusTone(previewCvCandidate.status)}`}>
                    {statusLabel(previewCvCandidate.status)}
                  </span>
                </div>
              </div>

              {/* Tóm tắt kinh nghiệm */}
              <div className="space-y-2">
                <h4 className="text-xs font-black text-fg uppercase tracking-wider flex items-center gap-1.5 font-display">
                  <Briefcase className="w-4 h-4 text-accent" />
                  Thông tin do ứng viên cung cấp
                </h4>
                <div className="p-4 rounded-xl bg-surface-2 border border-line text-fg leading-relaxed text-xs shadow-sm font-medium">
                  <p className="whitespace-pre-line">{previewCvCandidate.summary || 'Ứng viên chưa nhập phần giới thiệu.'}</p>
                  {previewCvCandidate.experience?.map((entry, index) => <p key={index}>{entry.title} · {entry.organization}</p>)}
                  <p className="mt-3 text-muted">{previewCvCandidate.aiSummary || 'Chưa có kết quả đối chiếu từ khóa.'}</p>
                </div>
              </div>

              {/* Kỹ năng phân tích */}
              <div className="space-y-2">
                <h4 className="text-xs font-black text-fg uppercase tracking-wider flex items-center gap-1.5 font-display">
                  <GraduationCap className="w-4 h-4 text-accent" />
                  Kỹ Năng Đối Chiếu Với Yêu Cầu Công Việc
                </h4>
                <div className="p-4 rounded-xl bg-surface-2 border border-line space-y-3 shadow-sm">
                  <div>
                    <div className="text-xs font-bold text-fg mb-2 flex items-center gap-1">
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      Kỹ năng đáp ứng ({previewCvCandidate.aiScreening?.matchedSkills?.length || 0}):
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(previewCvCandidate.aiScreening?.matchedSkills || []).length > 0 ? (
                        previewCvCandidate.aiScreening?.matchedSkills.map((s, idx) => (
                          <span key={idx} className="px-2.5 py-1 rounded-xl bg-primary text-white font-bold text-xs border border-line shadow-sm">
                            ✓ {s}
                          </span>
                        ))
                      ) : (
                        <span className="text-muted italic text-xs">Chưa có kỹ năng khớp theo từ khóa</span>
                      )}
                    </div>
                  </div>

                  {(previewCvCandidate.aiScreening?.missingSkills || []).length > 0 && (
                    <div className="pt-3 border-t border-line">
                      <div className="text-xs font-bold text-rose-600 dark:text-rose-400 mb-2">
                        Kỹ năng còn thiếu ({previewCvCandidate.aiScreening?.missingSkills?.length}):
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {previewCvCandidate.aiScreening?.missingSkills.map((s, idx) => (
                          <span key={idx} className="px-2.5 py-1 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-200 font-bold text-xs border border-line shadow-sm">
                            ✗ {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Explainable keyword matching notes */}
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-line space-y-1.5 text-xs text-fg shadow-sm font-medium">
                <div className="font-black text-fg font-display">Ghi chú đối chiếu (không phải kết luận tuyển dụng):</div>
                <div className="text-fg space-y-1">
                  {previewCvCandidate.aiScreening?.strengths && (
                    <div>• <strong className="font-bold">Điểm mạnh:</strong> {previewCvCandidate.aiScreening.strengths}</div>
                  )}
                  {previewCvCandidate.aiScreening?.weaknesses && (
                    <div>• <strong className="font-bold">Cần xác minh:</strong> {previewCvCandidate.aiScreening.weaknesses}</div>
                  )}
                </div>
              </div>
            </div>

            {/* Phần chân hộp thoại */}
            <div className="px-6 py-4 border-t border-line bg-surface-2 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setPreviewCvCandidate(null)}
                className="px-6 py-2.5 rounded-xl bg-primary text-white font-black border border-line shadow-sm uppercase tracking-wider cursor-pointer transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

const InterviewAgenda: React.FC<{ candidates: Candidate[]; onSelect: (candidate: Candidate) => void }> = ({ candidates, onSelect }) => {
  type ScheduledCandidate = Candidate & { interviewDetails: CandidateInterviewDetails & { interviewDate: string } };
  const scheduled = candidates
    .filter((candidate): candidate is ScheduledCandidate => candidate.status === 'INTERVIEW' && Boolean(candidate.interviewDetails?.interviewDate))
    .sort((a, b) => `${a.interviewDetails?.interviewDate} ${a.interviewDetails?.interviewTime || ''}`.localeCompare(`${b.interviewDetails?.interviewDate} ${b.interviewDetails?.interviewTime || ''}`));

  const today = new Date();
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(() => localDateValue(today));
  const [view, setView] = useState<'month' | 'agenda' | 'week'>('month');
  const weekOf = new Date(selectedDate+'T12:00:00');
  weekOf.setDate(weekOf.getDate() - (weekOf.getDay()+6)%7);
  const weekDays = Array.from({length:7},(_,index)=>new Date(weekOf.getFullYear(),weekOf.getMonth(),weekOf.getDate()+index));
  const shiftWeek=(offset:number)=>{
    const day=new Date(weekOf.getFullYear(),weekOf.getMonth(),weekOf.getDate()+offset*7);
    setSelectedDate(localDateValue(day));
    setVisibleMonth(new Date(day.getFullYear(),day.getMonth(),1));
  };
  const byDate = new Map<string, ScheduledCandidate[]>();
  scheduled.forEach((candidate) => {
    const key = candidate.interviewDetails!.interviewDate.slice(0, 10);
    byDate.set(key, [...(byDate.get(key) || []), candidate]);
  });
  const monthStart = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
  const mondayOffset = (monthStart.getDay() + 6) % 7;
  const calendarStart = new Date(monthStart.getFullYear(), monthStart.getMonth(), 1 - mondayOffset);
  const calendarDates = Array.from({ length: 42 }, (_, index) => new Date(calendarStart.getFullYear(), calendarStart.getMonth(), calendarStart.getDate() + index));
  const dayNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const selectedInterviews = byDate.get(selectedDate) || [];

  const renderInterviewCard = (candidate: ScheduledCandidate) => {
    const interview = candidate.interviewDetails!;
    const interviewDate = new Date(`${interview.interviewDate.slice(0, 10)}T12:00:00`);
    const isPast = interviewDate < new Date(new Date().toDateString());
    const response = candidate.candidateResponse?.status || 'PENDING';
    const responseLabel = response === 'ACCEPTED' ? 'Ứng viên đã xác nhận' : response === 'RESCHEDULE_REQUESTED' ? 'Ứng viên đề nghị đổi lịch' : 'Chưa có phản hồi';
    return <button key={candidate._id} type="button" onClick={() => onSelect(candidate)} aria-label={`${candidate.fullName}, ${interviewDate.toLocaleDateString('vi-VN')} lúc ${interview.interviewTime || 'chưa có giờ'}, ${interview.interviewType || 'phỏng vấn'}`} className="rounded-xl border border-line bg-bg p-4 text-left transition hover:border-primary/40 hover:bg-primary/[.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
      <div className="flex items-start justify-between gap-3"><div><time dateTime={`${interview.interviewDate.slice(0, 10)}T${interview.interviewTime || '00:00'}`} className="text-sm font-semibold text-primary">{interviewDate.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · {interview.interviewTime || 'Chưa có giờ'}</time><h5 className="mt-2 font-semibold">{candidate.fullName}</h5><p className="mt-1 text-xs text-muted">{candidate.email}</p></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${isPast ? 'bg-surface-2 text-muted' : 'bg-emerald-100 text-emerald-800'}`}>{isPast ? 'Đã qua' : 'Sắp tới'}</span></div>
      <p className="mt-3 text-sm">{interview.interviewType || 'Phỏng vấn'} · {interview.interviewLocation || 'Chưa có địa điểm'}</p><p className="mt-2 text-xs text-muted">{responseLabel}</p>
    </button>;
  };

  // Lịch phỏng vấn nhóm các cuộc hẹn theo ngày; có thể đổi tháng hoặc mở hồ sơ ứng viên.
  return <section aria-labelledby="interview-agenda-title" className="rounded-2xl border border-line bg-surface p-4 sm:p-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h4 id="interview-agenda-title" className="text-lg font-semibold">Interview Hub</h4><p className="mt-1 text-sm text-muted">Lịch lấy từ các hồ sơ đã được lên lịch, sắp xếp theo ngày và giờ.</p></div><div className="flex items-center gap-2"><span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">{scheduled.length} lịch</span><div className="flex rounded-xl border border-line p-1" role="group" aria-label="Kiểu xem lịch phỏng vấn">
      <button type="button" aria-label="Xem lịch tuần" className="rounded-lg px-2 text-sm aria-pressed:bg-primary aria-pressed:text-[var(--on-primary)]" aria-pressed={view==='week'} onClick={()=>setView('week')}>Tuần</button><button type="button" aria-pressed={view === 'month'} onClick={() => setView('month')} className={`grid h-9 w-9 place-items-center rounded-lg ${view === 'month' ? 'bg-primary text-white' : 'text-muted hover:bg-surface-2'}`} aria-label="Xem lịch tháng"><CalendarDays size={16} /></button><button type="button" aria-pressed={view === 'agenda'} onClick={() => setView('agenda')} className={`grid h-9 w-9 place-items-center rounded-lg ${view === 'agenda' ? 'bg-primary text-white' : 'text-muted hover:bg-surface-2'}`} aria-label="Xem danh sách lịch"><List size={16} /></button></div></div></div>
    {scheduled.length ? view === 'week' ? <div className="mt-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <button className="min-h-11 px-2" onClick={()=>shiftWeek(-1)}>← Tuần trước</button>
        <strong>{weekDays[0].toLocaleDateString('vi-VN')} – {weekDays[6].toLocaleDateString('vi-VN')}</strong>
        <button className="min-h-11 px-2" onClick={()=>shiftWeek(1)}>Tuần sau →</button>
      </div>
      {weekDays.map(day=>{
        const date=localDateValue(day);
        const entries=byDate.get(date)||[];
        return <section key={date} className="grid gap-3 border-t border-line py-4 sm:grid-cols-[8rem_1fr]">
          <h5 className="text-sm font-semibold">{day.toLocaleDateString('vi-VN',{weekday:'short',day:'numeric',month:'numeric'})}</h5>
          <div className="grid min-w-0 gap-2 lg:grid-cols-2">{entries.length?entries.map(renderInterviewCard):<p className="text-sm text-muted">Trống</p>}</div>
        </section>;
      })}
    </div> : view === 'month' ? <div className="mt-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-1"><button type="button" onClick={() => setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Tháng trước" className="grid h-10 w-10 place-items-center rounded-lg hover:bg-surface-2"><ChevronRight className="rotate-180" size={17} /></button><h5 className="min-w-36 text-center text-sm font-semibold capitalize">{visibleMonth.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}</h5><button type="button" onClick={() => setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Tháng sau" className="grid h-10 w-10 place-items-center rounded-lg hover:bg-surface-2"><ChevronRight size={17} /></button></div><button type="button" onClick={() => { const now = new Date(); setVisibleMonth(new Date(now.getFullYear(), now.getMonth(), 1)); setSelectedDate(localDateValue(now)); }} className="min-h-9 rounded-lg border border-line px-3 text-xs font-semibold hover:bg-surface-2">Hôm nay</button></div>
      <div className="grid grid-cols-7 border-l border-t border-line" aria-label="Lịch phỏng vấn theo tháng">
        {dayNames.map((day) => <div key={day} className="border-b border-r border-line bg-surface-2 px-1 py-2 text-center text-[10px] font-semibold text-muted sm:text-xs">{day}</div>)}
        {calendarDates.map((date) => {
          const key = localDateValue(date);
          const count = byDate.get(key)?.length || 0;
          const currentMonth = date.getMonth() === visibleMonth.getMonth();
          const selected = key === selectedDate;
          return <button key={key} type="button" aria-pressed={selected} aria-current={key === localDateValue(today) ? 'date' : undefined} aria-label={`${date.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${count ? `, ${count} lịch phỏng vấn` : ', không có lịch phỏng vấn'}`} onClick={() => setSelectedDate(key)} className={`min-h-14 border-b border-r border-line p-1 text-left align-top transition sm:min-h-20 sm:p-2 ${currentMonth ? 'bg-surface text-fg' : 'bg-surface-2/50 text-muted'} ${selected ? 'relative z-10 outline outline-2 -outline-offset-2 outline-primary' : 'hover:bg-primary/[.04]'}`}><span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] sm:text-xs ${key === localDateValue(today) ? 'bg-primary text-white' : ''}`}>{date.getDate()}</span>{count > 0 && <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold text-primary sm:text-[10px]"><span className="h-1.5 w-1.5 rounded-full bg-primary" />{count}<span className="hidden sm:inline"> lịch</span></span>}</button>;
        })}
      </div>
      <div className="mt-5"><div className="mb-3 flex items-center justify-between gap-3"><h5 className="text-sm font-semibold">{new Date(`${selectedDate}T12:00:00`).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h5><span className="text-xs text-muted">{selectedInterviews.length} lịch</span></div>{selectedInterviews.length ? <div className="grid gap-3 lg:grid-cols-2">{selectedInterviews.map(renderInterviewCard)}</div> : <p className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">Ngày này chưa có lịch phỏng vấn.</p>}</div>
    </div> : <div className="mt-5 grid gap-3 lg:grid-cols-2">{scheduled.map(renderInterviewCard)}</div> : <div className="mt-5 rounded-xl border border-dashed border-line p-8 text-center"><Calendar className="mx-auto text-muted" size={24} /><p className="mt-3 text-sm font-semibold">Chưa có lịch phỏng vấn</p><p className="mt-1 text-sm text-muted">Mời ứng viên vào phỏng vấn để lịch xuất hiện tại đây.</p></div>}
  </section>;
};


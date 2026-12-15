import { copyText } from '../components/common/usePublicLanguage';
import { PortalEntry } from '../components/careers/PortalEntry';
/**
 * [Tuyển dụng & Cổng công khai] Cổng ứng viên (/candidate-portal): tra cứu tiến độ hồ sơ, tải lịch phỏng vấn (.ics) và kiểm tra camera/micro.
 */
import { ApplicantTools } from '../components/careers/ApplicantTools';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BriefcaseBusiness, CalendarDays, Check, Download, FileText, LockKeyhole, LogOut, Plus, RefreshCw, Trash2, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { candidatePortalApi } from '../api/candidatePortal';
import type { CandidatePortalApplication } from '../api/candidatePortal';
import { downloadInterviewCalendar } from '../utils/interviewCalendar';
import { InterviewDeviceCheck } from '../components/careers/InterviewDeviceCheck';

const candidateStatus: Record<string, string> = {
  APPLIED: copyText("Đã tiếp nhận","Received"), SCREENED: copyText("Đang xem xét","Under review"), INTERVIEW: copyText("Mời phỏng vấn","Interview invitation"), OFFER: copyText("Đề nghị tuyển dụng","Job offer"), REJECTED: copyText("Đã kết thúc","Closed"),
};
const candidateStages = [
  { status: 'APPLIED', label: copyText("Tiếp nhận","Received") },
  { status: 'SCREENED', label: copyText("Xem xét","Review") },
  { status: 'INTERVIEW', label: copyText("Phỏng vấn","Interview") },
  { status: 'OFFER', label: copyText("Đề nghị","Offer") },
];

const isUnauthorized = (error: unknown) => (error as { response?: { status?: number } })?.response?.status === 401;
type Experience = CandidatePortalApplication['experience'][number];
type Project = CandidatePortalApplication['projects'][number];
type ProfileDraft = { fullName: string; phone: string; summary: string; skills: string; portfolioUrl: string; portfolioLinks: CandidatePortalApplication['portfolioLinks']; experience: Experience[]; projects: Project[] };

export const CandidatePortalPage: React.FC = () => {
  const [applications, setApplications] = useState<CandidatePortalApplication[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [clearId, setClearId] = useState('');
  const [savingId, setSavingId] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const [profileDrafts, setProfileDrafts] = useState<Record<string, ProfileDraft>>({});
  const [responseMessages, setResponseMessages] = useState<Record<string, string>>({});
  const experienceTitleRefs = useRef<Record<string, Array<HTMLInputElement | null>>>({});
  const experienceAddRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const projectNameRefs = useRef<Record<string, Array<HTMLInputElement | null>>>({});
  const projectAddRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const fragment = new URLSearchParams(window.location.hash.slice(1));
      const token = fragment.get('token');
      if (token) window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`);
      let exchanging = Boolean(token);
      try {
        if (token) await candidatePortalApi.exchange(token);
        exchanging = false;
        if (cancelled) return;
        const data = await candidatePortalApi.getApplications();
        if (!cancelled) { setApplications(data); setAuthenticated(true); }
      } catch (requestError) {
        if (cancelled) return;
        const status = (requestError as { response?: { status?: number } }).response?.status;
        if (exchanging && (status === 400 || status === 401)) {
          setError(copyText("Liên kết không hợp lệ, đã dùng hoặc hết hạn. Hãy yêu cầu liên kết mới.","This link is invalid, expired or already used. Request a new one."));
        } else if (exchanging || !isUnauthorized(requestError)) {
          setError(copyText("Không tải được hồ sơ. Hãy kiểm tra kết nối rồi thử lại.","Could not load applications. Check your connection and retry."));
        }
      } finally { if (!cancelled) setLoading(false); }
    };
    // A link opened in the current tab can change only the fragment. Start with
    // a fresh page so an earlier candidate's drafts cannot follow the new link.
    const onHashChange = () => {
      if (new URLSearchParams(window.location.hash.slice(1)).get('token')) window.location.reload();
    };
    window.addEventListener('hashchange', onHashChange);
    // Let StrictMode dispose its first effect before consuming a single-use link.
    queueMicrotask(() => { if (!cancelled) void load(); });
    return () => {
      cancelled = true;
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const logout = async () => {
    setLoggingOut(true); setError(''); setMessage('');
    try {
      await candidatePortalApi.logout();
      setAuthenticated(false);
      setApplications([]);
      setProfileDrafts({});
      setResponseMessages({});
      setClearId('');
      setMessage(copyText("Bạn đã đăng xuất khỏi Không gian ứng viên.","You have signed out of the candidate workspace."));
    } catch {
      setError(copyText("Chưa thể kết thúc phiên đăng nhập. Hãy kiểm tra kết nối rồi thử lại.","Could not sign out. Check your connection and retry."));
    } finally { setLoggingOut(false); }
  };

  const closeDraft = (id: string) => {
    setProfileDrafts(current => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  const clearProfile = async (application: CandidatePortalApplication) => {
    if (savingId || clearId !== application.candidateId) return;
    setSavingId(application.candidateId);
    setMessage('');
    setError('');
    try {
      const updated = await candidatePortalApi.updateProfile(application.jobId, application.candidateId, {
        phone: '', summary: '', skills: [], portfolioUrl: '', portfolioLinks: [], experience: [], projects: [],
      });
      setApplications(current => current.map(item => item.candidateId === updated.candidateId ? updated : item));
      setClearId('');
      setMessage(copyText("Đã xóa thông tin bổ sung cho vị trí ","Additional details removed for ") + application.jobTitle + '.');
    } catch {
      setError(copyText("Chưa xác nhận được kết quả xóa. Hãy tải lại hồ sơ để kiểm tra.","Could not confirm removal. Reload to check."));
    } finally { setSavingId(''); }
  };

  const editDraft = (application: CandidatePortalApplication) => {
    setClearId('');
    setProfileDrafts((current) => ({
      ...current,
      [application.candidateId]: current[application.candidateId] || {
        fullName: application.fullName, phone: application.phone, summary: application.summary,
        skills: application.skills.join(', '), portfolioUrl: application.portfolioUrl, portfolioLinks: application.portfolioLinks || [],
        experience: application.experience || [], projects: application.projects || [],
      },
    }));
  };

  const saveProfile = async (application: CandidatePortalApplication) => {
    const draft = profileDrafts[application.candidateId];
    if (!draft) return;
    if (draft.experience.some((item) => !item.organization.trim() || !item.title.trim()) || draft.projects.some((item) => !item.name.trim())) {
      setError(copyText("Hãy điền chức danh và tổ chức cho từng kinh nghiệm, cùng tên cho từng dự án.","Enter a role and organization for every experience, and a name for each project."));
      return;
    }
    setSavingId(application.candidateId); setError(''); setMessage('');
    try {
      const updated = await candidatePortalApi.updateProfile(application.jobId, application.candidateId, {
        ...draft,
        skills: draft.skills.split(',').map((skill) => skill.trim()).filter(Boolean).slice(0, 40),
      });
      setApplications((current) => current.map((item) => item.candidateId === updated.candidateId ? updated : item));
      closeDraft(application.candidateId);
      setMessage(copyText("Hồ sơ đã được cập nhật.","Profile updated."));
    } catch { setError(copyText("Không cập nhật được hồ sơ. Kiểm tra liên kết portfolio (HTTPS) rồi thử lại.","Could not update your profile. Check your HTTPS portfolio links and try again.")); }
    finally { setSavingId(''); }
  };

  const respond = async (application: CandidatePortalApplication, response: 'ACCEPTED' | 'RESCHEDULE_REQUESTED') => {
    setSavingId(application.candidateId); setError(''); setMessage('');
    try {
      const updated = await candidatePortalApi.respondToInterview(application.jobId, application.candidateId, response,
        response === 'RESCHEDULE_REQUESTED' ? responseMessages[application.candidateId] || '' : '',
        application.interviewDetails?.scheduledAt ?? null);
      setApplications((current) => current.map((item) => item.candidateId === updated.candidateId ? updated : item));
      setMessage(response === 'ACCEPTED' ? copyText("Đã xác nhận lịch phỏng vấn.","Interview confirmed.") : copyText("Đã gửi đề nghị đổi lịch cho bộ phận tuyển dụng.","Rescheduling request sent to the hiring team."));
    } catch (requestError) {
      if ((requestError as { response?: { status?: number } }).response?.status === 409) {
        setError(copyText("Lịch phỏng vấn đã thay đổi. Hãy xem lại lịch trước khi phản hồi.","The interview has changed. Review the new schedule before responding."));
        try {
          const fresh = await candidatePortalApi.getApplications();
          setApplications(fresh);
          setResponseMessages(current => ({ ...current, [application.candidateId]: '' }));
        } catch { setError(copyText("Chưa tải được lịch mới. Hãy tải lại trang trước khi phản hồi.","Could not load the latest schedule. Reload before responding.")); }
      } else setError(copyText("Chưa gửi được phản hồi. Hãy tải lại trang rồi thử lại.","Could not send your response. Reload and try again."));
    }
    finally { setSavingId(''); }
  };

  useEffect(() => {
    if (!authenticated || savingId || loggingOut) return;
    let active = true;
    const timer = setInterval(async () => {
      if (document.hidden) return;
      try {
        const fresh = await candidatePortalApi.getApplications();
        if (active) setApplications(fresh);
      } catch (error) {
        if (active && isUnauthorized(error)) { setAuthenticated(false); setApplications([]); setProfileDrafts({}); }
      }
    }, 60000);
    return () => { active = false; clearInterval(timer); };
  },[authenticated,savingId,loggingOut]);

  const cvHref = (application: CandidatePortalApplication) =>
    `/api/recruitment/public/portal/applications/${application.jobId}/${application.candidateId}/cv`;

  if (!authenticated) return <PortalEntry loading={loading} initialError={error} initialMessage={message} />;

  return (
    <main className="min-h-screen bg-bg px-4 py-8 text-fg sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
          <Link to="/careers" className="font-display text-lg font-bold"><img src="/images/px18/brand-logos/logo-mark-color.svg" alt="" className="mr-2 hidden h-8 w-8 sm:inline-block" />PeopleInsight <span className="text-primary">Careers</span></Link>
          <Link to="/careers#jobs" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted hover:text-primary">{copyText("Tìm việc","Find jobs")} <ArrowRight size={15} /></Link>
        </header>

        <section className="mt-8 rounded-3xl bg-[#11142A] p-6 text-white sm:p-9">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.15em] text-[#B9B5FF]"><LockKeyhole size={15} /> {copyText("Khu vực riêng tư","Private area")}</p>
          <h1 className="mt-3 font-display text-3xl font-semibold sm:text-5xl">{copyText("Không gian ứng viên","Candidate workspace")}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300">{copyText("Xem lịch sử ứng tuyển, cập nhật thông tin liên hệ và phản hồi lịch phỏng vấn.","View your applications, edit contact details and respond to interviews.")}</p>
        </section>

        {error && <div role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">{error}</div>}
        {message && <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">{message}</div>}

        <>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-semibold">{copyText("Lịch sử ứng tuyển","Application history")}</h2><p className="mt-1 text-sm text-muted">{copyText("Các hồ sơ khớp với email đã xác thực.","Applications associated with your verified email.")}</p></div><button type="button" disabled={loggingOut} onClick={() => void logout()} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold disabled:opacity-60"><LogOut size={15} /> {loggingOut ? copyText("Đang đăng xuất…","Signing out…") : copyText("Đăng xuất","Sign out")}</button></div>
            <p className="my-4 text-sm">{applications.length} {copyText("hồ sơ ·","applications ·")} {applications.filter(a=>a.status==='INTERVIEW').length} {copyText("phỏng vấn ·","interviews ·")} {applications.filter(a=>a.status==='OFFER').length} {copyText("lời mời · Cập nhật mỗi phút","offers · Updates every minute")}</p>
            {!applications.length ? <div className="mt-5 rounded-2xl border border-dashed border-line bg-surface p-10 text-center"><BriefcaseBusiness size={26} className="mx-auto text-muted" /><h3 className="mt-3 font-semibold">{copyText("Chưa có hồ sơ ứng tuyển","No applications yet")}</h3><p className="mt-2 text-sm text-muted">{copyText("Thử yêu cầu liên kết bằng email đã dùng khi nộp CV.","Request a link using the email you applied with.")}</p></div> : <div className="mt-5 space-y-5">{applications.map((application) => {
              const draft = profileDrafts[application.candidateId];
              const interview = application.status === 'INTERVIEW' ? application.interviewDetails : null;
              const isOnlineInterview = Boolean(interview && /trực tuyến|online|video/i.test(interview.interviewType));
              let meetingUrl = '';
              if (isOnlineInterview && interview?.interviewLocation) {
                try {
                  const parsedUrl = new URL(interview.interviewLocation);
                  if (parsedUrl.protocol === 'https:' && !parsedUrl.username && !parsedUrl.password) meetingUrl = parsedUrl.href;
                } catch { /* A location label is not necessarily a join link. */ }
              }
              const busy = Boolean(savingId) || loggingOut;
              const hasExtras = Boolean(application.phone || application.summary || application.skills?.length ||
                application.portfolioUrl || application.portfolioLinks?.length || application.experience?.length || application.projects?.length);
              const activeStage = candidateStages.findIndex((stage) => stage.status === application.status);
              const statusHistory = [...(application.statusHistory || [])].sort((a, b) => new Date(a.changedAt).getTime() - new Date(b.changedAt).getTime());
              return <article key={`${application.jobId}-${application.candidateId}`} aria-labelledby={`application-title-${application.jobId}-${application.candidateId}`} className="overflow-hidden rounded-2xl bg-surface">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line p-5 sm:p-6"><div className="min-w-0"><p className="inline-flex items-center gap-2 text-xs text-muted"><BriefcaseBusiness size={14} /> {copyText("Vị trí ứng tuyển","Position")}</p><h3 id={`application-title-${application.jobId}-${application.candidateId}`} className="mt-2 text-lg font-semibold">{application.jobTitle}</h3><p className="mt-1 text-xs text-muted">{copyText("Nộp ngày","Applied on")} {new Date(application.appliedAt).toLocaleDateString('vi-VN')}</p></div><span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">{candidateStatus[application.status] || application.status}</span></div>
                <ApplicantTools item={application} update={updated=>setApplications(list=>list.map(a=>a.candidateId===updated.candidateId?updated:a))}/>
                {activeStage >= 0 ? <ol aria-label={`Tiến độ tuyển dụng: ${candidateStatus[application.status]}`} className="grid grid-cols-2 gap-3 border-b border-line px-5 py-4 sm:grid-cols-4 sm:px-6">{candidateStages.map((stage, index) => {
                  const complete = index < activeStage;
                  const current = index === activeStage;
                  return <li key={stage.status} aria-current={current ? 'step' : undefined} className={`flex min-w-0 items-center gap-2 text-xs ${current ? 'font-semibold text-primary' : complete ? 'font-medium text-fg' : 'text-muted'}`}>
                    <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${current ? 'border-primary bg-primary text-white' : complete ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-line bg-bg'}`}>{complete ? <Check size={13} /> : <span>{index + 1}</span>}</span>
                    <span className="truncate">{stage.label}</span><span className="sr-only">{complete ? copyText("Đã hoàn thành","Completed") : current ? copyText("Trạng thái hiện tại","Current stage") : copyText("Chưa đến bước này","Upcoming")}</span>
                  </li>;
                })}</ol> : application.status === 'REJECTED' ? <p role="status" className="border-b border-line px-5 py-3 text-sm text-muted sm:px-6">{copyText("Hồ sơ đã kết thúc ở trạng thái hiện tại; chưa có bước tiếp theo.","Application closed at this stage.")}</p> : null}
                <section aria-label={copyText("Lịch sử cập nhật hồ sơ","Application updates")} className="border-b border-line px-5 py-4 sm:px-6">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">{copyText("Lịch sử trạng thái","Status history")}</h4>
                  {statusHistory.length ? <ol className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                    {statusHistory.map((entry, index) => <li key={`${entry.status}-${entry.changedAt}-${index}`} className="flex items-center gap-2 text-xs">
                      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                      <span className="font-medium">{candidateStatus[entry.status] || entry.status}</span>
                      <time dateTime={entry.changedAt} className="text-muted">{new Date(entry.changedAt).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' })}</time>
                    </li>)}
                  </ol> : <p className="mt-2 text-xs leading-5 text-muted">{copyText("Hệ thống chưa lưu thời điểm thay đổi trạng thái cho hồ sơ này.","No status change dates have been recorded yet.")}</p>}
                </section>
                <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-2">
                  <div className="space-y-4"><div className="flex items-start gap-3"><UserRound size={17} className="mt-1 text-primary" /><div><p className="font-medium">{application.fullName}</p><p className="mt-1 text-sm text-muted">{application.email} · {application.phone || copyText("Chưa có số điện thoại","No phone number")}</p></div></div><div className="flex flex-wrap gap-2">{application.cvUrl && <a href={cvHref(application)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold"><FileText size={15} /> {copyText("Mở CV","Open CV")}</a>}{application.portfolioUrl && /^https:\/\//i.test(application.portfolioUrl) && <a href={application.portfolioUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold">Portfolio <ArrowRight size={14} /></a>}{(application.portfolioLinks || []).filter((link) => /^https:\/\//i.test(link.url)).map((link, index) => <a key={`${link.url}-${index}`} href={link.url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold">{link.label}<ArrowRight size={14} /></a>)}<button type="button" disabled={busy || !!draft} onClick={() => editDraft(application)} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-surface-2 px-3 text-sm font-semibold">{copyText("Cập nhật Career Passport","Edit Career Passport")}</button></div>
                    {!draft && <div className="space-y-4">{application.summary && <p className="whitespace-pre-wrap text-sm leading-6 text-muted">{application.summary}</p>}{(application.skills || []).length > 0 && <div><p className="text-xs font-semibold uppercase tracking-wide text-muted">{copyText("Kỹ năng","Skills")}</p><div className="mt-2 flex flex-wrap gap-2">{application.skills.map((skill) => <span key={skill} className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{skill}</span>)}</div></div>}{(application.experience || []).length > 0 && <div><p className="text-xs font-semibold uppercase tracking-wide text-muted">{copyText("Kinh nghiệm","Experience")}</p><div className="mt-2 space-y-3">{application.experience.map((item, index) => <div key={`${item.organization}-${index}`} className="border-l-2 border-primary/30 pl-3"><p className="text-sm font-semibold">{item.title} · {item.organization}</p><p className="mt-0.5 text-xs text-muted">{item.startDate} – {item.endDate || copyText("Hiện tại","Present")}</p>{item.description && <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{item.description}</p>}</div>)}</div></div>}{(application.projects || []).length > 0 && <div><p className="text-xs font-semibold uppercase tracking-wide text-muted">{copyText("Dự án","Projects")}</p><div className="mt-2 space-y-2">{application.projects.map((project, index) => <div key={`${project.name}-${index}`}><p className="text-sm font-semibold">{project.name}</p>{project.description && <p className="mt-1 text-sm text-muted">{project.description}</p>}{project.url && /^https:\/\//i.test(project.url) && <a href={project.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex text-xs font-semibold text-primary">{copyText("Mở dự án","View project")} <ArrowRight size={13} className="ml-1" /></a>}</div>)}</div></div>}</div>}
                    {!draft && <div className="space-y-2 text-xs leading-5 text-muted">
                      <p>{copyText("Thông tin được lưu theo từng đơn ứng tuyển và chỉ hiển thị cho bạn cùng bộ phận tuyển dụng có quyền truy cập.","Details are saved per application and visible only to you and authorized recruiters.")}</p>
                      {hasExtras && (clearId !== application.candidateId ?
                        <button type="button" disabled={busy} className="min-h-11 font-semibold underline underline-offset-4" onClick={() => setClearId(application.candidateId)}>{copyText("Xóa thông tin bổ sung","Remove additional details")}</button> :
                        <div role="group" aria-label={copyText("Xác nhận xóa thông tin bổ sung","Confirm removal")} className="rounded-xl border border-line bg-bg p-4 text-sm text-fg">
                          <p>{copyText("Bạn sẽ xóa số điện thoại, giới thiệu, kỹ năng, kinh nghiệm, dự án và liên kết portfolio của đơn","This removes phone number, introduction, skills, experience, projects and portfolio links from")} <strong>{application.jobTitle}</strong>{copyText(". Thao tác này không thể hoàn tác.",". This cannot be undone.")}</p>
                          <p className="mt-2">{copyText("Tên, email, CV gốc, kết quả đối chiếu, lịch phỏng vấn và lịch sử ứng tuyển vẫn được giữ. Thông tin trong tệp CV gốc không thay đổi.","Your name, email, original CV, matching results, interviews and application history will remain. Your original CV file will not change.")}</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button type="button" disabled={busy} className="min-h-11 rounded-xl border border-line px-4" onClick={() => setClearId('')}>{copyText("Giữ thông tin","Keep details")}</button>
                            <button type="button" disabled={busy} className="min-h-11 rounded-xl bg-rose-700 px-4 font-semibold text-white" onClick={() => void clearProfile(application)}>{copyText("Xác nhận xóa","Confirm removal")}</button>
                          </div>
                        </div>)}
                    </div>}
                    {draft && <div className="space-y-4 rounded-xl bg-bg p-4"><label className="block text-sm font-medium">{copyText("Họ và tên","Full name")}<input maxLength={120} value={draft.fullName} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, fullName: event.target.value } }))} className="app-input mt-1" /></label><label className="block text-sm font-medium">{copyText("Số điện thoại","Phone number")}<input maxLength={30} value={draft.phone} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, phone: event.target.value } }))} className="app-input mt-1" /></label><label className="block text-sm font-medium">{copyText("Kỹ năng","Skills")}<input maxLength={2400} value={draft.skills} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, skills: event.target.value } }))} className="app-input mt-1" /></label><label className="block text-sm font-medium">Portfolio HTTPS<input type="url" maxLength={1200} value={draft.portfolioUrl} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, portfolioUrl: event.target.value } }))} className="app-input mt-1" /></label><section aria-label="Portfolio and work samples" className="space-y-3 rounded-lg border border-line p-3"><div className="flex items-center justify-between gap-2"><h4 className="text-sm font-semibold">{copyText("Portfolio &amp; sản phẩm","Portfolio and work samples")}</h4><button type="button" disabled={draft.portfolioLinks.length >= 10} onClick={() => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, portfolioLinks: [...draft.portfolioLinks, { label: '', type: 'OTHER', url: '' }] } }))} className="min-h-9 rounded-lg bg-surface-2 px-3 text-xs font-semibold">{copyText("Thêm liên kết","Add link")}</button></div>{draft.portfolioLinks.map((link, index) => <div key={index} className="grid gap-2 sm:grid-cols-3"><input aria-label={`Tên portfolio ${index + 1}`} maxLength={120} placeholder={copyText("Tên liên kết","Link name")} value={link.label} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, portfolioLinks: draft.portfolioLinks.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item) } }))} className="app-input" /><select aria-label={`Loại portfolio ${index + 1}`} value={link.type} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, portfolioLinks: draft.portfolioLinks.map((item, itemIndex) => itemIndex === index ? { ...item, type: event.target.value as typeof item.type } : item) } }))} className="app-input"><option value="WEBSITE">Website</option><option value="GITHUB">GitHub</option><option value="VIDEO">Video</option><option value="PRODUCT">{copyText("Sản phẩm","Product")}</option><option value="OTHER">{copyText("Khác","Other")}</option></select><div className="flex gap-2"><input aria-label={`URL portfolio ${index + 1} (HTTPS)`} type="url" maxLength={1200} placeholder="https://" value={link.url} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, portfolioLinks: draft.portfolioLinks.map((item, itemIndex) => itemIndex === index ? { ...item, url: event.target.value } : item) } }))} className="app-input min-w-0 flex-1" /><button type="button" aria-label={`Xóa liên kết portfolio ${index + 1}`} onClick={() => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, portfolioLinks: draft.portfolioLinks.filter((_, itemIndex) => itemIndex !== index) } }))} className="min-h-10 rounded-lg border border-line px-3 text-xs">{copyText("Xóa","Remove")}</button></div></div>)}</section><label className="block text-sm font-medium">{copyText("Giới thiệu","Introduction")}<textarea maxLength={2000} rows={3} value={draft.summary} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, summary: event.target.value } }))} className="app-input mt-1" /></label>
                      <div className="space-y-3"><div className="flex items-center justify-between gap-3"><h4 className="text-sm font-semibold">{copyText("Kinh nghiệm","Experience")}</h4><button type="button" disabled={draft.experience.length >= 10} onClick={() => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, experience: [...draft.experience, { organization: '', title: '', startDate: '', endDate: '', description: '' }] } }))} ref={(node) => { experienceAddRefs.current[application.candidateId] = node; }} aria-label={copyText("Thêm kinh nghiệm","Add experience")} className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-surface-2 px-3 text-xs font-semibold"><Plus size={14} /> {copyText("Thêm","Add")}</button></div>{draft.experience.map((item, index) => <div key={index} className="space-y-2 rounded-lg border border-line bg-surface p-3"><div className="grid gap-2 sm:grid-cols-2"><input ref={(node) => { const refs = experienceTitleRefs.current[application.candidateId] || (experienceTitleRefs.current[application.candidateId] = []); refs[index] = node; }} aria-label={`Chức danh, kinh nghiệm ${index + 1}`} placeholder={copyText("Chức danh","Job title")} maxLength={120} value={item.title} onChange={(event) => { const experience = [...draft.experience]; experience[index] = { ...item, title: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, experience } })); }} className="app-input" /><input aria-label={`Tổ chức, kinh nghiệm ${index + 1}`} placeholder={copyText("Công ty / tổ chức","Company or organization")} maxLength={120} value={item.organization} onChange={(event) => { const experience = [...draft.experience]; experience[index] = { ...item, organization: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, experience } })); }} className="app-input" /><input aria-label={`Ngày bắt đầu, kinh nghiệm ${index + 1}`} placeholder={copyText("Bắt đầu","Start")} maxLength={30} value={item.startDate} onChange={(event) => { const experience = [...draft.experience]; experience[index] = { ...item, startDate: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, experience } })); }} className="app-input" /><input aria-label={`Ngày kết thúc, kinh nghiệm ${index + 1}`} placeholder={copyText("Kết thúc / Hiện tại","End or present")} maxLength={30} value={item.endDate} onChange={(event) => { const experience = [...draft.experience]; experience[index] = { ...item, endDate: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, experience } })); }} className="app-input" /></div><textarea aria-label={`Mô tả, kinh nghiệm ${index + 1}`} placeholder={copyText("Mô tả ngắn","Short description")} maxLength={1000} rows={2} value={item.description} onChange={(event) => { const experience = [...draft.experience]; experience[index] = { ...item, description: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, experience } })); }} className="app-input" /><button type="button" aria-label={`X\u00f3a kinh nghi\u1ec7m ${index + 1}`} onClick={() => { const nextIndex = index < draft.experience.length - 1 ? index : index - 1; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, experience: draft.experience.filter((_, itemIndex) => itemIndex !== index) } })); requestAnimationFrame(() => nextIndex >= 0 ? experienceTitleRefs.current[application.candidateId]?.[nextIndex]?.focus() : experienceAddRefs.current[application.candidateId]?.focus()); }} className="inline-flex min-h-8 items-center gap-1 text-xs font-medium text-rose-700"><Trash2 size={13} /> {copyText("Xóa mục","Remove entry")} {index + 1}</button></div>)}</div>
                      <div className="space-y-3"><div className="flex items-center justify-between gap-3"><h4 className="text-sm font-semibold">{copyText("Dự án &amp; Portfolio","Projects and portfolio")}</h4><button type="button" disabled={draft.projects.length >= 10} onClick={() => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, projects: [...draft.projects, { name: '', description: '', url: '' }] } }))} ref={(node) => { projectAddRefs.current[application.candidateId] = node; }} aria-label={copyText("Thêm dự án","Add project")} className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-surface-2 px-3 text-xs font-semibold"><Plus size={14} /> {copyText("Thêm","Add")}</button></div>{draft.projects.map((project, index) => <div key={index} className="space-y-2 rounded-lg border border-line bg-surface p-3"><input ref={(node) => { const refs = projectNameRefs.current[application.candidateId] || (projectNameRefs.current[application.candidateId] = []); refs[index] = node; }} aria-label={`Tên dự án ${index + 1}`} placeholder={copyText("Tên dự án","Project name")} maxLength={120} value={project.name} onChange={(event) => { const projects = [...draft.projects]; projects[index] = { ...project, name: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, projects } })); }} className="app-input" /><textarea aria-label={`Mô tả dự án ${index + 1}`} placeholder={copyText("Mô tả ngắn","Short description")} maxLength={1000} rows={2} value={project.description} onChange={(event) => { const projects = [...draft.projects]; projects[index] = { ...project, description: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, projects } })); }} className="app-input" /><input aria-label={`Liên kết dự án ${index + 1} (HTTPS)`} type="url" placeholder={copyText("Liên kết HTTPS (không bắt buộc)","HTTPS link (optional)")} maxLength={1200} value={project.url} onChange={(event) => { const projects = [...draft.projects]; projects[index] = { ...project, url: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, projects } })); }} className="app-input" /><button type="button" aria-label={`X\u00f3a d\u1ef1 \u00e1n ${index + 1}`} onClick={() => { const nextIndex = index < draft.projects.length - 1 ? index : index - 1; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, projects: draft.projects.filter((_, itemIndex) => itemIndex !== index) } })); requestAnimationFrame(() => nextIndex >= 0 ? projectNameRefs.current[application.candidateId]?.[nextIndex]?.focus() : projectAddRefs.current[application.candidateId]?.focus()); }} className="inline-flex min-h-8 items-center gap-1 text-xs font-medium text-rose-700"><Trash2 size={13} /> {copyText("Xóa mục","Remove entry")} {index + 1}</button></div>)}</div>
                      <button type="button" disabled={busy} onClick={() => void saveProfile(application)} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white disabled:opacity-60"><Check size={15} /> {busy ? copyText("Đang lưu…","Saving…") : copyText("Lưu Career Passport","Save Career Passport")}</button>
                      <button type="button" disabled={busy} onClick={() => closeDraft(application.candidateId)} className="ml-2 min-h-11 px-2 text-sm font-semibold">{copyText("Hủy chỉnh sửa","Cancel editing")}</button></div>}
                  </div>
                  <div className="rounded-xl bg-bg p-4 sm:p-5">{interview ? <><div className="flex items-center gap-2 text-sm font-semibold"><CalendarDays size={17} className="text-primary" /> {copyText("Lịch phỏng vấn","Interview schedule")}</div><p className="mt-3 font-semibold">{interview.interviewTime} · {new Date(`${interview.interviewDate}T12:00:00`).toLocaleDateString('vi-VN')}</p><p className="mt-1 text-sm text-muted">{interview.interviewType} · {interview.interviewLocation}</p><p className="mt-1 text-xs text-muted">{copyText("Giờ Việt Nam (ICT, UTC+7)","Vietnam time (ICT, UTC+7)")}</p><button type="button" onClick={() => downloadInterviewCalendar({ jobId: application.jobId, candidateId: application.candidateId, jobTitle: application.jobTitle, candidateName: application.fullName, candidateEmail: application.email, interviewDate: interview.interviewDate, interviewTime: interview.interviewTime, interviewType: interview.interviewType, interviewLocation: interview.interviewLocation, publicInterviewer: interview.publicInterviewer, notes: interview.notes })} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-semibold"><Download size={15} /> {copyText("Thêm vào lịch (.ics)","Add to calendar (.ics)")}</button><p className="mt-1 text-xs text-muted">{copyText("Tệp lịch mặc định 60 phút, bạn có thể chỉnh sau khi nhập.","The event defaults to 60 minutes. Adjust it in your calendar.")}</p>{meetingUrl && <a href={meetingUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-white">{copyText("Tham gia cuộc gọi","Join call")} <ArrowRight size={15} /></a>}{isOnlineInterview && <InterviewDeviceCheck />}{interview.publicInterviewer && <p className="mt-3 text-sm [overflow-wrap:anywhere]">{copyText("Người phỏng vấn ·","Interviewer ·")} <strong>{interview.publicInterviewer}</strong></p>}
                  <section className="mt-4 rounded-xl border border-line bg-surface p-4" aria-label={copyText("Chuẩn bị phỏng vấn","Interview preparation")}>
                    <h4 className="text-sm font-semibold">{copyText("Chuẩn bị phỏng vấn","Interview preparation")}</h4>
                    <p className="mt-1 text-sm leading-6 text-muted">{isOnlineInterview ? copyText("Kiểm tra kết nối, camera và micro trước giờ hẹn. Chọn nơi yên tĩnh để tham gia cuộc gọi.","Check your connection, camera and microphone before joining.") : copyText("Kiểm tra địa chỉ và dự trù thời gian di chuyển trước giờ hẹn.","Check the address and allow time for travel.")}</p>
                    {interview.notes && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">{interview.notes}</p>}
                  </section><p className="mt-4 text-xs text-muted">{copyText("Phản hồi:","Response")} {application.response.status === 'ACCEPTED' ? copyText("Đã xác nhận","Confirmed") : application.response.status === 'RESCHEDULE_REQUESTED' ? copyText("Đã đề nghị đổi lịch","Rescheduling requested") : copyText("Chưa phản hồi","Pending")}</p>{application.response.message && <p className="mt-1 text-sm text-muted">{application.response.message}</p>}{application.response.status === 'PENDING' && <><label className="mt-4 block text-sm font-medium">{copyText("Ghi chú nếu cần đổi lịch","Rescheduling note")}<textarea maxLength={1000} rows={2} value={responseMessages[application.candidateId] || ''} onChange={(event) => setResponseMessages((current) => ({ ...current, [application.candidateId]: event.target.value }))} className="app-input mt-1" /></label><div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => void respond(application, 'ACCEPTED')} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-white disabled:opacity-60"><Check size={15} /> {copyText("Xác nhận","Confirm")}</button><button type="button" disabled={busy} onClick={() => void respond(application, 'RESCHEDULE_REQUESTED')} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold disabled:opacity-60"><RefreshCw size={15} /> {copyText("Đề nghị đổi lịch","Request another time")}</button></div></>}</> : <p className="text-sm leading-6 text-muted">{copyText("Chưa có lịch phỏng vấn. Nếu được mời, thông tin sẽ xuất hiện tại đây.","No interview scheduled yet. Invitations will appear here.")}</p>}</div>
                </div>
              </article>;
            })}</div>}
          </>
      </div>
    </main>
  );
};

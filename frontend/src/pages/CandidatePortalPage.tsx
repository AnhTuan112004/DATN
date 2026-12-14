/**
 * [Tuyển dụng & Cổng công khai] Cổng ứng viên (/candidate-portal): tra cứu tiến độ hồ sơ, tải lịch phỏng vấn (.ics) và kiểm tra camera/micro.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BriefcaseBusiness, CalendarDays, Check, Download, FileText, LockKeyhole, LogOut, Plus, RefreshCw, Send, Trash2, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { candidatePortalApi } from '../api/candidatePortal';
import type { CandidatePortalApplication } from '../api/candidatePortal';
import { downloadInterviewCalendar } from '../utils/interviewCalendar';
import { InterviewDeviceCheck } from '../components/careers/InterviewDeviceCheck';

const candidateStatus: Record<string, string> = {
  APPLIED: 'Đã tiếp nhận', SCREENED: 'Đang xem xét', INTERVIEW: 'Mời phỏng vấn', OFFER: 'Đề nghị tuyển dụng', REJECTED: 'Đã kết thúc',
};
const candidateStages = [
  { status: 'APPLIED', label: 'Tiếp nhận' },
  { status: 'SCREENED', label: 'Xem xét' },
  { status: 'INTERVIEW', label: 'Phỏng vấn' },
  { status: 'OFFER', label: 'Đề nghị' },
];

const isUnauthorized = (error: unknown) => (error as { response?: { status?: number } })?.response?.status === 401;
type Experience = CandidatePortalApplication['experience'][number];
type Project = CandidatePortalApplication['projects'][number];
type ProfileDraft = { fullName: string; phone: string; summary: string; skills: string; portfolioUrl: string; portfolioLinks: CandidatePortalApplication['portfolioLinks']; experience: Experience[]; projects: Project[] };

export const CandidatePortalPage: React.FC = () => {
  const [applications, setApplications] = useState<CandidatePortalApplication[]>([]);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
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
          setError('Liên kết không hợp lệ, đã dùng hoặc hết hạn. Hãy yêu cầu liên kết mới.');
        } else if (exchanging || !isUnauthorized(requestError)) {
          setError('Không tải được hồ sơ. Hãy kiểm tra kết nối rồi thử lại.');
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

  const requestAccess = async (event: React.FormEvent) => {
    event.preventDefault(); setRequesting(true); setError(''); setMessage('');
    try {
      const result = await candidatePortalApi.requestAccess(email);
      setMessage(result.message || 'Nếu email khớp hồ sơ, liên kết truy cập sẽ được gửi.');
    } catch {
      setError('Chưa gửi được yêu cầu. Kiểm tra kết nối rồi thử lại.');
    } finally { setRequesting(false); }
  };

  const logout = async () => {
    setLoggingOut(true); setError(''); setMessage('');
    try {
      await candidatePortalApi.logout();
      setAuthenticated(false);
      setApplications([]);
      setProfileDrafts({});
      setResponseMessages({});
      setClearId('');
      setMessage('Bạn đã đăng xuất khỏi Candidate Portal.');
    } catch {
      setError('Chưa thể kết thúc phiên đăng nhập. Hãy kiểm tra kết nối rồi thử lại.');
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
      setMessage('Đã xóa thông tin bổ sung cho vị trí ' + application.jobTitle + '.');
    } catch {
      setError('Chưa xác nhận được kết quả xóa. Hãy tải lại hồ sơ để kiểm tra.');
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
      setError('Hãy điền chức danh và tổ chức cho từng kinh nghiệm, cùng tên cho từng dự án.');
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
      setMessage('Hồ sơ đã được cập nhật.');
    } catch { setError('Không cập nhật được hồ sơ. Kiểm tra liên kết portfolio (HTTPS) rồi thử lại.'); }
    finally { setSavingId(''); }
  };

  const respond = async (application: CandidatePortalApplication, response: 'ACCEPTED' | 'RESCHEDULE_REQUESTED') => {
    setSavingId(application.candidateId); setError(''); setMessage('');
    try {
      const updated = await candidatePortalApi.respondToInterview(application.jobId, application.candidateId, response,
        response === 'RESCHEDULE_REQUESTED' ? responseMessages[application.candidateId] || '' : '',
        application.interviewDetails?.scheduledAt ?? null);
      setApplications((current) => current.map((item) => item.candidateId === updated.candidateId ? updated : item));
      setMessage(response === 'ACCEPTED' ? 'Đã xác nhận lịch phỏng vấn.' : 'Đã gửi đề nghị đổi lịch cho bộ phận tuyển dụng.');
    } catch (requestError) {
      if ((requestError as { response?: { status?: number } }).response?.status === 409) {
        setError('Lịch phỏng vấn đã thay đổi. Hãy xem lại lịch trước khi phản hồi.');
        try {
          const fresh = await candidatePortalApi.getApplications();
          setApplications(fresh);
          setResponseMessages(current => ({ ...current, [application.candidateId]: '' }));
        } catch { setError('Chưa tải được lịch mới. Hãy tải lại trang trước khi phản hồi.'); }
      } else setError('Chưa gửi được phản hồi. Hãy tải lại trang rồi thử lại.');
    }
    finally { setSavingId(''); }
  };

  const cvHref = (application: CandidatePortalApplication) =>
    `/api/recruitment/public/portal/applications/${application.jobId}/${application.candidateId}/cv`;

  return (
    <main className="min-h-screen bg-bg px-4 py-8 text-fg sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
          <Link to="/careers" className="font-display text-lg font-bold">PeopleInsight <span className="text-primary">Careers</span></Link>
          <Link to="/careers#jobs" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted hover:text-primary">Tìm việc <ArrowRight size={15} /></Link>
        </header>

        <section className="mt-8 rounded-3xl bg-[#11142A] p-6 text-white sm:p-9">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.15em] text-[#B9B5FF]"><LockKeyhole size={15} /> Khu vực riêng tư</p>
          <h1 className="mt-3 font-display text-3xl font-semibold sm:text-5xl">Candidate Portal</h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300">Xem lịch sử ứng tuyển, cập nhật thông tin liên hệ và phản hồi lịch phỏng vấn. Liên kết đăng nhập được gửi đến email đã dùng khi ứng tuyển.</p>
        </section>

        {error && <div role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">{error}</div>}
        {message && <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">{message}</div>}

        {loading ? <div role="status" className="mt-8 rounded-2xl bg-surface p-6 text-sm text-muted">Đang kiểm tra liên kết…</div>
          : !authenticated ? <section className="mt-8 rounded-2xl bg-surface p-6 sm:p-8">
            <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><Send size={19} /></span><div><h2 className="font-semibold">Gửi liên kết đăng nhập</h2><p className="mt-1 text-sm text-muted">Hết hạn sau 15 phút và chỉ sử dụng được một lần.</p></div></div>
            <form onSubmit={(event) => void requestAccess(event)} className="mt-6 flex flex-col gap-3 sm:flex-row"><label className="sr-only" htmlFor="candidate-email">Email ứng tuyển</label><input id="candidate-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email bạn đã dùng để ứng tuyển" className="app-input min-h-12 flex-1" /><button type="submit" disabled={requesting} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{requesting ? 'Đang gửi…' : 'Gửi liên kết'} <ArrowRight size={15} /></button></form>
          </section> : <>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-semibold">Lịch sử ứng tuyển</h2><p className="mt-1 text-sm text-muted">Các hồ sơ khớp với email đã xác thực.</p></div><button type="button" disabled={loggingOut} onClick={() => void logout()} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold disabled:opacity-60"><LogOut size={15} /> {loggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}</button></div>
            {!applications.length ? <div className="mt-5 rounded-2xl border border-dashed border-line bg-surface p-10 text-center"><BriefcaseBusiness size={26} className="mx-auto text-muted" /><h3 className="mt-3 font-semibold">Chưa có hồ sơ ứng tuyển</h3><p className="mt-2 text-sm text-muted">Thử yêu cầu liên kết bằng email đã dùng khi nộp CV.</p></div> : <div className="mt-5 space-y-5">{applications.map((application) => {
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
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line p-5 sm:p-6"><div className="min-w-0"><p className="inline-flex items-center gap-2 text-xs text-muted"><BriefcaseBusiness size={14} /> Vị trí ứng tuyển</p><h3 id={`application-title-${application.jobId}-${application.candidateId}`} className="mt-2 text-lg font-semibold">{application.jobTitle}</h3><p className="mt-1 text-xs text-muted">Nộp ngày {new Date(application.appliedAt).toLocaleDateString('vi-VN')}</p></div><span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">{candidateStatus[application.status] || application.status}</span></div>
                {activeStage >= 0 ? <ol aria-label={`Tiến độ tuyển dụng: ${candidateStatus[application.status]}`} className="grid grid-cols-2 gap-3 border-b border-line px-5 py-4 sm:grid-cols-4 sm:px-6">{candidateStages.map((stage, index) => {
                  const complete = index < activeStage;
                  const current = index === activeStage;
                  return <li key={stage.status} aria-current={current ? 'step' : undefined} className={`flex min-w-0 items-center gap-2 text-xs ${current ? 'font-semibold text-primary' : complete ? 'font-medium text-fg' : 'text-muted'}`}>
                    <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${current ? 'border-primary bg-primary text-white' : complete ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-line bg-bg'}`}>{complete ? <Check size={13} /> : <span>{index + 1}</span>}</span>
                    <span className="truncate">{stage.label}</span><span className="sr-only">{complete ? 'Đã hoàn thành' : current ? 'Trạng thái hiện tại' : 'Chưa đến bước này'}</span>
                  </li>;
                })}</ol> : application.status === 'REJECTED' ? <p role="status" className="border-b border-line px-5 py-3 text-sm text-muted sm:px-6">Hồ sơ đã kết thúc ở trạng thái hiện tại; chưa có bước tiếp theo.</p> : null}
                <section aria-label="Lịch sử cập nhật hồ sơ" className="border-b border-line px-5 py-4 sm:px-6">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">Lịch sử trạng thái</h4>
                  {statusHistory.length ? <ol className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                    {statusHistory.map((entry, index) => <li key={`${entry.status}-${entry.changedAt}-${index}`} className="flex items-center gap-2 text-xs">
                      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                      <span className="font-medium">{candidateStatus[entry.status] || entry.status}</span>
                      <time dateTime={entry.changedAt} className="text-muted">{new Date(entry.changedAt).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' })}</time>
                    </li>)}
                  </ol> : <p className="mt-2 text-xs leading-5 text-muted">Hệ thống chưa lưu thời điểm thay đổi trạng thái cho hồ sơ này.</p>}
                </section>
                <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-2">
                  <div className="space-y-4"><div className="flex items-start gap-3"><UserRound size={17} className="mt-1 text-primary" /><div><p className="font-medium">{application.fullName}</p><p className="mt-1 text-sm text-muted">{application.email} · {application.phone || 'Chưa có số điện thoại'}</p></div></div><div className="flex flex-wrap gap-2">{application.cvUrl && <a href={cvHref(application)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold"><FileText size={15} /> Mở CV</a>}{application.portfolioUrl && /^https:\/\//i.test(application.portfolioUrl) && <a href={application.portfolioUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold">Portfolio <ArrowRight size={14} /></a>}{(application.portfolioLinks || []).filter((link) => /^https:\/\//i.test(link.url)).map((link, index) => <a key={`${link.url}-${index}`} href={link.url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold">{link.label}<ArrowRight size={14} /></a>)}<button type="button" disabled={busy || !!draft} onClick={() => editDraft(application)} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-surface-2 px-3 text-sm font-semibold">Cập nhật Career Passport</button></div>
                    {!draft && <div className="space-y-4">{application.summary && <p className="whitespace-pre-wrap text-sm leading-6 text-muted">{application.summary}</p>}{(application.skills || []).length > 0 && <div><p className="text-xs font-semibold uppercase tracking-wide text-muted">Kỹ năng</p><div className="mt-2 flex flex-wrap gap-2">{application.skills.map((skill) => <span key={skill} className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{skill}</span>)}</div></div>}{(application.experience || []).length > 0 && <div><p className="text-xs font-semibold uppercase tracking-wide text-muted">Kinh nghiệm</p><div className="mt-2 space-y-3">{application.experience.map((item, index) => <div key={`${item.organization}-${index}`} className="border-l-2 border-primary/30 pl-3"><p className="text-sm font-semibold">{item.title} · {item.organization}</p><p className="mt-0.5 text-xs text-muted">{item.startDate} – {item.endDate || 'Hiện tại'}</p>{item.description && <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{item.description}</p>}</div>)}</div></div>}{(application.projects || []).length > 0 && <div><p className="text-xs font-semibold uppercase tracking-wide text-muted">Dự án</p><div className="mt-2 space-y-2">{application.projects.map((project, index) => <div key={`${project.name}-${index}`}><p className="text-sm font-semibold">{project.name}</p>{project.description && <p className="mt-1 text-sm text-muted">{project.description}</p>}{project.url && /^https:\/\//i.test(project.url) && <a href={project.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex text-xs font-semibold text-primary">Mở dự án <ArrowRight size={13} className="ml-1" /></a>}</div>)}</div></div>}</div>}
                    {!draft && <div className="space-y-2 text-xs leading-5 text-muted">
                      <p>Thông tin được lưu theo từng đơn ứng tuyển và chỉ hiển thị cho bạn cùng bộ phận tuyển dụng có quyền truy cập.</p>
                      {hasExtras && (clearId !== application.candidateId ?
                        <button type="button" disabled={busy} className="min-h-11 font-semibold underline underline-offset-4" onClick={() => setClearId(application.candidateId)}>Xóa thông tin bổ sung</button> :
                        <div role="group" aria-label="Xác nhận xóa thông tin bổ sung" className="rounded-xl border border-line bg-bg p-4 text-sm text-fg">
                          <p>Bạn sẽ xóa số điện thoại, giới thiệu, kỹ năng, kinh nghiệm, dự án và liên kết portfolio của đơn <strong>{application.jobTitle}</strong>. Thao tác này không thể hoàn tác.</p>
                          <p className="mt-2">Tên, email, CV gốc, kết quả đối chiếu, lịch phỏng vấn và lịch sử ứng tuyển vẫn được giữ. Thông tin trong tệp CV gốc không thay đổi.</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button type="button" disabled={busy} className="min-h-11 rounded-xl border border-line px-4" onClick={() => setClearId('')}>Giữ thông tin</button>
                            <button type="button" disabled={busy} className="min-h-11 rounded-xl bg-rose-700 px-4 font-semibold text-white" onClick={() => void clearProfile(application)}>Xác nhận xóa</button>
                          </div>
                        </div>)}
                    </div>}
                    {draft && <div className="space-y-4 rounded-xl bg-bg p-4"><label className="block text-sm font-medium">Họ và tên<input maxLength={120} value={draft.fullName} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, fullName: event.target.value } }))} className="app-input mt-1" /></label><label className="block text-sm font-medium">Số điện thoại<input maxLength={30} value={draft.phone} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, phone: event.target.value } }))} className="app-input mt-1" /></label><label className="block text-sm font-medium">Kỹ năng<input maxLength={2400} value={draft.skills} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, skills: event.target.value } }))} className="app-input mt-1" /></label><label className="block text-sm font-medium">Portfolio HTTPS<input type="url" maxLength={1200} value={draft.portfolioUrl} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, portfolioUrl: event.target.value } }))} className="app-input mt-1" /></label><section aria-label="Portfolio and work samples" className="space-y-3 rounded-lg border border-line p-3"><div className="flex items-center justify-between gap-2"><h4 className="text-sm font-semibold">Portfolio &amp; sản phẩm</h4><button type="button" disabled={draft.portfolioLinks.length >= 10} onClick={() => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, portfolioLinks: [...draft.portfolioLinks, { label: '', type: 'OTHER', url: '' }] } }))} className="min-h-9 rounded-lg bg-surface-2 px-3 text-xs font-semibold">Thêm liên kết</button></div>{draft.portfolioLinks.map((link, index) => <div key={index} className="grid gap-2 sm:grid-cols-3"><input aria-label={`Tên portfolio ${index + 1}`} maxLength={120} placeholder="Tên liên kết" value={link.label} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, portfolioLinks: draft.portfolioLinks.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item) } }))} className="app-input" /><select aria-label={`Loại portfolio ${index + 1}`} value={link.type} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, portfolioLinks: draft.portfolioLinks.map((item, itemIndex) => itemIndex === index ? { ...item, type: event.target.value as typeof item.type } : item) } }))} className="app-input"><option value="WEBSITE">Website</option><option value="GITHUB">GitHub</option><option value="VIDEO">Video</option><option value="PRODUCT">Sản phẩm</option><option value="OTHER">Khác</option></select><div className="flex gap-2"><input aria-label={`URL portfolio ${index + 1} (HTTPS)`} type="url" maxLength={1200} placeholder="https://" value={link.url} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, portfolioLinks: draft.portfolioLinks.map((item, itemIndex) => itemIndex === index ? { ...item, url: event.target.value } : item) } }))} className="app-input min-w-0 flex-1" /><button type="button" aria-label={`Xóa liên kết portfolio ${index + 1}`} onClick={() => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, portfolioLinks: draft.portfolioLinks.filter((_, itemIndex) => itemIndex !== index) } }))} className="min-h-10 rounded-lg border border-line px-3 text-xs">Xóa</button></div></div>)}</section><label className="block text-sm font-medium">Giới thiệu<textarea maxLength={2000} rows={3} value={draft.summary} onChange={(event) => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, summary: event.target.value } }))} className="app-input mt-1" /></label>
                      <div className="space-y-3"><div className="flex items-center justify-between gap-3"><h4 className="text-sm font-semibold">Kinh nghiệm</h4><button type="button" disabled={draft.experience.length >= 10} onClick={() => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, experience: [...draft.experience, { organization: '', title: '', startDate: '', endDate: '', description: '' }] } }))} ref={(node) => { experienceAddRefs.current[application.candidateId] = node; }} aria-label="Thêm kinh nghiệm" className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-surface-2 px-3 text-xs font-semibold"><Plus size={14} /> Thêm</button></div>{draft.experience.map((item, index) => <div key={index} className="space-y-2 rounded-lg border border-line bg-surface p-3"><div className="grid gap-2 sm:grid-cols-2"><input ref={(node) => { const refs = experienceTitleRefs.current[application.candidateId] || (experienceTitleRefs.current[application.candidateId] = []); refs[index] = node; }} aria-label={`Chức danh, kinh nghiệm ${index + 1}`} placeholder="Chức danh" maxLength={120} value={item.title} onChange={(event) => { const experience = [...draft.experience]; experience[index] = { ...item, title: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, experience } })); }} className="app-input" /><input aria-label={`Tổ chức, kinh nghiệm ${index + 1}`} placeholder="Công ty / tổ chức" maxLength={120} value={item.organization} onChange={(event) => { const experience = [...draft.experience]; experience[index] = { ...item, organization: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, experience } })); }} className="app-input" /><input aria-label={`Ngày bắt đầu, kinh nghiệm ${index + 1}`} placeholder="Bắt đầu" maxLength={30} value={item.startDate} onChange={(event) => { const experience = [...draft.experience]; experience[index] = { ...item, startDate: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, experience } })); }} className="app-input" /><input aria-label={`Ngày kết thúc, kinh nghiệm ${index + 1}`} placeholder="Kết thúc / Hiện tại" maxLength={30} value={item.endDate} onChange={(event) => { const experience = [...draft.experience]; experience[index] = { ...item, endDate: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, experience } })); }} className="app-input" /></div><textarea aria-label={`Mô tả, kinh nghiệm ${index + 1}`} placeholder="Mô tả ngắn" maxLength={1000} rows={2} value={item.description} onChange={(event) => { const experience = [...draft.experience]; experience[index] = { ...item, description: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, experience } })); }} className="app-input" /><button type="button" aria-label={`X\u00f3a kinh nghi\u1ec7m ${index + 1}`} onClick={() => { const nextIndex = index < draft.experience.length - 1 ? index : index - 1; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, experience: draft.experience.filter((_, itemIndex) => itemIndex !== index) } })); requestAnimationFrame(() => nextIndex >= 0 ? experienceTitleRefs.current[application.candidateId]?.[nextIndex]?.focus() : experienceAddRefs.current[application.candidateId]?.focus()); }} className="inline-flex min-h-8 items-center gap-1 text-xs font-medium text-rose-700"><Trash2 size={13} /> Xóa mục {index + 1}</button></div>)}</div>
                      <div className="space-y-3"><div className="flex items-center justify-between gap-3"><h4 className="text-sm font-semibold">Dự án &amp; Portfolio</h4><button type="button" disabled={draft.projects.length >= 10} onClick={() => setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, projects: [...draft.projects, { name: '', description: '', url: '' }] } }))} ref={(node) => { projectAddRefs.current[application.candidateId] = node; }} aria-label="Thêm dự án" className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-surface-2 px-3 text-xs font-semibold"><Plus size={14} /> Thêm</button></div>{draft.projects.map((project, index) => <div key={index} className="space-y-2 rounded-lg border border-line bg-surface p-3"><input ref={(node) => { const refs = projectNameRefs.current[application.candidateId] || (projectNameRefs.current[application.candidateId] = []); refs[index] = node; }} aria-label={`Tên dự án ${index + 1}`} placeholder="Tên dự án" maxLength={120} value={project.name} onChange={(event) => { const projects = [...draft.projects]; projects[index] = { ...project, name: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, projects } })); }} className="app-input" /><textarea aria-label={`Mô tả dự án ${index + 1}`} placeholder="Mô tả ngắn" maxLength={1000} rows={2} value={project.description} onChange={(event) => { const projects = [...draft.projects]; projects[index] = { ...project, description: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, projects } })); }} className="app-input" /><input aria-label={`Liên kết dự án ${index + 1} (HTTPS)`} type="url" placeholder="Liên kết HTTPS (không bắt buộc)" maxLength={1200} value={project.url} onChange={(event) => { const projects = [...draft.projects]; projects[index] = { ...project, url: event.target.value }; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, projects } })); }} className="app-input" /><button type="button" aria-label={`X\u00f3a d\u1ef1 \u00e1n ${index + 1}`} onClick={() => { const nextIndex = index < draft.projects.length - 1 ? index : index - 1; setProfileDrafts((current) => ({ ...current, [application.candidateId]: { ...draft, projects: draft.projects.filter((_, itemIndex) => itemIndex !== index) } })); requestAnimationFrame(() => nextIndex >= 0 ? projectNameRefs.current[application.candidateId]?.[nextIndex]?.focus() : projectAddRefs.current[application.candidateId]?.focus()); }} className="inline-flex min-h-8 items-center gap-1 text-xs font-medium text-rose-700"><Trash2 size={13} /> Xóa mục {index + 1}</button></div>)}</div>
                      <button type="button" disabled={busy} onClick={() => void saveProfile(application)} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white disabled:opacity-60"><Check size={15} /> {busy ? 'Đang lưu…' : 'Lưu Career Passport'}</button>
                      <button type="button" disabled={busy} onClick={() => closeDraft(application.candidateId)} className="ml-2 min-h-11 px-2 text-sm font-semibold">Hủy chỉnh sửa</button></div>}
                  </div>
                  <div className="rounded-xl bg-bg p-4 sm:p-5">{interview ? <><div className="flex items-center gap-2 text-sm font-semibold"><CalendarDays size={17} className="text-primary" /> Lịch phỏng vấn</div><p className="mt-3 font-semibold">{interview.interviewTime} · {new Date(`${interview.interviewDate}T12:00:00`).toLocaleDateString('vi-VN')}</p><p className="mt-1 text-sm text-muted">{interview.interviewType} · {interview.interviewLocation}</p><p className="mt-1 text-xs text-muted">Giờ Việt Nam (ICT, UTC+7)</p><button type="button" onClick={() => downloadInterviewCalendar({ jobId: application.jobId, candidateId: application.candidateId, jobTitle: application.jobTitle, candidateName: application.fullName, candidateEmail: application.email, interviewDate: interview.interviewDate, interviewTime: interview.interviewTime, interviewType: interview.interviewType, interviewLocation: interview.interviewLocation, publicInterviewer: interview.publicInterviewer, notes: interview.notes })} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-semibold"><Download size={15} /> {'Th\u00eam v\u00e0o l\u1ecbch (.ics)'}</button><p className="mt-1 text-xs text-muted">{'T\u1ec7p l\u1ecbch m\u1eb7c \u0111\u1ecbnh 60 ph\u00fat, b\u1ea1n c\u00f3 th\u1ec3 ch\u1ec9nh sau khi nh\u1eadp.'}</p>{meetingUrl && <a href={meetingUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-white">Tham gia cuộc gọi <ArrowRight size={15} /></a>}{isOnlineInterview && <InterviewDeviceCheck />}{interview.publicInterviewer && <p className="mt-3 text-sm [overflow-wrap:anywhere]">Người phỏng vấn · <strong>{interview.publicInterviewer}</strong></p>}
                  <section className="mt-4 rounded-xl border border-line bg-surface p-4" aria-label="Chuẩn bị phỏng vấn">
                    <h4 className="text-sm font-semibold">Chuẩn bị phỏng vấn</h4>
                    <p className="mt-1 text-sm leading-6 text-muted">{isOnlineInterview ? 'Kiểm tra kết nối, camera và micro trước giờ hẹn. Chọn nơi yên tĩnh để tham gia cuộc gọi.' : 'Kiểm tra địa chỉ và dự trù thời gian di chuyển trước giờ hẹn.'}</p>
                    {interview.notes && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">{interview.notes}</p>}
                  </section><p className="mt-4 text-xs text-muted">Phản hồi: {application.response.status === 'ACCEPTED' ? 'Đã xác nhận' : application.response.status === 'RESCHEDULE_REQUESTED' ? 'Đã đề nghị đổi lịch' : 'Chưa phản hồi'}</p>{application.response.message && <p className="mt-1 text-sm text-muted">{application.response.message}</p>}{application.response.status === 'PENDING' && <><label className="mt-4 block text-sm font-medium">Ghi chú nếu cần đổi lịch<textarea maxLength={1000} rows={2} value={responseMessages[application.candidateId] || ''} onChange={(event) => setResponseMessages((current) => ({ ...current, [application.candidateId]: event.target.value }))} className="app-input mt-1" /></label><div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => void respond(application, 'ACCEPTED')} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-white disabled:opacity-60"><Check size={15} /> Xác nhận</button><button type="button" disabled={busy} onClick={() => void respond(application, 'RESCHEDULE_REQUESTED')} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold disabled:opacity-60"><RefreshCw size={15} /> Đề nghị đổi lịch</button></div></>}</> : <p className="text-sm leading-6 text-muted">Chưa có lịch phỏng vấn. Nếu được mời, thông tin sẽ xuất hiện tại đây.</p>}</div>
                </div>
              </article>;
            })}</div>}
          </>}
      </div>
    </main>
  );
};

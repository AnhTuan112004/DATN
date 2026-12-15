import {publicEnglish} from '../api/publicEnglish';
import { copyText } from '../components/common/usePublicLanguage';
import { Practice } from '../components/careers/Practice';
import { usePublicLanguage } from '../components/common/usePublicLanguage';
import { JobContext } from '../components/careers/Experience';
/**
 * [Tuyển dụng & Cổng công khai] Trang chi tiết vị trí tuyển dụng (/careers/:slug) hiển thị mô tả công việc, kỹ năng yêu cầu và nút ứng tuyển nhanh.
 */
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, ArrowRight, Briefcase, Check, MapPin, Share2, ShieldCheck } from 'lucide-react';
import { workModeLabel, type WorkDetails } from '../api/recruitment';
import { formatVND } from '../utils/formatters';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { careerContentApi, type PublicCareerContent } from '../api/careerContent';
import { CareerAssistantWidget } from '../components/careers/CareerAssistantWidget';

interface PublicJobDetail {
  workDetails?: WorkDetails;
  _id: string;
  title: string;
  departmentId?: { _id: string; name: string; code?: string };
  jobDescription: string;
  requirements?: {
    experienceYears?: number;
    minYearsOfExp?: number;
    skills?: string[];
    education?: string;
  };
  salaryRange?: { min?: number; max?: number; currency?: string };
  createdAt?: string;
}

const HIRING_STEPS = [
  { step: '01', title: 'Gửi hồ sơ', desc: copyText("Điền thông tin và tải CV PDF/DOCX.","Enter your details and upload a CV") },
  { step: '02', title: copyText("HR rà soát","HR review"), desc: copyText("Đối chiếu tiêu chí công việc thủ công.","Review job criteria") },
  { step: '03', title: copyText("Trao đổi HR","HR conversation"), desc: copyText("Giới thiệu vai trò và giải đáp thắc mắc.","Discuss the position and expectations") },
  { step: '04', title: copyText("Chuyên môn","Technical interview"), desc: copyText("Phỏng vấn cùng đội nhóm phụ trách.","Meet the team") },
  { step: '05', title: copyText("Thư mời","Offer"), desc: copyText("Thống nhất đãi ngộ và ngày nhận việc.","Agree on pay and start date") },
  { step: '06', title: copyText("Gia nhập","Join the team"), desc: copyText("Hội nhập cùng tài liệu Employee Hub.","Onboarding and resources") },
];

export const CareerJobDetailPage: React.FC = () => {
  const { t, english } = usePublicLanguage();
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState<PublicJobDetail | null>(null);
  const [careerContent, setCareerContent] = useState<PublicCareerContent | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'not_found' | 'error'>('loading');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    Promise.all([
      axios.get(`/api/recruitment/public/jobs/${encodeURIComponent(slug)}`),
      careerContentApi.getPublic().then(publicEnglish).catch(() => null),
    ]).then(([jobRes, contentRes]) => {
      if (cancelled) return;
      const loadedJob = publicEnglish(jobRes.data?.data);
      if (!loadedJob) { setStatus('not_found'); return; }
      setJob(loadedJob);
      if (contentRes) setCareerContent(contentRes);
      document.title = `${loadedJob.title} · ${contentRes?.companyName || 'PeopleInsight AI Careers'}`;
      setStatus('ready');
    }).catch((err) => {
      if (cancelled) return;
      const code = (err as { response?: { status?: number } }).response?.status;
      setStatus(code === 404 ? 'not_found' : 'error');
    });
    return () => { cancelled = true; };
  }, [slug]);

  const shareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-[100svh] bg-bg pb-28 text-fg">
      <header className="sticky top-0 z-40 border-b border-line bg-surface">
        <div className="mx-auto flex h-[72px] max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/careers" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-fg hover:text-primary">
            <ArrowLeft size={16} /> {t("Quay lại danh sách việc làm", "Back to jobs")}
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/candidate-portal" className="hidden min-h-10 items-center rounded-xl border border-line px-3 text-xs font-semibold text-fg hover:border-primary/40 sm:inline-flex">
              {t("Hồ sơ ứng tuyển", "Applications")}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        {status === 'loading' && (
          <div role="status" className="space-y-4">
            <div className="h-10 w-2/3 rounded-xl bg-surface-2" />
            <div className="h-44 w-full rounded-2xl bg-surface-2" />
          </div>
        )}

        {status === 'not_found' && (
          <div className="rounded-3xl border border-line bg-surface p-8 text-center">
            <h1 className="font-display text-2xl font-semibold">{t("Vị trí tuyển dụng không tồn tại hoặc đã đóng", "Position no longer available")}</h1>
            <p className="mt-3 text-sm text-muted">{t("Tin tuyển dụng này có thể đã hết hạn nhận hồ sơ. Bạn có thể xem các vị trí khác đang mở.", "This position may have closed. Browse other openings below.")}</p>
            <Link to="/careers#jobs" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white">
              {t("Xem tất cả vị trí đang mở", "See all jobs")} <ArrowRight size={16} />
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div role="alert" className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
            {t("Không tải được thông tin vị trí tuyển dụng. Vui lòng thử lại sau hoặc quay lại trang Careers.", "Could not load this role. Please try again.")}
          </div>
        )}

        {status === 'ready' && job && (
          <div className="space-y-8">
            <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">{job.departmentId?._id ? <Link className="hover:underline" to={'/careers/teams/' + job.departmentId._id}>{job.departmentId.name}</Link> : job.departmentId?.name || careerContent?.companyName || 'PeopleInsight AI'}</p>
                  <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{job.title}</h1>
                  <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted">
                    <span className="inline-flex min-w-0 items-center gap-1.5 [overflow-wrap:anywhere]"><MapPin className="shrink-0" size={15} /> {job.workDetails?.location || 'Chưa công bố nơi làm việc'}</span>
                    <span>{workModeLabel(job.workDetails?.mode)}</span>
                    <span className="inline-flex items-center gap-1.5"><Briefcase size={15} /> {job.salaryRange?.min != null && job.salaryRange?.max != null ? `${formatVND(job.salaryRange.min)} – ${formatVND(job.salaryRange.max)}` : 'Thu nhập chưa công bố'}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void shareLink()}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold text-fg hover:border-primary/40"
                  >
                    {copied ? <Check size={16} className="text-emerald-600" /> : <Share2 size={16} />}
                    <span>{copied ? copyText("Đã sao chép liên kết","Link copied") : copyText("Chia sẻ","Share")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/careers?apply=${job._id}#jobs`)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:brightness-105"
                  >
                    {t("Ứng tuyển ngay", "Apply now")} <ArrowRight size={16} />
                  </button>
                </div>
              </div>

              {!!job.requirements?.skills?.length && (
                <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
                  {job.requirements.skills.map((skill) => (
                    <span key={skill} className="rounded-lg bg-surface-2 px-3 py-1 text-xs font-medium text-fg">{skill}</span>
                  ))}
                </div>
              )}
            </section>

            <div className="grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
              <section className="space-y-5 rounded-3xl border border-line bg-surface p-6 sm:p-8">
                <h2 className="font-display text-xl font-semibold">{t("Mô tả công việc & yêu cầu", "Job description and requirements")}</h2>
                <p className="whitespace-pre-line text-sm leading-7 text-muted">{job.jobDescription}</p>
                {job.workDetails?.growth && <section className="mt-6"><h2 className="text-lg font-semibold">{t("Cơ hội phát triển", "Career growth")}</h2><p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted [overflow-wrap:anywhere]">{job.workDetails.growth}</p></section>}
                {(job.requirements?.education || job.requirements?.experienceYears != null || job.requirements?.minYearsOfExp != null) && (
                  <dl className="grid gap-4 rounded-2xl bg-surface-2/70 p-4 text-sm sm:grid-cols-2">
                    {job.requirements?.education && (
                      <div><dt className="text-xs text-muted">{t("Học vấn", "Education")}</dt><dd className="mt-1 font-medium">{job.requirements.education}</dd></div>
                    )}
                    {(job.requirements?.experienceYears != null || job.requirements?.minYearsOfExp != null) && (
                      <div><dt className="text-xs text-muted">{t("Kinh nghiệm", "Experience")}</dt><dd className="mt-1 font-medium">{job.requirements.experienceYears ?? job.requirements.minYearsOfExp} {t("năm", "years")}</dd></div>
                    )}
                  </dl>
                )}
              </section>

              <aside className="space-y-5">
                <section className="rounded-3xl border border-line bg-surface p-6">
                  <h2 className="text-base font-semibold">{t("Hành trình ứng tuyển minh bạch", "Hiring process")}</h2>
                  <ol className="mt-4 space-y-3">
                    {HIRING_STEPS.map((item) => (
                      <li key={item.step} className="flex items-start gap-3">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">{item.step}</span>
                        <div>
                          <p className="text-sm font-semibold">{item.title}</p>
                          <p className="text-xs leading-5 text-muted">{item.desc}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-4 flex items-start gap-2 rounded-xl bg-bg p-3 text-xs leading-5 text-muted">
                    <ShieldCheck size={15} className="mt-0.5 shrink-0 text-primary" />
                    <span>{t("Điểm so khớp từ khóa chỉ hỗ trợ rà soát, không tự động loại ứng viên.", "Keyword matches are for reference. Applications are reviewed by people.")}</span>
                  </p>
                </section>
              </aside>
            </div>
            <Practice key={job._id} title={job.title} skills={job.requirements?.skills || []} english={english} />
            <JobContext job={job} english={english} company={careerContent?.companyName || 'PeopleInsight AI'} />
          </div>
        )}
      </main>

      {status === 'ready' && job && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 p-3 backdrop-blur sm:pr-60">
          <button
            type="button"
            onClick={() => navigate(`/careers?apply=${job._id}#jobs`)}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white"
          >
            {t("Ứng tuyển ·", "Apply ·")} {job.title} <ArrowRight size={16} />
          </button>
        </div>
      )}

      <CareerAssistantWidget jobTitle={job?.title} english={english} />
    </div>
  );
};

export default CareerJobDetailPage;

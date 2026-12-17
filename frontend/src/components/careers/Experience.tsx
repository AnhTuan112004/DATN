/**
 * [Web Tuyển dụng] Khối trình bày hành trình phát triển và trải nghiệm nhân sự tại doanh nghiệp.
 * @author nat
 */
import { rememberRole } from './Planner';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { buildJobSlug } from '../../api/careerContent';
import type { JobPosting } from '../../pages/LandingPage';

// [nat] Hook quản lý trang tuyển dụng scroll (useCareerScroll)
export function useCareerScroll() {
  useEffect(() => {
    const header = document.querySelector<HTMLElement>('.career-header');
    if (!header) return;
    const links = [...header.querySelectorAll<HTMLAnchorElement>('nav a[href^="#"]')];
    const sections = links.map(link => document.getElementById(link.hash.slice(1)));
    let frame = 0;
    const update = () => {
      frame = 0;
      header.classList.toggle('compact', window.scrollY > 90);
      links.forEach((link, index) => {
        const rect = sections[index]?.getBoundingClientRect();
        if (rect && rect.top <= 150 && rect.bottom > 150) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', scroll, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', scroll); };
  }, []);
}

// [nat] Component giao diện SalaryExplorer (lương Explorer)
export function SalaryExplorer({ jobs }: { jobs: JobPosting[] }) {
  const [level, set] = useState('all');
  const published = jobs.filter(job => job.salaryRange?.min != null && job.salaryRange.max != null);
  const visible = published.filter(job => {
    const years = job.requirements?.experienceYears ?? job.requirements?.minYearsOfExp;
    return level === 'all' || (years != null && (level === 'junior' ? years < 3 : years >= 3));
  });
  if (!published.length) return null;
  return <details className="mt-3 rounded-2xl bg-surface px-5 py-4">
    <summary className="cursor-pointer font-semibold">So sánh khoảng lương công bố</summary>
    <select aria-label="Kinh nghiệm" className="app-input my-4" value={level} onChange={e => set(e.target.value)}>
      <option value="all">Tất cả cấp độ</option>
      <option value="junior">Dưới 3 năm</option>
      <option value="senior">Từ 3 năm</option>
    </select>
    {visible.map(job => {
      const range = job.salaryRange!;
      const currency = range.currency || 'VND';
      const ceiling = Math.max(1, ...visible.filter(j => (j.salaryRange?.currency || 'VND') === currency).map(j => j.salaryRange!.max!));
      const formatted = (n: number) => n.toLocaleString('vi-VN');
      return <div key={job._id} className="mb-5 text-sm"><div className="flex flex-wrap justify-between gap-2">
        <Link className="font-semibold text-primary" to={'/careers/' + buildJobSlug(job)}>{job.title}</Link>
        <span>{formatted(range.min!)} – {formatted(range.max!)} {currency}</span></div>
        <div className="mt-2 h-2 rounded-full bg-surface-2"><div className="h-2 rounded-full bg-primary" style={{ marginLeft: range.min! / ceiling * 100 + '%', width: Math.max(.5, (range.max! - range.min!) / ceiling * 100) + '%' }} /></div>
      </div>;
    })}
    {!visible.length && <p>Chưa có mức lương công bố cho cấp độ này.</p>}
  </details>;
}

// [nat] Component giao diện JobContext (tin tuyển dụng Context)
export function JobContext({ job, company }: { job: JobPosting; company: string }) {
  useEffect(() => {
    rememberRole(job._id);
    if (location.hash === '#practice') {
      const practice = document.getElementById('practice');
      practice?.setAttribute('open','');
      practice?.scrollIntoView();
    }
  },[job._id]);
  const [roles, setRoles] = useState<JobPosting[]>([]);
  useEffect(() => {
    const abort = new AbortController();
    const timeout = window.setTimeout(() => abort.abort(), 15000);
    fetch('/api/recruitment/public/jobs', { signal: abort.signal }).then(r => {
      if (!r.ok) throw new Error('Không tải được danh sách việc làm.');
      return r.json();
    }).then(({ data }) => {
      if (!Array.isArray(data)) return;
      const skills = new Set(job.requirements?.skills?.map(s => s.toLowerCase()));
      const score = (other: JobPosting) => (other.departmentId?._id && other.departmentId._id === job.departmentId?._id ? 2 : 0)
        + (other.requirements?.skills?.filter(s => skills.has(s.toLowerCase())).length || 0);
      setRoles(data.filter(j => j._id !== job._id && score(j) > 0).sort((a,b) => score(b) - score(a)).slice(0,3));
    }).catch(() => {}).finally(() => window.clearTimeout(timeout));
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org', '@type': 'JobPosting',
      title: job.title, description: job.jobDescription, datePosted: job.createdAt,
      hiringOrganization: { '@type': 'Organization', name: company },
      ...(job.workDetails?.mode === 'REMOTE' ? { jobLocationType: 'TELECOMMUTE' } :
        job.workDetails?.location ? { jobLocation: { '@type': 'Place', address: job.workDetails.location } } : {}),
      url: location.origin + '/careers/' + buildJobSlug(job),
    }).replace(/</g, '\\u003c');
    const title = document.title;
    document.title = job.title + ' · ' + company;
    const description = document.createElement('meta');
    description.name = 'description';
    description.content = job.jobDescription.slice(0,160);
    const canonical = document.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = location.origin + '/careers/' + buildJobSlug(job);
    document.head.append(script, description, canonical);
    return () => { window.clearTimeout(timeout); abort.abort(); script.remove(); canonical.remove(); description.remove(); document.title = title; };
  }, [job, company]);
  return roles.length ? <section className="mt-8">
    <h2 className="text-xl font-semibold">Vị trí cùng nhóm hoặc kỹ năng</h2>
    <div className="mt-4 grid gap-4 md:grid-cols-3">{roles.map(role =>
      <Link className="rounded-xl bg-surface p-5 text-primary" key={role._id} to={'/careers/' + buildJobSlug(role)}>{role.title} ↗</Link>)}</div>
  </section> : null;
}

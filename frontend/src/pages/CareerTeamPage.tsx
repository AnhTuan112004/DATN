/**
 * [Tuyển dụng & Cổng công khai] Trang giới thiệu chi tiết từng phòng ban trên cổng tuyển dụng công khai (/careers/teams/:teamId).
 * @author nat
 */
import { useEffect, useState } from 'react';
import axios from 'axios';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { buildJobSlug, careerContentApi, type PublicCareerContent } from '../api/careerContent';
import { DepartmentIllustration } from '../components/careers/DepartmentIllustration';
import { ThemeToggle } from '../components/common/ThemeToggle';

type Opening = {
  _id: string;
  title: string;
  departmentId?: { _id: string; name: string };
  requirements?: { skills?: string[] };
};

// [nat] Component giao diện CareerTeamPage (trang tuyển dụng Team trang giao diện)
export default function CareerTeamPage() {
  const { teamId } = useParams();
  const [result, setResult] = useState<{ content: PublicCareerContent; jobs: Opening[] }>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    Promise.all([
      careerContentApi.getPublic(),
      axios.get<{ data: Opening[] }>('/api/recruitment/public/jobs', { signal: controller.signal }),
    ]).then(([content, response]) => {
      if (!controller.signal.aborted) setResult({ content, jobs: response.data.data });
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);

  const openings = result?.jobs.filter(job => job.departmentId?._id === teamId) || [];
  const name = openings[0]?.departmentId?.name;
  const team = result?.content.departmentHighlights?.find(item => item.departmentId === teamId);
  const skills = [...new Set(openings.flatMap(job => job.requirements?.skills || []))];
  useEffect(() => {
    const previous = document.title;
    document.title = (name || "Đội nhóm") + ' · ' + (result?.content.companyName || 'PeopleInsight Careers');
    return () => { document.title = previous; };
  }, [name, result]);

  return <div className="min-h-screen bg-bg text-fg">
    <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-8 [overflow-wrap:anywhere]">
      <nav className="flex items-center justify-between py-5">
        <a href="/careers#teams" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:text-primary"><ArrowLeft size={17} /> Khám phá đội nhóm</a>
        <ThemeToggle />
      </nav>
      {failed ? <p role="alert">Chưa tải được thông tin đội nhóm. <button type="button" className="min-h-11 font-semibold text-primary" onClick={() => setAttempt(value => value + 1)}>Thử lại</button></p>
        : !result ? <p role="status">Đang tải đội nhóm…</p>
        : !name ? <h1 className="py-12 text-2xl font-semibold">Nhóm này hiện không có vị trí đang tuyển.</h1>
        : <>
          <header className="grid items-center overflow-hidden rounded-3xl border border-line border-t-4 bg-surface lg:grid-cols-2" style={{ borderTopColor: team?.accent || undefined }}>
            <div className="p-6 sm:p-10">
              <p className="text-sm font-semibold text-primary">{result.content.companyName}</p>
              <h1 className="my-4 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{name}</h1>
              {team?.introduction && <p className="whitespace-pre-line leading-7 text-muted">{team.introduction}</p>}
              <a href="#openings" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white">{openings.length} vị trí đang tuyển <ArrowUpRight size={17} /></a>
            </div>
            {team?.artworkUrl ? <img src={team.artworkUrl} alt={"Minh họa " + name} className="h-full max-h-96 w-full object-cover" /> : <DepartmentIllustration department={name} />}
          </header>
          <div className="mt-10 grid gap-10 md:grid-cols-2">
            <div className="min-w-0 space-y-8">
              {([["Sản phẩm của nhóm", team?.productsSummary], ["Môi trường làm việc", team?.workEnvironment]] as const).map(([title, body]) => body && <section key={title}>
                <h2 className="text-xl font-semibold">{title}</h2><p className="mt-3 whitespace-pre-line leading-7 text-muted">{body}</p>
              </section>)}
              {!!skills.length && <section>
                <h2 className="text-xl font-semibold">Kỹ năng và công nghệ</h2>
                <ul className="mt-4 flex flex-wrap gap-2">{skills.map(skill => <li className="rounded-xl bg-primary/10 px-3 py-2 text-sm font-medium" key={skill}>{skill}</li>)}</ul>
              </section>}
              {team?.memberStory && <figure className="border-l-4 border-primary pl-5">
                <blockquote className="whitespace-pre-line text-lg leading-8">“{team.memberStory}”</blockquote>
                <figcaption className="mt-3 text-sm text-muted">Chia sẻ từ thành viên nhóm {name}</figcaption>
              </figure>}
            </div>
            <section id="openings" className="min-w-0 scroll-mt-5">
              <h2 className="text-xl font-semibold">Cơ hội trong nhóm</h2>
              <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-surface">
                {openings.map(job => <li key={job._id}>
                  <Link className="flex items-center justify-between gap-3 p-5 font-semibold hover:text-primary" to={'/careers/' + buildJobSlug(job)}>{job.title}<ArrowUpRight size={18} className="shrink-0" /></Link>
                </li>)}
              </ul>
            </section>
          </div>
        </>}
    </main>
  </div>;
}

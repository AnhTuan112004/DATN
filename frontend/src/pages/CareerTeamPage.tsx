import {publicEnglish} from '../api/publicEnglish';
import { copyText } from '../components/common/usePublicLanguage';
/**
 * [Tuyển dụng & Cổng công khai] Trang giới thiệu chi tiết từng phòng ban trên cổng tuyển dụng công khai (/careers/teams/:teamId).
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

export default function CareerTeamPage() {
  const { teamId } = useParams();
  const [result, setResult] = useState<{ content: PublicCareerContent; jobs: Opening[] }>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    Promise.all([
      careerContentApi.getPublic().then(publicEnglish),
      axios.get<{ data: Opening[] }>('/api/recruitment/public/jobs', { signal: controller.signal }),
    ]).then(([content, response]) => {
      if (!controller.signal.aborted) setResult({ content, jobs: publicEnglish(response.data.data) });
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);

  const openings = result?.jobs.filter(job => job.departmentId?._id === teamId) || [];
  const name = openings[0]?.departmentId?.name;
  const team = result?.content.departmentHighlights?.find(item => item.departmentId === teamId);
  const skills = [...new Set(openings.flatMap(job => job.requirements?.skills || []))];
  useEffect(() => {
    const previous = document.title;
    document.title = (name || copyText("Đội nhóm","Teams")) + ' · ' + (result?.content.companyName || 'PeopleInsight Careers');
    return () => { document.title = previous; };
  }, [name, result]);

  return <div className="min-h-screen bg-bg text-fg">
    <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-8 [overflow-wrap:anywhere]">
      <nav className="flex items-center justify-between py-5">
        <a href="/careers#teams" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:text-primary"><ArrowLeft size={17} /> {copyText("Khám phá đội nhóm","Meet the teams")}</a>
        <ThemeToggle />
      </nav>
      {failed ? <p role="alert">{copyText("Chưa tải được thông tin đội nhóm.","Could not load team details.")} <button type="button" className="min-h-11 font-semibold text-primary" onClick={() => setAttempt(value => value + 1)}>{copyText("Thử lại","Retry")}</button></p>
        : !result ? <p role="status">{copyText("Đang tải đội nhóm…","Loading team…")}</p>
        : !name ? <h1 className="py-12 text-2xl font-semibold">{copyText("Nhóm này hiện không có vị trí đang tuyển.","No current openings for this team.")}</h1>
        : <>
          <header className="grid items-center overflow-hidden rounded-3xl border border-line border-t-4 bg-surface lg:grid-cols-2" style={{ borderTopColor: team?.accent || undefined }}>
            <div className="p-6 sm:p-10">
              <p className="text-sm font-semibold text-primary">{result.content.companyName}</p>
              <h1 className="my-4 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{name}</h1>
              {team?.introduction && <p className="whitespace-pre-line leading-7 text-muted">{team.introduction}</p>}
              <a href="#openings" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white">{openings.length} {copyText("vị trí đang tuyển","open roles")} <ArrowUpRight size={17} /></a>
            </div>
            {team?.artworkUrl ? <img src={team.artworkUrl} alt={copyText("Minh họa ","Illustration ") + name} className="h-full max-h-96 w-full object-cover" /> : <DepartmentIllustration department={name} />}
          </header>
          <div className="mt-10 grid gap-10 md:grid-cols-2">
            <div className="min-w-0 space-y-8">
              {([[copyText("Sản phẩm của nhóm","Team products"), team?.productsSummary], [copyText("Môi trường làm việc","Working environment"), team?.workEnvironment]] as const).map(([title, body]) => body && <section key={title}>
                <h2 className="text-xl font-semibold">{title}</h2><p className="mt-3 whitespace-pre-line leading-7 text-muted">{body}</p>
              </section>)}
              {!!skills.length && <section>
                <h2 className="text-xl font-semibold">{copyText("Kỹ năng và công nghệ","Skills and technology")}</h2>
                <ul className="mt-4 flex flex-wrap gap-2">{skills.map(skill => <li className="rounded-xl bg-primary/10 px-3 py-2 text-sm font-medium" key={skill}>{skill}</li>)}</ul>
              </section>}
              {team?.memberStory && <figure className="border-l-4 border-primary pl-5">
                <blockquote className="whitespace-pre-line text-lg leading-8">“{team.memberStory}”</blockquote>
                <figcaption className="mt-3 text-sm text-muted">{copyText("Chia sẻ từ thành viên nhóm","From our team")} {name}</figcaption>
              </figure>}
            </div>
            <section id="openings" className="min-w-0 scroll-mt-5">
              <h2 className="text-xl font-semibold">{copyText("Cơ hội trong nhóm","Team opportunities")}</h2>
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

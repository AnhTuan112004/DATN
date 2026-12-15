import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { JobPosting } from '../../pages/LandingPage';
import { buildJobSlug } from '../../api/careerContent';

function recent(): string[] {
  try {
    const ids = JSON.parse(sessionStorage.getItem('pi-recent') || '[]');
    return Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : [];
  } catch { return []; }
}
export function rememberRole(id: string) {
  try { sessionStorage.setItem('pi-recent', JSON.stringify([id,...recent().filter(item => item !== id)].slice(0,6))); } catch { /* private browsing */ }
}
export function Planner({jobs, saved, english, compare}: {jobs: JobPosting[]; saved: string[]; english: boolean; compare:(ids:string[])=>void}) {
  const t = (vi:string,en:string) => english ? en : vi;
  const [id, choose] = useState('');
  const [known, setKnown] = useState<string[]>([]);
  const [bonus,setBonus] = useState(0);
  const [history, setHistory] = useState(recent);
  const viewed = history.flatMap(key => jobs.filter(j => j._id === key));
  const job = jobs.find(j => j._id === id) || jobs.find(j => saved.includes(j._id)) || viewed[0] || jobs[0];
  if (!job) return null;
  const skills = job.requirements?.skills || [];
  const todo = skills.filter(skill => !known.includes(skill));
  const range = job.salaryRange;
  const money = (amount:number) => (amount * (12 + bonus)).toLocaleString(english ? 'en-US' : 'vi-VN');
  return <details className="mt-4 rounded-2xl bg-surface p-5" id="career-plan">
    <summary className="cursor-pointer font-semibold">{t('Lộ trình nghề nghiệp và thu nhập','Career and income planner')}</summary>
    {!!viewed.length && <div className="mt-5 flex flex-wrap gap-3 text-sm">
      <strong>{t('Vừa xem','Recently viewed')}</strong>
      {viewed.map(j => <Link className="underline" key={j._id} to={'/careers/'+buildJobSlug(j)}>{j.title}</Link>)}
      <button onClick={()=>{setHistory([]);try {sessionStorage.removeItem('pi-recent')} catch { /* unavailable */ }}}>{t('Xóa lịch sử','Clear history')}</button>
    </div>}
    <label className="mt-5 block text-sm">{t('Vị trí mục tiêu','Target role')}
      <select className="app-input mt-2 w-full" value={job._id} onChange={e=>choose(e.target.value)}>{jobs.map(j=><option key={j._id} value={j._id}>{j.title}</option>)}</select>
    </label>
    <div className="mt-5 grid gap-6 text-sm leading-6 md:grid-cols-2">
      <div><strong>{t('Bạn đã dùng kỹ năng nào?','Which skills have you used?')}</strong>
      <div className="my-3 flex flex-wrap gap-2">{skills.map(skill => <button key={skill} aria-pressed={known.includes(skill)} className="min-h-10 rounded-lg border border-line px-3 aria-pressed:bg-primary aria-pressed:text-[var(--on-primary)]" onClick={()=>setKnown(known.includes(skill)?known.filter(item=>item!==skill):[...known,skill])}>{skill}</button>)}</div>
      {todo.length > 0 && <p>{t('Tuần 1 · Luyện qua bài tập nhỏ với ','Week 1 · Practice with ')}{todo.slice(0,2).join(', ')}.</p>}
      <p>{t('Tuần 2 · Làm một dự án cho vị trí ','Week 2 · Build a sample project for ')}{job.title}.</p>
      <p className="max-sm:pr-9">{t('Tuần 3 · Đưa kết quả vào CV và luyện phỏng vấn.','Week 3 · Document results in your CV and practice interviewing.')}</p>
      <Link className="underline" to={'/careers/'+buildJobSlug(job)+'#practice'}>{t('Mở vị trí','View role')} ↗</Link></div>
      <div><strong>{t('Thu nhập năm dự kiến','Estimated annual income')}</strong>
      {range?.min != null && range.max != null ? <>
        <p className="my-3 text-lg font-semibold">{money(range.min)} – {money(range.max)} {range.currency || 'VND'}</p>
        <label>{t('Tháng thưởng giả định','Assumed bonus months')} · {bonus}<input type="range" className="block w-full" min={0} max={4} step={0.5} value={bonus} onChange={e=>setBonus(Number(e.target.value))}/></label>
        <p className="mt-2 text-muted">{t('Giả định mức đăng tuyển là lương tháng. Chưa trừ thuế, bảo hiểm. Thưởng chỉ để mô phỏng.','Assumes monthly pay before deductions. Bonuses are hypothetical.')}</p></>:<p>{t('Chưa công bố','Undisclosed')}</p>}
      {viewed.length>=2 && <button className="mt-4 underline" onClick={()=>compare(viewed.slice(0,3).map(j=>j._id))}>{t('So sánh vị trí vừa xem','Compare recently viewed roles')}</button>}
      </div>
    </div>
  </details>;
}

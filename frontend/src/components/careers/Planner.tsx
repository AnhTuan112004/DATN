/**
 * [Web Tuyển dụng] Công cụ lập lộ trình ứng tuyển và ước tính thời gian phản hồi cho ứng viên.
 * @author nat
 */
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
// [nat] Xử lý remember vai trò quyền hạn (rememberRole)
export function rememberRole(id: string) {
  try { sessionStorage.setItem('pi-recent', JSON.stringify([id,...recent().filter(item => item !== id)].slice(0,6))); } catch { /* private browsing */ }
}
// [nat] Component giao diện Planner (Planner)
export function Planner({jobs, saved, compare}: {jobs: JobPosting[]; saved: string[]; compare:(ids:string[])=>void}) {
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
  const money = (amount:number) => (amount * (12 + bonus)).toLocaleString('vi-VN');
  return <details className="mt-4 rounded-2xl bg-surface p-5" id="career-plan">
    <summary className="cursor-pointer font-semibold">Lộ trình nghề nghiệp và thu nhập</summary>
    {!!viewed.length && <div className="mt-5 flex flex-wrap gap-3 text-sm">
      <strong>Vừa xem</strong>
      {viewed.map(j => <Link className="underline" key={j._id} to={'/careers/'+buildJobSlug(j)}>{j.title}</Link>)}
      <button onClick={()=>{setHistory([]);try {sessionStorage.removeItem('pi-recent')} catch { /* unavailable */ }}}>Xóa lịch sử</button>
    </div>}
    <label className="mt-5 block text-sm">Vị trí mục tiêu
      <select className="app-input mt-2 w-full" value={job._id} onChange={e=>choose(e.target.value)}>{jobs.map(j=><option key={j._id} value={j._id}>{j.title}</option>)}</select>
    </label>
    <div className="mt-5 grid gap-6 text-sm leading-6 md:grid-cols-2">
      <div><strong>Bạn đã dùng kỹ năng nào?</strong>
      <div className="my-3 flex flex-wrap gap-2">{skills.map(skill => <button key={skill} aria-pressed={known.includes(skill)} className="min-h-10 rounded-lg border border-line px-3 aria-pressed:bg-primary aria-pressed:text-[var(--on-primary)]" onClick={()=>setKnown(known.includes(skill)?known.filter(item=>item!==skill):[...known,skill])}>{skill}</button>)}</div>
      {todo.length > 0 && <p>{'Tuần 1 · Luyện qua bài tập nhỏ với '}{todo.slice(0,2).join(', ')}.</p>}
      <p>{'Tuần 2 · Làm một dự án cho vị trí '}{job.title}.</p>
      <p className="max-sm:pr-9">Tuần 3 · Đưa kết quả vào CV và luyện phỏng vấn.</p>
      <Link className="underline" to={'/careers/'+buildJobSlug(job)+'#practice'}>Mở vị trí ↗</Link></div>
      <div><strong>Thu nhập năm dự kiến</strong>
      {range?.min != null && range.max != null ? <>
        <p className="my-3 text-lg font-semibold">{money(range.min)} – {money(range.max)} {range.currency || 'VND'}</p>
        <label>Tháng thưởng giả định · {bonus}<input type="range" className="block w-full" min={0} max={4} step={0.5} value={bonus} onChange={e=>setBonus(Number(e.target.value))}/></label>
        <p className="mt-2 text-muted">Giả định mức đăng tuyển là lương tháng. Chưa trừ thuế, bảo hiểm. Thưởng chỉ để mô phỏng.</p></>:<p>Chưa công bố</p>}
      {viewed.length>=2 && <button className="mt-4 underline" onClick={()=>compare(viewed.slice(0,3).map(j=>j._id))}>So sánh vị trí vừa xem</button>}
      </div>
    </div>
  </details>;
}

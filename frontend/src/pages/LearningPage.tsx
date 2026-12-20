/**
 * [Đào tạo & Hội nhập] Góc học tập nội bộ (/learning): hiển thị lộ trình đào tạo, mở bài giảng và lưu tiến độ hoàn thành của từng nhân viên.
 * @author nat
 */
import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { companiesApi, type EmployeeHubData } from '../api/companies';
import { useAuth } from '../context/AuthContext';
import { LearningList } from '../components/common/LearningList';
import { OnboardingArtwork } from '../components/common/OnboardingArtwork';

// [nat] Component giao diện LearningPage (đào tạo trang giao diện)
export default function LearningPage() {
  // Lấy tài khoản hiện tại để tải lộ trình đúng phạm vi nhân viên.
  const {user}=useAuth();
  // Mục tiêu học tập chỉ lưu trên trình duyệt hiện tại, theo từng tài khoản.
  const goalKey='pi-learning-goal-'+user?._id;
  const [goal,chooseGoal]=useState(()=>localStorage.getItem(goalKey)||'');
  const [paths, setPaths] = useState<EmployeeHubData['learningPaths']>([]);
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
  // Chỉ gọi API khi trạng thái còn loading; cờ active bỏ qua phản hồi nếu trang đã unmount.
  useEffect(() => {
    if (status !== 'loading') return;
    let active = true;
    companiesApi.getEmployeeHub().then(({ data }) => {
      if (!active) return;
      setPaths(data.learningPaths || []);
      setStatus('ready');
    }).catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, [status]);

  // Tính tổng bài, bài chưa hoàn thành, số phút còn lại và bài tiếp theo cần học.
  const lessons = paths.flatMap(path => path.items);
  const remaining = lessons.filter(item => !item.completed);
  const minutes = remaining.reduce((sum, item) => sum + item.durationMinutes, 0);
  const current = paths.find(path => path.items.some(item => item.completed) && path.items.some(item => !item.completed));
  const next = current?.items.find(item => !item.completed) || remaining[0];

  // Hiển thị trạng thái tải/lỗi/trống hoặc các lộ trình khi dữ liệu đã sẵn sàng.
  return <main className="mx-auto max-w-5xl space-y-7 pb-12">
    <header className="flex items-center justify-between gap-4 rounded-3xl border border-line bg-primary/5 p-5 sm:p-8">
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <h1 className="font-display text-3xl font-semibold">Góc học tập</h1>
        {status === 'ready' && !!lessons.length && <>
          <p className="mt-2 text-sm text-muted">Đã học {lessons.length - remaining.length}/{lessons.length} bài · {next ? 'Còn ' + minutes + ' phút' : 'Hoàn thành tất cả lộ trình'}</p>
          {next && <a className="mt-5 inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white" href={next.url} target="_blank" rel="noreferrer">
            <span>{current ? 'Học tiếp' : 'Bắt đầu'} · {next.title}</span><ArrowUpRight size={17} className="shrink-0" />
          </a>}
        </>}
      </div>
      <OnboardingArtwork index={8} className="hidden w-48 shrink-0 sm:block lg:w-64" />
    </header>
    {status === 'loading' ? <p role="status">Đang tải lộ trình…</p> :
      status === 'error' ? <div role="alert">Chưa tải được lộ trình. <button type="button" className="min-h-11 font-semibold text-primary" onClick={() => setStatus('loading')}>Thử lại</button></div> :
      !paths.length ? <p>Chưa có lộ trình được đăng. Các bài học mới của công ty sẽ xuất hiện tại đây.</p> :
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold">Lộ trình học tập ({paths.length})</h2>
        {/* Cho phép đặt một lộ trình làm mục tiêu cá nhân và xem tiến độ hoàn thành. */}
        {paths.length>0 && <details className="my-5 rounded-2xl border border-line p-5">
          <summary className="cursor-pointer font-semibold">Mục tiêu và tiến độ theo lộ trình</summary>
          <p className="mt-2 text-sm text-muted">Theo dõi số bài hoàn thành. Mục tiêu được lưu cho tài khoản trên thiết bị này.</p>
          {paths.map(path=>{
            const done=path.items.filter(x=>x.completed).length;
            const target=goal===path.id;
            return <div key={path.id} className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-[1fr_1fr_auto] sm:items-center">
              <span className="text-sm font-medium">{path.title}</span>
              <div className="flex items-center gap-3 text-sm">
                <progress className="min-w-0 flex-1 accent-emerald-600" aria-label={path.title} value={done} max={path.items.length||1}/>
                {done}/{path.items.length}
              </div>
              <button aria-pressed={target} className="min-h-10 rounded-lg border border-line px-3 text-sm aria-pressed:bg-primary aria-pressed:text-[var(--on-primary)]"
                onClick={()=>{const next=target?'':path.id;localStorage.setItem(goalKey,next);chooseGoal(next)}}>
                {target?'Bỏ mục tiêu':'Đặt mục tiêu'}
              </button>
            </div>
          })}
        </details>}
        {/* Danh sách bài học con cập nhật tiến độ qua callback onChange. */}
        <LearningList paths={paths} onChange={setPaths} />
      </section>}
  </main>;
}

/**
 * [Đào tạo & Hội nhập] Danh sách lộ trình & bài học kèm bộ lọc tiến độ và nút đánh dấu "Hoàn thành" trong Góc học tập.
 * @author nat
 */
import { useState } from 'react';
import { ArrowUpRight, Check, Search } from 'lucide-react';
import { companiesApi, type EmployeeHubData } from '../../api/companies';

type Paths = EmployeeHubData['learningPaths'];
type Props = {
  paths: Paths;
  compact?: boolean;
  onChange: (update: (current: Paths) => Paths) => void;
};

const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

// [nat] Component giao diện LearningList (đào tạo List)
export function LearningList({ paths, compact = false, onChange }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [limit, setLimit] = useState(6);

  async function toggle(pathId: string, itemId: string, completed: boolean) {
    if (busy) return;
    setBusy(pathId + ':' + itemId);
    setNotice('');
    try {
      await companiesApi.updateEmployeeLearningProgress({ pathId, itemId, completed });
      onChange(current => current.map(path => path.id === pathId ? {
        ...path, items: path.items.map(item => item.id === itemId ? { ...item, completed } : item),
      } : path));
      setNotice(completed ? 'Đã lưu tiến độ học tập.' : 'Đã bỏ đánh dấu hoàn thành.');
    } catch {
      setNotice('Chưa lưu được tiến độ. Hãy thử lại.');
    } finally {
      setBusy('');
    }
  }

  const search = normalize(query.trim());
  const results = (compact ? paths.slice(0, 3) : paths).map(path => {
    const done = path.items.filter(item => item.completed).length;
    const state = !done ? 'new' : done === path.items.length ? 'done' : 'active';
    return { path, done, state };
  }).filter(({ path, state }) => (!filter || state === filter) && (!search ||
    normalize(path.title + ' ' + path.category).includes(search) ||
    path.items.some(item => normalize(item.title).includes(search))));

  return <div className="min-w-0 space-y-4">
    {!compact && <div className="flex flex-col gap-3 sm:flex-row">
      <label className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl border border-line bg-surface px-4 focus-within:ring-2 focus-within:ring-primary">
        <Search size={18} className="shrink-0 text-muted" />
        <input type="search" aria-label="Tìm bài học" placeholder="Tìm lộ trình, chủ đề, bài học" className="min-w-0 flex-1 bg-transparent text-sm outline-none" value={query} onChange={e => { setQuery(e.target.value); setLimit(6); }} />
      </label>
      <select aria-label="Lọc tiến độ" className="min-h-12 rounded-xl border border-line bg-surface px-4 text-sm" value={filter} onChange={e => { setFilter(e.target.value); setLimit(6); }}>
        <option value="">Tất cả tiến độ</option><option value="new">Chưa bắt đầu</option>
        <option value="active">Đang học</option><option value="done">Đã hoàn thành</option>
      </select>
    </div>}
    {notice && <p role="status" className="text-sm text-muted">{notice}</p>}
    {!results.length && <div className="py-8 text-center">
      <p>Không tìm thấy lộ trình phù hợp.</p>
      <button type="button" className="min-h-11 font-semibold text-primary" onClick={() => { setFilter(''); setQuery(''); }}>Xóa bộ lọc</button>
    </div>}
    {results.slice(0, limit).map(({ path, done }) => <article key={path.id} className={compact ? 'rounded-xl border border-line bg-bg p-3' : 'rounded-2xl border border-line bg-surface p-4 sm:p-6'}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <span className="text-xs font-semibold text-primary">{path.category}</span>
          <h3 className={compact ? 'font-semibold' : 'mt-1 font-display text-xl font-semibold'}>{path.title}</h3>
          {path.description && <p className="mt-1 text-sm leading-6 text-muted">{path.description}</p>}
        </div>
        <span className="shrink-0 text-sm font-semibold tabular-nums">{done}/{path.items.length}</span>
      </div>
      <progress className="my-3 block h-1.5 w-full overflow-hidden rounded-full accent-primary" aria-label={'Tiến độ ' + path.title} value={done} max={path.items.length || 1} />
      <ol className="divide-y divide-line">
        {path.items.map((item, index) => <li key={item.id} className="flex items-center gap-2 py-2">
          {!compact && <span className="hidden w-9 text-sm tabular-nums text-muted sm:block">{String(index + 1).padStart(2, '0')}</span>}
          <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
            <a href={item.url} target="_blank" rel="noreferrer" className="text-sm font-semibold underline-offset-4 hover:text-primary hover:underline">{item.title} <ArrowUpRight className="inline" size={15} /></a>
            {!compact && item.description && <p className="mt-1 text-sm text-muted">{item.description}</p>}
            <p className="mt-1 text-xs text-muted">{item.durationMinutes} phút</p>
          </div>
          <button type="button" disabled={!!busy} aria-pressed={item.completed}
            aria-label={(item.completed ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu hoàn thành') + ': ' + item.title}
            className={'inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-semibold disabled:opacity-60 ' + (item.completed ? 'bg-primary/10 text-primary' : 'border border-line hover:text-primary')}
            onClick={() => void toggle(path.id, item.id, !item.completed)}>
            {busy === path.id + ':' + item.id ? 'Đang lưu…' : item.completed ? <><Check size={15} />Đã học</> : 'Hoàn thành'}
          </button>
        </li>)}
      </ol>
    </article>)}
    {results.length > limit && <button type="button" className="min-h-11 font-semibold text-primary" onClick={() => setLimit(limit + 6)}>Xem thêm lộ trình</button>}
  </div>;
}

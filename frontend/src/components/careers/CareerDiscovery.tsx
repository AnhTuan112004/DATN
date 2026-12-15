import axios from 'axios';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowUpRight, FileSearch, Bell } from 'lucide-react';
import { buildJobSlug } from '../../api/careerContent';

type Job = { _id: string; title: string; departmentId?: { name: string }; requirements?: { skills?: string[]; experienceYears?: number; minYearsOfExp?: number }; workDetails?: { location?: string } };
const fold = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd');
export function matchesSearch(job: Job, query: string) {
  const text = fold([job.title, job.departmentId?.name, job.workDetails?.location, ...(job.requirements?.skills || [])].join(' '));
  const words = fold(query).replace(/[?!,]/g, ' ');
  const novice = /moi (tot nghiep|ra truong)|chua co kinh nghiem|fresh graduate/.test(words);
  const years = job.requirements?.experienceYears ?? job.requirements?.minYearsOfExp;
  if (novice && (years == null ? !/intern|thuc tap|fresher/.test(text) : years > 0)) return false;
  const keywords = words.replace(/moi tot nghiep|moi ra truong|chua co kinh nghiem|fresh graduate|cong nghe thong tin/g,
    v => v === 'cong nghe thong tin' ? 'cntt' : ' ')
    .replace(/\b(toi|minh|muon|tim|kiem|vi tri|cong viec|viec lam|nganh|o|tai|cho|phu hop|voi|can)\b/g, ' ');
  return keywords.trim().split(/\s+/).every(word => word === 'cntt'
    ? /cong nghe|phan mem|developer|machine learning|react|node\.?js|python|fullstack|du lieu|\bit\b/.test(text)
    : text.includes(word));
}

export function QuickSearch({ jobs, onSearch, english }: { english: boolean; jobs: Job[]; onSearch: (value: string, ids?:string[]) => void }) {
  const [semantic,enableAI]=useState(false);
  const [ranking,rank]=useState(false);
  const [fallback,warn]=useState(false);
  async function submitSearch(){
    if(ranking) return;
    setOpen(false); warn(false);
    const value=query.trim();
    if(semantic && value.length>=3){
      rank(true);
      try {
        const result=await axios.post('/api/recruitment/public/search',{query:value},{timeout:16000});
        if(!Array.isArray(result.data.ids)) throw new Error();
        onSearch(value,result.data.ids);
        return;
      } catch { warn(true); }
      finally {rank(false);}
    }
    onSearch(value);
  }
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const suggestions = jobs.filter(job => matchesSearch(job, query)).slice(0, 5);
  return <form role="search" className="relative z-20 mt-6 max-w-lg"
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={event => { if (event.key === 'Escape') setOpen(false); }}
    onSubmit={event => { event.preventDefault(); void submitSearch(); }}>
    <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface p-1.5 pl-4 shadow-sm focus-within:border-primary">
      <Search size={18} className="shrink-0 text-muted" />
      <input disabled={ranking} maxLength={300} type="search" className="min-w-0 flex-1 bg-transparent py-2 text-base text-fg outline-none" aria-label="Tìm nhanh việc làm"
        placeholder={english ? "Job, skill or location" : "Vị trí, kỹ năng, địa điểm"} value={query} onFocus={() => setOpen(true)}
        onChange={event => { setOpen(true); setQuery(event.target.value); }} />
      <button disabled={ranking} className="rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white">{ranking?"…":english ? 'Search' : 'Tìm việc'}</button>
    </div>
    <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" disabled={ranking} checked={semantic} onChange={e=>enableAI(e.target.checked)}/>
      {english?'Match by meaning with PeopleAI':'Tìm theo ngữ nghĩa với PeopleAI'}</label>
    {semantic && <p className="text-xs">{english?'Search sends your query to Gemini. Omit personal information.':'Khi tìm, câu hỏi sẽ được gửi tới Gemini. Hãy bỏ thông tin cá nhân.'}</p>}
    {fallback && <p role="status">{english?'AI unavailable. Showing keyword results.':'AI tạm gián đoạn. Đang hiển thị theo từ khóa.'}</p>}
    {open && query.trim() && <div className="absolute inset-x-0 top-full mt-2 max-h-64 overflow-auto rounded-2xl border border-line bg-surface p-2 shadow-lg">
      {suggestions.map(job => <Link className="flex items-center justify-between gap-2 rounded-xl p-3 text-sm hover:bg-bg" key={job._id} to={'/careers/' + buildJobSlug(job)}>
        <span>{job.title}<small className="block text-muted">{job.departmentId?.name}</small></span><ArrowUpRight size={16} />
      </Link>)}
      {!suggestions.length && <a href="#job-alert" onClick={() => setOpen(false)} className="block p-3 text-sm text-primary">Chưa có vị trí phù hợp. Nhận tin khi có việc mới →</a>}
    </div>}
  </form>;
}

type Match = { id: string; title: string; matched: string[]; missing: string[]; equivalents?: string[]; coverage: number | null };
const api = '/api/recruitment/public/';
function failure(error: unknown) {
  return axios.isAxiosError(error) && typeof error.response?.data?.error === 'string'
    ? error.response.data.error : 'Chưa thực hiện được. Vui lòng thử lại sau.';
}

export function CareerMatch({ english }: { english: boolean }) {
  const t = (vi: string, en: string) => english ? en : vi;
  const [coach, setCoach] = useState<{contact: boolean; evidence: boolean; projects: boolean}>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [matches, setMatches] = useState<Match[]>();
  return <details id="career-match" className="mt-6 scroll-mt-28 rounded-2xl bg-surface px-5 py-4">
    <summary className="cursor-pointer font-semibold"><FileSearch className="mr-2 inline text-primary" size={20} />Career Match · {t('Tìm việc theo CV', 'Match your CV')}</summary>
    <p className="my-4 max-w-2xl text-sm leading-6 text-muted">{t('Chọn PDF hoặc DOCX tối đa 10 MB. Máy chủ đọc CV trong bộ nhớ để đối chiếu với các tin đang mở, không lưu tệp hay gửi đơn ứng tuyển. Career Match Pro nhận diện một số tên viết tắt và thuật ngữ tương đương Việt – Anh. Từ khóa ít gặp có trọng số cao hơn. Kết quả chỉ mô tả nội dung CV, không đánh giá năng lực.', 'Choose a PDF or DOCX up to 10 MB. We compare it in memory against open roles without saving it or applying. Less common terms carry more weight. This checks wording, not ability.') }</p>
    <input type="file" disabled={busy} accept=".pdf,.docx" aria-label={t('Đối chiếu CV', 'Compare CV')} className="block w-full text-sm" onChange={async event => {
      const file = event.target.files?.[0];
      if (!file) return;
      event.target.value = '';
      setMatches(undefined);
      if (file.size > 10485760) { setError(t('CV vượt quá 10 MB.', 'CV exceeds 10 MB.')); return; }
      const form = new FormData();
      form.append('cvFile', file);
      setBusy(true); setError('');
      try {
        const { data } = await axios.post(api + 'career-match', form);
        setCoach(data.coach);
        setMatches(data.data);
      }
      catch (err) { setError(failure(err)); }
      finally { setBusy(false); }
    }} />
    <p role="status" className="mt-3 text-sm">{busy ? t('Đang đối chiếu…','Comparing…') : error || (matches ? matches.length + t(' vị trí đang mở',' open roles') : '')}</p>
    {matches && coach && <aside className="mt-4 rounded-xl border border-line p-4 text-sm leading-6">
      <h4 className="font-semibold">CV Coach</h4>
      <ul className="list-disc pl-5">
        {!coach.contact && <li>{t('Chưa nhận diện được email. Kiểm tra phần liên hệ.', 'Check your contact section. We could not detect an email address.')}</li>}
        {!coach.projects && <li>{t('Thêm một dự án tiêu biểu và mô tả phần việc của bạn.', 'Include one relevant project and explain your contribution.')}</li>}
        {!coach.evidence && <li>{t('Nếu có số liệu, hãy nêu thời gian tiết kiệm được hoặc số người hưởng lợi.', 'Where possible, quantify the time saved or people reached.')}</li>}
        <li>{t('Thử viết lại một dòng kinh nghiệm theo mẫu “Tôi dùng [kỹ năng] để [hành động], giúp [kết quả]”.', 'Try rewriting one bullet as “I used [skill] to [action], resulting in [outcome]”.')}</li>
      </ul>
    </aside>}
    {matches?.map(item => <article className="mt-3 rounded-xl bg-bg p-4 text-sm leading-6" key={item.id}>
      <Link className="font-semibold text-primary underline" to={'/careers/' + buildJobSlug({ _id: item.id, title: item.title })}>{item.title}</Link>
      <p>{item.coverage === null ? t('Tin chưa có danh sách kỹ năng.', 'No skills listed for this role.') : t('Độ phủ từ khóa ', 'Keyword coverage ') + item.coverage + '%'}</p>
      {!!item.matched.length && <p>{t('Đã thấy trong CV', 'Found in your CV')} · {item.matched.join(', ')}</p>}
      {!!item.equivalents?.length && <p>{t('Thuật ngữ tương đương', 'Similar terms')} · {item.equivalents.join(', ')}</p>}
      {!!item.missing.length && <p>{t('Gợi ý · Nếu đã sử dụng', 'If you used')} {item.missing[0]}{t(', hãy nêu một dự án, vai trò và kết quả cụ thể.', ', describe a project, your role and its outcome.')}</p>}
      {!!item.missing.length && <p>{t('Chưa thấy trong CV', 'Not detected in your CV')} · {item.missing.join(', ')}</p>}
    </article>)}
    {matches && <button className="mt-4 text-sm underline" onClick={() => setMatches(undefined)}>{t('Xóa kết quả','Clear results')}</button>}
  </details>;
}

export function JobAlert({ english }: { english: boolean }) {
  const t = (vi: string, en: string) => english ? en : vi;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [link, setLink] = useState(() => window.location.hash.match(/^#(confirm|stop)=([a-f0-9]{64})$/));
  const action = link?.[1];
  return <form id="job-alert" className="scroll-mt-24 rounded-2xl bg-surface p-6" onSubmit={async event => {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true); setMessage('');
    try {
      if (link) {
        await axios.post(api + 'alerts/manage', { action, token: link[2] });
        setMessage(action === 'stop' ? t('Đã hủy thông báo.', 'You have unsubscribed.') : t('Đã bật thông báo việc làm.', 'Job alerts are on.'));
        window.history.replaceState(window.history.state, '', window.location.pathname);
        setLink(null);
      } else {
        await axios.post(api + 'alerts', Object.fromEntries(new FormData(form)));
        setMessage(t('Mở email xác nhận trong vòng 15 phút để hoàn tất.', 'Confirm your email within 15 minutes.'));
        form.reset();
      }
    } catch (error) { setMessage(failure(error)); }
    finally { setBusy(false); }
  }}>
    <h3 className="text-xl font-semibold"><Bell className="mr-2 inline text-primary" size={20} />{t('Nhận tin việc làm', 'Job alerts')}</h3>
    {!link && <p className="my-3 text-sm text-muted">{t('Chúng tôi sẽ gửi email khi có vị trí mới khớp từ khóa. Mỗi email dùng một bộ lọc, bạn có thể hủy trong thư.', 'Receive new openings that match your keyword. One filter per email address. Unsubscribe anytime from the email.')}</p>}
    <div className="mt-4 flex flex-wrap gap-3">
      {!link && <>
        <input className="app-input min-w-0 flex-1 basis-48" name="email" type="email" required placeholder={t('Email của bạn', 'Your email')} aria-label={t('Email nhận tin', 'Email for alerts')} />
        <input className="app-input min-w-0 flex-1 basis-48" name="keyword" minLength={2} maxLength={80} required placeholder={t('Ví dụ · React', 'Example · React')} aria-label={t('Từ khóa nhận tin', 'Job keyword')} />
      </>}
      <button disabled={busy} className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white">{busy ? t('Đang xử lý…', 'Processing…') : action === 'stop' ? t('Hủy nhận tin', 'Unsubscribe') : link ? t('Xác nhận đăng ký', 'Confirm subscription') : t('Gửi email xác nhận', 'Send confirmation email')}</button>
    </div>
    <p role="status" className="mt-2 text-sm">{message}</p>
  </form>;
}

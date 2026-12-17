/**
 * [Web Tuyển dụng] Khối điều hướng nhanh sang Cổng tra cứu hồ sơ ứng viên (Candidate Portal).
 * @author nat
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, Mail, Link2, CalendarCheck, FilePenLine, ListChecks, ShieldCheck, KeyRound, BriefcaseBusiness, FileSearch, MessagesSquare, Handshake, FileText } from 'lucide-react';
import { candidatePortalApi } from '../../api/candidatePortal';
import { PeopleAIPlanet } from '../common/PeopleAIPlanet';
import './PortalEntry.css';

const stages = [
  [FileText,"Nộp hồ sơ"], [FileSearch,"Xét duyệt"], [MessagesSquare,"Phỏng vấn"], [Handshake,"Nhận phản hồi"]
] as const;
const benefits = [
  [ListChecks, "Theo dõi tiến độ từng vị trí"],
  [FilePenLine, "Cập nhật hồ sơ và soạn CV"],
  [CalendarCheck, "Xác nhận hoặc đề nghị đổi lịch phỏng vấn"],
] as const;

// [nat] Component giao diện PortalEntry (cổng thông tin Entry)
export function PortalEntry({ loading, initialError, initialMessage }: {loading:boolean; initialError:string; initialMessage:string}) {
  const [method, switchTo] = useState<'otp' | 'link'>('otp');
  const [email, setEmail] = useState('');
  const [challenge, setChallenge] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, notify] = useState<string>();
  const [sent, setSent] = useState(false);
  const [focus, setFocus] = useState(false);
  const otp = method === 'otp';
  const problem = error ?? initialError;

  function reset() {
    setCode(''); setChallenge(''); setSent(false); notify(''); setError('');
  }

  async function submit(resend = false) {
    if (busy || loading) return;
    setBusy(true); setError(''); notify('');
    const verify = !!challenge && !resend;
    try {
      if (verify) {
        await candidatePortalApi.verifyCode(email.trim(), challenge, code);
        window.location.reload();
        return;
      }
      const result = await candidatePortalApi.requestAccess(email.trim(), method);
      if (otp && !result.challenge) throw new Error();
      setChallenge(result.challenge || '');
      setCode(''); setSent(true); notify(result.message);
    } catch (err) {
      const status = (err as {response?:{status:number}}).response?.status;
      const code = (err as {code?:string}).code;
      setError(code === 'ECONNABORTED' || code === 'ETIMEDOUT' || status === 504
        ? (verify
          ? "Máy chủ phản hồi quá chậm. Tải lại trang để kiểm tra xem bạn đã đăng nhập chưa; nếu chưa, hãy thử lại sau."
          : "Máy chủ phản hồi quá chậm nên chưa xác nhận được yêu cầu. Mã có thể đã được gửi; đừng bấm gửi liên tục. Hãy chờ vài phút và kiểm tra email, kể cả Thư rác.")
        : status === 503 ? "Hệ thống email chưa sẵn sàng nên mã hoặc liên kết chưa được gửi. Vui lòng liên hệ bộ phận tuyển dụng."
        : status === 429 ? (verify ? "Bạn đã thử quá nhiều lần. Hãy yêu cầu mã mới." : "Bạn đã yêu cầu nhiều lần. Vui lòng chờ 15 phút rồi thử lại.")
        : verify && status === 401 ? "Mã không đúng, đã dùng hoặc hết hạn. Hãy kiểm tra email mới nhất."
        : "Không thể kết nối. Vui lòng thử lại.");
    } finally { setBusy(false); }
  }

  return <main className="portal-entry min-h-screen bg-bg text-fg">
    <header className="border-b border-line bg-surface">
      <div className="portal-width flex min-h-[4.75rem] items-center justify-between gap-2">
        <Link to="/careers" className="inline-flex items-center gap-1 font-display text-lg font-bold tracking-tight sm:text-xl">
          <img src="/images/px18/brand-logos/logo-mark-color.svg" alt="" className="mr-1 size-7"/>PeopleInsight <span className="text-primary">Careers</span>
        </Link>
        <div className="flex items-center gap-3">
        <Link to="/careers#jobs" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:text-primary">
          <BriefcaseBusiness size={17} className="hidden sm:block"/>Tìm việc <ArrowUpRight size={16}/>
        </Link></div>
      </div>
    </header>
    <div className="portal-width portal-grid" onPointerMove={e=>{
      if (e.pointerType==='mouse') e.currentTarget.style.setProperty('--look', (e.clientX/innerWidth-.5)*34+'deg');
    }}>
      <div className="portal-intro">
        <h1 className="font-display font-semibold">Không gian <em>ứng viên</em></h1>
        <p className="mt-4 max-w-lg leading-7 text-muted">Theo dõi hồ sơ, chuẩn bị cho buổi phỏng vấn và nhận phản hồi từ nhóm tuyển dụng.</p>
      </div>
      <div className="portal-story">
        <div className="portal-photo">
          <img src="/images/master-design-v1-6/team-wide-02.webp" alt="Các đồng nghiệp cùng trao đổi tại bàn làm việc" fetchPriority="high"/>
          <div className="portal-orb"><PeopleAIPlanet variant="login" state={busy ? 'thinking' : problem ? 'error' : sent ? 'success' : focus ? 'email' : 'idle'}/></div>
        </div>
        <ol className="portal-journey" aria-label="Hành trình ứng tuyển">
          {stages.map(([Icon,label])=><li key={label}><span><Icon size={19} strokeWidth={1.8}/></span>{label}</li>)}
        </ol>
      </div>
      <section className="portal-signin rounded-[1.65rem] border border-line bg-surface" aria-labelledby="portal-title">
        <h2 id="portal-title" className="font-display text-2xl font-semibold tracking-tight">Đăng nhập</h2>
        <p className="mt-2 text-sm leading-6 text-muted">Dùng email bạn đã ghi trong hồ sơ ứng tuyển.</p>
        {loading ? <p role="status" className="my-8">Đang kiểm tra phiên đăng nhập…</p> :
        <form className="mt-6" onSubmit={event=>{event.preventDefault();void submit();}}>
          <fieldset disabled={busy} className="min-w-0">
            <legend className="sr-only">Chọn cách đăng nhập</legend>
            <div className="portal-method grid grid-cols-2 gap-1 rounded-xl bg-bg p-1">
              {(['otp','link'] as const).map(value=><button type="button" key={value} aria-pressed={value===method}
                onClick={()=>{if(method!==value){reset();switchTo(value)}}}>
                {value==='otp'?<><KeyRound size={16}/>{"Mã OTP"}</>:<><Link2 size={17}/>{"Liên kết"}</>}
              </button>)}
            </div>
            <label className="mb-2 mt-5 flex items-center justify-between text-sm font-semibold" htmlFor="candidate-email">Email ứng tuyển
              {sent && <button type="button" className="text-primary underline" onClick={reset}>Thay đổi</button>}
            </label>
            <div className="relative">
              <Mail size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"/>
              <input id="candidate-email" type="email" required maxLength={254} autoComplete="email" readOnly={sent}
                className="portal-input" placeholder="ban@example.com" value={email} onChange={e=>setEmail(e.target.value)} onFocus={()=>setFocus(true)} onBlur={()=>setFocus(false)}/>
            </div>
            {challenge && <label className="mt-4 block text-sm font-semibold">Mã OTP gồm 6 chữ số
              <input required autoFocus autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" inputMode="numeric" value={code}
                onChange={e=>setCode(e.target.value.replace(/\D/g,''))} className="portal-input mt-2 text-center font-mono tracking-[.45em]"/>
            </label>}
            {problem && <p role="alert" className="mt-3 text-sm font-medium text-status-rose">{problem}</p>}
            {(notice ?? initialMessage) && <p role="status" className="mt-3 text-sm leading-6">{notice ?? initialMessage}</p>}
            <button type="submit" className="portal-submit mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-[var(--on-primary)] disabled:opacity-60">
              {busy?"Đang chờ máy chủ…":challenge?"Xác nhận đăng nhập":otp?"Gửi mã OTP":sent?"Gửi lại liên kết":"Gửi liên kết"} <ArrowRight size={18}/>
            </button>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-xs leading-5 text-muted">
              <ShieldCheck size={15}/>{otp?"Mã dùng một lần trong 5 phút":"Liên kết dùng một lần trong 15 phút"}
              {challenge && <button type="button" className="min-h-8 font-semibold text-primary underline" onClick={()=>void submit(true)}>Gửi lại mã</button>}
            </div>
          </fieldset>
        </form>}
        <div className="mt-6 border-t border-line pt-5">
          <h3 className="text-sm font-semibold">Sau khi đăng nhập, bạn có thể</h3>
          <ul className="mt-3 space-y-3 text-sm text-muted">{benefits.map(([Icon,label])=>
            <li className="flex items-start gap-3" key={label}><Icon className="mt-0.5 shrink-0 text-primary" size={17}/>{label}</li>)}</ul>
        </div>
      </section>
    </div>
  </main>;
}

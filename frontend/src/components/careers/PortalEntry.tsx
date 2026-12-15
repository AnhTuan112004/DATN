import { copyText } from '../common/usePublicLanguage';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, Mail, Link2, CalendarCheck, FilePenLine, ListChecks, ShieldCheck, KeyRound, BriefcaseBusiness, FileSearch, MessagesSquare, Handshake, FileText } from 'lucide-react';
import { candidatePortalApi } from '../../api/candidatePortal';
import { PeopleAIPlanet } from '../common/PeopleAIPlanet';
import './PortalEntry.css';

const stages = [
  [FileText,copyText("Nộp hồ sơ","Apply")], [FileSearch,copyText("Xét duyệt","Review")], [MessagesSquare,copyText("Phỏng vấn","Interview")], [Handshake,copyText("Nhận phản hồi","Feedback")]
] as const;
const benefits = [
  [ListChecks, copyText("Theo dõi tiến độ từng vị trí","Track progress for each role")],
  [FilePenLine, copyText("Cập nhật hồ sơ và soạn CV","Edit your profile and write your CV")],
  [CalendarCheck, copyText("Xác nhận hoặc đề nghị đổi lịch phỏng vấn","Confirm or reschedule interviews")],
] as const;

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
      setCode(''); setSent(true); notify(copyText(result.message,'If your email matches an application, check your inbox and spam folder.'));
    } catch (err) {
      const status = (err as {response?:{status:number}}).response?.status;
      setError(status === 429 ? (verify ? copyText("Bạn đã thử quá nhiều lần. Hãy yêu cầu mã mới.","Too many attempts. Request another code.") : copyText("Vui lòng chờ 15 phút trước khi gửi lại.","Wait 15 minutes before trying again."))
        : verify && status === 401 ? copyText("Mã không đúng, đã dùng hoặc hết hạn. Hãy kiểm tra email mới nhất.","Incorrect, used or expired code. Check the latest email.")
        : copyText("Không thể kết nối. Vui lòng thử lại.","Connection failed. Try again."));
    } finally { setBusy(false); }
  }

  return <main className="portal-entry min-h-screen bg-bg text-fg">
    <header className="border-b border-line bg-surface">
      <div className="portal-width flex min-h-[4.75rem] items-center justify-between gap-2">
        <Link to="/careers" className="inline-flex items-center gap-1 font-display text-lg font-bold tracking-tight sm:text-xl">
          <img src="/images/px18/brand-logos/logo-mark-color.svg" alt="" className="mr-1 size-7"/>PeopleInsight <span className="text-primary">Careers</span>
        </Link>
        <div className="flex items-center gap-3">
        <button type="button" aria-label={copyText('Chuyển sang tiếng Anh','Switch to Vietnamese')} className="min-h-11 text-sm font-semibold" onClick={()=>{
          localStorage.setItem('pi-language',copyText('en','vi')); location.reload();
        }}>{copyText('EN','VI')}</button>
        <Link to="/careers#jobs" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:text-primary">
          <BriefcaseBusiness size={17} className="hidden sm:block"/>{copyText("Tìm việc","Find jobs")} <ArrowUpRight size={16}/>
        </Link></div>
      </div>
    </header>
    <div className="portal-width portal-grid" onPointerMove={e=>{
      if (e.pointerType==='mouse') e.currentTarget.style.setProperty('--look', (e.clientX/innerWidth-.5)*34+'deg');
    }}>
      <div className="portal-intro">
        <h1 className="font-display font-semibold">{copyText("Không gian","Candidate")} <em>{copyText("ứng viên","workspace")}</em></h1>
        <p className="mt-4 max-w-lg leading-7 text-muted">{copyText("Theo dõi hồ sơ, chuẩn bị cho buổi phỏng vấn và nhận phản hồi từ nhóm tuyển dụng.","Track applications, prepare for interviews and hear back from the hiring team.")}</p>
      </div>
      <div className="portal-story">
        <div className="portal-photo">
          <img src="/images/master-design-v1-6/team-wide-02.webp" alt={copyText("Các đồng nghiệp cùng trao đổi tại bàn làm việc","Colleagues talking at their desks")} fetchPriority="high"/>
          <div className="portal-orb"><PeopleAIPlanet variant="login" state={busy ? 'thinking' : problem ? 'error' : sent ? 'success' : focus ? 'email' : 'idle'}/></div>
        </div>
        <ol className="portal-journey" aria-label={copyText("Hành trình ứng tuyển","Application journey")}>
          {stages.map(([Icon,label])=><li key={label}><span><Icon size={19} strokeWidth={1.8}/></span>{label}</li>)}
        </ol>
      </div>
      <section className="portal-signin rounded-[1.65rem] border border-line bg-surface" aria-labelledby="portal-title">
        <h2 id="portal-title" className="font-display text-2xl font-semibold tracking-tight">{copyText("Đăng nhập","Sign in")}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">{copyText("Dùng email bạn đã ghi trong hồ sơ ứng tuyển.","Use the email address from your application.")}</p>
        {loading ? <p role="status" className="my-8">{copyText("Đang kiểm tra phiên đăng nhập…","Checking your session…")}</p> :
        <form className="mt-6" onSubmit={event=>{event.preventDefault();void submit();}}>
          <fieldset disabled={busy} className="min-w-0">
            <legend className="sr-only">{copyText("Chọn cách đăng nhập","Choose how to sign in")}</legend>
            <div className="portal-method grid grid-cols-2 gap-1 rounded-xl bg-bg p-1">
              {(['otp','link'] as const).map(value=><button type="button" key={value} aria-pressed={value===method}
                onClick={()=>{if(method!==value){reset();switchTo(value)}}}>
                {value==='otp'?<><KeyRound size={16}/>{copyText("Mã OTP","Email code")}</>:<><Link2 size={17}/>{copyText("Liên kết","Email link")}</>}
              </button>)}
            </div>
            <label className="mb-2 mt-5 flex items-center justify-between text-sm font-semibold" htmlFor="candidate-email">{copyText("Email ứng tuyển","Application email")}
              {sent && <button type="button" className="text-primary underline" onClick={reset}>{copyText("Thay đổi","Change")}</button>}
            </label>
            <div className="relative">
              <Mail size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"/>
              <input id="candidate-email" type="email" required maxLength={254} autoComplete="email" readOnly={sent}
                className="portal-input" placeholder="ban@example.com" value={email} onChange={e=>setEmail(e.target.value)} onFocus={()=>setFocus(true)} onBlur={()=>setFocus(false)}/>
            </div>
            {challenge && <label className="mt-4 block text-sm font-semibold">{copyText("Mã OTP gồm 6 chữ số","Six-digit code")}
              <input required autoFocus autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" inputMode="numeric" value={code}
                onChange={e=>setCode(e.target.value.replace(/\D/g,''))} className="portal-input mt-2 text-center font-mono tracking-[.45em]"/>
            </label>}
            {problem && <p role="alert" className="mt-3 text-sm font-medium text-status-rose">{problem}</p>}
            {(notice ?? initialMessage) && <p role="status" className="mt-3 text-sm leading-6">{notice ?? initialMessage}</p>}
            <button type="submit" className="portal-submit mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-[var(--on-primary)] disabled:opacity-60">
              {busy?copyText("Đang xử lý…","Working…"):challenge?copyText("Xác nhận đăng nhập","Sign in"):otp?copyText("Gửi mã OTP","Send code"):sent?copyText("Gửi lại liên kết","Resend link"):copyText("Gửi liên kết","Send link")} <ArrowRight size={18}/>
            </button>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-xs leading-5 text-muted">
              <ShieldCheck size={15}/>{otp?copyText("Mã dùng một lần trong 5 phút","Single-use code valid for 5 minutes"):copyText("Liên kết dùng một lần trong 15 phút","Single-use link valid for 15 minutes")}
              {challenge && <button type="button" className="min-h-8 font-semibold text-primary underline" onClick={()=>void submit(true)}>{copyText("Gửi lại mã","Resend code")}</button>}
            </div>
          </fieldset>
        </form>}
        <div className="mt-6 border-t border-line pt-5">
          <h3 className="text-sm font-semibold">{copyText("Sau khi đăng nhập, bạn có thể","Once signed in, you can")}</h3>
          <ul className="mt-3 space-y-3 text-sm text-muted">{benefits.map(([Icon,label])=>
            <li className="flex items-start gap-3" key={label}><Icon className="mt-0.5 shrink-0 text-primary" size={17}/>{label}</li>)}</ul>
        </div>
      </section>
    </div>
  </main>;
}

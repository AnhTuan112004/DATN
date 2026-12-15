import { useAuth } from '../context/AuthContext';
import { Defense } from '../components/careers/Defense';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Maximize, X, QrCode } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { ProductFilm } from '../components/careers/ProductFilm';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { usePublicLanguage } from '../components/common/usePublicLanguage';

const tour = [
  ['15-careers-portal', 'Tuyển dụng', 'Recruitment', 'Ứng viên tìm việc, đối chiếu CV và theo dõi hồ sơ.', 'Find jobs, compare a CV and track applications.'],
  ['02-people', 'Hồ sơ nhân sự', 'Employee profiles', 'HR quản lý hồ sơ, hợp đồng và phòng ban theo quyền được cấp.', 'Manage records, contracts and teams with role-based access.'],
  ['04-attendance', 'Chấm công FaceID', 'Face attendance', 'Đối chiếu khuôn mặt và địa điểm để ghi nhận giờ làm.', 'Verify the face and workplace to record working time.'],
  ['05-leave', 'Nghỉ phép', 'Leave', 'Nhân viên gửi đơn, quản lý duyệt và hệ thống cập nhật số ngày phép.', 'Request and approve leave, then update the balance.'],
  ['06-payroll', 'Bảng lương', 'Payroll', 'Tổng hợp công, phép và chính sách lương theo từng kỳ.', 'Combine attendance, leave and pay policies for each period.'],
  ['12-knowledge', 'PeopleAI', 'PeopleAI', 'Trợ lý tìm nội quy và giải đáp theo kho tài liệu doanh nghiệp.', 'Look up company policies and answer employee questions.'],
  ['07-people-analytics', 'Phân tích nhân sự', 'People analytics', 'Theo dõi biến động nhân sự và các tín hiệu cần xem xét.', 'Review workforce changes and signals for follow-up.'],
];
const layers = [
  ['React · TypeScript', 'Ứng viên và nhân viên dùng giao diện web hoặc ứng dụng PWA.', 'Candidates and employees use the web interface or installed PWA.'],
  ['Node.js · Express', 'API kiểm tra phiên, vai trò và công ty trước khi xử lý nghiệp vụ nội bộ.', 'Internal requests are scoped by session, role and organization.'],
  ['MongoDB', '11 collection lưu dữ liệu nhân sự, tuyển dụng và lịch sử thao tác.', 'Eleven collections store HR records, openings and audit events.'],
  ['PeopleAI · ML', 'Tra cứu chính sách và phân tích dữ liệu hỗ trợ người phụ trách ra quyết định.', 'Policy retrieval and analytics support human decision-making.'],
];

export default function ProjectPage() {
  const {user}=useAuth();
  useEffect(()=>{
    if(location.hash==='#demonstration') document.getElementById('demonstration')?.scrollIntoView();
  },[]);
  const { t, english, toggleLanguage } = usePublicLanguage();
  const [layer, setLayer] = useState(0);
  const [index, setIndex] = useState(0);
  const [qr, setQr] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const slide = tour[index];
  const title = t('Quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo', 'Enterprise HR management with artificial intelligence');
  const move = (d: number) => setIndex(i => (i + d + tour.length) % tour.length);
  useEffect(() => {
    const previous = document.title;
    document.title = title + ' · PeopleInsight AI';
    return () => { document.title = previous; };
  }, [title]);
  const controls = <div className="flex flex-wrap items-center gap-4">
    <button aria-label={t('Trang trước','Previous')} className="rounded-full border border-current p-3" onClick={() => move(-1)}><ArrowLeft size={20}/></button>
    <span>{index + 1} / {tour.length}</span>
    <button aria-label={t('Trang tiếp','Next')} className="rounded-full border border-current p-3" onClick={() => move(1)}><ArrowRight size={20}/></button>
  </div>;
  return <div className="min-h-screen bg-bg text-fg">
    <header className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-5 sm:px-8">
      <Link to="/careers" className="min-w-0"><BrandLogo className="w-44" /></Link>
      <div className="flex items-center gap-3"><button onClick={toggleLanguage}>{t('EN','VI')}</button><ThemeToggle /></div>
    </header>
    <main className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
      <section className="relative isolate mt-3 overflow-hidden rounded-3xl bg-[#101435] text-white">
        <img className="absolute inset-0 -z-20 h-full w-full object-cover object-center" src="/images/art-v1-6/team-concepts/engineering.webp" alt="" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950 via-slate-950/80 to-slate-950/30" />
        <div className="max-w-3xl p-6 py-12 sm:p-14 lg:py-24">
          <p className="font-medium text-teal-200">{t('Đồ án tốt nghiệp · Công nghệ thông tin', 'Graduation project · Information technology')}</p>
          <h1 className="my-6 font-display text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">{title}</h1>
          <p className="max-w-xl leading-7 text-slate-200">{t('Từ một hồ sơ ứng tuyển đến kỳ lương đầu tiên, PeopleInsight AI kết nối những công việc thường nằm rải rác ở nhiều bảng tính.', 'From an application to a first payslip, PeopleInsight AI connects tasks often scattered across spreadsheets.')}</p>
          <div className="mt-8 flex flex-wrap gap-5"><button onClick={() => dialog.current?.showModal()} className="inline-flex items-center gap-2 rounded-full bg-teal-200 px-5 py-3 font-semibold text-slate-950"><Maximize size={16}/>{t('Chế độ trình diễn','Presentation mode')}</button>
            <a href="#architecture" className="inline-flex min-h-11 items-center gap-2">{t('Xem kiến trúc','Architecture')} <ArrowRight size={18}/></a></div>
        </div>
      </section>
      <section className="my-12 grid gap-8 md:grid-cols-2">
        <div><h2 className="text-2xl font-semibold">Nguyễn Anh Tuấn · K23CNT1</h2>
          <p className="mt-2 text-muted">{t('Trường Đại học Nguyễn Trãi','Nguyen Trai University')}<br/>{t('Khoa Công nghệ Thông tin & Chuyển đổi số','Faculty of IT and Digital Transformation')}</p>
          <p className="mt-2">{t('Giảng viên hướng dẫn','Supervisor')} · {t('ThS. Lê Trọng Nhất','Lê Trọng Nhất, MSc')}</p></div>
        <div><h2 className="text-xl font-semibold">PeopleInsight AI · {t('Lịch sử trải nghiệm','Experience history')}</h2>
          <p className="mt-2 leading-7 text-muted">{t('V2 · Cổng tuyển dụng và đối chiếu CV. V3 · Passkey và ứng tuyển nhanh. V4 · Luyện phỏng vấn và trình diễn tương tác.', 'V2 · Careers and CV matching. V3 · Passkeys and quick apply. V4 · Interview practice and guided demos.')}</p>
          <button className="mt-4 flex min-h-10 items-center gap-2 font-medium text-primary" onClick={async () => {
            const QR = await import('qrcode');
            setQr(qr ? '' : await QR.toDataURL(location.origin + '/project'));
          }}><QrCode size={19}/>{t('Chia sẻ đồ án','Share project')}</button>
          {qr && <><img src={qr} alt="QR" />{location.hostname === 'localhost' && <p>{t('Mở trên tên miền công khai để chia sẻ qua điện thoại.','Use a public domain for phone access.')}</p>}</>}
        </div>
      </section>
      <section id="architecture" className="scroll-mt-10 rounded-3xl bg-surface p-6 sm:p-10">
        <h2 className="text-3xl font-semibold">{t('Kiến trúc hệ thống','System architecture')}</h2>
        <div className="my-6 grid gap-2 md:grid-cols-4">{layers.map(([label], i) => <button key={label} aria-pressed={i === layer} className="rounded-xl border border-line p-4 text-left font-semibold aria-pressed:bg-primary aria-pressed:text-[var(--on-primary)]" onClick={() => setLayer(i)}>{label} {i < 3 && '→'}</button>)}</div>
        <p aria-live="polite">{layers[layer][english ? 2 : 1]}</p>
      </section>
      <section className="my-12 grid items-center gap-6 lg:grid-cols-[1fr_2fr]"><div><h2 className="mb-4 text-3xl font-semibold">{slide[english ? 2 : 1]}</h2><p className="mb-6 leading-7">{slide[english ? 4 : 3]}</p>{controls}</div>
        <img className="w-full rounded-xl" loading="lazy" alt={slide[english ? 2 : 1]} src={'/images/art-v1-6/hrtech-demo/' + slide[0] + '.webp'} /></section>
      <ProductFilm />
      <Defense key={user?._id} english={english}/>
      <Link className="mt-10 flex items-center gap-2 text-primary" to="/careers"><ArrowLeft size={18} />{t('Trở về tuyển dụng','Back to careers')}</Link>
    </main>
    <dialog ref={dialog} aria-label={t('Trình diễn đồ án','Project presentation')} className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none bg-[#101435] text-white"
      onKeyDown={event => { if (event.key === 'ArrowRight') move(1); if (event.key === 'ArrowLeft') move(-1); }}>
      <div className="mx-auto flex min-h-full max-w-7xl flex-col items-center justify-center gap-5 p-5">
        <div className="flex w-full items-center justify-between"><h2 className="text-2xl font-semibold">{slide[english ? 2 : 1]}</h2>
          <button aria-label={t('Đóng','Close')} onClick={() => dialog.current?.close()} className="p-3"><X/></button></div>
        <img key={index} className="career-photo max-h-[64dvh] w-full object-contain" src={'/images/art-v1-6/hrtech-demo/' + slide[0] + '.webp'} alt={slide[english ? 2 : 1]} />
        <p aria-live="polite" className="text-center">{slide[english ? 4 : 3]}</p>{controls}
      </div>
    </dialog>
  </div>;
}

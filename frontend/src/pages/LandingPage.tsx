import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Briefcase,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Clock,
  DollarSign,
  MapPin,
  LogIn,
  LayoutDashboard,
  X,
  FileText,
  Search,
  ChevronRight,
  Upload,
  Coffee,
  GraduationCap,
  Music,
  Radio,
  Tent,
  Heart,
  Check,
  Play,
  Volume2,
  Scale,
  MessageCircle,
} from 'lucide-react';
import axios from 'axios';
import { formatVND } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { PeopleAIOrb } from '../components/common/PeopleAIOrb';

interface JobPosting {
  _id: string;
  title: string;
  departmentId?: {
    _id: string;
    name: string;
    code: string;
  };
  jobDescription: string;
  requirements?: {
    experienceYears?: number;
    skills?: string[];
    education?: string;
  };
  salaryRange?: {
    min?: number;
    max?: number;
    currency?: string;
  };
  status: string;
  createdAt?: string;
}

interface CompanyLocation {
  locationId: string;
  name: string;
  address?: string;
  isPrimary?: boolean;
}

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [companyLocations, setCompanyLocations] = useState<CompanyLocation[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Interactive Culture Tabs
  const [activeCultureTab, setActiveCultureTab] = useState<
    'learning' | 'pantry' | 'radio' | 'travel' | 'sports'
  >('learning');
  const [isRadioPlaying, setIsRadioPlaying] = useState(false);

  // Modal Ứng tuyển
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [applyStep, setApplyStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [experience, setExperience] = useState('');
  const [skills, setSkills] = useState('');
  const [summary, setSummary] = useState('');
  const [cvUrl, setCvUrl] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [applySuccessMessage, setApplySuccessMessage] = useState<string | null>(null);

  // So sánh 2-3 vị trí tuyển dụng (PX09) & PeopleAI Career Helper (EX05)
  // So sánh 2-3 vị trí tuyển dụng (PX09) & PeopleAI Career Helper (EX05) & Master-Detail Job (EX04)
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [compareJobIds, setCompareJobIds] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [careerChatOpen, setCareerChatOpen] = useState(false);
  const [careerReply, setCareerReply] = useState<string>(
    'Xin chào! Tôi là PeopleAI Career. Bạn muốn tìm hiểu về vị trí đang tuyển, địa điểm văn phòng hay quy trình phỏng vấn?'
  );

  const toggleCompareJob = (id: string) => {
    setCompareJobIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 3 ? [...prev.slice(1), id] : [...prev, id]
    );
  };

  const comparedJobs = useMemo(
    () => jobs.filter((j) => compareJobIds.includes(j._id)),
    [jobs, compareJobIds]
  );

  const answerCareerQuestion = (topic: 'jobs' | 'location' | 'process' | 'benefits') => {
    if (topic === 'jobs') {
      const titles = jobs.slice(0, 4).map((j) => j.title).join(', ');
      setCareerReply(
        jobs.length > 0
          ? `Hiện công ty đang mở ${jobs.length} vị trí tuyển dụng${titles ? `: ${titles}` : ''}. Bạn có thể lọc theo phòng ban hoặc chọn tối đa 3 vị trí để so sánh quyền lợi ngay bên dưới.`
          : 'Hiện chưa có vị trí mới được đăng tải. Bạn có thể quay lại sau hoặc liên hệ tuyendung@peopleinsight.vn.'
      );
    } else if (topic === 'location') {
      const locs = companyLocations.map((l) => l.address || l.name).join(' • ');
      setCareerReply(
        locs
          ? `Địa điểm làm việc hiện tại: ${locs}. Giờ làm việc hành chính: Thứ 2 – Thứ 6 (08:30 – 17:30).`
          : 'Trụ sở chính làm việc từ Thứ 2 – Thứ 6 (08:30 – 17:30).'
      );
    } else if (topic === 'process') {
      setCareerReply(
        'Quy trình tuyển dụng gồm 6 bước minh bạch: 1. Nộp hồ sơ -> 2. Đánh giá mức độ phù hợp -> 3. Phỏng vấn chuyên môn -> 4. Trao đổi văn hóa -> 5. Đề nghị hợp đồng -> 6. Onboarding.'
      );
    } else {
      setCareerReply(
        'Nhân viên chính thức được đóng bảo hiểm đầy đủ theo luật 2026, hưởng phụ cấp ăn ca, miễn thuế thu nhập với giờ làm thêm hợp lệ (Điều 98 BLLĐ) và có lộ trình đào tạo hàng năm.'
      );
    }
  };

  // Văn hóa & Đời sống thực tế
  const cultureData = {
    learning: {
      tag: 'Phát triển chuyên môn',
      title: 'Đào tạo liên tục & Tài trợ 100% chứng chỉ quốc tế',
      desc: 'Tại PeopleInsight, mỗi thành viên đều có ngân sách học tập $1,500/năm. Chúng tôi khuyến khích bạn thử thách bản thân với các chứng chỉ AWS, Google Cloud, PMP hoặc các khóa học Deep Learning chuyên sâu. Định kỳ hàng tuần đều có buổi Tech Sharing do chính các kỹ sư chia sẻ về các giải pháp xử lý dữ liệu lớn, thị giác máy tính và AI Agents.',
      stats: ['Ngân sách $1,500/năm', 'Buổi Tech Sharing thứ Năm', 'Tài trợ 100% thi chứng chỉ'],
      image: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80',
      caption: 'Buổi Tech Sharing và thảo luận giải pháp AI Agent tại phòng hội thảo',
    },
    pantry: {
      tag: 'Không gian thư giãn',
      title: 'Khu Pantry Barista với cà phê hạt pha máy & hoa quả tươi',
      desc: 'Một ngày làm việc hiệu quả bắt đầu từ một tách cà phê thơm ngon. Khu Pantry mở của chúng tôi được trang bị máy pha cà phê chuyên nghiệp Breville, đầy đủ các loại hạt Arabica Cầu Đất hảo hạng, trà thảo mộc, tủ lạnh ngập tràn sữa chua, hoa quả theo mùa và đồ ăn nhẹ miễn phí 24/7 để tiếp thêm năng lượng sáng tạo.',
      stats: ['Cà phê pha máy Espresso', 'Hoa quả tươi & snack 24/7', 'Khu nghỉ ngơi & đọc sách'],
      image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
      caption: 'Góc Pantry ngập tràn ánh sáng tự nhiên và cây xanh',
    },
    radio: {
      tag: 'Thanh âm kết nối',
      title: 'Radio nội bộ "Insight Station" phát sóng chiều thứ Sáu',
      desc: 'Chương trình phát thanh do chính các thành viên PeopleInsight biên tập và dẫn dắt. Nơi gửi gắm những lời cảm ơn đồng đội đã hỗ trợ vượt qua deadline sprint, chúc mừng sinh nhật, chia sẻ những câu chuyện dở khóc dở cười của nghề lập trình và tuyển dụng, cùng playlist âm nhạc acoustic thư giãn trước khi bước vào kỳ nghỉ cuối tuần.',
      stats: ['Phát sóng 16:30 thứ 6', 'Hòm thư gửi lời nhắn ẩn danh', 'Playlist nhạc acoustic'],
      image: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=1200&q=80',
      caption: 'Studio thu âm Podcast Insight Station tại văn phòng',
    },
    travel: {
      tag: 'Gắn kết bền chặt',
      title: 'Company Trip 5 sao hàng năm & Dã ngoại quý',
      desc: 'Mỗi năm một lần, toàn thể đại gia đình PeopleInsight cùng nhau khám phá những bãi biển đẹp nhất Việt Nam (Đà Nẵng, Phú Quốc, Nha Trang) với kỳ nghỉ dưỡng tại resort 5 sao trọn gói. Ngoài ra, mỗi quý từng bộ phận đều có ngân sách riêng để tổ chức cắm trại dã ngoại, chèo SUP, trekking hoặc tiệc nướng BBQ ấm cúng.',
      stats: ['Kỳ nghỉ 5 sao toàn công ty', 'Quỹ Teambuilding hàng quý', 'Party sinh nhật hàng tháng'],
      image: 'https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1200&q=80',
      caption: 'Kỷ niệm Summer Trip rực rỡ tại bãi biển Phú Quốc',
    },
    sports: {
      tag: 'Sức khỏe & Đam mê',
      title: 'Các câu lạc bộ thể thao & Âm nhạc sôi động',
      desc: 'Cân bằng giữa công việc và sức khỏe là tôn chỉ hàng đầu. Công ty tài trợ sân bóng đá hàng tuần cho FC PeopleInsight, sân cầu lông thứ Tư, CLB chạy bộ Road Runners và nhóm nhạc Acoustic Band với đầy đủ nhạc cụ (Guitar, Cajon, Piano điện). Giải thể thao nội bộ "Insight Cup" tranh tài nảy lửa hàng năm với phần thưởng cực kỳ hấp dẫn.',
      stats: ['Tài trợ 100% tiền sân tập', 'CLB Bóng đá & Cầu lông', 'Band nhạc Acoustic'],
      image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80',
      caption: 'Giải bóng đá nội bộ Insight League tranh cúp vàng hàng năm',
    },
  };

  // Tải danh sách việc làm & địa điểm công khai
  useEffect(() => {
    fetchPublicJobs();
    fetchPublicLocations();
  }, []);

  const fetchPublicLocations = async () => {
    try {
      const res = await axios.get('/api/recruitment/public/locations');
      if (res.data?.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
        setCompanyLocations(res.data.data);
      }
    } catch (err) {
      console.warn('Lỗi tải danh sách địa điểm công khai:', err);
    }
  };

  const fetchPublicJobs = async () => {
    setIsLoadingJobs(true);
    try {
      const res = await axios.get('/api/recruitment/public/jobs');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setJobs(res.data.data);
      }
    } catch (err) {
      console.warn('Lỗi tải danh sách việc làm:', err);
    } finally {
      setIsLoadingJobs(false);
    }
  };

  const locationDisplayText = useMemo(() => {
    if (companyLocations.length > 0) {
      const primaryLoc = companyLocations.find((l) => l.isPrimary) || companyLocations[0];
      return primaryLoc.name;
    }
    return 'Trụ sở chính — Hà Nội';
  }, [companyLocations]);

  const handleOpenApplyModal = (job: JobPosting) => {
    setSelectedJob(job);
    setFullName(user?.fullName || '');
    setEmail(user?.email || '');
    setPhone('');
    setExperience('');
    setSkills('');
    setSummary('');
    setCvUrl('');
    setCvFile(null);
    setApplySuccessMessage(null);
    setIsApplyModalOpen(true);
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;

    if (!cvFile && !cvUrl) {
      alert('Vui lòng chọn tải tệp CV lên hoặc cung cấp đường dẫn liên kết hồ sơ của bạn!');
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('fullName', fullName);
      formData.append('email', email);
      formData.append('candidateName', fullName);
      formData.append('candidateEmail', email);
      if (phone) {
        formData.append('phone', phone);
        formData.append('candidatePhone', phone);
      }
      if (experience) formData.append('experience', experience);
      if (skills) formData.append('skills', skills);
      if (summary) formData.append('summary', summary);
      if (cvUrl) formData.append('cvUrl', cvUrl);
      if (cvFile) formData.append('cvFile', cvFile);

      const endpoint = `/api/recruitment/public/jobs/${selectedJob._id}/apply`;
      const res = await axios.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data?.success) {
        setApplySuccessMessage(
          `Cảm ơn bạn ${fullName}! Hồ sơ của bạn đã được chuyển đến hệ thống sàng lọc tự động ATS của PeopleInsight AI. Đội ngũ tuyển dụng sẽ phản hồi trong vòng 24–48h tới email ${email}.`
        );
      } else {
        alert(res.data?.message || 'Có lỗi xảy ra khi nộp hồ sơ.');
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Có lỗi khi gửi hồ sơ ứng tuyển. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredJobs = jobs.filter((j) => {
    if (searchKeyword.trim()) {
      const kw = searchKeyword.toLowerCase();
      const matchTitle = j.title.toLowerCase().includes(kw);
      const matchDept = j.departmentId?.name?.toLowerCase().includes(kw);
      const matchDesc = j.jobDescription.toLowerCase().includes(kw);
      const matchSkill = j.requirements?.skills?.some((s) => s.toLowerCase().includes(kw));
      if (!matchTitle && !matchDept && !matchDesc && !matchSkill) return false;
    }

    if (selectedCategory !== 'ALL') {
      const titleLower = j.title.toLowerCase();
      if (selectedCategory === 'TECH') {
        return (
          titleLower.includes('developer') ||
          titleLower.includes('engineer') ||
          titleLower.includes('ai') ||
          titleLower.includes('kỹ sư') ||
          titleLower.includes('lập trình') ||
          titleLower.includes('frontend') ||
          titleLower.includes('backend')
        );
      }
      if (selectedCategory === 'HR') {
        return (
          titleLower.includes('hr') ||
          titleLower.includes('nhân sự') ||
          titleLower.includes('tuyển dụng') ||
          titleLower.includes('c&b') ||
          titleLower.includes('hành chính')
        );
      }
    }
    return true;
  });

  return (
    <div className="min-h-[100svh] bg-bg text-fg selection:bg-primary/20">
      <header className="sticky top-0 z-40 bg-surface">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a href="#top" className="flex min-w-0 items-center gap-3" aria-label={`${careerContent?.companyName || 'PeopleInsight AI'}, đầu trang`}>
            {careerContent?.brand?.logoUrl ? <img src={careerContent.brand.logoUrl} alt="" className="h-10 max-w-36 object-contain" /> : <img src="/images/px18/brand-logos/logo-mark-color.svg" alt="" width="40" height="40" loading="eager" decoding="async" className="h-10 w-10 shrink-0 object-contain" />}
            <span className="truncate font-display text-lg font-bold tracking-tight">{careerContent?.companyName || <>PeopleInsight <span className="text-primary">AI</span></>}</span>
          </a>
          <nav className={`${menuOpen ? 'absolute inset-x-0 top-[71px] flex flex-col bg-surface p-4' : 'hidden'} gap-5 text-sm font-medium text-muted md:static md:flex md:flex-row md:items-center md:bg-transparent md:p-0`}>
            <a href="#story" onClick={() => setMenuOpen(false)} className="hover:text-primary">Câu chuyện</a>
            <a href="#culture" onClick={() => setMenuOpen(false)} className="hover:text-primary">Văn hóa</a>
            <a href="#teams" onClick={() => setMenuOpen(false)} className="hover:text-primary">Đội nhóm</a>
            <a href="#products" onClick={() => setMenuOpen(false)} className="hover:text-primary">Sản phẩm</a>
            <a href="/newsroom" onClick={() => setMenuOpen(false)} className="hover:text-primary">Tin tức</a>
            <a href="/candidate-portal" onClick={() => setMenuOpen(false)} className="hover:text-primary">Hồ sơ ứng tuyển</a>
            <a href="#jobs" onClick={() => setMenuOpen(false)} className="hover:text-primary">Việc làm</a>
          </nav>
          <div className="flex items-center gap-2">
            <PWAInstallAction />
            <ThemeToggle />
            <button type="button" onClick={() => navigate(isAuthenticated ? '/' : '/login')} className="hidden min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:brightness-105 sm:inline-flex">
              {isAuthenticated ? 'Vào ứng dụng' : 'Đăng nhập'} <ArrowUpRight size={16} />
            </button>
            <button type="button" onClick={() => setMenuOpen((open) => !open)} className="grid h-10 w-10 place-items-center rounded-xl border border-line md:hidden" aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}>
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>

          <div className="hidden md:flex items-center gap-4 shrink-0 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              <span>{locationDisplayText}</span>
            </span>
            <span>•</span>
            <span className="text-white font-medium">tuyendung@peopleinsight.vn</span>
          </div>
        </div>
      </div>

      <main id="top">
        <section className="relative isolate overflow-hidden bg-[#10132B] text-white" style={{ '--career-accent': careerContent?.brand?.accentColor || '#A9A4FF' } as React.CSSProperties}>
          <div className="mx-auto grid min-h-[610px] max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.15fr_.85fr] lg:px-8 lg:py-24">
            <div className="max-w-3xl">
              <p className="mb-4 inline-flex rounded-md px-2 py-1 text-xs font-semibold uppercase tracking-[.16em] text-white" style={{ backgroundColor: 'var(--career-accent)' }}>{careerContent?.hero?.kicker || 'Human × Technology × Creativity'}</p>
              <h1 className="font-display text-4xl font-semibold leading-[1.04] tracking-[-.035em] sm:text-6xl lg:text-6xl">{careerContent?.hero?.title || <><span className="block">Thấu hiểu con người.</span><span className="block border-b-2 border-transparent pb-1" style={{ borderBottomColor: 'var(--career-accent)' }}>Quản trị thông minh.</span></>}</h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-slate-300">{careerContent?.hero?.description || 'PeopleInsight AI kết nối quy trình nhân sự trong một trải nghiệm rõ ràng, có kiểm soát và thân thiện.'}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#jobs" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-5 font-semibold text-white transition hover:brightness-110">Khám phá việc làm <ArrowRight size={17} /></a>
                <a href="#story" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/20 px-5 font-semibold text-white transition hover:bg-white/10">Tìm hiểu thêm <ArrowDown size={16} /></a>
              </div>
              <div className="text-[11px] text-muted hidden sm:block font-normal">
                Hệ sinh thái Quản trị Nhân sự 2026
              </div>
            </div>
            <div
              role="img"
              ref={careerHeroSceneRef}
              className="career-hero-scene relative mx-auto flex aspect-square w-full max-w-[460px] items-center justify-center"
              aria-label="Đồ họa 3D PeopleInsight AI: con người, dữ liệu và trợ lý PeopleAI kết nối trong cùng một quỹ đạo"
              onPointerMove={(event) => {
                if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
                const bounds = event.currentTarget.getBoundingClientRect();
                const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 14;
                const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * -12;
                event.currentTarget.style.setProperty('--hero-tilt-x', `${x.toFixed(2)}deg`);
                event.currentTarget.style.setProperty('--hero-tilt-y', `${y.toFixed(2)}deg`);
              }}
              onPointerLeave={(event) => {
                event.currentTarget.style.setProperty('--hero-tilt-x', '0deg');
                event.currentTarget.style.setProperty('--hero-tilt-y', '0deg');
              }}
            >
              <div className="career-hero-scene__depth absolute inset-0 flex items-center justify-center">
                {careerContent?.hero?.imageUrl && <figure className="absolute left-[2%] top-[14%] z-10 w-[34%] overflow-hidden rounded-2xl border border-white/25 bg-[#202342] [transform:translateZ(54px)_rotate(-7deg)]">
                  <img src={careerContent.hero.imageUrl} alt="Hình ảnh doanh nghiệp đã duyệt" loading="eager" decoding="async" className="aspect-[4/3] w-full object-cover" />
                  <figcaption className="px-2 py-1.5 text-center text-[10px] font-semibold text-white/90">Đội ngũ của chúng tôi</figcaption>
                </figure>}
                <CareerHeroArtwork variant="human-ai" className="career-hero-scene__art absolute inset-0 h-full w-full opacity-35" />
                <div data-ui="peopleai-orbit" className="career-hero-scene__orbit absolute inset-[7%] rounded-full border border-primary/20" />
                <div data-ui="peopleai-orbit" className="career-hero-scene__orbit absolute inset-[17%] rounded-full border border-sky-300/20" />
                <div data-ui="peopleai-orbit" className="career-hero-scene__light absolute h-[72%] w-[72%] rounded-full bg-primary/20 blur-3xl" />
                <div data-ui="peopleai-orb" className={`career-hero-scene__core ${peopleAiOrbClasses}`}>
                  <span className="absolute inset-[16%] rounded-full border border-white/55 [transform:rotateX(68deg)_rotateZ(-20deg)]" />
                  <span className="absolute inset-[4%] rounded-full border border-sky-200/35 [transform:rotateY(64deg)_rotateZ(35deg)]" />
                  <Sparkles className="text-white/90" size={36} />
                </div>
                <span data-ui="peopleai-orbit" className="career-hero-scene__satellite absolute right-[11%] top-[23%] h-3 w-3 rounded-full bg-sky-300 shadow-[0_0_22px_#38bdf8]" />
                <span data-ui="peopleai-orbit" className="career-hero-scene__satellite absolute bottom-[19%] left-[13%] h-2 w-2 rounded-full bg-[#A9A4FF] shadow-[0_0_18px_#a5b4fc]" />
                <div className="career-hero-scene__assistant absolute bottom-[7%] right-[4%] rounded-2xl border border-white/15 bg-[#282B49] p-4">
                  <div className="flex items-center gap-2"><PeopleAIMascot state="responding" className="h-10 w-10" /><span className="text-xs font-semibold">PeopleAI</span></div>
                  <p className="mt-2 text-xs text-slate-300">AI hỗ trợ theo đúng ngữ cảnh</p>
                </div>
              </div>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-7 text-xs font-semibold text-muted tracking-wide">
            <a href="#about" className="hover:text-fg transition-colors">Về chúng tôi</a>
            <a href="#culture" className="hover:text-fg transition-colors">Đời sống &amp; Văn hóa</a>
            <a href="#perks" className="hover:text-fg transition-colors">Đãi ngộ 2026</a>
            <a href="#jobs" className="hover:text-fg transition-colors text-primary flex items-center gap-1">
              <span>Việc làm</span>
              <span className="px-1.5 py-0.2 rounded-full bg-blue-50 dark:bg-blue-950/40 text-primary border border-blue-200 dark:border-blue-900 text-[10px] font-bold">
                {jobs.length}
              </span>
            </a>
            <a href="#testimonials" className="hover:text-fg transition-colors">Người thật việc thật</a>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />

        <section id="teams" className="scroll-mt-24 bg-surface py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h2 className="font-display text-4xl font-semibold tracking-tight">Khám phá đội nhóm</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-muted">Các nhóm được lấy từ những tin tuyển dụng đang công khai. Hồ sơ cá nhân chỉ hiển thị khi được công ty cho phép.</p></div><span className="text-xs text-muted">Thông tin theo tin tuyển dụng hiện có</span></div>
            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {departmentGroups.map(([department, group]) => { const highlight = careerContent?.departmentHighlights?.find((item) => item.departmentId === group.job.departmentId?._id); return <a key={department} href="#jobs" onClick={() => { setKeyword(department === 'Chưa phân phòng ban' ? '' : department); setCategory('ALL'); setInterest('ALL'); }} style={{ borderTopColor: highlight?.accent || departmentAccents[classifyJob(group.job)] }} className="group overflow-hidden rounded-2xl border border-line border-t-4 bg-bg transition hover:border-primary/40 hover:bg-primary/[.03]">{highlight?.artworkUrl ? <img src={highlight.artworkUrl} alt={`Minh họa phòng ban ${department}`} loading="lazy" decoding="async" className="aspect-[16/7] w-full object-cover" /> : <DepartmentIllustration department={department} />}<div className="p-6"><div className="flex items-center justify-between"><span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><Users size={20} /></span><span className="inline-flex items-center gap-1 text-xs text-muted">{group.count} vị trí <ArrowUpRight size={15} /></span></div><h3 className="mt-6 text-lg font-semibold">{department}</h3><p className="mt-2 text-sm text-muted">{highlight?.introduction || group.job.title}</p><span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-primary">Xem cơ hội trong nhóm <ArrowRight size={14} /></span></div></a>; })}
              {!loading && jobs.length === 0 && <div className="col-span-full rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted">Chưa có tin tuyển dụng để hiển thị đội nhóm.</div>}
            </div>
            <a href="/newsroom" className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold text-fg transition hover:border-primary/40 hover:text-primary">Đọc tin tức doanh nghiệp <ArrowRight size={15} /></a>
          </div>
        </div>
      </header>

      {/* 3. HERO SECTION: TINH GIẢN, TRANG NHÃ */}
      <section id="about" className="relative overflow-hidden pt-14 pb-20 lg:pt-24 lg:pb-28 border-b border-line bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          {/* 3. CINEMATIC HERO SECTION (HÌNH F1 - MASTER DESIGN) */}
          <section id="about" className="relative overflow-hidden pt-14 pb-16 lg:pt-20 lg:pb-24 bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#172554] text-white border-b border-white/10">
            <div
              className="absolute -top-32 -right-32 w-96 h-96 rounded-full blur-3xl opacity-25 pointer-events-none"
              style={{ background: '#635BFF' }}
            />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                <div className="lg:col-span-7 space-y-6">
                  {/* Eyebrow Pill */}
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-primary border border-blue-200 dark:border-blue-900 text-xs font-semibold tracking-wide">
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                    <span>Hệ thống Quản trị Doanh nghiệp Thông minh Thế hệ Mới</span>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-indigo-200 border border-white/15 text-[11px] font-mono font-bold uppercase tracking-wider">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                      <span>CƠ HỘI NGHỀ NGHIỆP</span>
                    </div>

                    {/* Huge Clean Title */}
                    <h1 className="text-3xl sm:text-5xl lg:text-5xl font-extrabold text-fg tracking-tight leading-[1.15]">
                      Kiến tạo tương lai nhân sự cùng đội ngũ{' '}
                      <span className="text-primary">
                        PeopleInsight AI
                      </span>
                      <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.15] font-display">
                        Cùng nhau kiến tạo{' '}
                        <span className="text-[#818CF8]">những điều khác biệt.</span>
                      </h1>

                      <p className="text-base text-muted font-normal leading-relaxed max-w-2xl">
                        Không chỉ là một công việc. Đây là hành trình phát triển cùng đội ngũ kỹ sư phần mềm, chuyên gia thị giác máy tính và AI Agents tại <strong className="text-fg font-semibold">{locationDisplayText}</strong>. Trải nghiệm văn hóa minh bạch, tôn trọng tự do sáng tạo và chính sách đãi ngộ chuẩn mực pháp lý 2026.
                        <p className="text-sm sm:text-base text-slate-300 font-normal leading-relaxed max-w-xl">
                          Nơi ý tưởng được lắng nghe và tài năng được phát huy mỗi ngày tại{' '}
                          <strong className="text-white font-semibold">{locationDisplayText}</strong>. Văn hóa minh bạch, làm chủ công nghệ và đãi ngộ chuẩn mực 2026.
                        </p>

                        {/* Call to action buttons */}
                        <div className="flex flex-wrap items-center gap-3.5 pt-2">
                          <div className="flex flex-wrap items-center gap-3.5 pt-1">
                            <a
                              href="#jobs"
                              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg text-sm font-semibold text-white bg-primary hover:bg-blue-700 shadow-sm transition cursor-pointer"
                              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-[#635BFF] hover:bg-[#5248F5] shadow-lg transition cursor-pointer"
                            >
                              <Briefcase className="w-4 h-4" />
                              <span>Khám phá các vị trí tuyển dụng</span>
                              <span>Khám phá việc làm</span>
                              <ArrowRight className="w-4 h-4" />
                            </a>

                            <a
                              href="#culture"
                              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-medium border border-line bg-surface hover:bg-surface-2 text-fg shadow-sm transition cursor-pointer"
                              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium border border-white/20 bg-white/10 hover:bg-white/15 text-white transition cursor-pointer"
                            >
                              <Heart className="w-4 h-4 text-rose-500" />
                              <span>Trải nghiệm văn hóa nội bộ</span>
                              <span>Về chúng tôi</span>
                            </a>
                          </div>

                          {/* 4 Thống kê thanh lịch dạng Clean Cards */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-6">
                            <div className="p-4 rounded-xl bg-surface-2 border border-line">
                              <div className="text-2xl sm:text-3xl font-extrabold text-fg font-mono tracking-tight">98.4%</div>
                              <div className="text-xs text-muted font-medium mt-1 leading-tight">Nhân sự gắn bó &gt; 2 năm</div>
                              {/* 3 Chỉ số nổi bật theo Hình F1 */}
                              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10 max-w-lg">
                                <div>
                                  <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono">50+</div>
                                  <div className="text-xs text-slate-300 mt-0.5">Thành viên</div>
                                </div>

                                <div className="p-4 rounded-xl bg-surface-2 border border-line">
                                  <div className="text-2xl sm:text-3xl font-extrabold text-fg font-mono tracking-tight">22 ngày</div>
                                  <div className="text-xs text-muted font-medium mt-1 leading-tight">Phép năm &amp; WFH linh hoạt</div>
                                  <div>
                                    <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
                                      {jobs.length > 0 ? String(jobs.length).padStart(2, '0') : '08'}
                                    </div>
                                    <div className="text-xs text-slate-300 mt-0.5">Vị trí đang tuyển</div>
                                  </div>

                                  <div className="p-4 rounded-xl bg-surface-2 border border-line">
                                    <div className="text-2xl sm:text-3xl font-extrabold text-fg font-mono tracking-tight">100%</div>
                                    <div className="text-xs text-muted font-medium mt-1 leading-tight">OT miễn thuế TNCN 2026</div>
                                    <div>
                                      <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono">2026</div>
                                      <div className="text-xs text-slate-300 mt-0.5">Cơ hội phát triển</div>
                                    </div>

                                    <div className="p-4 rounded-xl bg-surface-2 border border-line">
                                      <div className="text-2xl sm:text-3xl font-extrabold text-fg font-mono tracking-tight">Top 10</div>
                                      <div className="text-xs text-muted font-medium mt-1 leading-tight">Môi trường HR Tech VN</div>
                                    </div>
                                  </div>
                                </div>

                                {/* Visual Bento Mosaic bên phải */}
                                {/* Visual Team Showcase bên phải */}
                                <div className="lg:col-span-5 relative">
                                  <div className="relative rounded-3xl overflow-hidden border border-line shadow-sm-lg bg-surface p-2.5">
                                    <div className="relative rounded-3xl overflow-hidden border border-white/15 bg-white/5 p-2 shadow-2xl">
                                      <div className="relative rounded-2xl overflow-hidden">
                                        <img
                                          src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=80"
                                          alt="Đội ngũ PeopleInsight AI làm việc tại văn phòng"
                                          className="w-full h-[360px] sm:h-[400px] object-cover hover:scale-105 transition-transform duration-700"
                                          className="w-full h-[320px] sm:h-[370px] object-cover hover:scale-105 transition-transform duration-700"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>

                                        <div className="absolute bottom-3 left-3 right-3 p-3.5 rounded-xl bg-surface border border-line shadow-sm text-fg">
                                          <div className="flex items-center justify-between text-xs pb-1.5 border-b border-line">
                                            <span className="font-extrabold flex items-center gap-1.5 text-fg">
                                              <Sparkles className="w-3.5 h-3.5 text-fg dark:text-lime fill-ink dark:fill-lime" />
                                              <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-transparent to-transparent" />
                                              <div className="absolute bottom-3 left-3 right-3 p-3.5 rounded-xl bg-[#0F172A]/85 backdrop-blur-md border border-white/15 text-white">
                                                <div className="flex items-center justify-between text-xs pb-1.5 border-b border-white/10">
                                                  <span className="font-bold flex items-center gap-2">
                                                    <PeopleAIOrb size="xs" state="idle" />
                                                    Không gian làm việc {locationDisplayText}
                                                  </span>
                                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary text-white font-mono font-bold border border-line">
                                                    LIVE • HÀ NỘI
                                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#635BFF] text-white font-mono font-bold">
                                                      HÀ NỘI
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-fg-muted mt-2 leading-relaxed font-semibold">
                                                  Nơi mỗi buổi sáng bắt đầu bằng ly cà phê thơm lừng, trao đổi thân thiện không rào cản và sự tự do tuyệt đối trong giải pháp công nghệ.
                                                  <p className="text-[11px] text-slate-300 mt-2 leading-relaxed">
                                                    Trao đổi cởi mở, môi trường sáng tạo và chính sách làm việc linh hoạt chuẩn 2026.
                                                  </p>
                                              </div>
                                          </div>
                                        </div>

                                        {/* Floating Badge chân thực Neobrutalism Giấy & Mực */}
                                        <div className="absolute -top-3 -left-3 p-3 rounded-2xl bg-surface text-fg border border-line shadow-sm hidden sm:flex items-center gap-3">
                                          <div className="w-10 h-10 rounded-xl bg-primary text-white border border-line flex items-center justify-center font-black font-mono shadow-xs">
                                            AI
                                          </div>
                                          <div>
                                            <div className="text-xs font-black text-fg">Chấm điểm CV bằng ATS</div>
                                            <div className="text-[10px] text-muted font-mono font-semibold">Phản hồi ứng viên trong 24h</div>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </section>

                                {/* 4. KHỐI ĐỜI SỐNG & VĂN HÓA DOANH NGHIỆP: TƯƠNG TÁC SỐNG ĐỘNG */}
                                <section id="culture" className="py-20 lg:py-28 border-b border-line bg-surface-2">
                                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
                                    <div className="max-w-3xl space-y-3">
                                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500 text-fg border border-line text-xs font-bold uppercase tracking-wider shadow-sm">
                                        Văn hóa &amp; Con người
                                      </div>
                                      <h2 className="text-3xl sm:text-5xl font-extrabold text-fg tracking-tight font-display">
                                        Đời sống tại PeopleInsight: Năng động, Thấu hiểu &amp; Đầy cảm hứng
                                      </h2>
                                      <p className="text-sm sm:text-base text-muted leading-relaxed font-medium">
                                        Chúng tôi không đo lường giá trị bằng số giờ bạn ngồi tại văn phòng, mà bằng sự hứng khởi mỗi sáng thức dậy và những bước tiến vượt bậc của bạn trong sự nghiệp.
                                      </p>
                                    </div>

                                    {/* Bố cục 2 cột tương tác sinh động */}
                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                                      {/* Cột trái: Danh sách các tab */}
                                      <div className="lg:col-span-5 space-y-3">
                                        <button
                                          type="button"
                                          onClick={() => setActiveCultureTab('learning')}
                                          className={`w-full p-4 rounded-2xl text-left transition-all border-2 flex items-center justify-between group cursor-pointer ${activeCultureTab === 'learning'
                                            ? 'bg-surface border-line text-fg shadow-sm scale-[1.02]'
                                            : 'bg-surface-2 border-line/40 text-muted hover:border-line hover:text-fg'
                                            }`}
                                        >
                                          <div className="flex items-center gap-3.5">
                                            <div className={`w-10 h-10 rounded-xl border border-line flex items-center justify-center shrink-0 ${activeCultureTab === 'learning' ? 'bg-primary text-on-primary' : 'bg-surface text-fg'
                                              }`}>
                                              <GraduationCap className="w-5 h-5" />
                                            </div>
                                            <div>
                                              <div className="font-bold text-sm text-fg">Hoạt động đào tạo &amp; Phát triển</div>
                                              <div className="text-[11px] text-muted">Tài trợ 100% thi chứng chỉ quốc tế</div>
                                            </div>
                                          </div>
                                          <ChevronRight className={`w-4 h-4 transition-transform ${activeCultureTab === 'learning' ? 'translate-x-1 text-primary' : 'text-muted'}`} />
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => setActiveCultureTab('pantry')}
                                          className={`w-full p-4 rounded-2xl text-left transition-all border-2 flex items-center justify-between group cursor-pointer ${activeCultureTab === 'pantry'
                                            ? 'bg-surface border-line text-fg shadow-sm scale-[1.02]'
                                            : 'bg-surface-2 border-line/40 text-muted hover:border-line hover:text-fg'
                                            }`}
                                        >
                                          <div className="flex items-center gap-3.5">
                                            <div className={`w-10 h-10 rounded-xl border border-line flex items-center justify-center shrink-0 ${activeCultureTab === 'pantry' ? 'bg-primary text-on-primary' : 'bg-surface text-fg'
                                              }`}>
                                              <Coffee className="w-5 h-5" />
                                            </div>
                                            <div>
                                              <div className="font-bold text-sm text-fg">Khu Relax &amp; Pantry Barista</div>
                                              <div className="text-[11px] text-muted">Cà phê hạt pha máy, hoa quả &amp; snack 24/7</div>
                                            </div>
                                          </div>
                                          <ChevronRight className={`w-4 h-4 transition-transform ${activeCultureTab === 'pantry' ? 'translate-x-1 text-primary' : 'text-muted'}`} />
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => setActiveCultureTab('radio')}
                                          className={`w-full p-4 rounded-2xl text-left transition-all border-2 flex items-center justify-between group cursor-pointer ${activeCultureTab === 'radio'
                                            ? 'bg-surface border-line text-fg shadow-sm scale-[1.02]'
                                            : 'bg-surface-2 border-line/40 text-muted hover:border-line hover:text-fg'
                                            }`}
                                        >
                                          <div className="flex items-center gap-3.5">
                                            <div className={`w-10 h-10 rounded-xl border border-line flex items-center justify-center shrink-0 ${activeCultureTab === 'radio' ? 'bg-primary text-on-primary' : 'bg-surface text-fg'
                                              }`}>
                                              <Radio className="w-5 h-5" />
                                            </div>
                                            <div>
                                              <div className="font-bold text-sm text-fg">Radio nội bộ "Insight Station"</div>
                                              <div className="text-[11px] text-muted">Thanh âm kết nối chiều thứ Sáu hàng tuần</div>
                                            </div>
                                          </div>
                                          <ChevronRight className={`w-4 h-4 transition-transform ${activeCultureTab === 'radio' ? 'translate-x-1 text-primary' : 'text-muted'}`} />
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => setActiveCultureTab('travel')}
                                          className={`w-full p-4 rounded-2xl text-left transition-all border-2 flex items-center justify-between group cursor-pointer ${activeCultureTab === 'travel'
                                            ? 'bg-surface border-line text-fg shadow-sm scale-[1.02]'
                                            : 'bg-surface-2 border-line/40 text-muted hover:border-line hover:text-fg'
                                            }`}
                                        >
                                          <div className="flex items-center gap-3.5">
                                            <div className={`w-10 h-10 rounded-xl border border-line flex items-center justify-center shrink-0 ${activeCultureTab === 'travel' ? 'bg-primary text-on-primary' : 'bg-surface text-fg'
                                              }`}>
                                              <Tent className="w-5 h-5" />
                                            </div>
                                            <div>
                                              <div className="font-bold text-sm text-fg">Company Trip 5 sao &amp; Dã ngoại quý</div>
                                              <div className="text-[11px] text-muted">Khám phá Đà Nẵng, Phú Quốc &amp; cắm trại</div>
                                            </div>
                                          </div>
                                          <ChevronRight className={`w-4 h-4 transition-transform ${activeCultureTab === 'travel' ? 'translate-x-1 text-primary' : 'text-muted'}`} />
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => setActiveCultureTab('sports')}
                                          className={`w-full p-4 rounded-2xl text-left transition-all border-2 flex items-center justify-between group cursor-pointer ${activeCultureTab === 'sports'
                                            ? 'bg-surface border-line text-fg shadow-sm scale-[1.02]'
                                            : 'bg-surface-2 border-line/40 text-muted hover:border-line hover:text-fg'
                                            }`}
                                        >
                                          <div className="flex items-center gap-3.5">
                                            <div className={`w-10 h-10 rounded-xl border border-line flex items-center justify-center shrink-0 ${activeCultureTab === 'sports' ? 'bg-primary text-on-primary' : 'bg-surface text-fg'
                                              }`}>
                                              <Music className="w-5 h-5" />
                                            </div>
                                            <div>
                                              <div className="font-bold text-sm text-fg">CLB Thể thao &amp; Acoustic Band</div>
                                              <div className="text-[11px] text-muted">Bóng đá, Cầu lông &amp; ban nhạc giao lưu</div>
                                            </div>
                                          </div>
                                          <ChevronRight className={`w-4 h-4 transition-transform ${activeCultureTab === 'sports' ? 'translate-x-1 text-primary' : 'text-muted'}`} />
                                        </button>
                                      </div>

                                      {/* Cột phải: Khung hiển thị ĐỘNG hình ảnh thực tế */}
                                      <div className="lg:col-span-7">
                                        <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8 space-y-6 shadow-sm-lg">
                                          <div className="relative rounded-2xl overflow-hidden h-[280px] sm:h-[340px] border border-line">
                                            <img
                                              src={cultureData[activeCultureTab].image}
                                              alt={cultureData[activeCultureTab].title}
                                              className="w-full h-full object-cover transition-all duration-700 hover:scale-105"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>

                                            <div className="absolute top-4 left-4">
                                              <span className="px-3 py-1 rounded-xl bg-primary text-white text-xs font-bold border border-line shadow-sm">
                                                {cultureData[activeCultureTab].tag}
                                              </span>
                                            </div>

                                            <div className="absolute bottom-3 left-4 right-4 text-xs text-white font-medium italic">
                                              📷 {cultureData[activeCultureTab].caption}
                                            </div>
                                          </div>

                                          <div className="space-y-4">
                                            <h3 className="text-xl sm:text-2xl font-bold text-fg tracking-tight font-display">
                                              {cultureData[activeCultureTab].title}
                                            </h3>
                                            <p className="text-sm text-muted leading-relaxed font-medium">
                                              {cultureData[activeCultureTab].desc}
                                            </p>

                                            {/* Điểm nổi bật Pills */}
                                            <div className="flex flex-wrap gap-2.5 pt-2">
                                              {cultureData[activeCultureTab].stats.map((s, idx) => (
                                                <span
                                                  key={idx}
                                                  className="px-3 py-1 rounded-xl bg-surface-2 border border-line text-fg text-xs font-bold flex items-center gap-1.5 shadow-xs"
                                                >
                                                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={2.5} />
                                                  <span>{s}</span>
                                                </span>
                                              ))}
                                            </div>

                                            {/* Widget Radio Retro */}
                                            {activeCultureTab === 'radio' && (
                                              <div className="p-4 rounded-2xl bg-amber-100 text-fg border border-line shadow-sm flex items-center justify-between text-xs mt-4">
                                                <div className="flex items-center gap-3">
                                                  <button
                                                    type="button"
                                                    onClick={() => setIsRadioPlaying(!isRadioPlaying)}
                                                    className="w-10 h-10 rounded-xl bg-ink text-lime flex items-center justify-center border border-line shadow-xs transition hover:scale-105 cursor-pointer"
                                                  >
                                                    {isRadioPlaying ? <Volume2 className="w-5 h-5 animate-pulse" /> : <Play className="w-5 h-5 ml-0.5" />}
                                                  </button>
                                                  <div>
                                                    <div className="font-bold text-sm text-fg font-display">Insight Station #42: Chuyện người làm AI &amp; Mùa deadline</div>
                                                    <div className="text-[11px] font-mono font-semibold">{isRadioPlaying ? '🔴 Đang phát sóng trực tuyến...' : '▶ Bấm để nghe thử bản tin'}</div>
                                                  </div>
                                                </div>
                                                <span className="text-[11px] font-mono font-bold hidden sm:inline bg-surface px-2 py-1 rounded border border-line">14:28 min</span>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </section>

                                {/* 5. ĐẶC QUYỀN ĐÃI NGỘ & CHÍNH SÁCH CHUẨN 2026 */}
                                <section id="perks" className="py-20 lg:py-24 border-b border-line bg-bg">
                                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
                                    <div className="text-center max-w-2xl mx-auto space-y-3">
                                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary text-white border border-line text-xs font-bold uppercase tracking-wider shadow-sm">
                                        Đãi ngộ thực chất
                                      </div>
                                      <h2 className="text-3xl sm:text-5xl font-extrabold text-fg tracking-tight font-display">
                                        Chính sách phúc lợi chuẩn mực pháp lý 2026
                                      </h2>
                                      <p className="text-sm text-muted font-medium">
                                        Mọi quyền lợi của bạn được minh bạch hóa và tự động hóa qua hệ thống tính lương PeopleInsight Engine.
                                      </p>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                                      <div className="p-6 rounded-3xl border border-line bg-surface hover:-translate-y-1 transition-all shadow-sm space-y-4">
                                        <div className="w-12 h-12 rounded-2xl bg-blue-500 text-fg border border-line flex items-center justify-center font-bold">
                                          <DollarSign className="w-6 h-6" />
                                        </div>
                                        <h3 className="font-bold text-base text-fg font-display">Thu nhập cạnh tranh &amp; Thưởng quý</h3>
                                        <p className="text-xs text-muted leading-relaxed font-medium">
                                          Lương cạnh tranh theo chuẩn thị trường công nghệ, xét tăng lương 2 lần/năm và thưởng hiệu quả kinh doanh (Bonus tháng 13, 14).
                                        </p>
                                      </div>

                                      <div className="p-6 rounded-3xl border border-line bg-surface hover:-translate-y-1 transition-all shadow-sm space-y-4">
                                        <div className="w-12 h-12 rounded-2xl bg-emerald-400 text-fg border border-line flex items-center justify-center font-bold">
                                          <ShieldCheck className="w-6 h-6" />
                                        </div>
                                        <h3 className="font-bold text-base text-fg font-display">Bảo hiểm sức khỏe Care Premium</h3>
                                        <p className="text-xs text-muted leading-relaxed font-medium">
                                          Đóng đầy đủ BHXH/BHYT/BHTN theo 100% lương cơ bản, kèm gói bảo hiểm sức khỏe ngoại trú và nội trú tại các bệnh viện quốc tế hàng đầu.
                                        </p>
                                      </div>

                                      <div className="p-6 rounded-3xl border border-line bg-surface hover:-translate-y-1 transition-all shadow-sm space-y-4">
                                        <div className="w-12 h-12 rounded-2xl bg-violet-300 text-fg border border-line flex items-center justify-center font-bold">
                                          <Clock className="w-6 h-6" />
                                        </div>
                                        <h3 className="font-bold text-base text-fg font-display">Thời gian linh hoạt &amp; Hybrid Work</h3>
                                        <p className="text-xs text-muted leading-relaxed font-medium">
                                          Thời gian làm việc từ Thứ 2 đến Thứ 6. Hỗ trợ làm việc từ xa (WFH) 2 ngày/tháng, không chấm công gò bó nhờ Kiosk FaceID và GPS di động.
                                        </p>
                                      </div>

                                      <div className="p-6 rounded-3xl border border-line bg-surface hover:-translate-y-1 transition-all shadow-sm space-y-4">
                                        <div className="w-12 h-12 rounded-2xl bg-amber-100 text-fg border border-line flex items-center justify-center font-bold">
                                          <Sparkles className="w-6 h-6" />
                                        </div>
                                        <h3 className="font-bold text-base text-fg font-display">Chế độ OT miễn thuế 100%</h3>
                                        <p className="text-xs text-muted leading-relaxed font-medium">
                                          Tuân thủ nghiêm ngặt Điều 98 BLLĐ: Tiền làm thêm giờ được miễn thuế TNCN toàn bộ theo quy định 2026, phụ cấp ăn ca và làm đêm đầy đủ.
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                </section>

                                {/* 6. NGƯỜI THẬT VIỆC THẬT (TESTIMONIALS) */}
                                <section id="testimonials" className="py-20 lg:py-24 border-b border-line bg-surface-2">
                                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
                                    <div className="text-center max-w-2xl mx-auto space-y-3">
                                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-300 text-fg border border-line text-xs font-bold uppercase tracking-wider shadow-sm">
                                        Chia sẻ từ nội bộ
                                      </div>
                                      <h2 className="text-3xl sm:text-5xl font-extrabold text-fg tracking-tight font-display">
                                        Những người đang cùng tạo nên PeopleInsight
                                      </h2>
                                      <p className="text-sm text-muted font-medium">
                                        Lắng nghe cảm nhận chân thực nhất từ các kỹ sư và chuyên viên đang cống hiến mỗi ngày tại công ty.
                                      </p>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                      <div className="p-6 rounded-3xl bg-surface border border-line shadow-sm flex flex-col justify-between space-y-4">
                                        <p className="text-xs sm:text-sm text-fg leading-relaxed italic font-medium">
                                          "Ở PeopleInsight, bạn không bị bó buộc trong các quy trình cứng nhắc. Mọi ý tưởng về Generative AI hay thị giác máy tính đều được đưa vào thử nghiệm trên sản phẩm thật chỉ sau vài tuần chạy sprint."
                                        </p>
                                        <div className="flex items-center gap-3 pt-3 border-t border-line/40">
                                          <img
                                            src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"
                                            alt="Trần Minh Đức"
                                            className="w-10 h-10 rounded-full object-cover border border-line"
                                          />
                                          <div>
                                            <div className="text-xs font-bold text-fg">Trần Minh Đức</div>
                                            <div className="text-[10px] text-primary font-mono font-semibold">Senior AI Engineer (Gắn bó 3 năm)</div>
                                          </div>
                                        </div>
                                      </div>

                                      <div className="p-6 rounded-3xl bg-surface border border-line shadow-sm flex flex-col justify-between space-y-4">
                                        <p className="text-xs sm:text-sm text-fg leading-relaxed italic font-medium">
                                          "Chính sách lương minh bạch và chuẩn mực 2026 giúp phòng HR chúng mình tự tin đối thoại công bằng với từng ứng viên. Không bao giờ có chuyện mập mờ lương gross-net hay làm thêm giờ không được tính đúng."
                                        </p>
                                        <div className="flex items-center gap-3 pt-3 border-t border-line/40">
                                          <img
                                            src="https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80"
                                            alt="Lê Thu Thảo"
                                            className="w-10 h-10 rounded-full object-cover border border-line"
                                          />
                                          <div>
                                            <div className="text-xs font-bold text-fg">Lê Thu Thảo</div>
                                            <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono font-semibold">HR Specialist &amp; Talent Acquisition</div>
                                          </div>
                                        </div>
                                      </div>

                                      <div className="p-6 rounded-3xl bg-surface border border-line shadow-sm flex flex-col justify-between space-y-4">
                                        <p className="text-xs sm:text-sm text-fg leading-relaxed italic font-medium">
                                          "Văn hóa làm việc linh hoạt, đồng nghiệp trẻ trung, sếp luôn lắng nghe và sẵn sàng mời pizza mỗi khi hoàn thành sprint lớn. Đặc biệt khu Pantry pha cà phê hạt cực đỉnh giúp mình luôn tỉnh táo sáng tạo."
                                        </p>
                                        <div className="flex items-center gap-3 pt-3 border-t border-line/40">
                                          <img
                                            src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80"
                                            alt="Đặng Hoàng Nam"
                                            className="w-10 h-10 rounded-full object-cover border border-line"
                                          />
                                          <div>
                                            <div className="text-xs font-bold text-fg">Đặng Hoàng Nam</div>
                                            <div className="text-[10px] text-primary font-mono font-semibold">Frontend Lead &amp; UI Specialist</div>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </section>

                                {/* 6.5 HÀNH TRÌNH ỨNG TUYỂN 6 BƯỚC MINH BẠCH (EX04) */}
                                {/* 6.5 HÀNH TRÌNH ỨNG TUYỂN 6 BƯỚC MINH BẠCH (HÌNH F4 - MASTER DESIGN) */}
                                <section className="py-16 border-b border-line bg-surface">
                                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                                      <div>
                                        <div className="text-xs font-mono font-bold text-primary uppercase tracking-wider">Hành trình ứng viên</div>
                                        <h2 className="text-2xl sm:text-3xl font-extrabold text-fg tracking-tight font-display">Quy trình tuyển dụng 6 bước minh bạch</h2>
                                        <h2 className="text-2xl sm:text-3xl font-extrabold text-fg tracking-tight font-display">Hành trình ứng tuyển minh bạch</h2>
                                      </div>
                                      <span className="text-xs text-muted font-medium">Phản hồi hồ sơ trong 48 giờ làm việc</span>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                                      {[
                                        { step: '01', title: 'Nộp hồ sơ', desc: 'Điền thông tin hoặc tải CV trực tuyến' },
                                        { step: '02', title: 'Sàng lọc hồ sơ', desc: 'Đối chiếu kỹ năng & kinh nghiệm thực tế' },
                                        { step: '03', title: 'Phỏng vấn chuyên môn', desc: 'Trao đổi trực tiếp cùng Trưởng nhóm' },
                                        { step: '04', title: 'Phù hợp văn hóa', desc: 'Gặp gỡ HR & định hướng đội ngũ' },
                                        { step: '05', title: 'Đề nghị hợp đồng', desc: 'Thống nhất đãi ngộ chuẩn 2026' },
                                        { step: '06', title: 'Gia nhập đội ngũ', desc: 'Onboarding & cấp tài khoản nội bộ' },
                                      ].map((item) => (
                                        <div key={item.step} className="p-4 rounded-2xl border border-line bg-bg space-y-1.5">
                                          <span className="inline-block px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono text-[11px] font-bold">
                                            Bước {item.step}
                                          </span>
                                          <div className="text-xs font-bold text-fg">{item.title}</div>
                                          <p className="text-[11px] text-muted leading-relaxed">{item.desc}</p>
                                        </div>
                                      ))}
                                      <div className="relative">
                                        <div className="hidden lg:block absolute top-5 left-[8%] right-[8%] h-0.5 bg-primary/20" />
                                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 relative">
                                          {[
                                            { step: '1', title: 'Gửi hồ sơ', desc: 'Điền thông tin hoặc tải CV trực tuyến' },
                                            { step: '2', title: 'HR đánh giá', desc: 'Đối chiếu kỹ năng & kinh nghiệm thực tế' },
                                            { step: '3', title: 'Trao đổi HR', desc: 'Kết nối định hướng & giải đáp quyền lợi' },
                                            { step: '4', title: 'Chuyên môn', desc: 'Phỏng vấn trực tiếp cùng Trưởng nhóm' },
                                            { step: '5', title: 'Thư mời', desc: 'Thống nhất đề nghị & hợp đồng 2026' },
                                            { step: '6', title: 'Gia nhập', desc: 'Onboarding & cấp tài khoản nội bộ' },
                                          ].map((item) => (
                                            <div key={item.step} className="flex flex-col items-center text-center space-y-2">
                                              <div className="w-10 h-10 rounded-full bg-primary text-on-primary font-bold text-sm flex items-center justify-center shadow-md ring-4 ring-surface">
                                                {item.step}
                                              </div>
                                              <div className="text-xs font-bold text-fg">{item.title}</div>
                                              <p className="text-[11px] text-muted leading-relaxed">{item.desc}</p>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                </section>

                                {/* 7. DANH SÁCH VIỆC LÀM & NỘP CV TRỰC TUYẾN (JOB BOARD) */}
                                <section id="jobs" className="py-20 lg:py-28 flex-1 bg-bg">
                                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                      <div>
                                        <div className="text-xs font-mono font-bold text-primary uppercase tracking-wider">Cơ hội gia nhập</div>
                                        <h2 className="text-3xl sm:text-5xl font-extrabold text-fg tracking-tight font-display">Các vị trí đang mở tuyển dụng</h2>
                                      </div>

                                      {/* Ô tìm kiếm từ khóa */}
                                      <div className="relative w-full sm:w-80">
                                        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                                        <input
                                          type="text"
                                          value={searchKeyword}
                                          onChange={(e) => setSearchKeyword(e.target.value)}
                                          placeholder="Tìm vị trí, kỹ năng (AI, React, Python)..."
                                          className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-line bg-surface text-xs text-fg placeholder:text-muted focus:outline-none focus:border-primary shadow-sm font-medium"
                                        />
                                      </div>
                                    </div>

                                    {/* Category Filter Pills */}
                                    <div className="flex items-center gap-2 overflow-x-auto pb-2">
                                      <button
                                        type="button"
                                        onClick={() => setSelectedCategory('ALL')}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer border border-line ${selectedCategory === 'ALL'
                                          ? 'bg-primary text-on-primary shadow-sm'
                                          : 'bg-surface text-fg hover:bg-surface-2 shadow-sm'
                                          }`}
                                      >
                                        Tất cả các vị trí ({jobs.length})
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setSelectedCategory('TECH')}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer border border-line ${selectedCategory === 'TECH'
                                          ? 'bg-primary text-on-primary shadow-sm'
                                          : 'bg-surface text-fg hover:bg-surface-2 shadow-sm'
                                          }`}
                                      >
                                        Công nghệ &amp; AI (Software &amp; MLOps)
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setSelectedCategory('HR')}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer border border-line ${selectedCategory === 'HR'
                                          ? 'bg-primary text-on-primary shadow-sm'
                                          : 'bg-surface text-fg hover:bg-surface-2 shadow-sm'
                                          }`}
                                      >
                                        Quản trị Nhân sự &amp; Vận hành
                                      </button>
                                    </div>

                                    {/* Danh sách thẻ công việc */}
                                    {isLoadingJobs ? (
                                      <div className="p-16 text-center text-muted space-y-3 bg-surface rounded-3xl border border-line shadow-sm">
                                        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
                                        <p className="text-xs font-semibold">Đang tải danh sách cơ hội nghề nghiệp mới nhất...</p>
                                      </div>
                                    ) : filteredJobs.length === 0 ? (
                                      <div className="p-16 text-center text-muted bg-surface rounded-3xl border border-line shadow-sm space-y-3">
                                        <FileText className="w-10 h-10 text-muted mx-auto opacity-50" />
                                        <p className="text-sm font-bold text-fg">Không tìm thấy vị trí tuyển dụng phù hợp với từ khóa "{searchKeyword}"</p>
                                        <button
                                          type="button"
                                          onClick={() => setSearchKeyword('')}
                                          className="text-xs text-primary font-bold hover:underline cursor-pointer"
                                        >
                                          Xóa bộ lọc tìm kiếm
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {filteredJobs.map((job) => (
                                          <div
                                            key={job._id}
                                            className="p-6 rounded-3xl border border-line bg-surface hover:-translate-y-1 transition-all flex flex-col justify-between space-y-5 shadow-sm group"
                                          >
                                            <div className="space-y-3">
                                              <div className="flex items-start justify-between gap-3">
                                                <div>
                                                  <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-lg bg-surface-2 text-fg border border-line">
                                                    {job.departmentId?.name || 'Khối Công Nghệ'}
                                                  </span>
                                                  <h3 className="text-base sm:text-xl font-bold text-fg group-hover:text-primary transition-colors mt-2 font-display">
                                                    {job.title}
            (() => {
              const currentJob =
                filteredJobs.find((j) => j._id === activeJobId) || filteredJobs[0];
                                                    return (
                                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                                                      {/* Cột trái: Danh sách vị trí (Hình F3) */}
                                                      <div className="lg:col-span-5 space-y-3">
                                                        {filteredJobs.map((job) => {
                                                          const isActive = currentJob?._id === job._id;
                                                          return (
                                                            <div
                                                              key={job._id}
                                                              onClick={() => setActiveJobId(job._id)}
                                                              className={`p-4 rounded-2xl border transition cursor-pointer flex items-center justify-between gap-3 ${isActive
                                                                ? 'border-primary bg-primary/5 shadow-sm'
                                                                : 'border-line bg-surface hover:border-primary/40'
                                                                }`}
                                                            >
                                                              <div className="min-w-0 space-y-1">
                                                                <h3 className={`text-sm font-bold truncate ${isActive ? 'text-primary' : 'text-fg'}`}>
                                                                  {job.title}
                                                                </h3>
                                                                <div className="text-[11px] text-muted truncate">
                                                                  {job.departmentId?.name || 'Khối Công Nghệ'} • Full-time
                                                                </div>
                                                                <div className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                                                  {job.salaryRange
                                                                    ? `${formatVND(job.salaryRange.min)} - ${formatVND(job.salaryRange.max)}`
                                                                    : 'Thỏa thuận'}
                                                                </div>
                                                              </div>
                                                              <ArrowRight
                                                                className={`w-4 h-4 shrink-0 transition-transform ${isActive ? 'text-primary translate-x-0.5' : 'text-muted'
                                                                  }`}
                                                              />
                                                            </div>
                                                          );
                                                        })}
                                                      </div>

                                                      {/* Cột phải: Chi tiết công việc đang chọn (Hình F3) */}
                                                      {currentJob && (
                    <div className="lg:col-span-7 p-6 sm:p-8 rounded-3xl border border-line bg-surface shadow-sm space-y-6 lg:sticky lg:top-24">
                      <div className="space-y-2 border-b border-line pb-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-lg bg-primary/10 text-primary">
                            {currentJob.departmentId?.name || 'Khối Công Nghệ'}
                          </span>
                          <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {currentJob.salaryRange
                              ? `${formatVND(currentJob.salaryRange.min)} - ${formatVND(currentJob.salaryRange.max)}`
                              : 'Thỏa thuận'}
                          </span>
                        </div>
                        <h3 className="text-xl sm:text-2xl font-extrabold text-fg font-display">
                          {currentJob.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-primary" />
                            {companyLocations.length > 0 ? companyLocations[0].name : 'Hà Nội'}
                          </span>
                          <span>•</span>
                          <span>Kinh nghiệm: {currentJob.requirements?.experienceYears ?? 1}+ năm</span>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold bg-primary text-white px-3 py-1 rounded-xl border border-line shadow-sm whitespace-nowrap">
                        {job.salaryRange ? `${formatVND(job.salaryRange.min)} - ${formatVND(job.salaryRange.max)}` : 'Thỏa thuận'}
                      </span>
                    </div>

                    <p className="text-xs text-muted line-clamp-3 leading-relaxed font-medium">
                      {job.jobDescription}
                    </p>
                      <div className="space-y-4">
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-fg mb-1.5">
                            Công việc &amp; yêu cầu
                          </h4>
                          <p className="text-xs sm:text-sm text-muted leading-relaxed whitespace-pre-line">
                            {currentJob.jobDescription}
                          </p>
                        </div>

                    {/* Kỹ năng yêu cầu */}
                    {job.requirements?.skills && job.requirements.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {job.requirements.skills.slice(0, 5).map((skill, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] px-2.5 py-0.5 rounded-lg bg-surface-2 text-fg border border-line font-mono font-semibold"
                          >
                            {skill}
                          </span>
                        ))}
                        {currentJob.requirements?.skills && currentJob.requirements.skills.length > 0 && (
                          <div>
                            <h4 className="text-xs font-bold uppercase tracking-wider text-fg mb-2">
                              Kỹ năng chuyên môn
                            </h4>
                            <div className="flex flex-wrap gap-1.5">
                              {currentJob.requirements.skills.map((skill, idx) => (
                                <span
                                  key={idx}
                                  className="text-[11px] px-2.5 py-1 rounded-lg bg-surface-2 text-fg border border-line font-mono font-semibold"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-line/40 flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 text-xs text-muted font-medium">
                      <MapPin className="w-3.5 h-3.5 text-primary" />
                      <span>{companyLocations.length > 0 ? companyLocations[0].name : 'Văn phòng chính'}</span>
                      <div className="pt-4 border-t border-line flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleOpenApplyModal(currentJob)}
                          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-primary hover:brightness-105 shadow-sm transition cursor-pointer"
                        >
                          <span>Ứng tuyển ngay</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCompareJob(currentJob._id)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                            compareJobIds.includes(currentJob._id)
                              ? 'bg-primary/10 text-primary border-primary/40'
                              : 'bg-surface-2 text-fg border-line hover:bg-surface'
                          }`}
                        >
                          <Scale className="w-3.5 h-3.5" />
                          <span>{compareJobIds.includes(currentJob._id) ? 'Đã chọn so sánh' : 'So sánh vị trí'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleCompareJob(job._id)}
                        className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                          compareJobIds.includes(job._id)
                            ? 'bg-primary/10 text-primary border-primary/40'
                            : 'bg-surface-2 text-muted border-line hover:text-fg'
                        }`}
                      >
                        <Scale className="w-3.5 h-3.5" />
                        <span>{compareJobIds.includes(job._id) ? 'Đã chọn' : 'So sánh'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenApplyModal(job)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-primary border border-line shadow-sm transition cursor-pointer"
                      >
                        <span>Ứng tuyển ngay</span>
                        <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>
                                                      )}
                                                    </div>
              ))}
                                                </div>
                                                );
            })()
          )}
                                              </div>
                                            </section>

                                            {/* 8. MODAL ỨNG TUYỂN TRỰC TUYẾN KÈM AI ATS */}
                                            {isApplyModalOpen && selectedJob && (
                                              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
                                                <div className="w-full max-w-xl bg-surface border border-line rounded-3xl shadow-sm-lg p-6 sm:p-8 space-y-6 max-h-[92vh] overflow-y-auto text-fg">
                                                  <div className="flex items-center justify-between pb-4 border-b border-line">
                                                    <div>
                                                      <span className="text-[10px] font-mono font-bold text-primary uppercase tracking-wider">Nộp hồ sơ ứng tuyển</span>
                                                      <h3 className="text-xl font-bold text-fg mt-0.5 font-display">{selectedJob.title}</h3>
                                                    </div>
                                                    <button
                                                      type="button"
                                                      onClick={() => setIsApplyModalOpen(false)}
                                                      className="p-1.5 rounded-xl border border-line text-muted hover:text-fg hover:bg-surface-2 transition cursor-pointer"
                                                    >
                                                      <X className="w-5 h-5" />
                                                    </button>
                                                  </div>

                                                  {applySuccessMessage ? (
                                                    <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm space-y-4 text-center">
                                                      <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-400 mx-auto" />
                                                      <p className="leading-relaxed font-semibold">{applySuccessMessage}</p>
                                                      <button
                                                        type="button"
                                                        onClick={() => setIsApplyModalOpen(false)}
                                                        className="px-6 py-2.5 rounded-xl bg-primary text-white border border-line font-bold text-xs shadow-sm hover:translate-x-0.5 hover:translate-y-0.5 transition cursor-pointer"
                                                      >
                                                        Đóng cửa sổ
                                                      </button>
                                                    </div>
                                                  ) : (
                                                    <form onSubmit={handleSubmitApplication} className="space-y-5 text-xs">
                                                      {/* Thanh tiến trình 3 bước Application Studio (PX07) */}
                                                      <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-surface-2 border border-line">
                                                        {[
                                                          { id: 1 as const, label: '01 Thông tin' },
                                                          { id: 2 as const, label: '02 CV & Kỹ năng' },
                                                          { id: 3 as const, label: '03 Xác nhận' },
                                                        ].map((s) => (
                                                          <button
                                                            key={s.id}
                                                            type="button"
                                                            onClick={() => setApplyStep(s.id)}
                                                            className={`py-2 px-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${applyStep === s.id
                                                              ? 'bg-primary text-on-primary shadow-xs'
                                                              : 'text-muted hover:text-fg'
                                                              }`}
                                                          >
                                                            {s.label}
                                                          </button>
                                                        ))}
                                                      </div>

                                                      {applyStep === 1 && (
                                                        <div className="space-y-4">
                                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                            <div className="space-y-1.5">
                                                              <label className="text-fg font-bold">Họ và tên <span className="text-rose-500">*</span></label>
                                                              <input
                                                                type="text"
                                                                required
                                                                value={fullName}
                                                                onChange={(e) => setFullName(e.target.value)}
                                                                placeholder="Ví dụ: Nguyễn Văn An"
                                                                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-2 border border-line text-fg placeholder:text-muted focus:outline-none focus:border-primary font-medium"
                                                              />
                                                            </div>
                                                            <div className="space-y-1.5">
                                                              <label className="text-fg font-bold">Email liên hệ <span className="text-rose-500">*</span></label>
                                                              <input
                                                                type="email"
                                                                required
                                                                value={email}
                                                                onChange={(e) => setEmail(e.target.value)}
                                                                placeholder="an.nguyen@example.com"
                                                                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-2 border border-line text-fg placeholder:text-muted focus:outline-none focus:border-primary font-medium"
                                                              />
                                                            </div>
                                                          </div>

                                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                            <div className="space-y-1.5">
                                                              <label className="text-fg font-bold">Số điện thoại <span className="text-rose-500">*</span></label>
                                                              <input
                                                                type="tel"
                                                                required
                                                                value={phone}
                                                                onChange={(e) => setPhone(e.target.value)}
                                                                placeholder="0912 345 678"
                                                                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-2 border border-line text-fg placeholder:text-muted focus:outline-none focus:border-primary font-medium"
                                                              />
                                                            </div>
                                                            <div className="space-y-1.5">
                                                              <label className="text-fg font-bold">Số năm kinh nghiệm</label>
                                                              <input
                                                                type="text"
                                                                value={experience}
                                                                onChange={(e) => setExperience(e.target.value)}
                                                                placeholder="Ví dụ: 2 năm làm việc với React/NodeJS"
                                                                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-2 border border-line text-fg placeholder:text-muted focus:outline-none focus:border-primary font-medium"
                                                              />
                                                            </div>
                                                          </div>
                                                        </div>
                                                      )}

                                                      {applyStep === 2 && (
                                                        <div className="space-y-4">
                                                          <div className="space-y-1.5">
                                                            <label className="text-fg font-bold">Kỹ năng chuyên môn chính</label>
                                                            <input
                                                              type="text"
                                                              value={skills}
                                                              onChange={(e) => setSkills(e.target.value)}
                                                              placeholder="Python, ReactJS, MongoDB, MediaPipe, Docker..."
                                                              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-2 border border-line text-fg placeholder:text-muted focus:outline-none focus:border-primary font-medium"
                                                            />
                                                          </div>

                                                          <div className="space-y-1.5">
                                                            <label className="text-fg font-bold">Giới thiệu ngắn về bản thân</label>
                                                            <textarea
                                                              rows={2}
                                                              value={summary}
                                                              onChange={(e) => setSummary(e.target.value)}
                                                              placeholder="Tóm tắt kinh nghiệm nổi bật hoặc điều bạn mong muốn đóng góp..."
                                                              className="w-full px-3.5 py-2 rounded-xl bg-surface-2 border border-line text-fg placeholder:text-muted focus:outline-none focus:border-primary font-medium"
                                                            />
                                                          </div>

                                                          {/* Tải CV File hoặc URL */}
                                                          <div className="space-y-2 pt-1">
                                                            <label className="text-fg font-bold">Tệp CV đính kèm (PDF / Word) <span className="text-rose-500">*</span></label>
                                                            <div className="p-4 rounded-2xl border-2 border-dashed border-line bg-surface-2 text-center hover:border-primary transition">
                                                              <input
                                                                type="file"
                                                                accept=".pdf,.doc,.docx"
                                                                id="cvFileInput"
                                                                className="hidden"
                                                                onChange={(e) => {
                                                                  const file = e.target.files?.[0];
                                                                  if (file) setCvFile(file);
                                                                }}
                                                              />
                                                              <label htmlFor="cvFileInput" className="cursor-pointer space-y-2 block">
                                                                <Upload className="w-7 h-7 text-primary mx-auto" />
                                                                <div className="text-xs text-fg font-semibold">
                                                                  {cvFile ? <b className="text-emerald-600 dark:text-emerald-400 font-mono">{cvFile.name}</b> : 'Bấm để chọn tệp CV từ thiết bị của bạn'}
                                                                </div>
                                                                <div className="text-[10px] text-muted font-mono">Định dạng hỗ trợ: PDF, DOCX (Tối đa 10MB)</div>
                                                              </label>
                                                            </div>
                                                          </div>

                                                          <div className="space-y-1.5">
                                                            <label className="text-muted font-medium">Hoặc liên kết CV trực tuyến (Google Drive, LinkedIn)</label>
                                                            <input
                                                              type="url"
                                                              value={cvUrl}
                                                              onChange={(e) => setCvUrl(e.target.value)}
                                                              placeholder="https://drive.google.com/file/..."
                                                              className="w-full px-3.5 py-2 rounded-xl bg-surface-2 border border-line text-fg placeholder:text-muted text-xs focus:outline-none focus:border-primary font-medium"
                                                            />
                                                          </div>
                                                        </div>
                                                      )}

                                                      {applyStep === 3 && (
                                                        <div className="p-4 rounded-2xl border border-line bg-surface-2 space-y-3">
                                                          <div className="flex items-center gap-3 pb-3 border-b border-line">
                                                            <div className="w-10 h-10 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center">
                                                              {(fullName || 'U').charAt(0).toUpperCase()}
                                                            </div>
                                                            <div>
                                                              <div className="text-sm font-bold text-fg">{fullName || 'Chưa nhập họ tên'}</div>
                                                              <div className="text-[11px] text-muted font-mono">
                                                                {email || 'Chưa có email'} • {phone || 'Chưa có SĐT'}
                                                              </div>
                                                            </div>
                                                          </div>
                                                          <div className="space-y-1 text-xs">
                                                            <div><span className="text-muted">Vị trí ứng tuyển: </span><strong className="text-fg">{selectedJob.title}</strong></div>
                                                            <div><span className="text-muted">Kinh nghiệm: </span><span className="text-fg">{experience || 'Chưa khai báo'}</span></div>
                                                            <div><span className="text-muted">Kỹ năng: </span><span className="text-fg">{skills || 'Chưa khai báo'}</span></div>
                                                            <div><span className="text-muted">Tệp CV / Link: </span><span className="font-mono text-primary">{cvFile?.name || cvUrl || 'Chưa đính kèm'}</span></div>
                                                          </div>
                                                          <p className="text-[11px] text-muted pt-2 border-t border-line">
                                                            Thông tin của bạn chỉ dùng cho mục đích tuyển dụng theo chính sách bảo mật dữ liệu cá nhân.
                                                          </p>
                                                        </div>
                                                      )}

                                                      <div className="pt-4 flex items-center justify-between gap-3 border-t border-line">
                                                        <button
                                                          type="button"
                                                          onClick={() => (applyStep > 1 ? setApplyStep((applyStep - 1) as 1 | 2) : setIsApplyModalOpen(false))}
                                                          className="px-4 py-2.5 rounded-xl border border-line text-muted hover:text-fg hover:bg-surface-2 transition font-bold cursor-pointer"
                                                        >
                                                          {applyStep > 1 ? 'Quay lại' : 'Hủy bỏ'}
                                                        </button>
                                                        {applyStep < 3 ? (
                                                          <button
                                                            type="button"
                                                            onClick={() => setApplyStep((applyStep + 1) as 2 | 3)}
                                                            className="px-6 py-2.5 rounded-xl bg-primary text-white font-bold shadow-sm transition cursor-pointer"
                                                          >
                                                            Tiếp tục &rarr;
                                                          </button>
                                                        ) : (
                                                          <button
                                                            type="submit"
                                                            disabled={isSubmitting}
                                                            className="px-6 py-2.5 rounded-xl bg-primary text-white border border-line font-bold shadow-sm transition disabled:opacity-50 cursor-pointer"
                                                          >
                                                            {isSubmitting ? 'Đang gửi hồ sơ...' : 'Gửi hồ sơ ứng tuyển'}
                                                          </button>
                                                        )}
                                                      </div>
                                                    </form>
                                                  )}
                                                </div>
                                              </div>
                                            )}

                                            {/* Thanh nổi so sánh vị trí (PX09) & Trợ lý tuyển dụng công khai PeopleAI Career (EX05) */}
                                            {compareJobIds.length > 0 && (
                                              <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-2xl bg-surface border border-primary/30 shadow-xl flex items-center gap-3 animate-fadeIn">
                                                <Scale className="w-4 h-4 text-primary" />
                                                <span className="text-xs font-bold text-fg">Đã chọn {compareJobIds.length}/3 vị trí</span>
                                                <button
                                                  type="button"
                                                  onClick={() => setIsCompareOpen(true)}
                                                  disabled={compareJobIds.length < 2}
                                                  className="px-3 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-semibold disabled:opacity-40 cursor-pointer"
                                                >
                                                  So sánh ngay
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => setCompareJobIds([])}
                                                  className="p-1 rounded-lg text-muted hover:text-fg cursor-pointer"
                                                  aria-label="Xóa danh sách so sánh"
                                                >
                                                  <X className="w-4 h-4" />
                                                </button>
                                              </div>
                                            )}

                                            {isCompareOpen && comparedJobs.length >= 2 && (
                                              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
                                                <div className="w-full max-w-4xl bg-surface border border-line rounded-3xl p-6 space-y-5 max-h-[90vh] overflow-y-auto text-fg">
                                                  <div className="flex items-center justify-between border-b border-line pb-3">
                                                    <div className="flex items-center gap-2">
                                                      <Scale className="w-5 h-5 text-primary" />
                                                      <h3 className="text-lg font-bold font-display">So sánh cơ hội nghề nghiệp</h3>
                                                    </div>
                                                    <button
                                                      type="button"
                                                      onClick={() => setIsCompareOpen(false)}
                                                      className="p-1.5 rounded-xl border border-line text-muted hover:text-fg cursor-pointer"
                                                    >
                                                      <X className="w-4 h-4" />
                                                    </button>
                                                  </div>
                                                  <div className={`grid grid-cols-1 ${comparedJobs.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-4`}>
                                                    {comparedJobs.map((job) => (
                                                      <div key={job._id} className="p-4 rounded-2xl border border-line bg-bg space-y-3">
                                                        <div>
                                                          <span className="text-[10px] font-mono font-bold text-primary">{job.departmentId?.name || 'Công nghệ'}</span>
                                                          <h4 className="text-sm font-bold text-fg mt-0.5">{job.title}</h4>
                                                        </div>
                                                        <div className="text-xs">
                                                          <span className="text-muted">Mức lương: </span>
                                                          <span className="font-bold text-fg">
                                                            {job.salaryRange ? `${formatVND(job.salaryRange.min)} - ${formatVND(job.salaryRange.max)}` : 'Thỏa thuận'}
                                                          </span>
                                                        </div>
                                                        <div className="text-xs">
                                                          <span className="text-muted">Kinh nghiệm: </span>
                                                          <span className="font-semibold text-fg">{job.requirements?.experienceYears ?? 1}+ năm</span>
                                                        </div>
                                                        <div className="flex flex-wrap gap-1">
                                                          {(job.requirements?.skills || []).slice(0, 5).map((s, i) => (
                                                            <span key={i} className="px-2 py-0.5 rounded-md bg-surface border border-line text-[10px] font-mono">
                                                              {s}
                                                            </span>
                                                          ))}
                                                        </div>
                                                        <button
                                                          type="button"
                                                          onClick={() => {
                                                            setIsCompareOpen(false);
                                                            handleOpenApplyModal(job);
                                                          }}
                                                          className="w-full py-2 rounded-xl bg-primary text-on-primary text-xs font-bold cursor-pointer"
                                                        >
                                                          Ứng tuyển vị trí này
                                                        </button>
                                                      </div>
                                                    ))}
                                                  </div>
                                                </div>
                                              </div>
                                            )}

                                            {/* Trợ lý tuyển dụng công khai PeopleAI Career (EX05) */}
                                            <div className="fixed bottom-5 right-5 z-40">
                                              {careerChatOpen ? (
                                                <div className="w-80 sm:w-96 rounded-3xl border border-line bg-surface shadow-2xl overflow-hidden animate-fadeIn">
                                                  <div className="px-4 py-3 bg-surface-2 border-b border-line flex items-center justify-between">
                                                    <div className="flex items-center gap-2.5">
                                                      <PeopleAIOrb size="sm" state="idle" />
                                                      <div>
                                                        <div className="text-xs font-bold text-fg">PeopleAI Career</div>
                                                        <div className="text-[10px] text-muted">Giải đáp tuyển dụng &amp; văn hóa</div>
                                                      </div>
                                                    </div>
                                                    <button
                                                      type="button"
                                                      onClick={() => setCareerChatOpen(false)}
                                                      className="p-1 rounded-lg text-muted hover:text-fg cursor-pointer"
                                                    >
                                                      <X className="w-4 h-4" />
                                                    </button>
                                                  </div>
                                                  <div className="p-4 space-y-3 text-xs">
                                                    <div className="p-3 rounded-2xl bg-bg border border-line text-fg leading-relaxed">
                                                      {careerReply}
                                                    </div>
                                                    <div className="flex flex-wrap gap-1.5">
                                                      <button
                                                        type="button"
                                                        onClick={() => answerCareerQuestion('jobs')}
                                                        className="px-2.5 py-1.5 rounded-xl bg-primary/10 text-primary font-semibold hover:bg-primary/15 cursor-pointer"
                                                      >
                                                        Vị trí đang tuyển?
                                                      </button>
                                                      <button
                                                        type="button"
                                                        onClick={() => answerCareerQuestion('location')}
                                                        className="px-2.5 py-1.5 rounded-xl bg-primary/10 text-primary font-semibold hover:bg-primary/15 cursor-pointer"
                                                      >
                                                        Địa điểm làm việc?
                                                      </button>
                                                      <button
                                                        type="button"
                                                        onClick={() => answerCareerQuestion('process')}
                                                        className="px-2.5 py-1.5 rounded-xl bg-primary/10 text-primary font-semibold hover:bg-primary/15 cursor-pointer"
                                                      >
                                                        Quy trình phỏng vấn?
                                                      </button>
                                                      <button
                                                        type="button"
                                                        onClick={() => answerCareerQuestion('benefits')}
                                                        className="px-2.5 py-1.5 rounded-xl bg-primary/10 text-primary font-semibold hover:bg-primary/15 cursor-pointer"
                                                      >
                                                        Đãi ngộ 2026?
                                                      </button>
                                                    </div>
                                                  </div>
                                                </div>
                                              ) : (
                                                <button
                                                  type="button"
                                                  onClick={() => setCareerChatOpen(true)}
                                                  aria-label="Mở trợ lý tuyển dụng PeopleAI Career"
                                                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-surface border border-line shadow-lg hover:border-primary transition cursor-pointer"
                                                >
                                                  <PeopleAIOrb size="sm" state="idle" />
                                                  <span className="text-xs font-bold text-fg hidden sm:inline">Hỏi đáp tuyển dụng</span>
                                                  <MessageCircle className="w-4 h-4 text-primary sm:hidden" />
                                                </button>
                                              )}
                                            </div>

                                            {/* 9. CHÂN TRANG THÔNG TIN DOANH NGHIỆP */}
                                            <footer className="bg-surface-2 border-t border-line text-xs text-muted py-16">
                                              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
                                                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                                                  <div className="space-y-4 md:col-span-1">
                                                    <div className="flex items-center gap-3">
                                                      <div className="w-9 h-9 rounded-xl bg-primary text-white border border-line flex items-center justify-center shadow-sm">
                                                        <Sparkles className="w-5 h-5 text-fg" strokeWidth={2.5} />
                                                      </div>
                                                      <span className="font-extrabold text-base text-fg font-display">PeopleInsight AI</span>
                                                    </div>
                                                    <p className="text-muted text-xs leading-relaxed font-medium">
                                                      Nền tảng quản trị nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo, tối ưu hóa điểm danh FaceID Kiosk, tính lương chuẩn mực 2026 và dự báo thôi việc ML.
                                                    </p>
                                                  </div>

                                                  <div className="space-y-3">
                                                    <h4 className="font-bold text-fg text-sm uppercase tracking-wider font-mono">Văn phòng làm việc</h4>
                                                    <ul className="space-y-2 text-muted leading-relaxed font-medium">
                                                      <li className="flex items-start gap-1.5">
                                                        <span className="text-primary font-bold shrink-0">📍</span>
                                                        <span><strong className="text-fg">Trụ sở chính:</strong> {locationDisplayText}</span>
                                                      </li>
                                                    </ul>
                                                  </div>

                                                  <div className="space-y-3">
                                                    <h4 className="font-bold text-fg text-sm uppercase tracking-wider font-mono">Liên hệ tuyển dụng</h4>
                                                    <ul className="space-y-2 text-muted leading-relaxed font-medium">
                                                      <li>Hotline: <span className="text-fg font-bold font-mono">(+84) 24-7303-9996</span></li>
                                                      <li>Email HR: <span className="text-primary font-bold font-mono">tuyendung@peopleinsight.vn</span></li>
                                                      <li>Thời gian làm việc: Thứ Hai - Thứ Sáu (08:30 - 17:30)</li>
                                                    </ul>
                                                  </div>

                                                  <div className="space-y-3">
                                                    <h4 className="font-bold text-fg text-sm uppercase tracking-wider font-mono">Đồ án Tốt nghiệp CNTT</h4>
                                                    <p className="text-muted leading-relaxed font-medium">
                                                      Trường Đại học Nguyễn Trãi — Khoa CNTT &amp; Chuyển đổi số.
                                                      <br />Sinh viên: <strong className="text-fg">Nguyễn Anh Tuấn</strong> (MSV: 2310900113).
                                                      <br />GVHD: <strong className="text-fg">ThS. Lê Trọng Nhất</strong>.
                                                    </p>
                                                  </div>
                                                </div>

                                                <div className="pt-8 border-t border-line/40 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-muted font-medium">
                                                  <div>© 2026 PeopleInsight AI. Mọi quyền được bảo lưu theo Luật Bảo vệ dữ liệu cá nhân.</div>
                                                  <div className="flex items-center gap-6 font-mono font-bold">
                                                    <a href="#about" className="hover:text-primary transition">Về chúng tôi</a>
                                                    <a href="#culture" className="hover:text-primary transition">Văn hóa doanh nghiệp</a>
                                                    <a href="#perks" className="hover:text-primary transition">Chính sách 2026</a>
                                                    <a href="#jobs" className="hover:text-primary transition">Cơ hội việc làm</a>
                                                  </div>
                                                </div>
                                              </div>
                                            </footer>
                                          </div>
                                        );
};

                                        export default LandingPage;

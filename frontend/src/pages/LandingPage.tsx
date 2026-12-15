import {publicEnglish} from '../api/publicEnglish';
import { copyText } from '../components/common/usePublicLanguage';
import { SalaryExplorer, useCareerScroll } from '../components/careers/Experience';
/**
 * [Tuyển dụng & Cổng công khai] Trang giới thiệu & Cổng tuyển dụng công khai (/careers): Hero, Câu chuyện 5 chương, Văn hóa, Đội nhóm, Việc làm & Application Studio.
 */
import { Campaign, JobDrawer, scenes } from '../components/careers/PublicFeatures';
import { usePublicLanguage } from '../components/common/usePublicLanguage';
import { PeopleAIPlanet } from '../components/common/PeopleAIPlanet';
import { Planner, rememberRole } from '../components/careers/Planner';
import { QuickSearch, matchesSearch, CareerMatch, JobAlert } from '../components/careers/CareerDiscovery';
import { HiringJourney, OfficeMap, Workday } from '../components/careers/CareerExperience';
import { BrandLogo } from '../components/common/BrandLogo';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, GraduationCap, Bookmark, Briefcase, Building2, Check,
  CheckCircle2, Clock3, FileText, Heart, Layers3, MapPin, Menu, Search,
  ShieldCheck, Sparkles, Users, X,
} from 'lucide-react';
import axios from 'axios';
import { workModeLabel, type WorkDetails } from '../api/recruitment';
import { formatVND } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { PWAInstallAction } from '../components/common/PWAInstallAction';
import { OfficeConceptTour } from '../components/careers/OfficeConceptTour';
import { DepartmentIllustration } from '../components/careers/DepartmentIllustration';
import { ProductFilm, ProductDetails } from '../components/careers/ProductFilm';
import { editorialPhotos } from '../components/careers/editorialPhotos';
import { CareerGallery, type CareersImage } from '../components/careers/CareerGallery';
import { CareerAssistantWidget } from '../components/careers/CareerAssistantWidget';
import { buildJobSlug, careerContentApi } from '../api/careerContent';
import type { PublicCareerContent, CareerMediaCategory } from '../api/careerContent';
import { useDialogA11y } from '../hooks/useDialogA11y';

type Category = 'ALL' | 'ENGINEERING' | 'DESIGN' | 'PEOPLE' | 'OTHER';

export interface JobPosting {
  createdAt?: string;
  workDetails?: WorkDetails;
  _id: string;
  title: string;
  departmentId?: { _id: string; name: string; code?: string };
  jobDescription: string;
  requirements?: {
    experienceYears?: number;
    minYearsOfExp?: number;
    skills?: string[];
    education?: string;
  };
  salaryRange?: { min?: number; max?: number; currency?: string };
}

interface CompanyLocation {
  locationId?: string;
  name: string;
  address?: string;
  isPrimary?: boolean;
}

type PortfolioLink = {
  label: string;
  type: 'WEBSITE' | 'GITHUB' | 'VIDEO' | 'PRODUCT' | 'OTHER';
  url: string;
};

const careerGalleryTabs: Array<{ id: CareerMediaCategory; label: string }> = [
  { id: 'TEAM', label: copyText("Đội ngũ","Teams") },
  { id: 'OFFICE', label: copyText("Không gian","Office") },
  { id: 'CULTURE', label: copyText("Hoạt động và văn hóa","Culture and activities") },
];

const careerConceptGallery: Record<CareerMediaCategory, CareersImage[]> = {
  TEAM: [
    ...editorialPhotos('team'),
    { title: copyText("Cùng phát triển ý tưởng","Developing ideas together"), imageUrl: '/images/careers/team-concept.webp', altText: copyText("Ảnh concept AI minh họa các đồng nghiệp cùng trao đổi bên laptop","Colleagues sharing a laptop") },
    { title: copyText("Góc nhìn của đội ngũ","Team perspectives"), imageUrl: '/images/master-design-v1-6/team-wide-01.webp', altText: copyText("Ảnh concept AI panorama về một nhóm làm việc","Team panorama") },
    { title: copyText("Một ngày làm việc nhóm","A day of teamwork"), imageUrl: '/images/master-design-v1-6/team-wide-02.webp', altText: copyText("Ảnh concept AI minh họa một nhóm cộng tác","Colleagues collaborating") },
  ],
  OFFICE: [
    ...editorialPhotos('office'),
    { title: copyText("Không gian làm việc","Workspace"), imageUrl: '/images/careers/office-concept.webp', altText: copyText("Ảnh concept AI về một văn phòng hiện đại giả định","Modern office concept") },
    { title: copyText("Phòng làm việc mở","Open office"), imageUrl: '/images/master-design-v1-6/office-wide-01.webp', altText: copyText("Ảnh concept AI panorama về không gian văn phòng","Office panorama") },
  ],
  CULTURE: [
    ...editorialPhotos('culture'),
    { title: copyText("Trao đổi trong nhóm","Team discussion"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/team-dialogue.svg', altText: copyText("Minh họa vector concept: nhóm đồng nghiệp trao đổi quanh một chiếc bàn","Colleagues around a table") },
    { title: copyText("Chào đón thành viên mới","Welcoming new teammates"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/new-teammate.svg', altText: copyText("Minh họa vector concept về khoảnh khắc chào đón đồng nghiệp mới","Welcoming a colleague") },
    { title: copyText("Cùng phát triển ý tưởng","Developing ideas together"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/idea-session.svg', altText: copyText("Minh họa vector concept về nhóm cùng đóng góp ý tưởng trên bảng","Brainstorming on a whiteboard") },
    { title: copyText("Buổi chia sẻ kỹ năng","Skill sharing"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/team-workshop.svg', altText: copyText("Minh họa vector concept về buổi chia sẻ kỹ năng trong nhóm","Team training") },
    { title: copyText("Cùng chăm sóc khu vườn","Tending the garden"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/community-garden.svg', altText: copyText("Minh họa vector concept về đồng nghiệp cùng chăm sóc cây xanh","Colleagues caring for plants") },
    { title: copyText("Góp ý và lắng nghe","Listening and giving feedback"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/peer-feedback.svg', altText: copyText("Minh họa vector concept về trao đổi phản hồi giữa đồng nghiệp","A feedback session") },
    { title: copyText("Chia sẻ kinh nghiệm","Sharing experience"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/knowledge-share.svg', altText: copyText("Minh họa vector concept về đồng nghiệp cùng đọc và chia sẻ kiến thức","Colleagues reading and sharing insights") },
    { title: copyText("Giới thiệu sản phẩm","Product showcase"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/product-demo.svg', altText: copyText("Minh họa vector concept về buổi giới thiệu sản phẩm cho nhóm","Team presenting a product") },
    { title: copyText("Khoảnh khắc chúc mừng","Celebrating together"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/small-celebration.svg', altText: copyText("Minh họa vector concept về một khoảnh khắc chúc mừng","Team celebration") },
    { title: copyText("Giờ nghỉ giữa ngày","Taking a break"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/quiet-break.svg', altText: copyText("Minh họa vector concept về giờ nghỉ của đồng nghiệp","Colleagues on a break") },
    { title: copyText("Bữa trưa cùng đồng nghiệp","Team lunch"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/team-lunch.svg', altText: copyText("Minh họa vector concept về nhóm đồng nghiệp dùng bữa cùng nhau","Colleagues at lunch") },
    { title: copyText("Đồng hành phát triển","Growing together"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/peer-mentoring.svg', altText: copyText("Minh họa vector concept về hoạt động hướng dẫn và đồng hành","Mentoring session") },
    { title: copyText("Ghi nhận đóng góp","Recognizing contributions"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/recognition-moment.svg', altText: copyText("Minh họa vector concept về khoảnh khắc ghi nhận đóng góp","Team recognition") },
    { title: copyText("Hướng dẫn ngày đầu tiên","First-day guide"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/first-day-guide.svg', altText: copyText("Minh họa vector concept về hướng dẫn thành viên mới","Onboarding a new colleague") },
    { title: copyText("Nhiều góc nhìn cùng tham gia","Different perspectives"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/inclusive-team.svg', altText: copyText("Minh họa vector concept về nhóm có nhiều góc nhìn cùng tham gia","Team discussion") },
    { title: copyText("Cùng nhìn lại chặng đường","Looking back"), kind: 'VECTOR', imageUrl: '/images/art-v1-6/culture-scenes/team-retrospective.svg', altText: copyText("Minh họa vector concept về nhóm cùng nhìn lại quá trình làm việc","Team retrospective") },
  ],
};

const categoryLabels: Record<Category, string> = {
  ALL: copyText("Tất cả","All"), ENGINEERING: copyText("Công nghệ","Technology"), DESIGN: copyText("Thiết kế","Design"), PEOPLE: copyText("Con người","People"), OTHER: copyText("Khác","Other"),
};

const officeWorldZones = [
  { id: 'development', label: 'Development Zone', description: copyText("Góc concept cho hoạt động lập trình và cộng tác kỹ thuật; đây không phải sơ đồ mặt bằng thật.","Illustrative engineering space. This is a concept, not a floor plan."), color: 'rgba(224,231,255,.88)' },
  { id: 'creative', label: 'Creative Studio', description: copyText("Gợi ý không gian sáng tạo cho thiết kế; nội dung tiện ích thực tế cần doanh nghiệp xác nhận.","Design studio concept. Actual facilities require confirmation."), color: 'rgba(237,233,254,.9)' },
  { id: 'ai-lab', label: 'AI Lab', description: copyText("Minh họa một khu vực nghiên cứu công nghệ, không khẳng định doanh nghiệp có phòng lab riêng.","An illustrative research space. A dedicated lab has not been confirmed."), color: 'rgba(224,242,254,.9)' },
  { id: 'meeting', label: 'Meeting Room', description: copyText("Mô tả concept về một điểm trao đổi nhóm; không đại diện số lượng hoặc trang thiết bị phòng họp.","Meeting area concept. Equipment and availability may vary."), color: 'rgba(254,243,199,.9)' },
  { id: 'relax', label: 'Relax Zone', description: copyText("Ý tưởng về khu vực nghỉ ngắn; chính sách và tiện ích thật chỉ công bố khi được duyệt.","Break area concept. Facilities are subject to approval."), color: 'rgba(209,250,229,.9)' },
  { id: 'common', label: 'Common Area', description: copyText("Một điểm kết nối cộng đồng trong bản phác thảo, chưa xác minh theo văn phòng thực tế.","Community area concept. Actual layout may vary."), color: 'rgba(219,234,254,.9)' },
];

const departmentAccents: Record<Exclude<Category, 'ALL'>, string> = {
  ENGINEERING: '#0EA5E9', DESIGN: '#A855F7', PEOPLE: '#635BFF', OTHER: '#64748B', // taste-skill-ignore: category colors distinguish real job departments in the document's career explorer
};


function classifyJob(job: JobPosting): Exclude<Category, 'ALL'> {
  const label = `${job.title} ${job.departmentId?.name || ''}`.toLocaleLowerCase('vi');
  if (/design|artist|ui|ux|thiết kế|mỹ thuật/.test(label)) return 'DESIGN';
  if (/hr|human|people|nhân sự|tuyển dụng/.test(label)) return 'PEOPLE';
  if (/engineer|developer|software|data|ai|kỹ sư|lập trình|công nghệ/.test(label)) return 'ENGINEERING';
  return 'OTHER';
}

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [locations, setLocations] = useState<CompanyLocation[]>([]);
  const [careerContent, setCareerContent] = useState<PublicCareerContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastListings,setLastListings]=useState<string[]>([]);
  const [loadError, setLoadError] = useState(false);
  useCareerScroll();
  const goToLogin = () => {
    const go = () => navigate(isAuthenticated ? '/' : '/login');
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(go);
    else go();
  };
  const { english, t, toggleLanguage } = usePublicLanguage();
  const [detail, setDetail] = useState<JobPosting | null>(null);
  const [mascotVisible, setMascotVisible] = useState(false);
  const mascot = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!mascot.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setMascotVisible(entry.intersectionRatio >= .6), { threshold: .6 });
    observer.observe(mascot.current);
    return () => observer.disconnect();
  }, []);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [manageAlert] = useState(() => /^#(confirm|stop)=/.test(window.location.hash));
  const [keyword, changeKeyword] = useState('');
  const [rankedIds,setRanked]=useState<string[]>();
  const setKeyword=(value:string)=>{changeKeyword(value);setRanked(undefined)};
  const [category, setCategory] = useState<Category>('ALL');
  const [interest, setInterest] = useState<Category>(() => {
    const last=localStorage.getItem('pi-interest') as Category;
    return Object.prototype.hasOwnProperty.call(categoryLabels,last) ? last : 'ALL';
  });
  const [personalize,setPersonalize]=useState(()=>!!localStorage.getItem('pi-interest'));
  useEffect(()=>{
    if(personalize) localStorage.setItem('pi-interest',interest);
    else localStorage.removeItem('pi-interest');
  },[interest,personalize]);
  const [experienceLevel, setExperienceLevel] = useState('');
  const [savedJobIds, setSavedJobIds] = useState<string[]>(() => {
    try {
      const parsed = JSON.parse(window.localStorage.getItem('peopleinsight-career-saved-jobs') || '[]');
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string').slice(0, 100) : [];
    } catch {
      return [];
    }
  });
  const [savedOnly, setSavedOnly] = useState(false);
  const [compactJobs, setCompactJobs] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareNotice, setCompareNotice] = useState('');
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);
  const [applicationOpen, setApplicationOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvPreviewUrl, setCvPreviewUrl] = useState('');
  const [cvDropActive, setCvDropActive] = useState(false);
  const [smartFillLoading, setSmartFillLoading] = useState(false);
  const [smartFillError, setSmartFillError] = useState('');
  const [smartFillSuggestions, setSmartFillSuggestions] = useState<{ fullName: string; email: string; phone: string; skills: string[] } | null>(null);
  const [smartFillNotes, setSmartFillNotes] = useState<string[]>([]);
  const [draftNotice, setDraftNotice] = useState('');
  const [cvUrl, setCvUrl] = useState('');
  const [portfolioLinks, setPortfolioLinks] = useState<PortfolioLink[]>([]);
  const [skills, setSkills] = useState('');
  const [summary, setSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submissionInFlight = useRef(false);
  const [applicationMessage, setApplicationMessage] = useState('');
  const [applicationSuccess, setApplicationSuccess] = useState(false);
  const [cvError, setCvError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const reader = useRef<HTMLDialogElement>(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const [activeOfficeZoneId, setActiveOfficeZoneId] = useState(officeWorldZones[0].id);
  const [activeGalleryCategory, setActiveGalleryCategory] = useState<CareerMediaCategory>('TEAM');
  const [showAllGalleryFallbacks, setShowAllGalleryFallbacks] = useState(false);
  const heroSceneRef = useRef<HTMLDivElement | null>(null);
  const smartFillRequest = useRef<AbortController | null>(null);

  const resetSmartFill = useCallback(() => {
    smartFillRequest.current?.abort();
    smartFillRequest.current = null;
    setSmartFillLoading(false);
    setSmartFillSuggestions(null);
    setSmartFillNotes([]);
    setSmartFillError('');
  }, []);

  useEffect(() => () => smartFillRequest.current?.abort(), []);

  const closeApplication = useCallback(() => {
    if (submissionInFlight.current) return;
    resetSmartFill();
    setCvFile(null);
    setCvDropActive(false);
    setApplicationOpen(false);
  }, [resetSmartFill]);

  const applicationDialogRef = useDialogA11y<HTMLElement>(applicationOpen, closeApplication);
  const previousStep = useRef<number | null>(null);

  useEffect(() => {
    if (applicationOpen && previousStep.current !== null) {
      const dialog = applicationDialogRef.current;
      dialog?.querySelector<HTMLElement>('[data-application-result], [aria-current="step"]')?.focus();
      dialog?.scrollTo(0, 0);
    }
    previousStep.current = applicationOpen ? step : null;
  }, [applicationOpen, step, applicationMessage, applicationDialogRef]);

  useEffect(() => {
    if (!cvFile || !/\.pdf$/i.test(cvFile.name)) { setCvPreviewUrl(''); return; }
    const objectUrl = URL.createObjectURL(cvFile);
    setCvPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [cvFile]);

  useEffect(() => {
    try { window.localStorage.setItem('peopleinsight-career-saved-jobs', JSON.stringify(savedJobIds)); } catch { /* Saving jobs remains available for this page session when storage is disabled. */ }
  }, [savedJobIds]);

  useEffect(() => {
    if (loading || loadError) return;
    const openJobIds = new Set(jobs.map((job) => job._id));
    setSavedJobIds((current) => {
      const activeSavedIds = current.filter((id) => openJobIds.has(id));
      return activeSavedIds.length === current.length ? current : activeSavedIds;
    });
  }, [jobs, loading, loadError]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      axios.get('/api/recruitment/public/jobs'),
      axios.get('/api/recruitment/public/locations').catch(()=>({data:{success:false,data:[]}})),
      careerContentApi.getPublic().then(publicEnglish).catch(() => null),
    ]).then(([jobResponse, locationResponse, careerResponse]) => {
      if (cancelled) return;
      if (jobResponse.data?.success && Array.isArray(jobResponse.data.data)) {
        setJobs(publicEnglish(jobResponse.data.data));
        try {
          const publicTitles = jobResponse.data.data.slice(0,20).map((j:JobPosting)=>j.title);
          localStorage.setItem('pi-public-titles',JSON.stringify(publicTitles));
        } catch { /* optional offline preview */ }
      }
      if (locationResponse.data?.success && Array.isArray(locationResponse.data.data)) setLocations(publicEnglish(locationResponse.data.data));
      if (careerResponse) setCareerContent(careerResponse);
    }).catch(() => {
      if (!cancelled) {
        setLoadError(true);
        try {
          const cached=JSON.parse(localStorage.getItem('pi-public-titles')||'[]');
          if(Array.isArray(cached)) setLastListings(cached.filter(x=>typeof x==='string'));
        } catch { /* unavailable */ }
      }
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  const primaryLocation = locations.find((location) => location.isPrimary) || locations[0];
  const activeOfficeZone = officeWorldZones.find((zone) => zone.id === activeOfficeZoneId) || officeWorldZones[0];
  const approvedGalleryItems = careerContent?.mediaGallery?.filter((item) => item.category === activeGalleryCategory) || [];
  const allGalleryItems = approvedGalleryItems.length ? approvedGalleryItems : careerConceptGallery[activeGalleryCategory];
  const displayedGalleryItems = (!approvedGalleryItems.length && !showAllGalleryFallbacks)
    ? allGalleryItems.slice(0, 6)
    : allGalleryItems;

  const visibleJobs = useMemo(() => jobs.filter((job) => {
    const matchesCategory = category === 'ALL' || classifyJob(job) === category;
    const matchesKeyword = rankedIds ? rankedIds.includes(job._id) : matchesSearch(job, keyword);
    const matchesInterest = interest === 'ALL' || classifyJob(job) === interest;
    const expYears = job.requirements?.experienceYears ?? job.requirements?.minYearsOfExp;
    const matchesExperience = !experienceLevel || (expYears != null && (experienceLevel === 'Intern' ? expYears === 0 : experienceLevel === 'Junior' ? expYears <= 2 : expYears >= 3));
    const matchesSaved = !savedOnly || savedJobIds.includes(job._id);
    return matchesCategory && matchesKeyword && matchesInterest && matchesExperience && matchesSaved;
  }).sort((a,b)=>rankedIds?rankedIds.indexOf(a._id)-rankedIds.indexOf(b._id):0), [jobs, category, keyword, rankedIds, interest, experienceLevel, savedOnly, savedJobIds]);

  const comparedJobs = jobs.filter((job) => compareIds.includes(job._id));

  const departmentGroups = useMemo(() => {
    const grouped = new Map<string, { job: JobPosting; count: number }>();
    jobs.forEach((job) => {
      const name = job.departmentId?.name || copyText("Chưa phân phòng ban","No department assigned");
      const key = job.departmentId?._id || name;
      const existing = grouped.get(key);
      grouped.set(key, { job: existing?.job || job, count: (existing?.count || 0) + 1 });
    });
    return [...grouped.entries()];
  }, [jobs]);

  const openApplication = useCallback((job: JobPosting) => {
    rememberRole(job._id);
    setSelectedJob(job);
    setFullName(user?.fullName || '');
    setEmail(user?.email || '');
    setPhone('');
    setCvFile(null);
    setCvUrl('');
    setPortfolioLinks([]);
    setSkills('');
    setSummary('');
    setStep(1);
    setApplicationMessage('');
    setApplicationSuccess(false);
    setCvError('');
    setDraftNotice('');
    try {
      const savedDraft = window.sessionStorage.getItem(`peopleinsight-application-draft:${job._id}`);
      if (savedDraft) {
        const draft = JSON.parse(savedDraft);
        setFullName(typeof draft.fullName === 'string' ? draft.fullName : user?.fullName || '');
        setEmail(typeof draft.email === 'string' ? draft.email : user?.email || '');
        setPhone(typeof draft.phone === 'string' ? draft.phone : '');
        setCvUrl(typeof draft.cvUrl === 'string' ? draft.cvUrl : '');
        setPortfolioLinks(Array.isArray(draft.portfolioLinks) ? draft.portfolioLinks.slice(0, 10) : []);
        setSkills(typeof draft.skills === 'string' ? draft.skills : '');
        setSummary(typeof draft.summary === 'string' ? draft.summary : '');
        setStep(draft.step === 3 && !draft.hadLocalFile ? 3 : draft.step === 2 || draft.step === 3 ? 2 : 1);
        setDraftNotice(draft.hadLocalFile
          ? copyText("Đã khôi phục bản nháp trong tab này. Vì lý do riêng tư, tệp CV không được lưu; hãy chọn lại tệp để xem trước và gửi.","Draft restored in this tab. Please reselect your CV file for preview and submission.")
          : copyText("Đã khôi phục bản nháp trong tab này. Bản nháp chưa được gửi đến nhà tuyển dụng.","Draft restored in this tab. Your application has not been submitted."));
      }
    } catch {
      setDraftNotice(copyText("Không đọc được bản nháp trên thiết bị này. Bạn có thể tiếp tục nhập và lưu lại.","Unable to read draft."));
    }
    setApplicationOpen(true);
  }, [user?.email, user?.fullName]);

  useEffect(() => {
    const applyJobId = searchParams.get('apply');
    if (!applyJobId || !jobs.length) return;
    const targetJob = jobs.find((job) => job._id === applyJobId);
    if (!targetJob) return;
    openApplication(targetJob);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('apply');
    setSearchParams(nextParams, { replace: true });
  }, [jobs, openApplication, searchParams, setSearchParams]);

  const saveDraft = () => {
    if (!selectedJob) return;
    try {
      window.sessionStorage.setItem(`peopleinsight-application-draft:${selectedJob._id}`, JSON.stringify({
        fullName, email, phone, cvUrl, portfolioLinks, skills, summary, step, hadLocalFile: !!cvFile, savedAt: new Date().toISOString(),
      }));
      setDraftNotice(copyText("Đã lưu bản nháp trong phiên tab này. Tệp CV không được lưu; hãy chọn lại nếu cần gửi.","Draft saved in this tab."));
    } catch {
      setDraftNotice(copyText("Trình duyệt không lưu được bản nháp. Nội dung vẫn còn trong biểu mẫu đang mở.","The browser could not save this draft."));
    }
  };

  const selectCvFile = (file?: File) => {
    if (!file) return;
    resetSmartFill();
    const allowedExt = /\.(pdf|docx?)$/i.test(file.name);
    if (file.size > 10 * 1024 * 1024) {
      setCvError(copyText("Tệp vượt quá giới hạn 10 MB.","File exceeds 10 MB."));
      setCvFile(null);
    } else if (allowedExt) {
      setCvError('');
      setCvFile(file);
    } else {
      setCvError(copyText("Chọn tệp PDF, DOC hoặc DOCX.","Choose a PDF, DOC or DOCX file."));
      setCvFile(null);
    }
  };

  const runSmartFill = async () => {
    if (!selectedJob || !cvFile || smartFillLoading) return;
    setSmartFillLoading(true);
    setSmartFillError('');
    setSmartFillSuggestions(null);
    setSmartFillNotes([]);
    const formData = new FormData();
    formData.append('cvFile', cvFile);
    const controller = new AbortController();
    smartFillRequest.current = controller;
    try {
      const response = await axios.post(`/api/recruitment/public/jobs/${selectedJob._id}/smart-fill`, formData, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setSmartFillSuggestions(response.data?.data?.suggestions || null);
      setSmartFillNotes(Array.isArray(response.data?.data?.reviewNotes) ? response.data.data.reviewNotes : []);
      if (!response.data?.data?.suggestions) setSmartFillError(copyText("Chưa nhận được gợi ý từ CV. Bạn có thể nhập thủ công.","No suggestions received yet."));
    } catch (error) {
      if (!controller.signal.aborted) {
        const err = error as { response?: { data?: { error?: string } } };
        setSmartFillError(err.response?.data?.error || copyText("Chưa đọc được CV. Vui lòng kiểm tra tệp hoặc nhập thủ công.","Unable to read the CV. Check the file and try again."));
      }
    } finally {
      if (smartFillRequest.current === controller) {
        smartFillRequest.current = null;
        setSmartFillLoading(false);
      }
    }
  };

  const applySmartFill = () => {
    if (!smartFillSuggestions) return;
    if (smartFillSuggestions.fullName) setFullName(smartFillSuggestions.fullName);
    if (smartFillSuggestions.email) setEmail(smartFillSuggestions.email);
    if (smartFillSuggestions.phone) setPhone(smartFillSuggestions.phone);
    if (smartFillSuggestions.skills.length) {
      setSkills((current) => [...new Set([...current.split(',').map((item) => item.trim()).filter(Boolean), ...smartFillSuggestions.skills])].join(', '));
    }
    setDraftNotice(copyText("Đã áp dụng gợi ý. Hãy kiểm tra và chỉnh sửa thông tin trước khi gửi.","Suggestions applied. Review your details before submitting."));
  };

  const isValidHttpsUrl = (value: string) => {
    try {
      const parsed = new URL(value);
      return /^https:\/\//i.test(value) && !parsed.username && !parsed.password;
    } catch {
      return false;
    }
  };

  const step1Valid = !!fullName.trim() && /^\S+@\S+\.\S+$/.test(email) && (!cvUrl || isValidHttpsUrl(cvUrl));
  const portfolioLinksValid = portfolioLinks.every((link) => link.label.trim() && isValidHttpsUrl(link.url));
  const canSubmit = step1Valid && portfolioLinksValid && !!(cvFile || cvUrl) && !cvError;
  const canContinue = step === 1 ? step1Valid : canSubmit;

  const submitApplication = async () => {
    if (submissionInFlight.current || !selectedJob || step !== 3 || !canSubmit) return;
    submissionInFlight.current = true;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('fullName', fullName);
      formData.append('email', email);
      formData.append('candidateName', fullName);
      formData.append('candidateEmail', email);
      if (phone) { formData.append('phone', phone); formData.append('candidatePhone', phone); }
      if (skills) formData.append('skills', skills);
      if (summary) formData.append('summary', summary);
      if (cvUrl) formData.append('cvUrl', cvUrl);
      if (portfolioLinks.length) formData.append('portfolioLinks', JSON.stringify(portfolioLinks));
      if (cvFile) formData.append('cvFile', cvFile);
      const response = await axios.post(`/api/recruitment/public/jobs/${selectedJob._id}/apply`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (response.data?.success) {
        setApplicationSuccess(true);
        setApplicationMessage(copyText("Hồ sơ đã được gửi. Đội ngũ tuyển dụng sẽ liên hệ qua email bạn cung cấp.","Application submitted. The hiring team will review it."));
        try { window.sessionStorage.removeItem(`peopleinsight-application-draft:${selectedJob._id}`); } catch { /* ignore */ }
      } else {
        setApplicationSuccess(false);
        setApplicationMessage(response.data?.message || copyText("Chưa gửi được hồ sơ. Vui lòng thử lại.","Could not submit your application. Please retry."));
      }
    } catch (error) {
      const err = error as { response?: { data?: { message?: string } } };
      setApplicationSuccess(false);
      setApplicationMessage(err.response?.data?.message || copyText("Chưa gửi được hồ sơ. Vui lòng thử lại.","Could not submit your application. Please retry."));
    } finally {
      submissionInFlight.current = false;
      setSubmitting(false);
    }
  };

  const handleApplicationSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (step < 3) {
      if (canContinue) setStep(step + 1);
      return;
    }
    void submitApplication();
  };

  const toggleCompare = (jobId: string) => {
    if (compareIds.includes(jobId)) {
      setCompareIds((current) => current.filter((id) => id !== jobId));
      setCompareNotice('');
      return;
    }
    if (compareIds.length >= 3) {
      setCompareNotice(copyText("Bạn đã chọn đủ 3 vị trí. Hãy bỏ chọn một vị trí trước khi thêm vị trí khác.","Remove a role before adding a fourth."));
      return;
    }
    setCompareIds((current) => [...current, jobId]);
    setCompareNotice('');
  };

  const chapters = english ? [
    { label: 'Origin', title: 'One place for daily tasks', text: 'PeopleInsight brings attendance, leave and payroll together.', focus: 'Operations', highlights: ['Attendance', 'Leave requests', 'Payroll'] },
    { label: 'Access', title: 'The right information for each role', text: 'People see the records relevant to their work.', focus: 'Privacy', highlights: ['Access by role', 'Company isolation', 'Encrypted face templates'] },
    { label: 'Innovation', title: 'AI in context', text: 'PeopleAI helps employees find policies and understand their leave.', focus: 'Assistance', highlights: ['HR questions', 'Policy search', 'Analytics'] },
    { label: 'People', title: 'Designed for every role', text: 'Personal tools for employees, shared views for teams.', focus: 'Experience', highlights: ['Mobile access', 'Self-service', 'Recruitment'] },
    { label: 'Future', title: 'Room to grow', text: 'We continue to improve how teams work together.', focus: 'Development', highlights: ['Feedback', 'Learning', 'Collaboration'] },
  ] : [
    {
      label: copyText("Khởi nguồn","Origins"),
      title: copyText("Một bài toán thực tế","A practical challenge"),
      text: copyText("PeopleInsight AI gom các quy trình thường bị chia nhỏ giữa chấm công, đơn từ, lương và thông tin nội bộ vào cùng một không gian thống nhất.","PeopleInsight AI brings HR workflows together."),
      focus: copyText("Vận hành liền mạch","Integrated workflows"),
      highlights: [
        copyText("Chấm công FaceID 2 tầng & GPS Geofencing tại văn phòng","Two-stage FaceID attendance"),
        copyText("Luồng duyệt đơn từ 2 cấp tự động khấu trừ quỹ phép","Two-step leave approval"),
        copyText("Dữ liệu công – phép – lương đồng bộ theo thời gian thực","Connected attendance, leave and payroll"),
      ],
    },
    {
      label: copyText("Khát vọng","Our ambition"),
      title: copyText("Thông tin rõ ràng, đúng thẩm quyền","The right information at the right time"),
      text: copyText("Mỗi màn hình đặt dữ liệu và thao tác trong đúng phạm vi vai trò, bảo vệ quyền riêng tư tuyệt đối để mọi người tập trung vào công việc.","Each screen highlights what matters to the user."),
      focus: copyText("Minh bạch & bảo mật","Transparency and security"),
      highlights: [
        copyText("Cách ly dữ liệu doanh nghiệp (Multi-tenant Fail-Closed)","Data separation by company"),
        copyText("Mã hóa AES-256-GCM cho dữ liệu sinh trắc học theo NĐ 13","AES-256-GCM encryption"),
        copyText("Phân quyền tách bạch giữa CEO, HR, Trưởng phòng và Nhân viên","Role-based permissions"),
      ],
    },
    {
      label: copyText("Sáng tạo","Innovation"),
      title: copyText("AI hỗ trợ đúng ngữ cảnh","AI in context"),
      text: copyText("Trợ lý AI giải thích chính sách, tổng hợp công phép và dự báo rủi ro thôi việc. Số liệu lương thưởng nhạy cảm luôn được xử lý khép kín tại máy chủ nội bộ.","PeopleAI explains policies and supports daily tasks."),
      focus: copyText("Trí tuệ nhân tạo có kiểm soát","AI with oversight"),
      highlights: [
        copyText("Chatbot HR AI Phương án A — không gửi số liệu lương ra ngoài","The HR assistant keeps payroll figures internal"),
        copyText("Kho tri thức RAG tra cứu nội quy & chính sách tức thì","Knowledge retrieval from company policies"),
        copyText("Mô hình Machine Learning dự báo rủi ro nghỉ việc minh bạch","Machine learning for workforce insights"),
      ],
    },
    {
      label: copyText("Con người","People"),
      title: copyText("Thiết kế cho mọi vai trò","Designed for every role"),
      text: copyText("Từ Ban Giám đốc theo dõi toàn cảnh đến nhân viên kiểm tra phiếu lương 2026 và học tập hội nhập — tất cả đều gọn gàng trên cả máy tính lẫn điện thoại.","From leadership dashboards to everyday employee tools."),
      focus: copyText("Trải nghiệm nhân viên","Employee experience"),
      highlights: [
        copyText("Bảng lương chuẩn pháp lý 2026 với biểu thuế 5 bậc mới","2026 payroll with five tax brackets"),
        copyText("Góc học tập & hội nhập giúp nhân sự mới nắm quy trình nhanh","Learning and onboarding"),
        copyText("Thông báo tức thì qua Socket.io khi đơn từ được phê duyệt","Real-time notifications"),
      ],
    },
    {
      label: copyText("Tương lai","The future"),
      title: copyText("Cơ hội bắt đầu từ đây","Start here"),
      text: copyText("Khám phá các vị trí đang mở theo từng phòng ban, đọc rõ yêu cầu công việc và gửi hồ sơ trực tiếp qua Application Studio.","Explore openings and discover your team."),
      focus: copyText("Cùng nhau phát triển","Grow together"),
      highlights: [
        copyText("Thông tin công việc, địa điểm & kỹ năng yêu cầu công khai rõ ràng","Review job descriptions and team information"),
        copyText("Gợi ý tự động từ CV (Smart Fill) giúp ứng tuyển trong 2 phút","CV suggestions with Smart Fill"),
        copyText("Theo dõi tiến độ hồ sơ & lịch phỏng vấn trực tiếp trên Candidate Portal","Track your application"),
      ],
    },
  ];
  const currentChapter = chapters[activeChapter] || chapters[0];

  useEffect(() => {
    const scene = heroSceneRef.current;
    if (!scene) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;
    const updateScrollLight = () => {
      rafId = 0;
      if (mediaQuery.matches) {
        scene.style.setProperty('--hero-scroll-y', '0px');
        scene.style.setProperty('--hero-scroll-light', '0.62');
        return;
      }
      const rect = scene.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (window.innerHeight - rect.top) / (window.innerHeight + rect.height)));
      scene.style.setProperty('--hero-scroll-y', `${((0.5 - progress) * 14).toFixed(2)}px`);
      scene.style.setProperty('--hero-scroll-light', (0.46 + progress * 0.34).toFixed(2));
    };
    const scheduleUpdate = () => { if (!rafId) rafId = window.requestAnimationFrame(updateScrollLight); };
    const handleMotionChange = () => {
      if (mediaQuery.matches) {
        window.removeEventListener('scroll', scheduleUpdate);
        window.removeEventListener('resize', scheduleUpdate);
      } else {
        window.addEventListener('scroll', scheduleUpdate, { passive: true });
        window.addEventListener('resize', scheduleUpdate);
      }
      scheduleUpdate();
    };
    if (!mediaQuery.matches) {
      window.addEventListener('scroll', scheduleUpdate, { passive: true });
      window.addEventListener('resize', scheduleUpdate);
    }
    mediaQuery.addEventListener('change', handleMotionChange);
    scheduleUpdate();
    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      mediaQuery.removeEventListener('change', handleMotionChange);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="min-h-[100svh] bg-bg text-fg selection:bg-primary/20">
      <header className="career-header sticky top-0 z-40 bg-surface">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-2 px-3 sm:h-[72px] sm:gap-4 sm:px-6 lg:px-8">
          <a href="#top" className="flex min-w-0 shrink items-center gap-2" aria-label={`${careerContent?.companyName || 'PeopleInsight AI'}, đầu trang`}>
            {careerContent?.brand?.logoUrl ? <><img src={careerContent.brand.logoUrl} alt="" className="h-8 max-w-10 object-contain sm:h-9 sm:max-w-32" /><span className="font-display text-xs font-bold leading-tight tracking-tight sm:text-lg">PeopleInsight <span className="text-primary">AI</span></span></> : <BrandLogo className="w-40 sm:w-48" />}
          </a>
          <nav className={`${menuOpen ? 'absolute inset-x-0 top-full flex flex-col border-b border-line bg-surface p-4 shadow-lg' : 'hidden'} gap-4 text-sm font-medium text-muted xl:static xl:flex xl:flex-row xl:items-center xl:gap-4 xl:border-none xl:bg-transparent xl:p-0 xl:shadow-none`}>
            <a href="#story" onClick={() => setMenuOpen(false)} className="whitespace-nowrap hover:text-primary">{t('Câu chuyện', 'Story')}</a>
            <a href="#culture" onClick={() => setMenuOpen(false)} className="whitespace-nowrap hover:text-primary">{t('Văn hóa', 'Culture')}</a>
            <a href="#teams" onClick={() => setMenuOpen(false)} className="whitespace-nowrap hover:text-primary">{t('Đội nhóm', 'Teams')}</a>
            <a href="#products" onClick={() => setMenuOpen(false)} className="whitespace-nowrap hover:text-primary">{t('Sản phẩm', 'Products')}</a>
            <a href="/newsroom" onClick={() => setMenuOpen(false)} className="whitespace-nowrap hover:text-primary">{t('Tin tức', 'News')}</a>
            <a href="/candidate-portal" onClick={() => setMenuOpen(false)} className="whitespace-nowrap hover:text-primary">{t('Hồ sơ ứng tuyển', 'Applications')}</a>
            <a href="#jobs" onClick={() => setMenuOpen(false)} className="whitespace-nowrap hover:text-primary">{t('Việc làm', 'Jobs')}</a>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                goToLogin();
              }}
              className="mt-1 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:brightness-105 sm:hidden"
            >
              {isAuthenticated ? copyText("Vào ứng dụng","Open app") : copyText("Đăng nhập hệ thống","Staff sign-in")} <ArrowUpRight size={16} />
            </button>
          </nav>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button type="button" className="min-h-10 px-1 text-xs font-semibold" onClick={()=>{toggleLanguage();window.location.reload()}}>{t('EN','VI')}</button>
            <PWAInstallAction />
            <div className="hidden sm:flex"><ThemeToggle /></div>
            <button type="button" onClick={() => goToLogin()} className="inline-flex min-h-9 sm:min-h-10 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-primary px-2.5 text-xs font-semibold text-white transition hover:brightness-105 sm:gap-2 sm:px-4 sm:text-sm">
              {isAuthenticated ? t('Vào ứng dụng','Workspace') : t('Đăng nhập','Sign in')} <ArrowUpRight size={14} />
            </button>
            <button type="button" onClick={() => setMenuOpen((open) => !open)} className="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-xl border border-line xl:hidden" aria-label={menuOpen ? copyText("Đóng menu","Close menu") : copyText("Mở menu","Open menu")}>
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="scroll-mt-20">
        {manageAlert && <div className="mx-auto max-w-4xl p-4"><JobAlert english={english} /></div>}
        <section className="career-intro" aria-labelledby="career-heading" style={{ '--career-accent': careerContent?.brand?.accentColor || 'var(--primary)' } as React.CSSProperties}>
          <div className="mx-auto grid max-w-7xl items-center gap-9 px-5 py-10 sm:px-6 sm:py-14 md:grid-cols-[.95fr_1.05fr] lg:gap-14 lg:px-8 lg:py-20">
            <div className="min-w-0 [overflow-wrap:anywhere]">
              {careerContent?.hero?.kicker && <p className="mb-4 text-sm font-semibold text-primary">{careerContent.hero.kicker}</p>}
              <h1 id="career-heading" className="font-display font-semibold tracking-[-.045em]">
                {careerContent?.hero?.title || <>{t('Tìm công việc','Find work')}<br /><em className="text-primary">{t('hợp với bạn.', 'that fits you.')}</em></>}
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-muted lg:text-lg">
                {careerContent?.hero?.description || t('Cùng chúng tôi xây dựng phần mềm giúp các doanh nghiệp tìm đồng đội, chào đón thành viên mới và phát triển nhân tài.', 'Help teams hire, welcome new colleagues and grow together.')}
              </p>
              <QuickSearch english={english} jobs={jobs} onSearch={(value,ids) => {
                changeKeyword(value); setRanked(ids);
                setCategory('ALL');
                setInterest('ALL');
                setExperienceLevel('');
                setSavedOnly(false);
                requestAnimationFrame(() => document.getElementById('jobs')?.scrollIntoView());
              }} />
              <div className="mt-2 flex flex-wrap items-center gap-x-5">
                <a href="#jobs" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary">{t('Khám phá việc làm','Explore jobs')} <ArrowRight size={16} /></a>
                <a href="#career-match" onClick={() => document.getElementById('career-match')?.setAttribute('open', '')} className="inline-flex min-h-11 items-center text-sm font-semibold hover:text-primary">{t('Thử với CV', 'Match CV')}</a>
                <a href="#teams" className="group inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold hover:text-primary lg:text-base">
                  {t("Gặp đội ngũ", "Meet the team")} <ArrowDown size={16} className="motion-safe:transition-transform group-hover:translate-y-1" />
                </a>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
                <span className="inline-flex items-center gap-2"><Briefcase size={16} className="text-primary" />{loading ? copyText("Đang tải vị trí","Loading roles") : `${jobs.length} ${t('vị trí đang mở','open roles')}`}</span>
                {primaryLocation?.name && <span className="inline-flex items-center gap-2"><MapPin size={16} className="shrink-0 text-primary" />{primaryLocation.name}</span>}
              </div>
            </div>
            <div className="career-hero-scene relative" ref={heroSceneRef}
              onPointerMove={(event) => {
                if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
                const bounds = event.currentTarget.getBoundingClientRect();
                event.currentTarget.style.setProperty('--orb-x', ((event.clientX - bounds.left) / bounds.width - .5) * 22 + 'px');
                event.currentTarget.style.setProperty('--orb-y', ((event.clientY - bounds.top) / bounds.height - .5) * 22 + 'px');
                event.currentTarget.style.setProperty('--hero-tilt-x', `${((event.clientX - bounds.left) / bounds.width - 0.5) * 2}deg`);
                event.currentTarget.style.setProperty('--hero-tilt-y', `${(0.5 - (event.clientY - bounds.top) / bounds.height) * 2}deg`);
              }}
              onPointerLeave={(event) => {
                event.currentTarget.style.removeProperty('--orb-x');
                event.currentTarget.style.removeProperty('--orb-y');
                event.currentTarget.style.setProperty('--hero-tilt-x', '0deg');
                event.currentTarget.style.setProperty('--hero-tilt-y', '0deg');
              }}
            >
              <Campaign content={careerContent} english={english} />
              <button type="button" className="career-mascot" ref={mascot} aria-label={copyText("Trò chuyện với PeopleAI về việc làm","Chat with PeopleAI")} onClick={() => setAssistantOpen(true)}>
                <PeopleAIPlanet variant="career" />
                <span>{t('Hỏi PeopleAI', 'Ask PeopleAI')}</span>
              </button>
              <svg viewBox="0 0 76 66" aria-hidden="true" className="absolute left-[1%] top-[1%] w-[11%] text-primary" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round">
                <path d="M8 51 Q21 50 31 56 M21 14 Q36 25 43 39 M61 5 Q59 15 62 26" />
              </svg>
            </div>
          </div>
        </section>

        <section id="story" aria-labelledby="story-title" className="scroll-mt-24 bg-surface py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[.15em] text-primary">{t("Câu chuyện PeopleInsight AI", "Our story")}</p>
                <h2 id="story-title" className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{t('Chúng tôi bắt đầu từ đâu?', 'How it started')}</h2>
              </div>
              <a href="#jobs" className="inline-flex min-h-10 w-fit shrink-0 items-center gap-1.5 rounded-xl border border-line px-4 text-sm font-semibold text-primary transition hover:bg-primary/5">
                {t("Đến việc làm", "Browse jobs")} <ArrowRight size={15} />
              </a>
            </div>

            <button className="relative mt-8 block w-full" onClick={() => reader.current?.showModal()}>
              <img key={activeChapter} src={scenes[activeChapter]} alt={currentChapter.label} loading="lazy" className="career-photo h-[min(58vh,560px)] w-full rounded-3xl object-cover" />
              <span className="absolute bottom-5 right-5 rounded-full bg-slate-950/80 px-4 py-3 text-sm text-white">{t('Đọc toàn màn hình', 'Read full screen')} ↗</span>
            </button>
            <dialog ref={reader} aria-label={t('Câu chuyện','Story')} className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none overflow-y-auto bg-slate-950 text-white" onKeyDown={event => {
              if (event.key === 'ArrowRight') setActiveChapter((activeChapter + 1) % chapters.length);
              if (event.key === 'ArrowLeft') setActiveChapter((activeChapter + chapters.length - 1) % chapters.length);
            }}>
              <img key={activeChapter} src={scenes[activeChapter]} loading="lazy" className="career-photo absolute inset-0 h-full w-full object-cover" alt="" />
              <div className="relative flex min-h-full flex-col justify-between gap-12 bg-gradient-to-t from-black via-black/50 to-black/30 p-6 sm:p-14">
                <button className="self-end rounded-full bg-black/70 p-3" onClick={() => reader.current?.close()} aria-label={t('Đóng', 'Close')}><X /></button>
                <div aria-live="polite" className="max-w-3xl">
                  <p>{activeChapter + 1} / {chapters.length} · {currentChapter.label}</p>
                  <h2 className="my-5 text-4xl font-semibold text-white sm:text-6xl">{currentChapter.title}</h2>
                  <p className="leading-7 text-white">{currentChapter.text}</p>
                  <div className="mt-5 flex gap-6">
                    <button className="min-h-12" onClick={() => setActiveChapter((activeChapter + chapters.length - 1) % chapters.length)}>← {t('Trước', 'Previous')}</button>
                    <button className="min-h-12" onClick={() => setActiveChapter((activeChapter + 1) % chapters.length)}>{t('Tiếp', 'Next')} →</button>
                  </div>
                </div>
              </div>
            </dialog>
            <nav aria-label={copyText("Điều hướng câu chuyện","Story navigation")} className="story-steps mt-8 flex flex-wrap gap-2">
              {chapters.map((chapter, index) => (
                <button
                  key={chapter.label}
                  type="button"
                  aria-current={activeChapter === index ? 'step' : undefined}
                  onClick={() => setActiveChapter(index)}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                    activeChapter === index
                      ? 'bg-primary text-white shadow-sm'
                      : 'border border-line bg-bg text-muted hover:border-primary/40 hover:text-fg'
                  }`}
                >
                  <span>{chapter.label}</span>
                </button>
              ))}
            </nav>

            <article className="mt-6 grid items-stretch gap-6 rounded-3xl border border-line bg-bg p-6 sm:p-10 lg:grid-cols-[1.15fr_.85fr]">
              <div className="flex flex-col justify-between gap-6">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                    {t("Chương", "Chapter")} {activeChapter + 1} / {chapters.length} · {currentChapter.label}
                  </span>
                  <h3 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-fg sm:text-4xl">
                    {currentChapter.title}
                  </h3>
                  <p className="mt-4 max-w-xl text-base leading-7 text-muted">
                    {currentChapter.text}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveChapter((prev) => (prev === 0 ? chapters.length - 1 : prev - 1))}
                      className="min-h-10 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg transition hover:border-primary/50"
                    >
                      {t("← Chương trước", "← Previous")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveChapter((prev) => (prev + 1) % chapters.length)}
                      className="min-h-10 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg transition hover:border-primary/50"
                    >
                      {t("Chương tiếp →", "Next →")}
                    </button>
                  </div>
                  <a href="#jobs" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:brightness-110">
                    {t("Khám phá việc làm", "Explore jobs")} <ArrowRight size={15} />
                  </a>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl bg-[#10132B] p-6 text-white sm:p-8">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#A9A4FF]">{currentChapter.focus}</p>
                  <ul className="mt-5 space-y-3.5">
                    {currentChapter.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-sm leading-6 text-slate-200">
                        <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#A9A4FF]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-8">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{t("Tiến trình câu chuyện", "Story progress")}</span>
                    <span>{activeChapter + 1} / {chapters.length}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-[#A9A4FF] transition-all duration-300" style={{ width: `${((activeChapter + 1) / chapters.length) * 100}%` }} />
                  </div>
                </div>
              </div>
            </article>
          </div>
        </section>

        <section id="culture" aria-labelledby="culture-title" className="scroll-mt-24 bg-[#10132B] py-20 text-white sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-7 lg:grid-cols-[.75fr_1.25fr] lg:items-end">
              <div><h2 id="culture-title" className="max-w-[12ch] font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{t('Một tập thể. Nhiều góc nhìn.', 'One team. Many perspectives.')}</h2><p className="mt-4 max-w-lg text-sm leading-7 text-slate-300">{t("Khám phá hình ảnh đội ngũ, không gian làm việc và các hoạt động thường ngày tại PeopleInsight AI.", "Get to know the team, our workspace and everyday life at PeopleInsight AI.")}</p></div>
              <span className="inline-flex items-center gap-2 text-xs text-slate-300"><ShieldCheck size={16} className="text-[#A9A4FF]" /> {t("Bộ ảnh văn hóa & không gian doanh nghiệp", "Culture and workspace gallery")}</span>
            </div>
            <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label={copyText("Chọn nhóm ảnh Careers","Select gallery category")}>
              {careerGalleryTabs.map((tab) => <button key={tab.id} type="button" aria-pressed={activeGalleryCategory === tab.id} onClick={() => { setActiveGalleryCategory(tab.id); setShowAllGalleryFallbacks(false); }} className={`min-h-11 rounded-full px-4 text-sm font-semibold transition ${activeGalleryCategory === tab.id ? 'bg-white text-[#171A39]' : 'border border-white/20 text-slate-200 hover:bg-white/10'}`}>{tab.label}</button>)}
            </div>
            <div id="careers-gallery-grid" data-ui="careers-gallery" className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <CareerGallery key={activeGalleryCategory} items={displayedGalleryItems} />
              <div className="flex min-h-56 flex-col justify-center rounded-2xl bg-[#171A39] p-6 sm:p-8">
                <p className="text-xs font-semibold uppercase tracking-[.14em] text-[#A9A4FF]">{copyText("Human × Technology × Creativity","People × Technology × Creativity")}</p>
                <p className="mt-4 max-w-2xl font-display text-2xl font-medium leading-snug sm:text-3xl">{t("Tìm một vai trò phù hợp và xem công việc thực tế đang mở.", "Explore a role and see how we work together.")}</p>
                <a href="#jobs" className="mt-6 inline-flex min-h-11 w-fit items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:brightness-110">{t("Xem vị trí đang tuyển", "View openings")} <ArrowRight size={16} /></a>
              </div>
            </div>
            {!approvedGalleryItems.length && allGalleryItems.length > 6 && (
              <div className="mt-5 flex justify-center">
                <button type="button" aria-expanded={showAllGalleryFallbacks} aria-controls="careers-gallery-grid" onClick={() => setShowAllGalleryFallbacks((open) => !open)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 px-4 text-sm font-semibold text-white transition hover:bg-white/10">
                  {showAllGalleryFallbacks ? copyText("Thu gọn hình ảnh","Show fewer images") : english ? "Show more photos" : `Xem thêm ${allGalleryItems.length - 6} hình ảnh`}
                  <ArrowDown size={15} className={showAllGalleryFallbacks ? 'rotate-180 transition-transform' : 'transition-transform'} />
                </button>
              </div>
            )}
            <OfficeConceptTour approvedStops={careerContent?.officeTour} />
          </div>
        </section>

        {(careerContent?.departmentHighlights || []).filter(item => item.memberStory).map((team, index) =>
          <figure className="career-reveal mx-auto grid max-w-7xl items-center gap-8 px-6 py-10 md:grid-cols-2" key={team.departmentId}>
            <img loading="lazy" className="aspect-[4/3] w-full rounded-3xl object-cover" src={team.artworkUrl || scenes[index % scenes.length]} alt="" />
            <div><figcaption className="mb-4 font-medium text-primary">{t('Chuyện đồng đội','Team stories')} · {jobs.find(job => job.departmentId?._id === team.departmentId)?.departmentId?.name}</figcaption>
            <blockquote className="text-2xl leading-relaxed">{team.memberStory}</blockquote></div>
          </figure>)}
        <Workday english={english} />
        <section id="teams" className="scroll-mt-24 bg-surface py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h2 className="font-display text-4xl font-semibold tracking-tight">{t("Khám phá đội nhóm", "Meet the teams")}</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-muted">{t("Các nhóm được lấy từ những tin tuyển dụng đang công khai. Hồ sơ cá nhân chỉ hiển thị khi được công ty cho phép.", "Teams with current openings.")}</p></div><span className="text-xs text-muted">{t("Thông tin theo tin tuyển dụng hiện có", "See current job listings for details.")}</span></div>
            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {departmentGroups.map(([key, group]) => { const department = group.job.departmentId?.name || copyText("Chưa phân phòng ban","No department assigned"); const highlight = careerContent?.departmentHighlights?.find((item) => item.departmentId === group.job.departmentId?._id); return <a key={key} href={group.job.departmentId?._id ? '/careers/teams/' + encodeURIComponent(key) : '#jobs'} onClick={() => { if (!group.job.departmentId?._id) { setKeyword(''); setCategory('ALL'); setInterest('ALL'); setSavedOnly(false); setExperienceLevel(''); } }} style={{ borderTopColor: highlight?.accent || departmentAccents[classifyJob(group.job)] }} className="group overflow-hidden rounded-2xl border border-line border-t-4 bg-bg transition hover:border-primary/40 hover:bg-primary/[.03]">{highlight?.artworkUrl ? <img src={highlight.artworkUrl} alt={`Minh họa phòng ban ${department}`} loading="lazy" decoding="async" className="aspect-[16/7] w-full object-cover" /> : <DepartmentIllustration department={department} />}<div className="p-6"><div className="flex items-center justify-between"><span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><Users size={20} /></span><span className="inline-flex items-center gap-1 text-xs text-muted">{group.count} {t("vị trí", "openings")} <ArrowUpRight size={15} /></span></div><h3 className="mt-6 text-lg font-semibold">{department}</h3><p className="mt-2 text-sm text-muted">{highlight?.introduction || group.job.title}</p><span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-primary">{t("Xem cơ hội trong nhóm", "View team opportunities")} <ArrowRight size={14} /></span></div></a>; })}
              {!loading && jobs.length === 0 && <div className="col-span-full rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted">{t("Chưa có tin tuyển dụng để hiển thị đội nhóm.", "There are no team openings yet.")}</div>}
            </div>
            <a href="/newsroom" className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold text-fg transition hover:border-primary/40 hover:text-primary">{t("Đọc tin tức doanh nghiệp", "Read company news")} <ArrowRight size={15} /></a>
          </div>
        </section>

        <section className="py-20 sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[.85fr_1.15fr] lg:px-8">
            <div><h2 className="font-display text-4xl font-semibold tracking-tight">{t("Tìm hướng đi phù hợp.", "Find your path.")}</h2><p className="mt-4 max-w-md text-sm leading-7 text-muted">{t("Chọn mối quan tâm và kinh nghiệm để lọc danh sách công việc đang mở. Gợi ý chỉ giúp khám phá, không dùng để đánh giá hay loại hồ sơ.", "Choose your interests and experience to explore open positions.")}</p>
              <label className="mt-5 flex min-h-10 items-center gap-2 text-sm">
                <input type="checkbox" checked={personalize} onChange={event=>setPersonalize(event.target.checked)}/>
                {t('Ghi nhớ lĩnh vực quan tâm trên thiết bị này','Remember my area of interest on this device')}
              </label>
              <div className="mt-7 space-y-4"><label className="block text-sm font-medium">{t("Lĩnh vực quan tâm", "Area of interest")}<select value={interest} onChange={(event) => setInterest(event.target.value as Category)} className="app-input mt-2"><option value="ALL">{t("Tất cả lĩnh vực", "All areas")}</option><option value="ENGINEERING">{t("Lập trình và dữ liệu", "Engineering and data")}</option><option value="DESIGN">{t("Thiết kế và mỹ thuật", "Design and art")}</option><option value="PEOPLE">{t("Nhân sự và con người", "Human resources")}</option><option value="OTHER">{t("Lĩnh vực khác", "Other")}</option></select></label><label className="block text-sm font-medium">{t("Mức kinh nghiệm", "Experience level")}<select value={experienceLevel} onChange={(event) => setExperienceLevel(event.target.value)} className="app-input mt-2"><option value="">{t("Tất cả cấp độ", "All levels")}</option><option value="Intern">Intern</option><option value="Junior">Junior</option><option value="Senior">Senior</option></select></label><p className="text-xs leading-5 text-muted">{t("Cấp độ là bộ lọc khám phá. Hãy xem yêu cầu cụ thể trong từng tin tuyển dụng.", "Check each listing for the specific skills and experience required.")}</p></div>
            </div>
            <div data-ui="career-explorer" className="rounded-3xl bg-[#171A39] p-6 text-white sm:p-8"><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-white/10"><Sparkles size={20} className="text-primary" /></span><div><p className="text-xs text-primary">CAREER EXPLORER</p><h3 className="mt-1 text-lg font-semibold">{t("Cơ hội theo lựa chọn của bạn", "Your matches")}</h3></div></div><div className="mt-6 space-y-2">{visibleJobs.slice(0, 4).map((job) => <a key={job._id} href="#jobs" className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[.04] p-4 transition hover:bg-white/[.08]"><span><span className="block font-medium">{job.title}</span><span className="mt-1 block text-xs text-slate-300">{job.departmentId?.name || 'PeopleInsight AI'}</span></span><ArrowRight size={16} className="shrink-0 text-primary" /></a>)}{!loading && visibleJobs.length === 0 && <p className="rounded-xl border border-white/10 p-4 text-sm text-slate-300">{t("Chưa có vị trí phù hợp bộ lọc hiện tại.", "No roles match the current filters.")}</p>}</div><p className="mt-4 text-xs text-slate-400">{experienceLevel ? `Mức kinh nghiệm đã chọn: ${experienceLevel}.` : copyText("Chọn cấp độ nếu muốn thu hẹp danh sách.","Choose your experience level to narrow the results")}</p></div>
          </div>
        </section>

        <section className="bg-surface py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
              <div><h2 className="font-display text-4xl font-semibold tracking-tight">{t("Một ngày làm việc, qua nhiều góc nhìn.", "Our workplace")}</h2><p className="mt-4 max-w-xl text-sm leading-7 text-muted">{t("Khám phá các khu vực chức năng trong không gian làm việc hiện đại, linh hoạt và cởi mở tại văn phòng PeopleInsight AI.", "Explore our office spaces.")}</p><div className="mt-6 flex items-center gap-2 text-xs text-muted"><ShieldCheck size={16} className="text-primary" /> {t("Môi trường làm việc an toàn, bảo mật dữ liệu nội bộ.", "We protect internal company data.")}</div></div>
              <div><div data-ui="office-world" className="rounded-3xl border border-line bg-bg p-5 sm:p-7">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold text-fg">{t("Chọn một khu vực văn phòng", "Choose a workspace")}</p><span className="rounded-full border border-line bg-surface px-2.5 py-1 text-[10px] font-semibold text-muted">{t("Không gian làm việc · 6 khu vực", "Six workspaces")}</span></div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="group" aria-label={copyText("Các khu vực trong văn phòng","Office areas")}>
                  {officeWorldZones.map((zone, index) => {
                    const active = activeOfficeZoneId === zone.id;
                    return <button key={zone.id} type="button" aria-pressed={active} aria-controls="office-world-description" onClick={() => setActiveOfficeZoneId(zone.id)} style={{ backgroundColor: zone.color }} className={`min-h-28 rounded-2xl border p-4 text-left transition duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${active ? 'border-primary shadow-hard -translate-y-0.5' : 'border-white/70 hover:-translate-y-0.5 hover:border-primary/50'}`}>
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/70 bg-white/70 text-xs font-bold text-primary"><Building2 size={16} aria-hidden="true" /><span className="sr-only">{t("Khu vực", "Area")} {index + 1}</span></span>
                      <span className="mt-5 block text-xs font-semibold text-slate-800">{zone.label}</span>
                    </button>;
                  })}
                </div>
                <div id="office-world-description" role="status" aria-live="polite" className="mt-4 rounded-2xl border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold text-fg">{activeOfficeZone.label}</h3><span className="text-[11px] font-medium text-muted">{t("Khu vực", "Area")} {officeWorldZones.findIndex((zone) => zone.id === activeOfficeZone.id) + 1}/6</span></div>
                  <p className="mt-2 text-xs leading-5 text-muted">{activeOfficeZone.description}</p>
                </div>
              </div>
              <OfficeMap english={english} locations={locations} /></div>
            </div>
          </div>
        </section>

        <section id="jobs" className="scroll-mt-24 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div><h2 className="font-display text-4xl font-semibold tracking-tight">{t('Các vị trí đang tuyển', 'Open positions')}</h2><p className="mt-3 text-sm text-muted">{t("Yêu cầu, địa điểm và mức thu nhập được lấy từ tin tuyển dụng công khai.", "Requirements, locations and salary ranges come from published listings.")}</p></div>
              <label className="relative block w-full sm:max-w-xs"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder={t('Tìm vị trí hoặc kỹ năng', 'Find a role or skill')} className="app-input pl-9" /></label>
            </div>
            <Planner key={detail?._id || selectedJob?._id || 'list'} jobs={jobs} saved={savedJobIds} english={english} compare={ids => {
              setCompareIds(ids);
              requestAnimationFrame(() => document.getElementById('comparison')?.scrollIntoView());
            }} />
            <CareerMatch english={english} />
            <SalaryExplorer jobs={jobs} english={english} />
            <div className="mt-7 flex gap-2 overflow-x-auto pb-2">{(Object.keys(categoryLabels) as Category[]).map((key) => <button key={key} type="button" aria-pressed={category === key} onClick={() => setCategory(key)} className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold ${category === key ? 'border-primary bg-primary text-white' : 'border-line bg-surface text-muted hover:text-fg'}`}>{categoryLabels[key]}</button>)}</div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div role="group" aria-label={copyText("Cách hiển thị việc làm","Job view")} className="inline-flex rounded-xl border border-line bg-surface p-1">
                {[copyText("Thẻ việc làm","Job cards"), copyText("Danh sách gọn","Compact list")].map((label, index) => <button key={label} type="button" aria-pressed={compactJobs === Boolean(index)}
                  onClick={() => setCompactJobs(Boolean(index))}
                  className={'min-h-10 rounded-lg px-3 text-sm font-semibold ' + (compactJobs === Boolean(index) ? 'bg-primary/10 text-primary' : 'text-muted hover:text-fg')}>{label}</button>)}
              </div>
              <button type="button" aria-pressed={savedOnly} onClick={() => setSavedOnly((current) => !current)} className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition ${savedOnly ? 'border-primary bg-primary/10 text-primary' : 'border-line bg-surface text-muted hover:text-fg'}`}><Bookmark size={15} aria-hidden="true" /> {t("Vị trí đã lưu", "Saved jobs")} <span>({savedJobIds.length})</span></button></div>
            {loadError && !!lastListings.length && <details className="mt-4">
              <summary>{t('Vị trí đã tải trước đó · Chưa xác minh còn tuyển','Previously loaded roles · Availability unknown')}</summary>
              <ul>{lastListings.map((title,index)=><li key={index}>{title}</li>)}</ul>
            </details>}
            {loadError && <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{t("Không tải được danh sách việc làm. Vui lòng tải lại trang sau.", "Unable to load job listings.")}</div>}
            {!loading && !loadError && <p role="status" aria-live="polite" className="mt-5 text-sm text-muted">{visibleJobs.length} {t("vị trí phù hợp", "matches")}{jobs.length !== visibleJobs.length ? ` trên tổng ${jobs.length} vị trí đang mở` : ''}.</p>}
            {loading ? (
              <div aria-hidden="true" className="mt-8 grid gap-4 md:grid-cols-2"><div className="h-52 rounded-2xl bg-surface-2 motion-safe:animate-pulse" /><div className="h-52 rounded-2xl bg-surface-2 motion-safe:animate-pulse" /></div>
            ) : visibleJobs.length ? (
              <div className={compactJobs ? 'mt-6 divide-y divide-line rounded-2xl border border-line bg-surface' : 'mt-6 grid gap-4 lg:grid-cols-2'}>
                {visibleJobs.map((job) => {
                  const selected = compareIds.includes(job._id);
                  const compareFull = compareIds.length >= 3 && !selected;
                  const saved = savedJobIds.includes(job._id);
                  return <article key={job._id} className={compactJobs ? 'min-w-0 space-y-2 p-4 [overflow-wrap:anywhere]' : 'min-w-0 rounded-2xl border border-line bg-surface p-5 sm:p-6 transition hover:border-primary/35 [overflow-wrap:anywhere]'}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0"><p className="flex flex-wrap items-center gap-2 text-xs font-medium text-primary">
                        <span className="grid size-8 place-items-center rounded-xl bg-primary/10">{job.departmentId?.code?.slice(0, 3) || <Users size={15} />}</span>
                        {job.createdAt && <time dateTime={job.createdAt}>{new Date(job.createdAt).toLocaleDateString(english ? 'en-GB' : 'vi-VN')}</time>}{job.departmentId?.name || 'PeopleInsight AI'}</p><h3 className="mt-2 text-xl font-semibold tracking-tight">{job.title}</h3></div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button type="button" onClick={() => setSavedJobIds((current) => saved ? current.filter((id) => id !== job._id) : [...current, job._id].slice(-100))} aria-pressed={saved} aria-label={`${saved ? copyText("Bỏ lưu vị trí","Unsave job") : copyText("Lưu vị trí","Save job")} ${job.title}`} className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${saved ? 'border-primary bg-primary/10 text-primary' : 'border-line text-muted hover:text-fg'}`}><Bookmark size={14} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" /><span>{saved ? copyText("Đã lưu","Saved") : copyText("Lưu vị trí","Save job")}</span></button>
                        <button type="button" onClick={() => toggleCompare(job._id)} aria-pressed={selected} title={compareFull ? copyText("Bạn chỉ có thể so sánh tối đa 3 vị trí","Compare up to three jobs.") : undefined} className={`min-h-10 rounded-lg border px-3 py-2 text-xs font-semibold ${selected ? 'border-primary bg-primary/10 text-primary' : compareFull ? 'cursor-help border-line text-muted/70' : 'border-line text-muted hover:text-fg'}`}>{selected ? <><Check size={14} className="mr-1 inline" /> {t("Đã chọn", "Selected")}</> : copyText("So sánh","Compare")}</button>
                      </div>
                    </div>
                    {compactJobs ? <p className="text-xs text-muted">{job.requirements?.skills?.slice(0, 5).join(' · ')}</p> : <>
                    <p className="mt-4 line-clamp-3 text-sm leading-6 text-muted">{job.jobDescription}</p>
                    <div className="mt-4 flex flex-wrap gap-2">{(job.requirements?.skills || []).slice(0, 5).map((skill) => <span key={skill} className="rounded-md bg-surface-2 px-2 py-1 text-xs text-muted">{skill}</span>)}</div>

                    </>}
                    <div className={compactJobs ? 'flex flex-wrap items-center justify-between gap-2' : 'mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-surface-2/60 p-3'}>
                      <div className={compactJobs ? 'flex min-w-0 flex-wrap gap-x-4 gap-y-2 text-xs text-muted' : 'min-w-0 space-y-1 text-xs text-muted'}>
                        <p className="inline-flex min-w-0 items-center gap-1.5 [overflow-wrap:anywhere]"><MapPin className="shrink-0" size={14} /> {job.workDetails?.location || copyText("Chưa công bố nơi làm việc","Location undisclosed")}</p>
                        <p>{workModeLabel(job.workDetails?.mode)}</p>
                        <p className="inline-flex items-center gap-1.5"><Briefcase size={14} /> {job.salaryRange?.min != null && job.salaryRange?.max != null ? `${formatVND(job.salaryRange.min)} – ${formatVND(job.salaryRange.max)}` : copyText("Thu nhập chưa công bố","Salary undisclosed")}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button className="min-h-11 text-sm font-medium text-primary" onClick={() => { rememberRole(job._id); setDetail(job); }}>{t('Xem chi tiết vị trí','Quick view')} ↗</button>
                        <Link to={`/careers/${buildJobSlug(job)}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg transition hover:border-primary/40 hover:text-primary">{t('Trang chi tiết','Job page')} <ArrowUpRight size={14} /></Link>
                        <button type="button" onClick={() => openApplication(job)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:brightness-105">{t('Ứng tuyển','Apply')} <ArrowRight size={15} /></button>
                      </div>
                    </div>
                  </article>;
                })}
              </div>
            ) : (
              <div className="mt-8 rounded-2xl border border-dashed border-line p-10 text-center">
                <Briefcase size={24} className="mx-auto text-muted" />
                <p className="mt-3 font-medium">{savedOnly && savedJobIds.length === 0 ? copyText("Bạn chưa lưu vị trí nào.","No saved jobs yet.") : copyText("Không có vị trí khớp bộ lọc.","No roles match your filters.")}</p>
                <p className="mt-1 text-sm text-muted">{savedOnly && savedJobIds.length === 0 ? copyText("Dùng nút “Lưu vị trí” trên thẻ công việc để tạo danh sách của bạn.","Select Save job on a role to build your list.") : copyText("Thử một từ khóa hoặc lĩnh vực khác.","Try another keyword or category.")}</p>
                <button type="button" onClick={() => { setKeyword(''); setCategory('ALL'); setInterest('ALL'); setExperienceLevel(''); setSavedOnly(false); }} className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-white">{savedOnly ? copyText("Xem tất cả vị trí","See all jobs") : copyText("Xóa bộ lọc","Clear filters")}</button>
              </div>
            )}

            {!!compareIds.length && <div className="sticky bottom-4 z-20 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-surface p-4">
              <div className="min-w-0 flex-1 basis-64">
                <div className="flex gap-1 overflow-x-auto pb-1">
                  {comparedJobs.map(job => <button key={job._id} type="button" onClick={() => toggleCompare(job._id)}
                    aria-label={copyText("Bỏ so sánh ","Remove from comparison ") + job.title} title={job.title}
                    className="inline-flex min-h-10 min-w-0 max-w-44 flex-1 items-center justify-between gap-1 rounded-lg bg-primary/10 px-2 text-xs font-semibold text-primary">
                    <span className="truncate">{job.title}</span><span aria-hidden="true">×</span>
                  </button>)}
                </div>
                <span className="text-sm font-medium">{t("Đã chọn", "Selected")} {compareIds.length}{t("/3 vị trí để so sánh", "/3 jobs to compare")}</span>{compareNotice && <p role="status" aria-live="polite" className="mt-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">{compareNotice}</p>}</div>
              <div className="flex gap-2"><button type="button" onClick={() => { setCompareIds([]); setCompareNotice(''); }} className="rounded-lg border border-line px-3 py-2 text-xs font-medium">{t("Xóa lựa chọn", "Clear selection")}</button>{comparedJobs.length >= 2 ? <a href="#comparison" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white">{t("Xem so sánh", "Compare")}</a> : <span className="self-center text-xs text-muted">{t("Chọn thêm một vị trí", "Select another role")}</span>}</div>
            </div>}

            {comparedJobs.length >= 2 && <div id="comparison" className="mt-10 min-w-0 scroll-mt-24 rounded-2xl border border-line bg-surface p-3 sm:p-7">
              <div className="flex items-center justify-between"><h3 className="text-xl font-semibold">{t("So sánh vị trí", "Compare roles")}</h3><span className="text-xs text-muted">{t("Thông tin theo tin tuyển dụng", "Published job information")}</span></div>
              <p className="mt-3 text-xs text-muted sm:hidden">{t("Vuốt ngang để xem các vị trí.", "Swipe to see more roles.")}</p>
              <div role="region" aria-label={copyText("So sánh công việc","Compare jobs")} tabIndex={0} className="mt-5 overflow-x-auto focus-visible:ring-2 focus-visible:ring-primary"><table aria-label={copyText("So sánh vị trí","Role comparison")} className="w-full min-w-[580px] table-fixed text-left text-sm [overflow-wrap:anywhere]"><thead><tr><th scope="col" className="sticky left-0 w-24 bg-surface py-3 text-xs font-medium text-muted sm:w-36">{t("Tiêu chí", "Criteria")}</th>{comparedJobs.map((job) => <th scope="col" key={job._id} className="p-3 font-semibold"><Link className="underline underline-offset-4" to={'/careers/' + buildJobSlug(job)}>{job.title}</Link></th>)}</tr></thead><tbody>{([
                [copyText("Phòng ban","Department"), (job: JobPosting) => job.departmentId?.name || copyText("Chưa công bố","Undisclosed")],
                [copyText("Hình thức làm việc","Work arrangement"), (job: JobPosting) => workModeLabel(job.workDetails?.mode)],
                [copyText("Nơi làm việc","Location"), (job: JobPosting) => job.workDetails?.location || copyText("Chưa công bố","Undisclosed")],
                [copyText("Kinh nghiệm","Experience"), (job: JobPosting) => {
                  const years = job.requirements?.experienceYears ?? job.requirements?.minYearsOfExp;
                  return years == null ? copyText("Chưa công bố","Undisclosed") : years === 0 ? copyText("Không yêu cầu kinh nghiệm","No experience required") : copyText("Từ ","From ") + years + copyText(" năm"," years");
                }],
                [copyText("Cơ hội phát triển","Growth opportunities"), (job: JobPosting) => job.workDetails?.growth || copyText("Chưa công bố","Undisclosed")],
                [copyText("Thu nhập","Pay"), (job: JobPosting) => job.salaryRange?.min && job.salaryRange?.max ? `${formatVND(job.salaryRange.min)} – ${formatVND(job.salaryRange.max)}` : copyText("Chưa công bố","Undisclosed")],
                [copyText("Kỹ năng","Skills"), (job: JobPosting) => (job.requirements?.skills || []).join(', ') || copyText("Chưa công bố","Undisclosed")],
              ] as Array<[string, (job: JobPosting) => string]>).map(([label, getter]) => <tr key={label} className="border-t border-line"><th scope="row" className="sticky left-0 bg-surface py-3 pr-3 text-xs font-medium text-muted">{label}</th>{comparedJobs.map((job) => <td key={job._id} className="p-3 align-top">{getter(job)}</td>)}</tr>)}</tbody></table></div>
            </div>}
          </div>
        </section>

        {!manageAlert && <div className="mx-auto max-w-7xl px-5 pb-14 lg:px-8"><JobAlert english={english} /></div>}
        <HiringJourney english={english}/>

        {!!careerContent?.benefits?.length && (
          <section id="benefits" aria-labelledby="benefits-title" className="scroll-mt-24 bg-surface py-20 sm:py-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[.15em] text-primary">Benefits &amp; Perks</p>
                  <h2 id="benefits-title" className="mt-3 font-display text-4xl font-semibold tracking-tight">{t("Phúc lợi & đãi ngộ.", "Benefits and rewards")}</h2>
                </div>
                <p className="max-w-md text-sm leading-6 text-muted">{t("Thông tin phúc lợi do doanh nghiệp xác nhận và công bố qua Careers CMS.", "Benefits published by the employer.")}</p>
              </div>
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {careerContent.benefits.map((benefit) => (
                  <details key={benefit.id} className="rounded-2xl border border-line bg-bg p-5">
                    <summary className="cursor-pointer"><img src={`/images/art-v1-6/benefits-concepts/${benefit.icon}.svg`} alt="" width="48" height="48" loading="lazy" decoding="async" className="inline h-12 w-12 rounded-xl object-cover" />
                    <span className="ml-3 text-base font-semibold">{benefit.title}</span></summary>
                    <p className="mt-2 text-sm leading-6 text-muted">{benefit.description}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        )}

        <section id="products" className="scroll-mt-24 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-semibold uppercase tracking-[.15em] text-primary">Product universe</p><h2 className="mt-3 font-display text-4xl font-semibold tracking-tight">{t("Sản phẩm và công nghệ.", "Products and technology")}</h2></div><p className="max-w-md text-sm leading-6 text-muted">{t("Hệ sinh thái công cụ quản trị nhân sự, chấm công sinh trắc học và trợ lý AI của PeopleInsight AI.", "Our HR tools and the teams behind them.")}</p></div>
            <ProductFilm />
            {careerContent?.products?.length ? <div className="mt-8 grid gap-5 md:grid-cols-2">{careerContent.products.map((product) => <article key={product.id} className="min-w-0 overflow-hidden rounded-3xl border border-line bg-surface shadow-sm"><div className="relative overflow-hidden bg-surface-2">{product.imageUrl ? <img src={product.imageUrl} alt={product.title} loading="lazy" decoding="async" className="aspect-[16/9] w-full object-cover" /> : <div className="grid aspect-[16/9] place-items-center bg-[radial-gradient(circle_at_35%_25%,rgba(99,91,255,.2),transparent_45%),linear-gradient(135deg,#F6F8FC,#E7E9FF)]"><Layers3 size={42} className="text-primary" /></div>}</div><div className="p-5 sm:p-6"><p className="text-xs font-semibold uppercase tracking-wide text-primary">{product.category}</p><h3 className="mt-2 text-xl font-semibold">{product.title}</h3><p className="mt-3 text-sm leading-6 text-muted">{product.description}</p><ProductDetails key={product.videoUrl} product={product} />{product.externalUrl && <a href={product.externalUrl} target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary hover:underline">{t("Khám phá sản phẩm", "Explore products")} <ArrowUpRight size={15} /></a>}</div></article>)}</div> : <div className="mt-8 grid gap-4 md:grid-cols-3">{[{ icon: Clock3, title: copyText("Chấm công đa phương thức","Attendance options"), text: copyText("Theo dõi ca làm và lịch sử chấm công trong cùng một luồng.","Track shifts and attendance history.") }, { icon: FileText, title: copyText("Đơn từ có quy trình","Request workflows"), text: copyText("Trạng thái phê duyệt được thể hiện rõ theo vai trò.","Follow approval status at each stage.") }, { icon: Heart, title: copyText("Không gian cho nhân viên","Employee workspace"), text: copyText("Tác vụ cá nhân và thông tin của tôi ở một nơi.","Personal tasks and company updates.") }].map(({ icon: Icon, title, text }) => <article key={title} className="rounded-2xl border border-line bg-surface p-6"><Icon size={20} className="text-primary" /><h3 className="mt-6 font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted">{text}</p><span className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-muted">PeopleInsight AI <Layers3 size={13} /></span></article>)}</div>}
          </div>
        </section>

        <section id="faq" aria-labelledby="faq-title" className="scroll-mt-24 bg-surface py-20 sm:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[.15em] text-primary">FAQ</p>
              <h2 id="faq-title" className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{t("Câu hỏi thường gặp khi ứng tuyển", "Application FAQs")}</h2>
            </div>
            <div className="mt-8 space-y-3">
              {(careerContent?.faqs?.length ? careerContent.faqs : english ? [
                { id: 'cv', question: 'Which file types are supported?', answer: 'Use a PDF, DOC or DOCX up to 10 MB, or provide a secure link.' },
                { id: 'track', question: 'Where can I check my application?', answer: 'Open Applications and verify your email address.' },
                { id: 'ai', question: 'Does AI reject applications?', answer: 'No. Keyword matching helps people review your application.' },
              ] : [
                { id: 'default-cv', question: copyText("Tôi có thể nộp CV ở định dạng nào?","Which CV formats are accepted?"), answer: copyText("Application Studio hỗ trợ kéo-thả hoặc chọn tệp PDF, DOC, DOCX tối đa 10 MB, hoặc cung cấp liên kết HTTPS tới CV/Portfolio của bạn.","Application Studio accepts PDF, DOC and DOCX files up to 10 MB.") },
                { id: 'default-track', question: copyText("Làm thế nào để theo dõi trạng thái hồ sơ sau khi gửi?","How can I track my application?"), answer: copyText("Truy cập Candidate Portal và xác thực qua email đã dùng khi ứng tuyển để xem tiến trình, cập nhật portfolio, tải lịch phỏng vấn (.ics) và kiểm tra camera/micro.","Verify your email in the candidate workspace to track progress, update your portfolio and download your interview calendar.") },
                { id: 'default-ai', question: copyText("Hệ thống có tự động loại hồ sơ bằng AI không?","Does the system automatically reject CVs?"), answer: copyText("Không. Tính năng đối chiếu kỹ năng chỉ so khớp từ khóa hỗ trợ rà soát; đội ngũ tuyển dụng xem xét trực tiếp và đưa ra quyết định.","No. Matching highlights relevant terms for recruiters to review.") },
              ]).map((faq) => (
                <details key={faq.id} className="rounded-2xl border border-line bg-bg px-5 py-4">
                  <summary className="cursor-pointer text-sm font-semibold text-fg">{faq.question}</summary>
                  <p className="mt-3 text-sm leading-6 text-muted">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-bg text-sm text-muted">
        <div className="mx-auto max-w-7xl px-5 pb-36 pt-12 sm:px-6 sm:pb-10 lg:px-8">
          <div className="grid gap-9 sm:grid-cols-2 lg:grid-cols-[1.15fr_.75fr_1.1fr] lg:gap-12">
            <section aria-labelledby="footer-company" className="min-w-0 sm:col-span-2 lg:col-span-1">
              {careerContent?.brand?.logoUrl
                ? <img className="h-8 max-w-full object-contain" src={careerContent.brand.logoUrl} alt="" loading="lazy" />
                : <BrandLogo className="w-48" />}
              <h2 id="footer-company" className="mt-5 font-semibold leading-6 text-fg [overflow-wrap:anywhere]">
                {careerContent?.companyName || 'PeopleInsight AI'}
              </h2>
              <ul className="mt-2">
                {locations.map((office, index) => (
                  <li key={office.locationId || index}>
                    <a className="inline-flex min-h-10 items-start gap-2 py-2 leading-6 transition-colors hover:text-primary"
                      href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(office.name)}
                      target="_blank" rel="noreferrer">
                      <MapPin className="mt-1 shrink-0 text-primary" size={16} aria-hidden="true" />
                      <span className="[overflow-wrap:anywhere]">{office.name}</span>
                      <ArrowUpRight className="mt-1 shrink-0" size={14} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            <nav aria-labelledby="footer-careers">
              <h2 id="footer-careers" className="font-display text-lg font-semibold text-fg">{t('Dành cho ứng viên', 'For candidates')}</h2>
              <ul className="mt-3">
                {[
                  ['#jobs', t('Việc làm đang tuyển', 'Open positions')],
                  ['/candidate-portal', t('Theo dõi hồ sơ', 'Track applications')],
                  ['#job-alert', t('Nhận tin việc làm', 'Job alerts')],
                  ['#faq', t('Câu hỏi thường gặp', 'Frequently asked questions')],
                ].map(([href, label]) => (
                  <li key={href}><a href={href} className="inline-flex min-h-10 items-center transition-colors hover:text-primary">{label}</a></li>
                ))}
              </ul>
            </nav>

            <section aria-labelledby="footer-project">
              <h2 id="footer-project" className="flex items-center gap-2 font-display text-lg font-semibold text-fg">
                <GraduationCap size={21} className="text-primary" aria-hidden="true" />
                {t('Đồ án tốt nghiệp', 'Graduation project')}
              </h2>
              <Link to="/project" className="mt-4 inline-flex min-h-10 items-center gap-2 font-semibold text-primary">{t('Khám phá đồ án', 'Explore the project')} <ArrowUpRight size={16} /></Link>
              <p className="mt-5 leading-6">
                {t('Sinh viên', 'Student')} <strong className="font-semibold text-fg">Nguyễn Anh Tuấn</strong> · K23CNT1
              </p>
              <p className="mt-2 leading-6">{copyText("Trường Đại học Nguyễn Trãi","Nguyen Trai University")}<br />{copyText("Khoa Công nghệ Thông tin &amp; Chuyển đổi số","Faculty of Information Technology and Digital Transformation")}</p>
              <p className="mt-2 leading-6">{t('Giảng viên hướng dẫn', 'Supervisor')} · <span className="text-fg">{copyText("ThS. Lê Trọng Nhất","Le Trong Nhat, MSc")}</span></p>
            </section>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-line pt-5 text-xs sm:pr-52">
            <span>© {new Date().getFullYear()} PeopleInsight AI</span>
            <a href="#top" className="inline-flex min-h-10 items-center gap-1 font-semibold text-primary">
              {t('Lên đầu trang', 'Back to top')} <ArrowUp size={15} aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>

      {detail && <JobDrawer job={detail} english={english} close={() => setDetail(null)} apply={() => {
        setDetail(null);
        openApplication(detail);
      }} />}
      {applicationOpen && selectedJob && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) closeApplication(); }}>
          <section ref={applicationDialogRef} role="dialog" aria-modal="true" aria-labelledby="application-title" className="max-h-[94svh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-surface p-5 sm:rounded-3xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-sm font-semibold text-primary">Application Studio</p><h2 id="application-title" className="mt-2 text-2xl font-semibold">{selectedJob.title}</h2></div>
              <button type="button" disabled={submitting} onClick={closeApplication} aria-label={copyText("Đóng cửa sổ ứng tuyển","Close application window")} className="grid h-10 w-10 place-items-center rounded-xl border border-line"><X size={18} /></button>
            </div>
            {draftNotice && !applicationMessage && <p role="status" className="mt-4 rounded-xl bg-primary/5 p-3 text-sm text-muted">{draftNotice}</p>}
            {applicationMessage ? (
              <div data-application-result tabIndex={-1} role={applicationSuccess ? 'status' : 'alert'} className={`mt-8 rounded-2xl border p-6 text-center ${applicationSuccess ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'}`}>
                {applicationSuccess ? <CheckCircle2 size={30} className="mx-auto" /> : <X size={30} className="mx-auto" />}
                <p className="mt-3 text-sm font-medium">{applicationMessage}</p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  {applicationSuccess && <a href="/candidate-portal" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white">{t("Theo dõi hồ sơ", "Track application")} <ArrowRight size={16} aria-hidden="true" /></a>}
                  {!applicationSuccess && <button type="button" onClick={() => setApplicationMessage('')} className="min-h-11 rounded-xl border border-current px-4 py-2 text-sm font-semibold">{t("Giữ hồ sơ và thử lại", "Keep application and retry")}</button>}
                  <button type="button" onClick={closeApplication} className="min-h-11 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white">{applicationSuccess ? copyText("Đóng","Close") : copyText("Đóng biểu mẫu","Close form")}</button>
                </div>
              </div>
            ) : (
              <>
                <div className="mt-6 grid grid-cols-3 gap-2">{[t('Thông tin','Details'),t('CV & kỹ năng','CV and skills'),t('Xác nhận','Review')].map((label, index) => <div key={label} tabIndex={-1} aria-current={step === index + 1 ? 'step' : undefined} className={`rounded-xl px-3 py-2 text-center text-xs font-medium ${step === index + 1 ? 'bg-primary text-white' : 'bg-surface-2 text-muted'}`}>{String(index + 1).padStart(2, '0')} · {label}</div>)}</div>
                <form className="mt-6 space-y-4" onSubmit={handleApplicationSubmit}>
                  {step === 1 && <div className="grid gap-4 sm:grid-cols-2">
                    <label className="text-sm font-medium">{t("Họ và tên", "Full name")}<input required value={fullName} onChange={(event) => setFullName(event.target.value)} className="app-input mt-2" autoComplete="name" /></label>
                    <label className="text-sm font-medium">Email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="app-input mt-2" autoComplete="email" /></label>
                    <label className="text-sm font-medium">{t("Số điện thoại", "Phone number")}<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="app-input mt-2" autoComplete="tel" /></label>
                    <label className="text-sm font-medium">{t("Liên kết CV (PDF) hoặc portfolio", "CV (PDF) or portfolio link")}
                      <input type="url" value={cvUrl} onChange={(event) => { setCvUrl(event.target.value); if (event.target.value.startsWith('https://') || event.target.value.startsWith('http://')) setCvError(''); }} placeholder="https://" className="app-input mt-2" />
                      <span className="mt-1 block text-xs text-muted">{cvUrl && !isValidHttpsUrl(cvUrl) ? copyText("Nhập liên kết HTTPS hợp lệ hoặc để trống để tải tệp ở bước sau.","Enter a valid HTTPS link") : copyText("Có thể tải tệp CV ở bước kế tiếp.","You can upload your CV in the next step.")}</span>
                    </label>
                  </div>}

                  {step === 2 && <div className="space-y-4">
                    <label htmlFor="application-cv" onDragOver={(event) => { event.preventDefault(); setCvDropActive(true); }} onDragLeave={() => setCvDropActive(false)} onDrop={(event) => { event.preventDefault(); setCvDropActive(false); selectCvFile(event.dataTransfer.files[0]); }} className={`block cursor-pointer focus-within:ring-2 focus-within:ring-primary rounded-2xl border border-dashed p-6 text-center transition ${cvDropActive ? 'border-primary bg-primary/10' : 'border-primary/40 bg-primary/[.03]'}`}>
                      <FileText className="mx-auto text-primary" />
                      <span className="mt-2 block text-sm font-semibold">{cvFile?.name || copyText("Kéo CV vào đây hoặc chọn từ thiết bị","Drop your CV here or select a file")}</span>
                      <span className="mt-1 block text-xs text-muted">{t("PDF, DOC hoặc DOCX · tối đa 10 MB. Smart Fill gửi tệp tạm để trích xuất; tệp chỉ lưu khi bạn gửi hồ sơ.", "PDF, DOC or DOCX · 10 MB max")}</span>
                      <input id="application-cv" type="file" accept=".pdf,.doc,.docx,application/pdf" className="sr-only" onChange={(event) => selectCvFile(event.target.files?.[0])} />
                    </label>
                    {cvPreviewUrl && <details open className="rounded-xl border border-line bg-surface p-3"><summary className="cursor-pointer text-sm font-semibold">{t("Xem trước CV PDF", "Preview PDF")}</summary><iframe title={copyText("Bản xem trước CV PDF","PDF preview")} src={cvPreviewUrl} className="mt-3 h-[48svh] min-h-64 w-full rounded-lg border border-line" /><p className="mt-2 text-xs text-muted">{t("Bản xem trước được mở tạm trên thiết bị này.", "The preview opens locally on this device.")}</p></details>}
                    {cvFile && !cvPreviewUrl && <p className="rounded-lg bg-surface-2 p-3 text-xs text-muted">{t("Đã chọn", "Selected")} {cvFile.name}{t(". Trình duyệt không hỗ trợ xem trước định dạng này; bạn có thể thay tệp hoặc tiếp tục.", ". Preview unsupported for this file type.")}</p>}
                    {cvError && <p role="alert" className="text-sm text-rose-700">{cvError}</p>}
                    {cvFile && <div className="rounded-xl border border-primary/20 bg-primary/[.03] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div><p className="text-sm font-semibold">{t("Smart Fill · Gợi ý từ CV", "Smart Fill · CV suggestions")}</p><p className="mt-1 text-xs text-muted">{t("CV được gửi tạm để trích xuất và không được Smart Fill lưu. Hãy kiểm tra trước khi áp dụng.", "Your CV is processed temporarily. Check all suggestions before submitting.")}</p></div>
                        <button type="button" onClick={() => void runSmartFill()} disabled={smartFillLoading} className="min-h-10 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{smartFillLoading ? copyText("Đang đọc CV…","Reading CV…") : copyText("Đọc CV và gợi ý","Read CV and suggest details")}</button>
                      </div>
                      {smartFillError && <p role="alert" className="mt-3 text-sm text-rose-700">{smartFillError}</p>}
                      {smartFillSuggestions && <div className="mt-3 rounded-lg bg-surface p-3">
                        <p className="text-xs leading-5 text-muted">{[smartFillSuggestions.fullName, smartFillSuggestions.email, smartFillSuggestions.phone, ...(smartFillSuggestions.skills.length ? [`Kỹ năng khớp: ${smartFillSuggestions.skills.join(', ')}`] : [])].filter(Boolean).join(' · ') || copyText("Không tìm thấy thông tin phù hợp.","No details found.")}</p>
                        <button type="button" onClick={applySmartFill} disabled={!smartFillSuggestions.fullName && !smartFillSuggestions.email && !smartFillSuggestions.phone && !smartFillSuggestions.skills.length} className="mt-3 min-h-10 rounded-lg border border-primary px-3 py-2 text-sm font-semibold text-primary disabled:opacity-50">{t("Áp dụng gợi ý để kiểm tra", "Review suggestions")}</button>
                      </div>}
                    </div>}
                    {smartFillSuggestions && <div className="rounded-xl border border-line bg-surface-2 p-4">
                      <p className="text-sm font-semibold">{t("CV Assistant · Checklist rà soát", "CV Assistant · Review checklist")}</p>
                      <p className="mt-1 text-xs text-muted">{t("Đối chiếu từ khóa trong CV, không phải đánh giá năng lực. Hãy chỉ bổ sung điều đúng với kinh nghiệm của bạn.", "Keyword matches do not determine qualifications.")}</p>
                      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">{smartFillNotes.map((note, idx) => <li key={`${idx}-${note}`}>{note}</li>)}</ul>
                    </div>}
                    <section aria-labelledby="application-portfolio-links-title" className="rounded-xl border border-line p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div><h3 id="application-portfolio-links-title" className="text-sm font-semibold">{t("Portfolio & sản phẩm", "Portfolio and work samples")}</h3><p className="mt-1 text-xs text-muted">{t("Thêm tối đa 10 liên kết HTTPS: GitHub, video, website hoặc sản phẩm. Không bắt buộc.", "Add up to 10 HTTPS links.")}</p></div>
                        <button type="button" disabled={portfolioLinks.length >= 10} onClick={() => setPortfolioLinks((current) => [...current, { label: '', type: 'OTHER', url: '' }])} className="min-h-9 rounded-lg bg-surface-2 px-3 text-xs font-semibold">{t("Thêm liên kết", "Add link")}</button>
                      </div>
                      {portfolioLinks.map((link, index) => <div key={index} className="mt-3 grid gap-2 rounded-lg bg-surface-2 p-3 sm:grid-cols-3">
                        <label className="text-xs font-medium">{t("Tên liên kết", "Link title")}<input aria-label={`Tên portfolio ${index + 1}`} maxLength={120} value={link.label} onChange={(event) => setPortfolioLinks((current) => current.map((item, idx) => idx === index ? { ...item, label: event.target.value } : item))} placeholder="GitHub" className="app-input mt-1" /></label>
                        <label className="text-xs font-medium">{t("Loại", "Type")}<select aria-label={`Loại portfolio ${index + 1}`} value={link.type} onChange={(event) => setPortfolioLinks((current) => current.map((item, idx) => idx === index ? { ...item, type: event.target.value as PortfolioLink['type'] } : item))} className="app-input mt-1"><option value="WEBSITE">Website</option><option value="GITHUB">GitHub</option><option value="VIDEO">Video</option><option value="PRODUCT">{t('Sản phẩm', 'Products')}</option><option value="OTHER">{t("Khác", "Other")}</option></select></label>
                        <div className="flex items-end gap-2">
                          <label className="min-w-0 flex-1 text-xs font-medium">HTTPS URL<input aria-label={`URL portfolio ${index + 1}`} type="url" maxLength={1200} value={link.url} onChange={(event) => setPortfolioLinks((current) => current.map((item, idx) => idx === index ? { ...item, url: event.target.value } : item))} placeholder="https://" className="app-input mt-1" /></label>
                          <button type="button" aria-label={`Xóa liên kết portfolio ${index + 1}`} onClick={() => setPortfolioLinks((current) => current.filter((_, idx) => idx !== index))} className="min-h-10 rounded-lg border border-line px-3 text-xs font-semibold">{t("Xóa", "Remove")}</button>
                        </div>
                      </div>)}
                      {!portfolioLinksValid && <p role="status" className="text-sm text-danger">{t("Nhập tên và địa chỉ HTTPS hợp lệ cho từng liên kết hoặc xóa dòng chưa dùng.", "Enter a valid title and HTTPS address.")}</p>}
                    </section>
                    <label className="block text-sm font-medium">{t("Kỹ năng liên quan", "Relevant skills")}<input value={skills} onChange={(event) => setSkills(event.target.value)} className="app-input mt-2" placeholder="React, TypeScript…" /></label>
                    <label className="block text-sm font-medium">{t("Giới thiệu ngắn", "Short introduction")}<textarea value={summary} onChange={(event) => setSummary(event.target.value)} rows={3} className="app-input mt-2" /></label>
                  </div>}

                  {step === 3 && <div className="rounded-2xl bg-surface-2 p-5 text-sm">
                    <h3 className="font-semibold">{t("Kiểm tra hồ sơ trước khi gửi", "Review your application")}</h3>
                    <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div><dt className="text-xs text-muted">{t("Ứng viên", "Candidate")}</dt><dd className="mt-1 font-medium">{fullName}</dd></div>
                      <div><dt className="text-xs text-muted">Email</dt><dd className="mt-1 font-medium">{email}</dd></div>
                      <div><dt className="text-xs text-muted">CV</dt><dd className="mt-1 break-all font-medium">{cvFile?.name || cvUrl || copyText("Chưa có","Not available")}</dd></div>
                      <div><dt className="text-xs text-muted">{t("Vị trí", "Position")}</dt><dd className="mt-1 font-medium">{selectedJob.title}</dd></div>
                      <div><dt className="text-xs text-muted">{t("Điện thoại", "Phone")}</dt><dd className="mt-1 font-medium">{phone || copyText("Chưa cung cấp","Not provided")}</dd></div>
                      <div><dt className="text-xs text-muted">{t("Kỹ năng", "Skills")}</dt><dd className="mt-1 break-words font-medium">{skills || copyText("Chưa cung cấp","Not provided")}</dd></div>
                      <div className="sm:col-span-2"><dt className="text-xs text-muted">{t("Portfolio & sản phẩm", "Portfolio and work samples")}</dt><dd className="mt-1 font-medium">{portfolioLinks.filter((link) => link.label.trim() && /^https:\/\//i.test(link.url)).map((link) => link.label).join(', ') || copyText("Chưa cung cấp","Not provided")}</dd></div>
                      <div className="sm:col-span-2"><dt className="text-xs text-muted">{t("Giới thiệu", "Introduction")}</dt><dd className="mt-1 whitespace-pre-wrap font-medium">{summary || copyText("Chưa cung cấp","Not provided")}</dd></div>
                    </dl>
                    <p className="mt-5 text-xs leading-5 text-muted">{t("Thông tin sẽ được chuyển đến hệ thống tuyển dụng để xem xét cho vị trí đã chọn.", "Your details will be sent to the recruitment team.")}</p>
                    <p className="mt-2 rounded-xl border border-line bg-surface px-3 py-2.5 text-xs leading-5 text-muted">{t("Hệ thống có thể so khớp các cụm kỹ năng đã cấu hình với nội dung bạn cung cấp và CV trích xuất được. Đây chỉ là đối chiếu từ khóa, không xác nhận năng lực hoặc quyết định tuyển dụng; nhà tuyển dụng sẽ xem xét hồ sơ.", "The system can highlight relevant phrases. People make the final decision.")}</p>
                  </div>}

                  {step === 2 && !step1Valid && <p role="alert">{t("Quay lại để kiểm tra họ tên, email và liên kết CV.", "Review your contact details before submitting.")}</p>}
                  <div className="flex flex-wrap justify-between gap-2 border-t border-line pt-4">
                    <button type="button" disabled={submitting} onClick={() => step === 1 ? closeApplication() : setStep(step - 1)} className="rounded-xl border border-line px-4 py-2.5 text-sm font-medium">{step === 1 ? copyText("Hủy","Cancel") : copyText("Quay lại","Back")}</button>
                    <button type="button" disabled={submitting} onClick={saveDraft} className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold">{t("Lưu bản nháp", "Save draft")}</button>
                    {step < 3 ? (
                      <button type="submit" disabled={!canContinue} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{t("Tiếp tục", "Continue")} <ArrowRight size={15} className="ml-1 inline" /></button>
                    ) : (
                      <button type="submit" disabled={submitting || !canSubmit} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{submitting ? copyText("Đang gửi…","Submitting…") : copyText("Gửi hồ sơ","Submit application")}</button>
                    )}
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      )}
      <CareerAssistantWidget english={english} hideLauncher={mascotVisible} visible={assistantOpen} onVisibleChange={setAssistantOpen} />
    </div>
  );
};

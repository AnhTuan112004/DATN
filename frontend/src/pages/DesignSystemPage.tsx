/**
 * [Hệ thống Giao diện] Trang tra cứu hệ thống thiết kế (Design System V1.6): bảng màu, kiểu chữ, bộ minh họa và thành phần giao diện chuẩn.
 * @author nat
 */
import React, { useMemo, useState } from 'react';
import {
  Activity, BadgeCheck, Bell, BookOpenText, BriefcaseBusiness, Building2, CalendarClock, CalendarDays, ChartNoAxesCombined,
  Check, CheckCircle2, CircleAlert, CircleDollarSign, ClipboardCheck, ContactRound, FileCheck2, FileText,
  Fingerprint, GraduationCap, HandHeart, Handshake, Layers3, LoaderCircle, MapPin,
  MessageSquareText, Network, ScrollText, ShieldCheck, Search, Sparkles,
  UserRoundCheck, Users, Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { THEME_OPTIONS } from '../components/common/ThemeToggle';
import { PeopleAIOrb, PeopleAIOrbState } from '../components/common/PeopleAIOrb';
import { editorialPhotos } from '../components/careers/editorialPhotos';
import { BrandWallpaper } from '../components/common/BrandWallpaper';
import { PEOPLE_AI_MASCOT_POSES, PeopleAIMascot } from '../components/common/PeopleAIMascot';
import { EmptyState, SkeletonBlock } from '../components/common/UiStates';
import { departmentWorlds, DepartmentIllustration } from '../components/careers/DepartmentIllustration';
import { onboardingSteps, OnboardingArtwork } from '../components/common/OnboardingArtwork';
import { careerHeroArtworks, CareerHeroArtwork } from '../components/careers/CareerHeroArtwork';
import { FeatureIllustration } from '../components/common/FeatureIllustration';
import { CampaignBannerComposer } from '../components/careers/CampaignBannerComposer';
import { GlbModelPreviewModal } from '../components/careers/GlbModelPreviewModal';
import { LottieAnimationPreview } from '../components/common/LottieAnimationPreview';
import businessIconCatalog from '../data/px18-business-icons.json';
import lottieAssetCatalog from '../data/px18-lottie-assets.json';

const assets = businessIconCatalog.map((asset) => ({ ...asset, src: `/images/px18/business-icons/${asset.id}.svg` }));

const logoVariants = [
  { id: 'logo-horizontal-light', title: 'Logo ngang · nền sáng', surface: 'bg-white' },
  { id: 'logo-horizontal-dark', title: 'Logo ngang · nền tối', surface: 'bg-[#111735]' },
  { id: 'logo-stacked-light', title: 'Logo dọc · nền sáng', surface: 'bg-white' },
  { id: 'logo-stacked-dark', title: 'Logo dọc · nền tối', surface: 'bg-[#111735]' },
  { id: 'logo-mark-color', title: 'Biểu trưng Pulse · màu', surface: 'bg-white' },
  { id: 'logo-mark-monochrome', title: 'Biểu trưng Pulse · đơn sắc', surface: 'bg-white' },
];

const px18Groups = [
  ['64', 'Icon nghiệp vụ SVG'], ['24', 'Icon nghiệp vụ 3D GLB'], ['20', 'Minh họa chức năng'],
  ['15', 'Empty State'], ['8', 'Trạng thái PeopleAI'], ['12', 'Nền thương hiệu'],
  ['6', 'Biến thể logo'], ['10', 'Onboarding'], ['16', 'Lottie animation'],
];

const orbStates: Array<{ state: PeopleAIOrbState; label: string }> = [
  { state: 'idle', label: 'Chờ' },
  { state: 'listening', label: 'Lắng nghe' },
  { state: 'thinking', label: 'Suy nghĩ' },
  { state: 'responding', label: 'Trả lời' },
  { state: 'success', label: 'Hoàn thành' },
  { state: 'error', label: 'Lỗi' },
  { state: 'offline', label: 'Ngoại tuyến' },
  { state: 'connected', label: 'Đang kết nối' },
];

const illustrationAssets: Array<{ name: string; icon: LucideIcon }> = [
  { name: 'Nhân sự', icon: Users }, { name: 'Lịch', icon: CalendarDays },
  { name: 'Bảng lương', icon: Wallet }, { name: 'Tuyển dụng', icon: BriefcaseBusiness },
  { name: 'Tài liệu', icon: FileText }, { name: 'AI', icon: Sparkles },
  { name: 'Chấm công', icon: Fingerprint }, { name: 'Thông báo', icon: Bell },
  { name: 'Phân tích', icon: ChartNoAxesCombined }, { name: 'Phòng ban', icon: Building2 },
  { name: 'Cài đặt', icon: Check }, { name: 'Bảo mật', icon: ShieldCheck },
  { name: 'Hợp đồng', icon: FileCheck2 }, { name: 'Đào tạo', icon: GraduationCap },
  { name: 'Onboarding', icon: BookOpenText }, { name: 'Phúc lợi', icon: HandHeart },
  { name: 'Danh tính nhân viên', icon: BadgeCheck }, { name: 'Hồ sơ ứng viên', icon: ContactRound },
  { name: 'Phỏng vấn', icon: CalendarClock }, { name: 'Khảo sát', icon: MessageSquareText },
  { name: 'Sơ đồ tổ chức', icon: Network }, { name: 'Rà soát chính sách', icon: ScrollText },
  { name: 'Kết nối nhân sự', icon: Handshake }, { name: 'Phê duyệt nhân sự', icon: UserRoundCheck },
];

const emptyStateSamples: Array<{ title: string; description: string; action: string; icon: LucideIcon }> = [
  { title: 'Hộp thư trống', description: 'Thông báo mới sẽ xuất hiện tại đây.', action: 'Xem tùy chọn thông báo', icon: Bell },
  { title: 'Chưa có tài liệu', description: 'Thêm nội dung được duyệt để nhân viên tra cứu.', action: 'Mở kho tri thức', icon: FileText },
  { title: 'Không tìm thấy', description: 'Thử từ khóa khác hoặc bỏ bớt điều kiện lọc.', action: 'Xóa bộ lọc', icon: Search },
  { title: 'Chưa có lịch', description: 'Các cuộc hẹn sẽ xuất hiện khi được gửi đến bạn.', action: 'Xem lịch của tôi', icon: CalendarDays },
  { title: 'Đã hoàn tất', description: 'Thao tác đã được ghi nhận thành công.', action: 'Tiếp tục', icon: CheckCircle2 },
  { title: 'Mất kết nối', description: 'Không thể tải dữ liệu. Kiểm tra mạng rồi thử lại.', action: 'Thử tải lại', icon: CircleAlert },
  { title: 'Chưa có ứng viên', description: 'Ứng viên sẽ xuất hiện khi có hồ sơ phù hợp.', action: 'Xem tin tuyển dụng', icon: ContactRound },
  { title: 'Chưa có khảo sát', description: 'Khảo sát được chia sẻ sẽ hiển thị trong danh sách.', action: 'Xem khảo sát', icon: MessageSquareText },
  { title: 'Chưa có yêu cầu nghỉ', description: 'Các đơn nghỉ phép của bạn sẽ được liệt kê tại đây.', action: 'Tạo yêu cầu', icon: CalendarClock },
  { title: 'Chưa có bảng lương', description: 'Phiếu lương sẽ xuất hiện sau khi kỳ lương được chốt.', action: 'Xem kỳ lương', icon: Wallet },
  { title: 'Chưa có nhân sự', description: 'Thêm thành viên để bắt đầu xây dựng đội ngũ.', action: 'Mở danh sách nhân sự', icon: Users },
  { title: 'Chưa có phòng ban', description: 'Tạo cấu trúc phòng ban cho doanh nghiệp.', action: 'Xem tổ chức', icon: Building2 },
  { title: 'Chưa có khóa đào tạo', description: 'Nội dung học tập được giao sẽ hiện ở đây.', action: 'Mở đào tạo', icon: GraduationCap },
  { title: 'Chưa có phê duyệt', description: 'Yêu cầu cần bạn xử lý sẽ xuất hiện tại đây.', action: 'Tải lại danh sách', icon: ClipboardCheck },
  { title: 'Chưa có địa điểm', description: 'Địa điểm làm việc giúp thiết lập chấm công chính xác.', action: 'Xem địa điểm', icon: MapPin },
  { title: 'Chưa có chính sách', description: 'Tài liệu đã duyệt sẽ hiển thị trong kho tri thức.', action: 'Mở kho chính sách', icon: ScrollText },
];

const feedbackSamples: Array<{ title: string; description: string; icon: LucideIcon; tone: 'success' | 'warning' | 'info' }> = [
  { title: 'Hồ sơ đã lưu', description: 'Thông tin nhân sự được cập nhật.', icon: CheckCircle2, tone: 'success' },
  { title: 'Ứng tuyển hoàn tất', description: 'Hồ sơ đã được gửi đến nhà tuyển dụng.', icon: BadgeCheck, tone: 'success' },
  { title: 'Đơn đã phê duyệt', description: 'Yêu cầu nghỉ phép được chấp thuận.', icon: ClipboardCheck, tone: 'success' },
  { title: 'Kỳ lương đã chốt', description: 'Bảng lương sẵn sàng để xem.', icon: CircleDollarSign, tone: 'success' },
  { title: 'Lịch phỏng vấn đã gửi', description: 'Ứng viên nhận được lời mời.', icon: CalendarClock, tone: 'success' },
  { title: 'Tài liệu đã xác minh', description: 'Chính sách đã qua bước rà soát.', icon: FileCheck2, tone: 'success' },
  { title: 'Thiếu thông tin', description: 'Bổ sung trường bắt buộc trước khi gửi.', icon: CircleAlert, tone: 'warning' },
  { title: 'Sắp đến hạn', description: 'Có yêu cầu đang chờ bạn xử lý.', icon: Bell, tone: 'warning' },
  { title: 'Cần đồng bộ lại', description: 'Dữ liệu mới chưa được cập nhật.', icon: Activity, tone: 'warning' },
  { title: 'Thay đổi quyền truy cập', description: 'Xác nhận vai trò trước khi tiếp tục.', icon: ShieldCheck, tone: 'warning' },
  { title: 'Đã ghi nhận góp ý', description: 'Phản hồi được lưu ẩn danh.', icon: MessageSquareText, tone: 'info' },
  { title: 'Đã thêm nhân sự', description: 'Thành viên mới xuất hiện trong danh sách.', icon: UserRoundCheck, tone: 'info' },
];

const wallpaperSamples = [
  { variant: 'midnight' as const, title: 'Midnight AI', foreground: 'text-white' },
  { variant: 'cloud' as const, title: 'Cloud White', foreground: 'text-slate-900' },
  { variant: 'lavender' as const, title: 'Lavender Flow', foreground: 'text-slate-900' },
  { variant: 'ocean' as const, title: 'Ocean Signal', foreground: 'text-white' },
  { variant: 'teal' as const, title: 'Teal Intelligence', foreground: 'text-white' },
  { variant: 'rose' as const, title: 'Rose People', foreground: 'text-white' },
  { variant: 'amber' as const, title: 'Amber Insight', foreground: 'text-white' },
  { variant: 'forest' as const, title: 'Forest Wellness', foreground: 'text-white' },
  { variant: 'ice' as const, title: 'Ice Workspace', foreground: 'text-slate-900' },
  { variant: 'plum' as const, title: 'Plum Studio', foreground: 'text-white' },
  { variant: 'coral' as const, title: 'Coral Careers', foreground: 'text-white' },
  { variant: 'sky' as const, title: 'Sky Analytics', foreground: 'text-white' },
];

const wallpaperSurfaces: Record<(typeof wallpaperSamples)[number]['variant'], string> = {
  midnight: 'bg-[#111735]', cloud: 'bg-[#F6F8FC]', lavender: 'bg-[#E6E2FB]', ocean: 'bg-[#153A65]', teal: 'bg-[#164D56]',
  rose: 'bg-[#62334F]', amber: 'bg-[#5D4827]', forest: 'bg-[#214B43]', ice: 'bg-[#E8F7FB]', plum: 'bg-[#3B2C66]', coral: 'bg-[#633D49]', sky: 'bg-[#32466F]',
};

const orbPalettes = [
  ['#B7A7FF', '#6654D9', '#28245C'], ['#A7F0FF', '#4A9DB8', '#183C62'],
  ['#A7F2D8', '#4DAA98', '#184B53'],
];

const IllustrationSphere: React.FC<{ icon: LucideIcon; index: number; size?: 'sm' | 'md' }> = ({ icon: Icon, index, size = 'md' }) => {
  const palette = orbPalettes[index % orbPalettes.length];
  const dimensions = size === 'sm' ? 'h-14 w-14' : 'h-16 w-16';
  return <span data-ui="peopleai-orb" aria-hidden="true" className={`relative grid ${dimensions} shrink-0 place-items-center rounded-full shadow-[inset_-8px_-9px_14px_rgba(16,24,55,.36),inset_5px_5px_12px_rgba(255,255,255,.52),0_5px_12px_rgba(30,41,90,.16)]`} style={{ background: `radial-gradient(circle at 32% 25%, ${palette[0]} 0%, ${palette[1]} 48%, ${palette[2]} 100%)` }}>{/* taste-skill-ignore: the V1.6 orb concept uses a restrained spherical highlight to distinguish the AI assistant from the PeopleInsight brand mark. */}
    <span className="absolute left-[25%] top-[19%] h-2 w-2 rounded-full bg-white/90 shadow-[0_0_7px_3px_rgba(255,255,255,.52)]" />
    <Icon size={size === 'sm' ? 15 : 17} strokeWidth={2.2} className="mt-1 text-white drop-shadow" /> {/* taste-skill-ignore: slight glyph shadow preserves contrast over the orb highlight. */}
  </span>;
};

const motionTokens = [
  ['Phản hồi nút', '100ms'], ['Hover', '150ms'], ['Tab', '200ms'],
  ['Modal', '250ms'], ['Sidebar', '250ms'], ['Chuyển trang', '300ms'],
  ['Biểu đồ', '500ms'], ['Hero', '800–1200ms'],
];

const motionSamples: Array<{ label: string; effect: string; duration: string; icon: LucideIcon }> = [
  { label: 'Logo reveal', effect: 'logo', duration: '700ms', icon: Sparkles },
  { label: 'AI pulse', effect: 'pulse', duration: '2s', icon: Sparkles },
  { label: 'Neural wave', effect: 'wave', duration: '900ms', icon: Activity },
  { label: 'Glass flow', effect: 'glass', duration: '800ms', icon: Layers3 },
  { label: 'Chapter transition', effect: 'chapter', duration: '500ms', icon: CalendarDays },
  { label: 'Job reveal', effect: 'job', duration: '350ms', icon: BriefcaseBusiness },
  { label: 'CV upload', effect: 'upload', duration: '600ms', icon: FileText },
  { label: 'Success', effect: 'success', duration: '400ms', icon: CheckCircle2 },
  { label: 'Face scan', effect: 'scan', duration: '1.2s', icon: Fingerprint },
  { label: 'Chart reveal', effect: 'chart', duration: '500ms', icon: ChartNoAxesCombined },
  { label: 'Skeleton flow', effect: 'skeleton', duration: '1.4s', icon: Activity },
  { label: 'Empty state', effect: 'empty', duration: '450ms', icon: Bell },
  { label: 'Toast enter', effect: 'toast', duration: '300ms', icon: Bell },
  { label: 'Dropdown open', effect: 'dropdown', duration: '220ms', icon: Layers3 },
  { label: 'Tab indicator', effect: 'tab', duration: '240ms', icon: CalendarDays },
  { label: 'Dialog enter', effect: 'dialog', duration: '320ms', icon: BadgeCheck },
  { label: 'Badge pop', effect: 'badge', duration: '360ms', icon: CheckCircle2 },
  { label: 'Orbit rotation', effect: 'orbit', duration: '1.6s', icon: Sparkles },
  { label: 'Progress fill', effect: 'progress', duration: '600ms', icon: Activity },
  { label: 'Security pulse', effect: 'security', duration: '500ms', icon: ShieldCheck },
];

const semanticColors = [
  ['Thương hiệu', 'var(--primary)'], ['AI', 'var(--secondary)'],
  ['Thành công', 'var(--success-text)'], ['Chờ xử lý', 'var(--warning-text)'],
  ['Cảnh báo', 'var(--danger-text)'], ['Thông tin phụ', 'var(--fg-muted)'],
];

const legacyReferenceTitles = [
  'Hệ thống màu và nhận diện', 'Trạng thái rỗng, tải và thông báo',
  'Dashboard · giao diện sáng', 'Dashboard · giao diện tối', 'PeopleAI theo ngữ cảnh',
  'Mobile-first · không gian nhân viên', 'Cổng tuyển dụng', 'Trang đăng nhập',
  'Pipeline tuyển dụng', 'Logo tham khảo · phương án A', 'Logo tham khảo · phương án B',
  'Careers · hero và thương hiệu', 'Life at Company · văn hóa và phúc lợi',
  'Job discovery · tìm việc', 'Ứng tuyển · biểu mẫu 3 bước',
  'PeopleAI Career và Candidate Portal', 'Careers trên điện thoại',
  'Sidebar và quick actions', 'Product showcase', 'Logo công nghệ tham khảo A',
  'Logo công nghệ tham khảo B', 'Logo HRTech tham khảo A', 'Logo HRTech tham khảo B',
];

const premiumReferences = [
  'Bản sắc thương hiệu Premium', 'Hero Careers', 'Hành trình 5 chương', 'Vũ trụ sản phẩm',
  'Thế giới phòng ban', 'Không gian văn phòng', 'Thẻ việc làm', 'Studio ứng tuyển',
  'Lịch phỏng vấn', 'So sánh công việc', 'Newsroom', 'Workspace cá nhân',
  'Employee Hub', 'Dashboard CEO', 'PeopleAI Orb', 'PeopleAI Mascot',
  'Dashboard Premium', 'Bảng concept PX18', 'Bảng concept PX19', 'Bảng concept PX20',
  'SX01 · Bản sắc thương hiệu', 'SX02 · Hero Careers', 'SX03 · Hành trình 5 chương',
  'SX04 · Vũ trụ sản phẩm', 'SX05 · Thế giới phòng ban', 'SX06 · Không gian văn phòng',
  'SX07 · Thẻ việc làm', 'SX08 · Studio ứng tuyển', 'SX09 · Career Passport',
  'SX10 · PeopleAI Orb', 'SX11 · Mascot PeopleAI', 'SX12 · Dashboard',
  'SX13 · Nhận diện nhân viên', 'SX14 · Sơ đồ tổ chức', 'SX15 · Chấm công FaceID',
  'SX16 · Bảng lương', 'SX17 · Trải nghiệm di động', 'SX18 · Thư viện minh họa',
  'SX19 · Trạng thái rỗng', 'SX20 · Hình nền thương hiệu', 'SX21 · Chuyển động',
  'SX22 · Visual Lab', 'SX23 · Chủ đề màu', 'SX24 · Kiểm tra giao diện',
].map((title, index) => ({
  title,
  src: `/images/design-reference-v1-6/v1-6-${String(index + 24).padStart(3, '0')}.png`,
  code: index < 20 ? `PX${String(index + 1).padStart(2, '0')}` : `SX${String(index - 19).padStart(2, '0')}`, // taste-skill-ignore: PX/SX sequence numbers match the corresponding concept pages in the supplied V1.6 reference library.
}));

const conceptPhotoReferences = [
  { title: 'Đội ngũ · concept AI có nhận diện PeopleInsight', src: '/images/careers/team-concept.webp' },
  { title: 'Không gian và sản phẩm · concept AI', src: '/images/master-design-v1-6/office-product-01.webp' },
  { title: 'Không gian làm việc và dashboard · mockup AI', src: '/images/master-design-v1-6/office-product-02.webp' },
  { title: 'Đội ngũ · ảnh panorama concept AI', src: '/images/master-design-v1-6/team-wide-01.webp' },
  { title: 'Văn phòng · concept AI', src: '/images/careers/office-concept.webp' },
  { title: 'Sản phẩm HRTech · mockup AI', src: '/images/careers/product-mockup.webp' },
  { title: 'Đội ngũ · phương án concept AI', src: '/images/master-design-v1-6/team-wide-02.webp' },
  { title: 'Văn phòng · phương án concept AI', src: '/images/master-design-v1-6/office-wide-01.webp' },
  { title: 'Dashboard trên máy tính và điện thoại · mockup AI', src: '/images/master-design-v1-6/product-device-01.webp' },
].map(({ title, src }, index) => ({ title, src, code: `MEDIA${String(index + 1).padStart(2, '0')}` })); // taste-skill-ignore: MEDIA IDs distinguish the nine design-reference assets in the V1.6 catalog.

const exclusiveArtPlan = [
  { code: 'ART01', name: 'Đội ngũ công ty', target: 12, current: 'Có 8 ảnh AI và 4 ảnh stock trong CMS. chưa có ảnh nhân viên PeopleInsight được duyệt.', type: 'Có concept · thiếu tư liệu doanh nghiệp' },
  { code: 'ART02', name: 'Không gian văn phòng', target: 12, current: 'Có 11 ảnh AI và 1 ảnh stock trong CMS. địa điểm PeopleInsight chưa được xác minh bằng ảnh đã duyệt.', type: 'Có concept · thiếu tư liệu doanh nghiệp' },
  { code: 'ART03', name: 'Hoạt động và văn hóa', target: 16, current: 'Có 14 ảnh AI, 2 ảnh stock và 16 minh họa vector trong CMS. chưa có ảnh hoạt động PeopleInsight thật đã duyệt.', type: 'Có concept · thiếu tư liệu doanh nghiệp' },
  { code: 'ART04', name: 'Giới thiệu phòng ban', target: 8, current: '8 minh họa vector đang dùng trên Careers; CMS có thể thay bằng ảnh đã duyệt.', type: 'Đã có trong giao diện · vector' },
  { code: 'ART05', name: 'Trình diễn HRTech', target: 16, current: '16 ảnh chụp từ route sản phẩm thật; dùng phản hồi API demo tổng hợp, không có hồ sơ doanh nghiệp.', type: 'Đã có trong giao diện · screenshot demo' },
  { code: 'ART06', name: 'Hero Careers', target: 6, current: '6 concept vector trong Visual Lab; một biến thể đang dùng ở Careers.', type: 'Đã có trong giao diện · vector' },
  { code: 'ART07', name: 'PeopleAI Orb', target: 8, current: 'Đủ 8 trạng thái CSS đang dùng trong trải nghiệm PeopleAI.', type: 'Đã có trong giao diện · CSS' },
  { code: 'ART08', name: 'PeopleAI Mascot', target: 12, current: 'Đủ 12 tư thế SVG dùng trong Careers và trợ lý.', type: 'Đã có trong giao diện · SVG' },
  { code: 'ART09', name: 'Minh họa nghiệp vụ 3D', target: 24, current: 'Đủ 24 mô hình low-poly GLB tương ứng 24 cảnh nghiệp vụ; preview trong Visual Lab vẫn dùng SVG isometric để tải nhẹ.', type: 'Đã tạo 24 mô hình 3D GLB' },
  { code: 'ART10', name: 'Empty State', target: 16, current: 'Đủ 16 mẫu trạng thái rỗng/lỗi vector có hướng xử lý.', type: 'Đã có trong giao diện · vector' },
  { code: 'ART11', name: 'Phúc lợi', target: 12, current: '12 SVG concept; nội dung chỉ minh họa và không xác nhận quyền lợi doanh nghiệp đang có.', type: 'Đã có 12 SVG concept' },
  { code: 'ART12', name: 'Nền thương hiệu', target: 12, current: 'Đủ 12 wallpaper orbital SVG; đang dùng ở Login, Dashboard, PeopleAI và Kiosk.', type: 'Đã có trong giao diện · SVG' },
  { code: 'ART13', name: 'Tuyển dụng và phỏng vấn', target: 12, current: '12 SVG độc lập theo hành trình tìm việc, CV, Career Passport và phỏng vấn.', type: 'Đã có 12 SVG độc lập' },
  { code: 'ART14', name: 'Đào tạo và Onboarding', target: 10, current: 'Đủ 10 motif vector đang dùng trong Employee Hub.', type: 'Đã có trong giao diện · vector' },
  { code: 'ART15', name: 'Banner truyền thông', target: 10, current: 'Có 10 nền SVG và Campaign Banner Studio để lưu nháp theo tenant, biên tập/preview/xuất SVG/PNG; copy chiến dịch cụ thể vẫn do doanh nghiệp cung cấp và duyệt.', type: 'Đã có 10 template và công cụ biên tập' },
];

const producedArtPacks: Array<{ code: string; title: string; folder: string; description: string; format?: 'webp' | 'demo'; items: Array<[string, string]> }> = [
  {
    code: 'ART01', title: 'Đội ngũ công ty · concept AI bổ sung', folder: 'team-concepts', format: 'webp',
    description: 'Ảnh editorial concept AI bổ sung cho thư viện Careers CMS. Đây là ảnh minh họa, không phải ảnh nhân viên thật của PeopleInsight AI.',
    items: [...editorialPhotos('team').map(({ id, title }): [string, string] => [id, title]), ['art01-welcome-teammate', 'Chào đón thành viên mới tại studio']],
  },
  {
    code: 'ART02', title: 'Không gian văn phòng · concept AI bổ sung', folder: 'office-concepts', format: 'webp',
    description: 'Ảnh không gian làm việc concept AI bổ sung cho thư viện Careers CMS. Đây là ảnh minh họa, không phải văn phòng thực tế đã xác minh.',
    items: [...editorialPhotos('office').map(({ id, title }): [string, string] => [id, title]), ['art02-open-tech-office', 'Không gian làm việc mở nhiều ánh sáng'], ['art02-collaboration-nook', 'Góc thảo luận nhỏ có vách tiêu âm']],
  },
  {
    code: 'ART03-photo', title: 'Hoạt động và văn hóa · ảnh AI', folder: 'culture-concepts', format: 'webp',
    description: 'Hình minh họa hoạt động đội nhóm do AI tạo.',
    items: editorialPhotos('culture').map(({ id, title }) => [id, title]),
  },
  {
    code: 'ART03', title: 'Hoạt động và văn hóa · 16 concept vector', folder: 'culture-scenes',
    description: '16 minh họa vector riêng về những hoạt động đội nhóm. Đây là artwork concept, không phải ảnh chụp hoặc bằng chứng về hoạt động thực tế tại PeopleInsight AI.',
    items: [
      ['team-dialogue', 'Trao đổi trong nhóm'], ['new-teammate', 'Chào đón thành viên mới'], ['idea-session', 'Cùng phát triển ý tưởng'], ['team-workshop', 'Buổi chia sẻ kỹ năng'],
      ['small-celebration', 'Khoảnh khắc chúc mừng'], ['community-garden', 'Cùng chăm sóc khu vườn'], ['quiet-break', 'Giờ nghỉ giữa ngày'], ['peer-feedback', 'Góp ý và lắng nghe'],
      ['knowledge-share', 'Chia sẻ kinh nghiệm'], ['product-demo', 'Giới thiệu sản phẩm'], ['team-lunch', 'Bữa trưa cùng đồng nghiệp'], ['peer-mentoring', 'Đồng hành phát triển'],
      ['recognition-moment', 'Ghi nhận đóng góp'], ['first-day-guide', 'Hướng dẫn ngày đầu tiên'], ['inclusive-team', 'Nhiều góc nhìn cùng tham gia'], ['team-retrospective', 'Cùng nhìn lại chặng đường'],
    ],
  },
  {
    code: 'ART05', title: 'Trình diễn HRTech · 16 ảnh giao diện demo', folder: 'hrtech-demo',
    description: 'Ảnh chụp production build từ 16 route PeopleInsight AI. Mọi request API được thay bằng dữ liệu rỗng hoặc tài khoản tổng hợp; đây là ảnh demo giao diện, không phải dữ liệu vận hành hay ảnh chụp hệ thống doanh nghiệp.',
    items: [
      ['01-dashboard', 'Bảng điều khiển'], ['02-people', 'Hồ sơ nhân sự'], ['03-organization', 'Cơ cấu phòng ban'], ['04-attendance', 'Chấm công'],
      ['05-leave', 'Đơn từ'], ['06-payroll', 'Bảng lương'], ['07-people-analytics', 'People Analytics'], ['08-recruitment', 'Quản trị tuyển dụng'],
      ['09-careers-cms', 'Careers CMS'], ['10-employee-hub-cms', 'Employee Hub CMS'], ['11-settings', 'Cấu hình hệ thống'], ['12-knowledge', 'Kho tri thức AI'],
      ['13-audit', 'Nhật ký kiểm toán'], ['14-design-system', 'Visual Lab'], ['15-careers-portal', 'Cổng tuyển dụng'], ['16-candidate-passport', 'Candidate Portal'],
    ],
  },
  {
    code: 'ART09', title: 'Minh họa nghiệp vụ · 24 mô hình 3D GLB', folder: 'business-illustrations',
    description: '24 mô hình low-poly glTF 2.0 độc lập, mỗi file có mesh, vật liệu và nút 3D. SVG isometric giúp thư viện mở nhanh; chọn “Xem 3D” để xoay mô hình ngay trong trình duyệt hoặc tải GLB để tích hợp vào phần mềm 3D tương thích.',
    items: [
      ['employee-profile', 'Hồ sơ nhân viên'], ['organization-chart', 'Sơ đồ tổ chức'], ['attendance-clock', 'Chấm công theo ca'], ['face-recognition', 'Xác minh khuôn mặt'],
      ['leave-calendar', 'Quản lý phép năm'], ['payroll-calculator', 'Tính lương'], ['benefits-heart', 'Phúc lợi nhân viên'], ['workforce-activity', 'Vận hành nhân sự'],
      ['people-analytics', 'Phân tích nhân lực'], ['retention-shield', 'Cảnh báo giữ chân'], ['recruitment-funnel', 'Pipeline tuyển dụng'], ['career-passport', 'Career Passport'],
      ['interview-calendar', 'Lịch phỏng vấn'], ['onboarding-kit', 'Hội nhập nhân viên mới'], ['policy-search', 'Tra cứu chính sách'], ['employee-hub', 'Không gian nhân viên'],
      ['notifications', 'Thông báo nội bộ'], ['security-access', 'Phân quyền và bảo mật'], ['department-grid', 'Cơ cấu phòng ban'], ['performance-chart', 'Hiệu suất nhóm'],
      ['payslip-document', 'Phiếu lương điện tử'], ['kiosk-terminal', 'Kiosk chấm công'], ['employee-feedback', 'Góp ý nhân viên'], ['company-calendar', 'Lịch công ty'],
    ],
  },
  {
    code: 'ART11', title: 'Phúc lợi · 12 concept SVG', folder: 'benefits-concepts',
    description: 'Các biểu tượng sức khỏe, học tập và cân bằng công việc chỉ là minh họa. Chúng không khẳng định công ty cung cấp các quyền lợi đó.',
    items: [['wellbeing', 'Sức khỏe và an sinh'], ['flexible-work', 'Làm việc linh hoạt'], ['learning', 'Học tập và phát triển'], ['family-support', 'Hỗ trợ gia đình'], ['time-off', 'Thời gian nghỉ ngơi'], ['financial-wellness', 'Sức khỏe tài chính'], ['career-growth', 'Phát triển nghề nghiệp'], ['equipment', 'Công cụ làm việc'], ['community', 'Cộng đồng và kết nối'], ['recognition', 'Ghi nhận đóng góp'], ['mental-health', 'Chăm sóc tinh thần'], ['workplace-comfort', 'Không gian làm việc']],
  },
  {
    code: 'ART13', title: 'Tuyển dụng và phỏng vấn · 12 SVG', folder: 'recruitment-interviews',
    description: 'Artwork độc lập cho khám phá việc làm, ứng tuyển, hồ sơ, phỏng vấn, phản hồi và bàn giao onboarding.',
    items: [['job-discovery', 'Khám phá việc làm'], ['candidate-profile', 'Hồ sơ ứng viên'], ['career-passport', 'Career Passport'], ['cv-upload', 'Tải hồ sơ CV'], ['application-steps', 'Các bước ứng tuyển'], ['interview-calendar', 'Lịch phỏng vấn'], ['video-interview', 'Phỏng vấn trực tuyến'], ['onsite-interview', 'Phỏng vấn trực tiếp'], ['reschedule', 'Đổi lịch hẹn'], ['candidate-feedback', 'Phản hồi ứng viên'], ['job-offer', 'Thư mời nhận việc'], ['hiring-handoff', 'Bàn giao onboarding']],
  },
  {
    code: 'ART15', title: 'Banner truyền thông · 10 template SVG', folder: 'campaign-banner-templates',
    description: 'Template chỉ có hình nền và motif thương hiệu; chưa chứa thông tin chiến dịch, ngày tháng hoặc lời mời tham gia.',
    items: [['hiring', 'Mở vị trí mới'], ['culture', 'Văn hóa đội ngũ'], ['learning-week', 'Tuần lễ học tập'], ['townhall', 'Gặp gỡ toàn công ty'], ['wellbeing', 'Chăm sóc sức khỏe'], ['inclusion', 'Kết nối đa dạng'], ['product-update', 'Cập nhật sản phẩm'], ['recognition', 'Ghi nhận thành tựu'], ['community', 'Hoạt động cộng đồng'], ['year-end', 'Tổng kết năm']],
  },
];

const designReferences = [
  ...legacyReferenceTitles.map((title, index) => ({
    title,
    src: `/images/master-design-v1-6/v1-6-${String(index + 1).padStart(3, '0')}.${[10, 11, 20, 21, 22, 23].includes(index + 1) ? 'jpg' : 'png'}`, // taste-skill-ignore: reference filenames preserve page numbering from the supplied V1.6 HTML so reviewers can locate each original.
    code: `REF${String(index + 1).padStart(2, '0')}`, // taste-skill-ignore: REF IDs map each screenshot to its order in the reference design document.
  })),
  ...premiumReferences,
  ...conceptPhotoReferences,
];

const referenceWebp = (src: string) => src.replace(/\.(png|jpe?g)$/i, '.webp');

// [nat] Component giao diện DesignSystemPage (Design System trang giao diện)
export const DesignSystemPage: React.FC = () => {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'light');
  const [assetGroup, setAssetGroup] = useState('Tất cả');
  const [samplePressed, setSamplePressed] = useState(false);
  const [selectedGlb, setSelectedGlb] = useState<{ url: string; title: string } | null>(null);
  const groups = useMemo(() => ['Tất cả', ...new Set(assets.map((asset) => asset.group))], []);
  const visibleAssets = assetGroup === 'Tất cả' ? assets : assets.filter((asset) => asset.group === assetGroup);

  const applyTheme = (id: string) => {
    document.documentElement.dataset.theme = id;
    try { localStorage.setItem('theme', id); } catch { /* storage is optional */ }
    setTheme(id);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-12 pb-12">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><h1 className="font-display text-3xl font-semibold tracking-tight">Giao diện &amp; tài nguyên</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Bộ quy chuẩn đang được dùng trong PeopleInsight AI: chủ đề, biểu tượng, trạng thái PeopleAI và chuyển động.</p></div>
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-2 text-xs text-muted"><Sparkles size={14} className="text-primary" /> PeopleInsight Design System</span>
      </header>

      <section aria-labelledby="foundations-title">
        <div><h2 id="foundations-title" className="text-xl font-semibold">Nền tảng màu theo trạng thái</h2><p className="mt-1 text-sm text-muted">Màu chức năng dùng kèm nhãn và biểu tượng; không dựa vào màu đơn lẻ.</p></div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{semanticColors.map(([label, color]) => <div key={label} className="rounded-2xl bg-surface p-4"><span className="block h-10 rounded-lg" style={{ backgroundColor: color }} aria-hidden="true" /><p className="mt-3 text-sm font-medium">{label}</p></div>)}</div>
      </section>

      <section aria-labelledby="themes-title">
        <div className="flex items-end justify-between gap-4"><div><h2 id="themes-title" className="text-xl font-semibold">Sáu chủ đề màu</h2><p className="mt-1 text-sm text-muted">Chủ đề chỉ đổi token màu; trạng thái và bố cục vẫn giữ nguyên.</p></div><span className="text-xs text-muted">Đang dùng: {THEME_OPTIONS.find((item) => item.id === theme)?.label}</span></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{THEME_OPTIONS.map((item) => <button key={item.id} type="button" aria-pressed={theme === item.id} onClick={() => applyTheme(item.id)} className={`rounded-2xl border p-4 text-left transition-colors ${theme === item.id ? 'border-primary ring-2 ring-primary/15' : 'border-line hover:border-primary/40'}`}><div className="flex items-center justify-between"><span className="text-sm font-semibold">{item.label}</span>{theme === item.id && <Check size={16} className="text-primary" />}</div><div className="mt-4 flex h-12 items-end gap-1.5 rounded-xl p-2" style={{ background: item.swatch }} aria-hidden="true">{[.38,.68,.5,.9,.62,.78].map((height, i) => <span key={i} className="flex-1 rounded-t-sm" style={{ height: `${height * 100}%`, background: item.accent, opacity: .55 + i * .07 }} />)}</div><p className="mt-2 text-xs text-muted">{item.desc}</p></button>)}</div>
      </section>

      <section aria-labelledby="px18-library-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><h2 id="px18-library-title" className="text-xl font-semibold">PX18 · Thư viện tài nguyên độc quyền</h2><p className="mt-1 max-w-3xl text-sm leading-5 text-muted">Đối chiếu đủ 175 mục tiêu V4.0 theo chín nhóm. Tệp vector, GLB và Lottie được tách riêng; mẫu giao diện hiện có được tái sử dụng khi đúng nhóm.</p></div><span className="rounded-full bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">175 tài nguyên · 9 nhóm</span></div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{px18Groups.map(([count, label]) => <div key={label} className="rounded-xl border border-line bg-bg p-3"><p className="text-2xl font-semibold tabular-nums text-primary">{count}</p><p className="mt-1 text-xs font-medium">{label}</p></div>)}</div>
      </section>

      <section aria-labelledby="assets-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h2 id="assets-title" className="text-xl font-semibold">Icon nghiệp vụ · 64 tài nguyên PX18</h2><p className="mt-1 text-sm text-muted">Mỗi icon là một tệp SVG độc lập, cùng chất liệu khối cầu và màu thương hiệu. Chọn nhóm để xem thư viện.</p></div><span className="text-xs text-muted">{assets.length}/64 SVG</span></div>
        <div className="mt-5 flex gap-2 overflow-x-auto pb-1">{groups.map((group) => <button key={group} type="button" onClick={() => setAssetGroup(group)} className={`shrink-0 rounded-full px-3 py-2 text-xs font-medium ${assetGroup === group ? 'bg-primary text-white' : 'bg-surface-2 text-muted hover:text-fg'}`}>{group}</button>)}</div>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">{visibleAssets.map(({ id, name, group, src }) => <figure key={id} className="min-w-0 overflow-hidden rounded-xl border border-line bg-bg p-2"><img src={src} alt="" width="160" height="160" loading="lazy" decoding="async" className="mx-auto aspect-square w-full max-w-24 object-contain" /><figcaption className="mt-2 min-w-0"><p className="truncate text-xs font-medium" title={name}>{name}</p><p className="mt-0.5 truncate text-[10px] text-muted">{group}</p></figcaption></figure>)}</div>
      </section>

      <section aria-labelledby="px18-brand-logo-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div><h2 id="px18-brand-logo-title" className="text-xl font-semibold">PeopleInsight AI · 6 biến thể logo</h2><p className="mt-1 text-sm text-muted">Logo ngang/dọc, biểu trưng màu và đơn sắc cho nền sáng/tối. Đây là bộ nhận diện thiết kế của sản phẩm.</p></div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">{logoVariants.map(({ id, title, surface }) => <figure key={id} className={`flex min-h-32 flex-col items-center justify-center overflow-hidden rounded-xl border border-line p-4 ${surface}`}><img src={`/images/px18/brand-logos/${id}.svg`} alt={title} width={360} height={156} loading="lazy" decoding="async" className="max-h-20 max-w-full object-contain" /><figcaption className="mt-3 text-center text-xs font-medium text-fg">{title}</figcaption></figure>)}</div>
      </section>

      <section aria-labelledby="concept-art-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div><h2 id="concept-art-title" className="text-xl font-semibold">Tư liệu concept từ Master Design V1.6</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-muted">Ảnh đã được tối ưu để xem trước trong thư viện. Đây là ảnh AI hoặc mockup và phải giữ nhãn minh họa nếu dùng trên cổng công khai.</p></div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <figure className="overflow-hidden rounded-xl bg-bg"><img src="/images/careers/team-concept.webp" alt="Ảnh concept AI minh họa nhóm đồng nghiệp" width="1672" height="941" loading="lazy" decoding="async" className="aspect-video w-full object-cover" /><figcaption className="p-3 text-xs text-muted">Đội ngũ · concept AI · không phải nhân viên thật</figcaption></figure>
          <figure className="overflow-hidden rounded-xl bg-bg"><img src="/images/careers/office-concept.webp" alt="Ảnh concept AI minh họa văn phòng" width="1360" height="765" loading="lazy" decoding="async" className="aspect-video w-full object-cover" /><figcaption className="p-3 text-xs text-muted">Văn phòng · concept AI · không phải địa điểm thật</figcaption></figure>
          <figure className="overflow-hidden rounded-xl bg-bg"><img src="/images/careers/product-mockup.webp" alt="Mockup AI minh họa giao diện PeopleInsight trên laptop và điện thoại" width="1360" height="765" loading="lazy" decoding="async" className="aspect-video w-full object-cover" /><figcaption className="p-3 text-xs text-muted">Sản phẩm · mockup · không phải ảnh chụp ứng dụng</figcaption></figure>
        </div>
      </section>

      <section aria-labelledby="reference-library-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div><h2 id="reference-library-title" className="text-xl font-semibold">Thư viện hình ảnh Master Design V1.6</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-muted">Đủ 76 ảnh nhúng: 23 tư liệu giao diện/nhận diện, 20 bảng PX, 24 bảng SX và 9 ảnh concept. Đây là nội dung tham khảo; ảnh đội ngũ, văn phòng và sản phẩm đều được ghi rõ là concept AI hoặc mockup.</p></div>
          <span className="shrink-0 rounded-full bg-surface-2 px-3 py-2 text-xs font-medium text-muted">{designReferences.length}/76 ảnh · 20 PX · 24 SX</span>
        </div>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {designReferences.map(({ title, src, code }) => {
            const conceptPhoto = code.startsWith('MEDIA');
            return <figure key={code} className="overflow-hidden rounded-xl border border-line bg-bg">
              <picture>
                {/\.(png|jpe?g)$/i.test(src) && <source srcSet={referenceWebp(src)} type="image/webp" />}
                <img src={src} alt={conceptPhoto ? `${title}; ảnh minh họa AI hoặc mockup, không phải tư liệu doanh nghiệp đã xác minh` : `${code}: ${title} trong thư viện tham khảo Master Design V1.6`} width="1280" height="720" loading="lazy" decoding="async" className="aspect-video w-full object-contain bg-surface-2" />
              </picture>
              <figcaption className="p-3"><span className={`text-[10px] font-semibold tracking-wider ${conceptPhoto ? 'text-amber-700' : 'text-primary'}`}>{conceptPhoto ? `${code} · CONCEPT AI / MOCKUP` : `${code} · THAM KHẢO`}</span><p className="mt-1 text-xs font-medium">{title}</p></figcaption>
            </figure>;
          })}
        </div>
      </section>

      <section aria-labelledby="exclusive-art-plan-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div><h2 id="exclusive-art-plan-title" className="text-xl font-semibold">Danh mục sản xuất độc quyền · ART01–ART15</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-muted">Tổng mục tiêu 186 tài nguyên theo tài liệu V1.6. Danh mục này tách ảnh concept khỏi tư liệu thật và phân biệt artwork đang dùng dạng code-native với file 3D/raster được sản xuất.</p></div>
          <span className="shrink-0 rounded-full bg-surface-2 px-3 py-2 text-xs font-medium text-muted">15 nhóm · 186 mục tiêu</span>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {exclusiveArtPlan.map((item) => {
            const shippedInUi = item.type.startsWith('Đã có trong giao diện');
            return <article key={item.code} className="rounded-xl border border-line bg-bg p-4">
              <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold tracking-wider text-primary">{item.code}</p><h3 className="mt-1 text-sm font-semibold">{item.name}</h3></div><span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold">{item.target} mục tiêu</span></div>
              <p className="mt-3 text-xs leading-5 text-muted">{item.current}</p>
              <p className={`mt-3 text-[11px] font-semibold ${shippedInUi ? 'text-emerald-700' : 'text-amber-700'}`}>{item.type}</p>
            </article>;
          })}
        </div>
        <p className="mt-4 text-xs leading-5 text-muted">Các nhóm ART tham chiếu lại một phần catalog SX18/V5.0 nên không cộng lặp vào catalog 152. Ảnh đội ngũ/văn phòng/văn hóa và screenshot sản phẩm phải được doanh nghiệp duyệt trước khi dùng như tư liệu thật.</p>
      </section>

      {producedArtPacks.map((pack) => <section key={pack.code} aria-labelledby={`${pack.code.toLowerCase()}-pack-title`} className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div><h2 id={`${pack.code.toLowerCase()}-pack-title`} className="text-xl font-semibold">{pack.title}</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-muted">{pack.description}</p></div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {pack.items.map(([id, label], index) => {
            const isDemoScreenshot = pack.code === 'ART05';
            const isWebpConcept = pack.format === 'webp';
            const hasWebp = isDemoScreenshot && id !== '16-candidate-passport';
            return <figure key={id} className="overflow-hidden rounded-xl border border-line bg-bg">
              <picture>
                {hasWebp && <source srcSet={`/images/art-v1-6/${pack.folder}/${id}.webp`} type="image/webp" />}
                <img src={`/images/art-v1-6/${pack.folder}/${id}.${isDemoScreenshot ? 'png' : isWebpConcept ? 'webp' : 'svg'}`} alt={isDemoScreenshot ? `Ảnh chụp màn hình demo PeopleInsight AI: ${label}; tài khoản và dữ liệu được tổng hợp` : isWebpConcept ? `${pack.code}: ${label}; ảnh minh họa concept AI, không phải tư liệu doanh nghiệp đã xác minh` : pack.code === 'ART09' ? `Ảnh xem nhanh SVG isometric cho mô hình nghiệp vụ 3D GLB: ${label}` : `${pack.code} ${index + 1}: ${label}, minh họa vector`} width={isDemoScreenshot ? '1440' : isWebpConcept ? '1344' : '800'} height={isDemoScreenshot ? '960' : isWebpConcept ? '756' : pack.code === 'ART09' || pack.code === 'ART03' ? '500' : pack.code === 'ART15' ? '440' : '800'} loading="lazy" decoding="async" className={`w-full ${isDemoScreenshot ? 'aspect-[3/2] object-contain bg-[#edf0f7]' : isWebpConcept ? 'aspect-video object-cover' : pack.code === 'ART15' ? 'aspect-[32/11] object-cover' : 'aspect-[16/10] object-cover'}`} />
              </picture>
            <figcaption className={`p-3 text-xs font-medium ${pack.code === 'ART09' ? 'flex flex-col items-start gap-2' : ''}`}>
              <span>{label}</span>
              {pack.code === 'ART09' && <div className="grid w-full grid-cols-2 gap-2">
                <button type="button" onClick={() => setSelectedGlb({ url: `/images/art-v1-6/${pack.folder}/${id}.glb`, title: label })} className="inline-flex min-h-10 max-w-full items-center justify-center whitespace-nowrap rounded-lg border border-primary/30 px-1 text-[10px] font-semibold text-primary hover:bg-primary/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:text-[11px]">Xem 3D</button>
                <a href={`/images/art-v1-6/${pack.folder}/${id}.glb`} download={`${id}.glb`} className="inline-flex min-h-10 max-w-full items-center justify-center whitespace-nowrap rounded-lg border border-line px-1 text-[10px] font-semibold text-primary hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:text-[11px]">Tải GLB</a>
              </div>}
            </figcaption>
            </figure>;
          })}
        </div>
      </section>)}

      <CampaignBannerComposer />
      <GlbModelPreviewModal model={selectedGlb} onClose={() => setSelectedGlb(null)} />

      <section aria-labelledby="states-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div><h2 id="states-title" className="text-xl font-semibold">Visual Lab · trạng thái thành phần</h2><p className="mt-1 text-sm text-muted">Mẫu kiểm tra default, hover, focus, disabled, loading, error, empty và skeleton.</p></div>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl bg-bg p-5">
            <h3 className="font-semibold">Nút và phản hồi thao tác</h3>
            <div className="flex flex-wrap gap-3">
              <button type="button" aria-pressed={samplePressed} onClick={() => setSamplePressed((value) => !value)} className="min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">{samplePressed ? 'Đã chọn' : 'Mặc định / hover'}</button>
              <button type="button" className="min-h-11 rounded-xl bg-surface-2 px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Focus bằng Tab</button>
              <button type="button" disabled className="min-h-11 cursor-not-allowed rounded-xl bg-surface-2 px-4 text-sm font-semibold text-muted opacity-70">Đã tắt</button>
              <button type="button" disabled className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white opacity-80"><LoaderCircle size={16} className="animate-spin" /> Đang tải</button>
            </div>
            <div role="alert" className="flex items-start gap-3 rounded-xl bg-rose-50 p-4 text-sm text-rose-800"><CircleAlert size={18} className="mt-0.5 shrink-0" /><span>Lỗi mẫu: nêu nguyên nhân và cách khắc phục ngay tại nơi phát sinh.</span></div>
            <div role="status" className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle2 size={18} className="mt-0.5 shrink-0" /><span>Thành công mẫu: xác nhận kết quả bằng biểu tượng và nội dung.</span></div>
          </div>
          <div className="space-y-4 rounded-2xl bg-bg p-5">
            <h3 className="font-semibold">Rỗng và đang tải</h3>
            <EmptyState title="Chưa có mục nào" description="Thông báo rỗng có hướng đi tiếp theo khi phân hệ hỗ trợ." action={<span className="inline-flex min-h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-white">Mẫu hành động</span>} />
            <div className="space-y-3" aria-label="Khung tải mẫu"><SkeletonBlock className="h-4 w-1/3" /><SkeletonBlock className="h-16 w-full" /></div>
          </div>
        </div>
        <p className="mt-4 text-xs leading-5 text-muted">Các mẫu này chỉ minh họa quy chuẩn giao diện; nội dung không đại diện cho trạng thái nghiệp vụ thực tế.</p>
      </section>

      <section aria-labelledby="peopleai-title">
        <div><h2 id="peopleai-title" className="text-xl font-semibold">PeopleAI · tám trạng thái</h2><p className="mt-1 text-sm text-muted">Màu sắc hỗ trợ nhận biết; nhãn văn bản luôn được giữ kèm.</p></div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{orbStates.map(({ state, label }) => <div key={state} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4"><PeopleAIOrb state={state} size="md" /><div><p className="text-sm font-medium">{label}</p><p className="text-[11px] text-muted">{state}</p></div></div>)}</div>
      </section>

      <section aria-labelledby="mascot-pose-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div><h2 id="mascot-pose-title" className="text-xl font-semibold">PeopleAI Mascot · 12 tư thế</h2><p className="mt-1 text-sm text-muted">Cùng một nhân vật với biểu cảm và cử chỉ cho chào mừng, hướng dẫn, hỗ trợ và xác nhận.</p></div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">{PEOPLE_AI_MASCOT_POSES.map(({ pose, label }) => <div key={pose} className="flex min-h-36 flex-col items-center justify-center rounded-xl border border-line bg-bg p-3 text-center"><PeopleAIMascot pose={pose} className="h-20 w-20" /><span className="mt-2 text-xs font-medium">{label}</span></div>)}</div>
      </section>

      <section aria-labelledby="feature-illustration-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div><h2 id="feature-illustration-title" className="text-xl font-semibold">Feature Illustrations · 24 minh họa chức năng</h2><p className="mt-1 text-sm text-muted">Cảnh UI vector nhỏ dành cho empty states, onboarding và điểm giới thiệu tính năng; nội dung biểu đồ chỉ mang tính minh họa.</p></div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">{illustrationAssets.map(({ name, icon }, index) => <article key={name} className="overflow-hidden rounded-xl border border-line bg-bg"><FeatureIllustration name={name} icon={icon} index={index} /><h3 className="px-3 py-2.5 text-xs font-medium">{name}</h3></article>)}</div>
      </section>

      <section aria-labelledby="department-art-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div><h2 id="department-art-title" className="text-xl font-semibold">Department Worlds · 8 minh họa phòng ban</h2><p className="mt-1 text-sm text-muted">Artwork vector thương hiệu hiển thị làm mặc định trên Careers; ảnh đã duyệt từ CMS sẽ thay thế minh họa tương ứng.</p></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{departmentWorlds.map(({ id, label }) => <article key={id} className="overflow-hidden rounded-xl border border-line bg-bg"><DepartmentIllustration department={label} /><h3 className="p-3 text-sm font-medium">{label}</h3></article>)}</div>
      </section>

      <section aria-labelledby="hero-art-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div><h2 id="hero-art-title" className="text-xl font-semibold">Hero Artwork · 6 concept vector</h2><p className="mt-1 text-sm text-muted">Bộ artwork nhẹ cho Careers và các chiến dịch thương hiệu; bản Human × AI đang được dùng trong Hero, không chứa số liệu doanh nghiệp giả.</p></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{careerHeroArtworks.map(({ id, name, colors }) => <article key={id} className="overflow-hidden rounded-xl border border-line bg-[#111735]"><div className="aspect-[16/10] p-3"><CareerHeroArtwork variant={id} className="h-full w-full" /></div><div className="flex items-center justify-between gap-3 bg-surface p-3"><h3 className="text-sm font-medium">{name}</h3><span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ backgroundColor: colors[0] }} /></div></article>)}</div>
      </section>

      <section aria-labelledby="onboarding-art-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div><h2 id="onboarding-art-title" className="text-xl font-semibold">Onboarding Visuals · 10 minh họa bước đầu</h2><p className="mt-1 text-sm text-muted">Bộ motif vector được dùng trong tài liệu hướng dẫn ở Employee Hub; hình chỉ bổ trợ tiêu đề, không thay nội dung.</p></div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{onboardingSteps.map(({ id, label }, index) => <div key={id} className="flex items-center gap-3 rounded-xl border border-line bg-bg p-3"><OnboardingArtwork index={index} className="h-14 w-14 rounded-2xl" /><span className="text-sm font-medium">{label}</span></div>)}</div>
      </section>

      <section aria-labelledby="empty-state-library-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div><h2 id="empty-state-library-title" className="text-xl font-semibold">Thư viện trạng thái rỗng · SX19 · 16 mẫu</h2><p className="mt-1 text-sm text-muted">Mỗi trạng thái nói rõ điều gì đang xảy ra và gợi ý bước tiếp theo; lỗi kết nối được tách khỏi dữ liệu rỗng.</p></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {emptyStateSamples.map(({ title, description, action, icon: Icon }, index) => <article key={title} className="flex min-h-48 flex-col items-center rounded-2xl border border-line bg-bg px-4 py-5 text-center">
            <IllustrationSphere icon={Icon} index={index} />
            <h3 className="mt-3 text-sm font-semibold">{title}</h3>
            <p className="mt-1 max-w-xs text-xs leading-5 text-muted">{description}</p>
            <span className="mt-4 inline-flex min-h-9 items-center rounded-lg border border-primary/20 bg-primary/5 px-3 text-xs font-semibold text-primary">{action}</span>
          </article>)}
        </div>
      </section>

      <section aria-labelledby="feedback-library-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div><h2 id="feedback-library-title" className="text-xl font-semibold">Phản hồi thao tác · 12 mẫu</h2><p className="mt-1 text-sm text-muted">Thông báo thành công, lưu ý và thông tin dùng nội dung rõ ràng đi kèm biểu tượng, không chỉ dựa vào màu.</p></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{feedbackSamples.map(({ title, description, icon: Icon, tone }) => {
          const style = tone === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : tone === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-950' : 'border-sky-200 bg-sky-50 text-sky-950';
          return <article key={title} role={tone === 'warning' ? 'alert' : 'status'} className={`flex min-h-20 items-start gap-3 rounded-xl border p-4 ${style}`}><Icon aria-hidden="true" size={19} className="mt-0.5 shrink-0" /><div><h3 className="text-sm font-semibold">{title}</h3><p className="mt-1 text-xs leading-5 opacity-85">{description}</p></div></article>;
        })}</div>
      </section>

      <section aria-labelledby="wallpaper-library-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div><h2 id="wallpaper-library-title" className="text-xl font-semibold">Brand Wallpaper Library · SX20</h2><p className="mt-1 text-sm text-muted">12 nền orbital vector cho Careers, đăng nhập, PeopleAI và workspace; lớp trang trí không nằm dưới vùng nhập liệu hay làm giảm độ đọc nội dung.</p></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{wallpaperSamples.map(({ variant, title, foreground }) => <article key={variant} className={`relative isolate min-h-52 overflow-hidden rounded-2xl border border-line ${wallpaperSurfaces[variant]}`}>
          <BrandWallpaper variant={variant} className="absolute inset-0 opacity-70" />
          <div className={`relative z-10 flex min-h-52 flex-col justify-end p-5 ${foreground}`}><h3 className="text-lg font-semibold">{title}</h3><p className="mt-1 text-xs opacity-80">PeopleInsight AI · SX20</p></div>
        </article>)}</div>
      </section>

      <section aria-labelledby="motion-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div><h2 id="motion-title" className="text-xl font-semibold">Motion Lab · SX21 · 20 mẫu CSS</h2><p className="mt-1 text-sm text-muted">Rê chuột hoặc focus bằng bàn phím để xem chuyển động. Hiệu ứng chỉ là tín hiệu phụ, không chứa thông tin cần thiết để hoàn tất thao tác.</p></div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{motionSamples.map(({ label, effect, duration, icon: Icon }) => <button key={effect} type="button" aria-label={`Xem chuyển động ${label}`} className="motion-preview flex min-h-28 flex-col items-start justify-between rounded-xl border border-line bg-bg p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
          <span className={`motion-cue motion-${effect} grid h-11 w-11 place-items-center rounded-xl bg-surface-2 text-primary`}><Icon size={20} aria-hidden="true" /></span>
          <span className="mt-3 flex w-full items-center justify-between gap-2"><span className="text-xs font-medium">{label}</span><span className="text-[10px] tabular-nums text-muted">{duration}</span></span>
        </button>)}</div>
        <div className="mt-6 rounded-xl bg-surface-2 p-4"><h3 className="text-sm font-semibold">Nhịp chuyển động giao diện</h3><div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{motionTokens.map(([label, duration]) => <div key={label} className="rounded-xl bg-surface p-3"><p className="text-xs text-muted">{label}</p><p className="mt-1 text-base font-semibold tabular-nums text-primary">{duration}</p></div>)}</div></div>
        <p className="mt-4 text-xs text-muted">Thiết bị bật <code>prefers-reduced-motion</code> sẽ giảm animation toàn cục.</p>
      </section>

      <section aria-labelledby="lottie-library-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7" data-ui="px18-lottie-library">
        <div><h2 id="lottie-library-title" className="text-xl font-semibold">PX18 · Lottie Animation Library · 16 tệp JSON</h2><p className="mt-1 max-w-3xl text-sm leading-5 text-muted">Hoạt ảnh vector độc lập cho nhận diện, AI, tuyển dụng, tải CV và trạng thái giao diện. Player chỉ tải khi mẫu vào vùng nhìn; thiết bị bật giảm chuyển động sẽ dừng ở khung tĩnh cho tới khi người dùng chủ động phát.</p></div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">{lottieAssetCatalog.map((asset) => <LottieAnimationPreview key={asset.id} id={asset.id} title={asset.title} path={asset.path} />)}</div>
      </section>
    </div>
  );
};

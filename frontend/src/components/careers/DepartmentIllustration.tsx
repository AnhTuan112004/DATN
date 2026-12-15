/**
 * [Tuyển dụng & Cổng công khai] Hình minh họa mặc định cho từng khối phòng ban trên cổng tuyển dụng.
 * @author nat
 */
import React from 'react';
import { Boxes, ChartNoAxesCombined, Cpu, Headset, PenTool, UsersRound, WalletCards, Workflow } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export const departmentWorlds: Array<{ id: string; label: string; keywords: string[]; icon: LucideIcon; color: string; glow: string }> = [
  { id: 'engineering', label: 'Công nghệ & Kỹ thuật', keywords: ['tech', 'engineer', 'developer', 'software', 'công nghệ', 'kỹ thuật', 'it'], icon: Cpu, color: '#38BDF8', glow: '#123D70' },
  { id: 'design', label: 'Thiết kế & Sáng tạo', keywords: ['design', 'creative', 'artist', 'thiết kế', 'sáng tạo', 'mỹ thuật'], icon: PenTool, color: '#C4A2FF', glow: '#573987' },
  { id: 'people', label: 'Nhân sự & Con người', keywords: ['people', 'human', 'hr', 'recruit', 'nhân sự', 'tuyển dụng'], icon: UsersRound, color: '#B8A9FF', glow: '#493E91' },
  { id: 'analytics', label: 'Dữ liệu & Phân tích', keywords: ['data', 'analytics', 'research', 'dữ liệu', 'phân tích', 'nghiên cứu'], icon: ChartNoAxesCombined, color: '#5EEAD4', glow: '#155D66' },
  { id: 'finance', label: 'Tài chính & Kế toán', keywords: ['finance', 'account', 'payroll', 'tài chính', 'kế toán', 'lương'], icon: WalletCards, color: '#FCD34D', glow: '#6F4F23' },
  { id: 'operations', label: 'Vận hành & Hậu cần', keywords: ['operation', 'logistic', 'vận hành', 'hậu cần', 'supply'], icon: Workflow, color: '#93C5FD', glow: '#23477C' },
  { id: 'product', label: 'Sản phẩm & Kinh doanh', keywords: ['product', 'business', 'sales', 'sản phẩm', 'kinh doanh', 'bán hàng'], icon: Boxes, color: '#FDA4AF', glow: '#793C62' },
  { id: 'customer', label: 'Khách hàng & Hỗ trợ', keywords: ['customer', 'support', 'service', 'khách hàng', 'hỗ trợ', 'dịch vụ'], icon: Headset, color: '#A5B4FC', glow: '#373F85' },
];

// [nat] Lấy dữ liệu phòng ban world (getDepartmentWorld)
export const getDepartmentWorld = (department: string) => {
  const normalized = department.toLocaleLowerCase('vi');
  return departmentWorlds.find((world) => world.keywords.some((keyword) => normalized.includes(keyword)))
    || departmentWorlds[[...department].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 0) % departmentWorlds.length];
};

interface DepartmentIllustrationProps { department: string; className?: string }

/** Brand-owned code-native illustration used when an approved CMS image is unavailable. */
export const DepartmentIllustration: React.FC<DepartmentIllustrationProps> = ({ department, className = '' }) => {
  const world = getDepartmentWorld(department);
  const Icon = world.icon;
  return (
    <div role="img" aria-label={`Minh họa ${world.label}`} className={`relative isolate aspect-[16/7] min-h-28 overflow-hidden bg-[#111735] ${className}`} style={{ backgroundImage: `radial-gradient(ellipse at 62% 42%, ${world.glow} 0%, #182144 48%, #10162E 100%)` }}>
      <div aria-hidden="true" className="absolute -right-8 -top-20 h-56 w-56 rounded-full border border-white/10" />
      <div aria-hidden="true" className="absolute -right-1 -top-12 h-40 w-40 rounded-full border border-white/10" />
      <svg aria-hidden="true" viewBox="0 0 400 175" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <path d="M0 146C75 119 121 162 192 132s132-48 208-20v63H0z" fill="white" fillOpacity=".035" />
        <path d="M20 139 97 90l70 34 64-61 68 38 82-56" fill="none" stroke={world.color} strokeOpacity=".3" strokeWidth="1.5" strokeDasharray="4 6" />
        <circle cx="97" cy="90" r="4" fill={world.color} fillOpacity=".7" /><circle cx="231" cy="63" r="4" fill={world.color} fillOpacity=".8" /><circle cx="381" cy="45" r="5" fill={world.color} />
        <rect x="40" y="28" width="52" height="37" rx="10" fill="white" fillOpacity=".07" stroke="white" strokeOpacity=".12" />
        <rect x="49" y="40" width="23" height="3" rx="1.5" fill="white" fillOpacity=".48" /><rect x="49" y="48" width="34" height="3" rx="1.5" fill="white" fillOpacity=".24" />
        <rect x="318" y="103" width="50" height="33" rx="9" fill="white" fillOpacity=".07" stroke="white" strokeOpacity=".12" />
        <circle cx="331" cy="119" r="5" fill={world.color} fillOpacity=".85" /><rect x="340" y="116" width="19" height="3" rx="1.5" fill="white" fillOpacity=".5" /><rect x="340" y="123" width="14" height="3" rx="1.5" fill="white" fillOpacity=".25" />
      </svg>
      <div aria-hidden="true" className="absolute left-1/2 top-1/2 grid h-[4.25rem] w-[4.25rem] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[1.35rem] border border-white/20 bg-white/10 text-white shadow-[0_14px_34px_rgba(0,0,0,.24)] backdrop-blur-sm sm:h-[4.75rem] sm:w-[4.75rem]">
        <Icon size={29} strokeWidth={1.7} style={{ color: world.color }} />
      </div>
      <span aria-hidden="true" className="absolute bottom-3 left-4 h-1.5 w-1.5 rounded-full" style={{ backgroundColor: world.color, boxShadow: `0 0 13px ${world.color}` }} />
      <span aria-hidden="true" className="absolute right-[27%] top-5 h-1 w-1 rounded-full bg-white/70" />
    </div>
  );
};

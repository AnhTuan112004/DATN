/**
 * [Giao diện dùng chung] Thành phần hiển thị minh họa vector cho các tính năng cốt lõi.
 * @author nat
 */
import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface FeatureIllustrationProps {
  name: string;
  icon: LucideIcon;
  index: number;
  className?: string;
}

const palettes: Array<[string, string, string]> = [
  ['#A99AFF', '#635BFF', '#29235E'], ['#7DD3FC', '#2586C7', '#173B67'],
  ['#6EE7C2', '#1C9D91', '#174B5D'], ['#F9A8D4', '#CE5D9C', '#61365F'],
  ['#FCD34D', '#D28B35', '#594329'], ['#93C5FD', '#597AC8', '#303A77'],
];

/** Code-native feature scene; deliberately depicts a product concept rather than real company data. */
export const FeatureIllustration: React.FC<FeatureIllustrationProps> = ({ name, icon: Icon, index, className = '' }) => {
  const [light, mid, dark] = palettes[index % palettes.length];
  const bars = [37 + (index * 11) % 31, 46 + (index * 7) % 28, 32 + (index * 13) % 37];
  return (
    <div role="img" aria-label={`Minh họa chức năng ${name}`} className={`relative isolate aspect-[16/10] overflow-hidden rounded-xl ${className}`} style={{ background: `radial-gradient(ellipse at 76% 20%, ${dark} 0%, #171B3B 52%, #11152B 100%)` }}>
      <div aria-hidden="true" className="absolute -right-12 -top-20 h-52 w-52 rounded-full border border-white/10" />
      <div aria-hidden="true" className="absolute -right-2 -top-11 h-36 w-36 rounded-full border border-white/10" />
      <div aria-hidden="true" className="absolute left-[9%] top-[13%] h-1.5 w-1.5 rounded-full" style={{ backgroundColor: light, boxShadow: `0 0 12px ${light}` }} />
      <div aria-hidden="true" className="absolute right-[15%] top-[28%] h-1 w-1 rounded-full bg-white/70" />

      <div aria-hidden="true" className="absolute left-[9%] top-[19%] w-[62%] rounded-xl border border-white/20 bg-white/[.09] p-2.5 shadow-[0_16px_34px_rgba(0,0,0,.24)] backdrop-blur-sm sm:p-3">
        <div className="flex items-center justify-between"><span className="flex gap-1"><i className="h-1.5 w-1.5 rounded-full bg-white/60" /><i className="h-1.5 w-1.5 rounded-full bg-white/35" /><i className="h-1.5 w-1.5 rounded-full bg-white/20" /></span><span className="h-1 w-8 rounded-full bg-white/20" /></div>
        <div className="mt-3 flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/20 bg-white/10" style={{ color: light }}><Icon size={18} strokeWidth={1.8} /></span>
          <span className="min-w-0 flex-1 space-y-1.5"><span className="block h-1.5 w-4/5 rounded-full bg-white/70" /><span className="block h-1 w-3/5 rounded-full bg-white/30" /></span>
        </div>
        <span className="mt-3 flex h-11 items-end gap-1 rounded-lg bg-black/15 px-2 pb-1.5">{bars.map((height, barIndex) => <i key={barIndex} className="flex-1 rounded-t-sm" style={{ height: `${height}%`, background: `linear-gradient(180deg, ${light}, ${mid})`, opacity: .82 - barIndex * .08 }} />)}</span>
      </div>

      <div aria-hidden="true" className="absolute bottom-[17%] right-[8%] w-[35%] rounded-xl border border-white/20 bg-[#252B50]/90 p-2.5 shadow-lg backdrop-blur-sm">
        <div className="flex items-center gap-2"><span className="grid h-6 w-6 place-items-center rounded-full" style={{ backgroundColor: `${mid}40`, color: light }}><Icon size={12} /></span><span className="flex-1"><i className="block h-1 w-4/5 rounded-full bg-white/60" /><i className="mt-1.5 block h-1 w-3/5 rounded-full bg-white/25" /></span></div>
        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/10"><i className="block h-full rounded-full" style={{ width: `${48 + (index * 9) % 48}%`, backgroundColor: light }} /></span>
      </div>

      <div aria-hidden="true" className="absolute bottom-[18%] left-[13%] grid h-11 w-11 place-items-center rounded-full border border-white/20 text-white shadow-[0_8px_22px_rgba(0,0,0,.22)]" style={{ background: `radial-gradient(circle at 30% 25%, ${light}, ${mid} 56%, ${dark})` }}>
        <span className="h-3 w-3 rounded-full bg-white/90 shadow-[0_0_10px_white]" />
      </div>
      <span aria-hidden="true" className="absolute bottom-[12%] right-[14%] h-px w-[28%] rotate-[-18deg] bg-white/25" />
    </div>
  );
};

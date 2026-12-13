import React, { useState } from 'react';
import { MapPin } from 'lucide-react';
import type { CareerOfficeStop } from '../../api/careerContent';

const conceptZones = [
  { id: 'build', label: 'Góc phát triển', detail: 'Một góc làm việc nhóm trong bản phác thảo không gian.' , left: '27%', top: '51%' },
  { id: 'create', label: 'Studio sáng tạo', detail: 'Khu vực ý tưởng dành cho hoạt động thiết kế trong concept.' , left: '69%', top: '39%' },
  { id: 'meet', label: 'Bàn trao đổi', detail: 'Gợi ý một điểm gặp gỡ ngắn giữa các thành viên.' , left: '51%', top: '68%' },
  { id: 'pause', label: 'Góc nghỉ', detail: 'Một khu vực thư giãn được vẽ để minh họa trải nghiệm.' , left: '83%', top: '66%' },
];

export const OfficeConceptTour: React.FC<{ approvedStops?: Array<Omit<CareerOfficeStop, 'approvedForPublic'>> }> = ({ approvedStops = [] }) => {
  const [activeZone, setActiveZone] = useState(conceptZones[0]);
  const [activeStop, setActiveStop] = useState(0);

  if (approvedStops.length) {
    const stop = approvedStops[Math.min(activeStop, approvedStops.length - 1)];
    return (
      <section aria-labelledby="office-concept-title" className="mt-6 grid gap-6 rounded-3xl bg-[#171A39] p-5 sm:p-7 lg:grid-cols-[1.35fr_.65fr] lg:items-center">
        <div className="min-w-0">
          {stop.imageUrl ? <img src={stop.imageUrl} alt={stop.title} loading="lazy" decoding="async" className="aspect-[16/9] w-full rounded-2xl border border-white/10 bg-[#10132B] object-cover" /> : <div className="grid aspect-[16/9] place-items-center rounded-2xl bg-white/5 text-slate-300">Chưa có ảnh cho khu vực này</div>}
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">{approvedStops.map((item, index) => <button key={item.id} type="button" aria-pressed={activeStop === index} onClick={() => setActiveStop(index)} className={`min-h-10 shrink-0 rounded-full px-3 text-xs font-medium ${activeStop === index ? 'bg-white text-[#171A39]' : 'border border-white/20 text-slate-200'}`}>{item.title}</button>)}</div>
        </div>
        <div className="text-white"><p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.12em] text-[#B9B5FF]"><MapPin size={15} /> Không gian đã duyệt</p><h3 id="office-concept-title" className="mt-3 font-display text-2xl font-semibold sm:text-3xl">{stop.title}</h3><p className="mt-4 text-sm leading-6 text-slate-300">{stop.description}</p></div>
      </section>
    );
  }

  return (
    <section aria-labelledby="office-concept-title" className="mt-6 grid gap-6 rounded-3xl bg-[#171A39] p-5 sm:p-7 lg:grid-cols-[1.35fr_.65fr] lg:items-center">
      <div className="min-w-0">
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#10132B]">
          <img
            src="/images/careers/office-concept.webp"
            alt="Minh họa AI về một văn phòng giả định, không phải địa điểm PeopleInsight thật"
            width="1360"
            height="765"
            loading="lazy"
            decoding="async"
            className="aspect-[16/9] w-full object-cover"
          />
          <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-slate-950 px-3 py-1.5 text-[11px] font-semibold text-white">Tour concept · không phải văn phòng thật</span>
          {conceptZones.map((zone, index) => (
            <button
              key={zone.id}
              type="button"
              aria-label={`Xem ${zone.label}`}
              aria-pressed={activeZone.id === zone.id}
              onClick={() => setActiveZone(zone)}
              style={{ left: zone.left, top: zone.top }}
              data-ui="interactive-tour-marker"
              className={`absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 text-xs font-bold text-white outline-none transition focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 ${activeZone.id === zone.id ? 'border-white bg-primary' : 'border-white/80 bg-slate-950/95 hover:scale-110'}`}
            >
              {index + 1}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2" aria-label="Chọn khu vực minh họa">
          {conceptZones.map((zone, index) => (
            <button key={zone.id} type="button" onClick={() => setActiveZone(zone)} aria-pressed={activeZone.id === zone.id} className={`min-h-10 rounded-full px-3 text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${activeZone.id === zone.id ? 'bg-white text-[#171A39]' : 'border border-white/20 text-slate-200 hover:bg-white/10'}`}>
              {index + 1}. {zone.label}
            </button>
          ))}
        </div>
      </div>
      <div className="text-white">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.12em] text-[#B9B5FF]"><MapPin size={15} /> Trải nghiệm không gian</p>
        <h3 id="office-concept-title" className="mt-3 font-display text-2xl font-semibold sm:text-3xl">Khám phá bản phác thảo</h3>
        <p className="mt-3 text-sm leading-6 text-slate-300">Chọn một điểm để xem mô tả minh họa. Các khu vực và hoạt động này không khẳng định địa điểm hay tiện ích thực tế của công ty.</p>
        <div role="status" aria-live="polite" className="mt-6 rounded-2xl border border-white/10 bg-white/[.06] p-4">
          <p className="text-xs text-slate-400">Khu vực {conceptZones.findIndex((zone) => zone.id === activeZone.id) + 1}</p>
          <p className="mt-1 font-semibold">{activeZone.label}</p>
          <p className="mt-2 text-sm leading-6 text-slate-300">{activeZone.detail}</p>
        </div>
      </div>
    </section>
  );
};

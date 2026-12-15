/**
 * [Nhân sự & Phòng ban] Dòng thời gian hành trình công tác và hợp đồng của nhân viên.
 * @author nat
 */
import React from 'react';
import { BriefcaseBusiness, CalendarDays, CircleCheck } from 'lucide-react';
import type { Contract } from '../../types/user';
import { formatDate } from '../../utils/formatters';

type JourneyEvent = {
  id: string;
  date: string;
  title: string;
  description: string;
  status?: string;
  order: number;
};

const contractTypeLabel: Record<Contract['contractType'], string> = {
  PROBATION: 'Hợp đồng thử việc',
  DEFINITE: 'Hợp đồng xác định thời hạn',
  INDEFINITE: 'Hợp đồng không xác định thời hạn',
};

const contractStatusLabel: Record<Contract['status'], string> = {
  ACTIVE: 'Đang hiệu lực',
  EXPIRED: 'Đã kết thúc',
  TERMINATED: 'Đã chấm dứt',
};

// [nat] Component giao diện EmployeeJourneyTimeline (nhân viên Journey Timeline)
export const EmployeeJourneyTimeline: React.FC<{ hireDate?: string | null; contracts?: Contract[] }> = ({ hireDate, contracts = [] }) => {
  const events: JourneyEvent[] = [];
  if (hireDate && Number.isFinite(new Date(hireDate).getTime())) {
    events.push({ id: 'hire', date: hireDate, title: 'Bắt đầu làm việc', description: 'Ngày gia nhập theo hồ sơ nhân viên.', order: 0 });
  }

  contracts.forEach((contract, index) => {
    if (!contract.effectiveFrom || !Number.isFinite(new Date(contract.effectiveFrom).getTime())) return;
    events.push({
      id: contract._id || `contract-${index}`,
      date: contract.effectiveFrom,
      title: contractTypeLabel[contract.contractType] || 'Hợp đồng lao động',
      description: `Mốc hiệu lực hợp đồng${contract.signedDate ? ` · ký ngày ${formatDate(contract.signedDate)}` : ''}.`,
      status: contractStatusLabel[contract.status],
      order: index + 1,
    });
  });

  events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || a.order - b.order);

  return (
    <section aria-labelledby="employee-journey-title" className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 id="employee-journey-title" className="flex items-center gap-2 text-sm font-semibold text-fg">
            <BriefcaseBusiness size={17} className="text-primary" aria-hidden="true" /> Hành trình tại doanh nghiệp
          </h4>
          <p className="mt-1 text-xs leading-5 text-muted">Các mốc ngày vào làm và hiệu lực hợp đồng được ghi nhận trong hồ sơ.</p>
        </div>
        <span className="rounded-full border border-line bg-surface-2 px-3 py-1 text-[11px] font-medium text-muted">{events.length} mốc</span>
      </div>

      {events.length ? (
        <ol className="mt-5 space-y-0" aria-label="Các mốc công tác từ hồ sơ hiện có">
          {events.map((event, index) => (
            <li key={event.id} className="relative flex gap-3 pb-5 last:pb-0">
              {index < events.length - 1 && <span aria-hidden="true" className="absolute left-[9px] top-5 h-full w-px bg-line" />}
              <span aria-hidden="true" className={`relative z-10 mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${index === events.length - 1 ? 'border-primary bg-primary/10 text-primary' : 'border-line bg-surface text-muted'}`}>
                {index === events.length - 1 ? <CircleCheck size={12} /> : <CalendarDays size={11} />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <p className="text-sm font-semibold text-fg">{event.title}</p>
                  <time dateTime={new Date(event.date).toISOString()} className="text-xs font-medium tabular-nums text-muted">{formatDate(event.date)}</time>
                </div>
                <p className="mt-1 text-xs leading-5 text-muted">{event.description}</p>
                {event.status && <span className="mt-2 inline-flex rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted">{event.status}</span>}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-5 rounded-xl border border-dashed border-line p-4 text-sm text-muted">Chưa có mốc công tác để hiển thị.</p>
      )}

      <p className="mt-5 border-t border-line pt-3 text-[11px] leading-5 text-muted">Lịch sử thay đổi chức danh và phòng ban chưa có trong dữ liệu hiện tại.</p>
    </section>
  );
};

/**
 * [Đơn từ & Nghỉ phép] Lịch trực quan hiển thị ngày nghỉ phép, công tác và làm việc từ xa của đội nhóm theo tháng.
 * @author nat
 */
import { useEffect, useState } from 'react';
import { leaveApi } from '../../api/leave';
import type { LeaveRequest } from '../../types/leave';

type Props = { scope: string; refresh: LeaveRequest[]; onDetail: (row: LeaveRequest) => void };

// [nat] Component giao diện LeaveCalendar (đơn nghỉ phép Calendar)
export function LeaveCalendar({scope, refresh, onDetail}: Props) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date().toLocaleDateString('sv-SE', {timeZone:'Asia/Ho_Chi_Minh'}).slice(0,7));
  const [selected, select] = useState('');
  const [items, setItems] = useState<LeaveRequest[]>([]);
  const [state, setState] = useState<'loading'|'ready'|'error'>('loading');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!open) return;
    let active = true;
    setState('loading');
    async function load() {
      const rows = new Map<string, LeaveRequest>();
      for (let page = 1; active; page++) {
        const result = await leaveApi.getLeaveRequests({ calendarMonth: month, scope, page, limit: 100 });
        for (const row of result.items) rows.set(row._id, row);
        if (page >= (result.pagination?.totalPages || 1)) break;
      }
      if (active) {
        setItems([...rows.values()]);
        setState('ready');
      }
    }
    load().catch(() => { if (active) setState('error'); });
    return () => { active = false; };
  }, [month, scope, open, retry, refresh]);
  const start = new Date(month + '-01T00:00Z');
  const count = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth()+1,0)).getUTCDate();
  const days = Array.from({length:count}, (_,i) => month + '-' + String(i+1).padStart(2,'0'));
  const rowsOn = (date: string) => items.filter(r => r.startDate.slice(0,10) <= date && r.endDate.slice(0,10) >= date);
  const overlap = open && state==='ready' && scope!=='my' ? days.filter(day=>{
    const employees=new Set(rowsOn(day).map(row=>row.userId?._id).filter(Boolean));
    return employees.size>1;
  }) : [];
  const rows = selected ? rowsOn(selected) : items;
  return <section className="rounded-2xl border border-line bg-surface p-4">
    <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)} className="flex w-full items-center justify-between min-h-11 font-semibold text-sm">
      Lịch nghỉ phép đã duyệt <span className="text-primary">{open ? 'Thu gọn' : 'Xem lịch'}</span>
    </button>
    {open && <div className="grid gap-5 md:grid-cols-2 mt-3">
      <div className="min-w-0">
        <label className="text-sm text-muted">Tháng <input className="bg-surface-2 text-fg rounded-lg p-2" type="month" value={month} onChange={e=>{if(/^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value)){setMonth(e.target.value);select('');}}}/></label>
        {overlap.length>0 && <div className="my-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
          <p>Nhiều nhân viên cùng nghỉ. Chọn ngày để kiểm tra phân công.</p>
          <div className="flex flex-wrap gap-2">{overlap.map(d=><button key={d} type="button" className="min-h-10 px-2 underline" onClick={()=>select(d)}>{d.slice(8)}/{d.slice(5,7)}</button>)}</div>
        </div>}
        {state === 'ready' && <div className="grid grid-cols-7 gap-1 mt-3 text-center text-xs">
          {['T2','T3','T4','T5','T6','T7','CN'].map(d=><span key={d} className="py-2 text-muted">{d}</span>)}
          {days.map((d,i)=>{
            const n=rowsOn(d).length;
            return <button type="button" key={d} aria-pressed={selected===d} aria-label={d + ', ' + n + ' đơn'} style={i===0?{gridColumnStart: (start.getUTCDay()+6)%7+1}:undefined}
              className={'min-h-11 rounded-lg ' + (selected===d?'bg-primary text-white':n?'bg-primary/10 text-primary font-semibold':'bg-surface-2')}
              onClick={()=>select(selected===d?'':d)}>{i+1}{n>0 && <span className="block text-xs">{n} đơn</span>}</button>;
          })}
        </div>}
      </div>
      <div className="min-w-0 space-y-2">
        <h3 className="text-sm font-semibold">{scope==='my'?'Của tôi':scope==='team'?'Nhóm phụ trách':'Toàn công ty'} · {selected ? selected.split('-').reverse().join('/') : 'Cả tháng'}</h3>
        <p className="text-xs text-muted">Nghỉ năm và nghỉ ốm theo khoảng ngày trên đơn, gồm cả ngày nghỉ xen giữa.</p>
        {state==='loading'? <p role="status">Đang tải lịch…</p>:state==='error'? <button type="button" onClick={()=>setRetry(retry+1)} className="min-h-11 text-primary">Không tải được lịch. Thử lại</button>:
          <div className="max-h-80 overflow-auto space-y-2">{!rows.length && <p className="text-sm">Không có đơn nghỉ trong khoảng này.</p>}
          {rows.map(row=><button type="button" key={row._id} onClick={()=>onDetail(row)} className="block w-full break-words text-left rounded-xl bg-surface-2 p-3 text-sm hover:bg-primary/10">
            {row.userId?.fullName || 'Nhân viên'} · {row.type==='SICK'?'Nghỉ ốm':'Nghỉ năm'}
            <span className="block text-xs text-muted">{[row.startDate,row.endDate].map(d=>d.slice(0,10).split('-').reverse().join('/')).join(' – ')}</span>
          </button>)}</div>}
      </div>
    </div>}
  </section>;
}

/**
 * [Báo cáo Doanh nghiệp] Thành phần hiển thị báo cáo tổng hợp tình hình nhân sự, chấm công và quỹ lương theo kỳ.
 * @author nat
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';

// [nat] Component giao diện CompanyReport (công ty báo cáo)
export function CompanyReport() {
  const [live,setLive]=useState<{jobs:number;active:number;attendance:number;waiting:number;locked:number;today:string}>();
  const [busy,setBusy]=useState(true);
  const [failed,setFailed]=useState(false);
  async function refresh(signal?: AbortSignal){
    setBusy(true);setFailed(false);
    try { setLive((await apiClient.get('/recruitment/presentation', {signal})).data); }
    catch {if (!signal?.aborted) setFailed(true);}
    finally {if (!signal?.aborted) setBusy(false);}
  }
  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, []);
  return (
    <aside id="company-report" aria-label="Báo cáo tổng hợp" className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Báo cáo tổng hợp</h2>
        <button disabled={busy} className="min-h-11 rounded-xl bg-primary px-4 font-semibold text-[var(--on-primary)]" onClick={()=>void refresh()}>
          {busy ? 'Đang tải…' : 'Cập nhật'}
        </button>
      </div>
      {failed && <p role="alert">Không thể tải báo cáo. Vui lòng thử lại.</p>}
      {live && <>
        <p className="mt-3 text-sm">{live.today}</p>
        <dl className="my-5 grid grid-cols-2 gap-4 md:grid-cols-5">{([
          ['Tin đang mở',live.jobs,'/recruitment'],
          ['Nhân sự đang làm việc',live.active,'/users'],
          ['Công hợp lệ hôm nay',live.attendance,'/attendance'],
          ['Đơn chờ duyệt',live.waiting,'/leave-requests'],
          ['Phiếu lương đã khóa tháng này',live.locked,'/payrolls']
        ] as const).map(([name,value,path])=><div key={path}><dt className="text-sm"><Link className="underline" to={path}>{name}</Link></dt><dd className="text-3xl font-semibold">{value}</dd></div>)}</dl>
        <div className="flex flex-wrap gap-5 print:hidden">
          <button disabled={busy} className="min-h-10 underline" onClick={async()=>{
            setBusy(true);setFailed(false);
            try{
              const file=await apiClient.get('/recruitment/presentation?format=xlsx',{responseType:'blob'});
              const a=document.createElement('a');
              a.href=URL.createObjectURL(file.data);a.download='peopleinsight-'+live.today+'.xlsx';a.click();
              setTimeout(()=>URL.revokeObjectURL(a.href),5000);
            }catch{setFailed(true)}finally{setBusy(false)}
          }}>Xuất Excel</button>
          <button className="min-h-10 underline" onClick={event=>{
            const block=event.currentTarget.closest('aside')?.cloneNode(true) as HTMLElement;
            if(!block)return;
            const w=window.open('','_blank');
            if(!w)return;
            w.opener=null;
            w.document.title='PeopleInsight AI · '+live.today;
            block.querySelectorAll('button').forEach(el=>el.remove());
            w.document.body.style.cssText='margin:48px;font:16px/1.8 Arial;color:#171735';
            w.document.body.append(block);
            w.print();
          }}>In hoặc lưu PDF</button>
        </div>
      </>}
    </aside>
  );
}

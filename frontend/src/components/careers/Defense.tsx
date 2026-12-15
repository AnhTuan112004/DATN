import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import { useState } from 'react';

const groups = [
  ['companies','departments','users'],
  ['users','faceTemplates','attendanceLogs','leaveRequests','payrolls'],
  ['companies','jobPostings','users'],
  ['users','notifications','auditLogs'],
  ['companies','policyChunks'],
];
const roles = ['HR','EMPLOYEE','MANAGER','CEO'];
const sample = [
  ['Tuyển dụng','Xác nhận ứng viên nhận việc','Recruitment','Confirm new hire'],
  ['Nhân viên','Gửi bảng công','Employee','Submit attendance'],
  ['Quản lý','Xác nhận ngày công','Manager','Approve attendance'],
  ['Ban giám đốc','Xem và khóa kỳ lương','Executive','Review and close payroll'],
];
export function Defense({english}: {english:boolean}) {
  const {user}=useAuth();
  const allowed=user && ['CEO','HR_MANAGER'].includes(user.role);
  const [live,setLive]=useState<{jobs:number;active:number;attendance:number;waiting:number;locked:number;today:string}>();
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  async function refresh(){
    setBusy(true);setFailed(false);
    try { setLive((await apiClient.get('/recruitment/presentation')).data); }
    catch {setLive(undefined);setFailed(true);}
    finally {setBusy(false);}
  }
  const [role,choose] = useState(0);
  const [step,advance] = useState(0);
  const [node,pick] = useState('users');
  const t = (vi:string,en:string)=>english?en:vi;
  const i = english?2:0;
  return <section className="my-12 space-y-6" id="demonstration">
    <h2 className="text-3xl font-semibold">{t('Từ tuyển dụng đến kỳ lương','From hiring to payroll')}</h2>
    {allowed && <aside className="rounded-3xl border border-line bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{t('Số liệu công ty · Chỉ xem','Company metrics · Read only')}</h3>
        <button disabled={busy} className="min-h-11 rounded-xl bg-primary px-4 font-semibold text-[var(--on-primary)]" onClick={refresh}>
          {busy?'…':live?t('Cập nhật','Refresh'):t('Hiển thị số liệu thật','Show live metrics')}</button>
      </div>
      {failed && <p role="alert">{t('Không thể tải số liệu.','Could not load metrics.')}</p>}
      {live && <>
        <p className="mt-3 text-sm">{live.today}</p>
        <dl className="my-5 grid grid-cols-2 gap-4 md:grid-cols-5">{([
          [t('Tin đang mở','Open jobs'),live.jobs,'/recruitment'],
          [t('Nhân sự đang làm việc','Active staff'),live.active,'/users'],
          [t('Công hợp lệ hôm nay','Valid logs today'),live.attendance,'/attendance'],
          [t('Đơn chờ duyệt','Pending requests'),live.waiting,'/leave-requests'],
          [t('Phiếu lương đã khóa tháng này','Locked payslips this month'),live.locked,'/payrolls']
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
          }}>{t('Xuất Excel','Export Excel')}</button>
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
          }}>{t('In hoặc lưu PDF','Print or save PDF')}</button>
        <button className="min-h-10 underline" onClick={()=>setLive(undefined)}>{t('Ẩn số liệu','Hide metrics')}</button></div>
      </>}
    </aside>}
    <div className="overflow-hidden rounded-3xl bg-[#14183b] p-6 text-white sm:p-9">
      <p className="text-sm text-teal-200">{t('Mô phỏng độc lập · Dữ liệu mẫu','Isolated simulation · Sample data')}</p>
      <div className="my-5 flex flex-wrap gap-2">{roles.map((r,index)=>
        <button key={r} aria-pressed={role===index} onClick={()=>choose(index)}
          className="min-h-11 rounded-xl border border-white/30 px-4 text-sm aria-pressed:bg-teal-200 aria-pressed:text-slate-950">{sample[index][i]}</button>)}</div>
      <p className="text-xl font-semibold">An · Product Design</p>
      <ol className="my-5 grid gap-4 text-sm sm:grid-cols-4">{sample.map((s,k)=>
        <li key={k} className={'border-t-2 pt-2 '+(step>k?'border-teal-200 text-teal-200':'border-white/30')}>{step>k?'✓ ':k+1+'. '}{s[i+1]}</li>)}</ol>
      <p aria-live="polite">{step===4?t('Đã khóa kỳ lương mẫu.','Demo payroll closed.'):t('Đang chờ ','Waiting for ')+sample[step][i]}</p>
      <div className="mt-4 flex flex-wrap gap-4">
        <button className="min-h-11 rounded-xl bg-white px-4 font-semibold text-slate-900 disabled:opacity-50" disabled={step!==role} onClick={()=>advance(step+1)}>{sample[role][i+1]}</button>
        <button onClick={()=>{advance(0);choose(0)}}>{t('Làm lại','Reset')}</button>
      </div>
    </div>
    <h3 className="text-xl font-semibold">{t('11 collection và các nhóm nghiệp vụ','11 collections by workflow')}</h3>
    <div className="flex flex-wrap gap-2">{Array.from(new Set(groups.flat())).map(name=>
      <button key={name} aria-pressed={name===node} className="min-h-11 rounded-xl border border-line px-3 aria-pressed:bg-primary aria-pressed:text-[var(--on-primary)]" onClick={()=>pick(name)}>{name}</button>)}</div>
    <div aria-live="polite" className="space-y-2 rounded-2xl bg-surface p-5 text-sm">
      {groups.filter(group=>group.includes(node)).map(g=><p key={g.join()}>{g.join(' · ')}</p>)}
    </div>
    {[
      [t('Vì sao mô phỏng không làm thay đổi hệ thống?','Does this demo change production data?'),t('Mỗi bước chỉ thay đổi trạng thái trên trang. Tải lại để đặt lại dữ liệu mẫu.','Each step updates page state only. Reloading resets the demo.')],
      [t('Dữ liệu giữa các công ty được tách thế nào?','How are tenants isolated?'),t('Máy chủ xác định công ty từ phiên xác thực. Plugin Mongoose giới hạn các truy vấn theo công ty trong ngữ cảnh đó.','The server derives tenant context from authentication and scopes database queries through a Mongoose plugin.')],
      [t('Điểm khớp CV có quyết định tuyển dụng không?','Does CV matching decide who gets hired?'),t('Điểm phản ánh độ phủ kỹ năng trong văn bản. Người tuyển dụng xem minh chứng và ra quyết định.','Coverage reflects keywords in the text. A recruiter reviews evidence and decides.')],
    ].map(([q,a])=><details key={q} className="border-b border-line pb-4"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-3">{a}</p></details>)}
  </section>;
}

/**
 * [Web Tuyển dụng] Bộ công cụ hỗ trợ ứng viên chuẩn bị phỏng vấn, so sánh kỹ năng và theo dõi quy trình ứng tuyển.
 * @author nat
 */
import { useState } from 'react';
import { candidatePortalApi, type CvDraft, type CandidatePortalApplication as Application } from '../../api/candidatePortal';

// [nat] Component giao diện ApplicantTools (Applicant công cụ AI)
export function ApplicantTools({item, update}: {item:Application; update:(value:Application)=>void}) {
  const [action,select] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,fail] = useState('');
  const [intro,edit] = useState(item.summary || '');
  const [versions,save] = useState<CvDraft[]>([]);
  const [syncing,setSyncing] = useState(false);
  const [draftError,setDraftError] = useState('');
  async function sync(change?: {intro:string}|{remove:string}) {
    if(syncing) return;
    setSyncing(true); setDraftError('');
    try { save(await candidatePortalApi.drafts(item,change)); }
    catch { setDraftError("Không thể đồng bộ. Nội dung đang soạn vẫn còn trên thiết bị này."); }
    finally {setSyncing(false)}
  }
  const start = Date.parse(item.interviewDetails?.scheduledAt || '');
  const stamp = (time:number) => new Date(time).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const labels:Record<string,string> = {ACCEPT:"Nhận lời mời",DECLINE:"Từ chối lời mời",DELETE_REQUEST:"Yêu cầu xóa dữ liệu hồ sơ"};
  async function submit() {
    setBusy(true); fail('');
    try { update(await candidatePortalApi.decide(item,action)); select(''); }
    catch { fail("Chưa xác nhận được phản hồi. Hãy tải lại hồ sơ trước khi thử lại."); }
    finally { setBusy(false); }
  }
  const fields = [item.fullName,item.phone,item.summary,item.skills?.length,item.projects?.length,item.experience?.length,item.portfolioUrl];
  return <section className="border-b border-line px-5 py-4 text-sm leading-6">
    <div className="flex flex-wrap items-center gap-3">
      <span>Thông tin đã điền · {fields.filter(Boolean).length}/{fields.length}</span>
      {item.status==='INTERVIEW' && Number.isFinite(start) && <a className="underline" target="_blank" rel="noreferrer"
        href={'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent("Phỏng vấn "+item.jobTitle)+'&dates='+stamp(start)+'/'+stamp(start+3600000)}>Google Calendar · dự kiến 60 phút ↗</a>}
      {item.status==='OFFER' && (item.offerReply ? <strong>{labels[item.offerReply]}</strong> :
        ['ACCEPT','DECLINE'].map(key=><button key={key} className="min-h-10 underline" onClick={()=>select(key)}>{labels[key]}</button>))}
      {item.deletionRequestedAt ? <span>Đã gửi yêu cầu xóa hồ sơ</span> :
        <button className="min-h-10 text-muted underline" onClick={()=>select('DELETE_REQUEST')}>{labels.DELETE_REQUEST}</button>}
    </div>
    {action && <div className="mt-3 rounded-xl bg-bg p-4">
      <p>{labels[action]} · {item.jobTitle}. {action==='DELETE_REQUEST'?"HR sẽ xem xét yêu cầu. Hồ sơ chưa bị xóa.":"Bạn chỉ gửi được một lần."}</p>
      <button disabled={busy} className="mr-4 min-h-11 font-semibold" onClick={submit}>Xác nhận gửi</button>
      <button disabled={busy} onClick={()=>select('')}>Hủy</button>
      {error && <p role="alert">{error}</p>}
    </div>}
    <details className="mt-3" onToggle={e=>{if(e.currentTarget.open) void sync()}}><summary className="cursor-pointer font-semibold">Soạn CV từ hồ sơ</summary>
      <p className="my-2 text-muted">Lưu tối đa 10 bản giới thiệu gần nhất cho vị trí này. Mở lại trên thiết bị khác bằng cùng email ứng tuyển.</p>
      <textarea aria-label="Giới thiệu trong CV" className="app-input w-full" rows={4} value={intro} maxLength={3000} onChange={e=>edit(e.target.value)}/>
      <div className="flex flex-wrap gap-4"><button className="min-h-11 underline" disabled={syncing || !intro.trim() || versions.some(v=>v.intro===intro.trim())} onClick={()=>sync({intro})}>Lưu bản nháp</button>
        <button disabled={syncing} onClick={()=>sync()}>Đồng bộ</button>
        {draftError && <p role="alert">{draftError}</p>}
        {versions.map((v,i)=><span key={v._id} className="inline-flex items-center gap-2">
          <button className="underline" title={new Date(v.savedAt).toLocaleString()} onClick={()=>edit(v.intro)}>Bản {i+1}</button>
          <button disabled={syncing} aria-label={"Xóa bản "+(i+1)} onClick={()=>{if(confirm("Xóa bản nháp này trên mọi thiết bị?")) void sync({remove:v._id})}}>×</button>
        </span>)}
        <button className="font-semibold" onClick={e=>{
          const preview = e.currentTarget.closest('details')?.querySelector('article');
          const win = window.open('','_blank');
          if (!win || !preview) return;
          win.opener=null;
          win.document.title='CV '+item.fullName;
          win.document.body.append(preview.cloneNode(true));
          win.print();
        }}>In hoặc lưu PDF</button>
      </div>
      <article style={{padding:'24px',font:'15px/1.6 Arial',background:'white',color:'#182442',overflowWrap:'anywhere'}}>
        <h2 style={{fontSize:24,fontWeight:700}}>{item.fullName}</h2>
        <strong>{item.jobTitle}</strong><p>{item.email} · {item.phone}</p><p>{item.portfolioUrl}</p>
        <p style={{whiteSpace:'pre-wrap',margin:'20px 0'}}>{intro}</p>
        <strong>{item.skills?.join(' · ')}</strong>
        {item.experience?.map((x,i)=><p key={i}><b>{x.title} · {x.organization}</b> {x.startDate} – {x.endDate}<br/>{x.description}</p>)}
        {item.projects?.map((x,i)=><p key={i}><b>{x.name}</b> · {x.url}<br/>{x.description}</p>)}
      </article>
    </details>
  </section>
}

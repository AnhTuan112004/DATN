import { copyText } from '../common/usePublicLanguage';
import { useState } from 'react';
import { candidatePortalApi, type CvDraft, type CandidatePortalApplication as Application } from '../../api/candidatePortal';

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
    catch { setDraftError(copyText("Không thể đồng bộ. Nội dung đang soạn vẫn còn trên thiết bị này.","Sync failed. Your current edits are still on this screen.")); }
    finally {setSyncing(false)}
  }
  const start = Date.parse(item.interviewDetails?.scheduledAt || '');
  const stamp = (time:number) => new Date(time).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const labels:Record<string,string> = {ACCEPT:copyText("Nhận lời mời","Accept offer"),DECLINE:copyText("Từ chối lời mời","Decline offer"),DELETE_REQUEST:copyText("Yêu cầu xóa dữ liệu hồ sơ","Request data deletion")};
  async function submit() {
    setBusy(true); fail('');
    try { update(await candidatePortalApi.decide(item,action)); select(''); }
    catch { fail(copyText("Chưa xác nhận được phản hồi. Hãy tải lại hồ sơ trước khi thử lại.","Response unconfirmed. Reload your application before trying again.")); }
    finally { setBusy(false); }
  }
  const fields = [item.fullName,item.phone,item.summary,item.skills?.length,item.projects?.length,item.experience?.length,item.portfolioUrl];
  return <section className="border-b border-line px-5 py-4 text-sm leading-6">
    <div className="flex flex-wrap items-center gap-3">
      <span>{copyText("Thông tin đã điền ·","Fields completed ·")} {fields.filter(Boolean).length}/{fields.length}</span>
      {item.status==='INTERVIEW' && Number.isFinite(start) && <a className="underline" target="_blank" rel="noreferrer"
        href={'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(copyText("Phỏng vấn ","Interview ")+item.jobTitle)+'&dates='+stamp(start)+'/'+stamp(start+3600000)}>{copyText("Google Calendar · dự kiến 60 phút ↗","Google Calendar · 60 minutes ↗")}</a>}
      {item.status==='OFFER' && (item.offerReply ? <strong>{labels[item.offerReply]}</strong> :
        ['ACCEPT','DECLINE'].map(key=><button key={key} className="min-h-10 underline" onClick={()=>select(key)}>{labels[key]}</button>))}
      {item.deletionRequestedAt ? <span>{copyText("Đã gửi yêu cầu xóa hồ sơ","Deletion requested")}</span> :
        <button className="min-h-10 text-muted underline" onClick={()=>select('DELETE_REQUEST')}>{labels.DELETE_REQUEST}</button>}
    </div>
    {action && <div className="mt-3 rounded-xl bg-bg p-4">
      <p>{labels[action]} · {item.jobTitle}. {action==='DELETE_REQUEST'?copyText("HR sẽ xem xét yêu cầu. Hồ sơ chưa bị xóa.","HR will review this request. Your data is still available."):copyText("Bạn chỉ gửi được một lần.","You can only respond once.")}</p>
      <button disabled={busy} className="mr-4 min-h-11 font-semibold" onClick={submit}>{copyText("Xác nhận gửi","Confirm and send")}</button>
      <button disabled={busy} onClick={()=>select('')}>{copyText("Hủy","Cancel")}</button>
      {error && <p role="alert">{error}</p>}
    </div>}
    <details className="mt-3" onToggle={e=>{if(e.currentTarget.open) void sync()}}><summary className="cursor-pointer font-semibold">{copyText("Soạn CV từ hồ sơ","Create a CV from your profile")}</summary>
      <p className="my-2 text-muted">{copyText("Lưu tối đa 10 bản giới thiệu gần nhất cho vị trí này. Mở lại trên thiết bị khác bằng cùng email ứng tuyển.","Save up to ten introductions per role. Use the same email on another device to access them.")}</p>
      <textarea aria-label={copyText("Giới thiệu trong CV","CV introduction")} className="app-input w-full" rows={4} value={intro} maxLength={3000} onChange={e=>edit(e.target.value)}/>
      <div className="flex flex-wrap gap-4"><button className="min-h-11 underline" disabled={syncing || !intro.trim() || versions.some(v=>v.intro===intro.trim())} onClick={()=>sync({intro})}>{copyText("Lưu bản nháp","Save draft")}</button>
        <button disabled={syncing} onClick={()=>sync()}>{copyText("Đồng bộ","Sync")}</button>
        {draftError && <p role="alert">{draftError}</p>}
        {versions.map((v,i)=><span key={v._id} className="inline-flex items-center gap-2">
          <button className="underline" title={new Date(v.savedAt).toLocaleString()} onClick={()=>edit(v.intro)}>{copyText("Bản","Draft")} {i+1}</button>
          <button disabled={syncing} aria-label={copyText("Xóa bản ","Delete draft ")+(i+1)} onClick={()=>{if(confirm(copyText("Xóa bản nháp này trên mọi thiết bị?","Delete this draft on all devices?"))) void sync({remove:v._id})}}>×</button>
        </span>)}
        <button className="font-semibold" onClick={e=>{
          const preview = e.currentTarget.closest('details')?.querySelector('article');
          const win = window.open('','_blank');
          if (!win || !preview) return;
          win.opener=null;
          win.document.title='CV '+item.fullName;
          win.document.body.append(preview.cloneNode(true));
          win.print();
        }}>{copyText("In hoặc lưu PDF","Print or save PDF")}</button>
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

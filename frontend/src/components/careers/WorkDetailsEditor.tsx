/**
 * [Tuyển dụng & Cổng công khai] Biểu mẫu nhập hình thức làm việc (Onsite/Hybrid/Remote), địa điểm và lộ trình phát triển cho tin tuyển dụng.
 * @author nat
 */
import { useState } from 'react';
import { recruitmentApi, workModes, workModeLabel, type WorkDetails, type JobPosting } from '../../api/recruitment';

// [nat] Component giao diện WorkDetailsFields (Work Details Fields)
export function WorkDetailsFields({ value, onChange }: { value: WorkDetails; onChange: (next: WorkDetails) => void }) {
  return <fieldset className="grid min-w-0 gap-3 sm:grid-cols-2">
    <legend className="mb-2 font-semibold">Thông tin công khai trên Careers</legend>
    <label>Hình thức làm việc
      <select className="app-input mt-1" value={value.mode || ''} onChange={event => onChange({ ...value, mode: event.target.value as WorkDetails['mode'] })}>
        <option value="">Chưa công bố</option>
        {Object.entries(workModes).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
      </select>
    </label>
    <label>Nơi làm việc
      <input className="app-input mt-1" maxLength={160} value={value.location || ''} onChange={event => onChange({ ...value, location: event.target.value })} />
    </label>
    <label className="sm:col-span-2">Cơ hội phát triển
      <textarea className="app-input mt-1" rows={3} maxLength={600} value={value.growth || ''} onChange={event => onChange({ ...value, growth: event.target.value })} />
    </label>
  </fieldset>;
}

// [nat] Component giao diện WorkDetailsEditor (Work Details Editor)
export function WorkDetailsEditor({ job, onSaved }: {
  job: JobPosting;
  onSaved: (result: Pick<JobPosting, '_id' | 'workDetails'>) => void;
}) {
  const [draft, setDraft] = useState<WorkDetails | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const details = job.workDetails;
  async function save() {
    if (!draft || saving) return;
    setSaving(true);
    try {
      const result = await recruitmentApi.updateWorkDetails(job._id, draft);
      onSaved(result);
      setDraft(null);
      setNotice('Đã lưu thông tin công việc.');
    } catch {
      setNotice('Chưa lưu được. Vui lòng kiểm tra thông tin và thử lại.');
    } finally { setSaving(false); }
  }

  return <div className="mt-4 border-t border-line pt-3 text-sm [overflow-wrap:anywhere]">
    {draft ? <fieldset disabled={saving} className="min-w-0">
      <WorkDetailsFields value={draft} onChange={setDraft} />
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className="min-h-11 rounded-xl bg-primary px-4 font-semibold text-white" onClick={() => void save()}>{saving ? 'Đang lưu…' : 'Lưu thông tin công việc'}</button>
        <button type="button" className="min-h-11 px-3" onClick={() => { setDraft(null); setNotice(''); }}>Hủy</button>
      </div>
    </fieldset> : <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p>{workModeLabel(details?.mode)} · {details?.location || 'Chưa công bố nơi làm việc'}</p>
        <button type="button" className="min-h-11 font-semibold text-primary" onClick={() => { setDraft({ mode: '', location: '', growth: '', ...details }); setNotice(''); }}>Sửa thông tin công việc</button>
      </div>
      {details?.growth && <p className="whitespace-pre-line text-muted">{details.growth}</p>}
    </>}
    {notice && <p role="status" className="mt-2">{notice}</p>}
  </div>;
}

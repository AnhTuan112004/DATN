/**
 * [Tuyển dụng & Cổng công khai] Thẻ tóm tắt hồ sơ và điểm sàng lọc AI của ứng viên trong trang Tuyển dụng AI.
 * @author nat
 */
import { useState } from 'react';
import { recruitmentApi, type Candidate, type JobPosting } from '../../api/recruitment';

// [nat] Component giao diện CandidateBrief (ứng viên Brief)
export function CandidateBrief({ candidate, job }: { candidate: Candidate; job: JobPosting }) {
  const [highlights, setHighlights] = useState<string[]>([]);
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const project = candidate.projects?.find(item => item.name)?.name;
  const matched = candidate.aiScreening?.matchedSkills?.[0];
  const clarify = candidate.aiScreening?.missingSkills?.[0];
  const skill = matched || candidate.skills?.[0] || job.requirements?.skills?.[0];
  const questions = [
    project ? 'Trong dự án “' + project + '”, bạn trực tiếp phụ trách phần nào và đo kết quả ra sao?' :
      'Bạn có thể giới thiệu một dự án liên quan đến vị trí ' + job.title + ' và phần việc bạn trực tiếp thực hiện?',
    skill && skill !== clarify ? 'Bạn đã áp dụng ' + skill + ' để giải quyết vấn đề gì? Vì sao bạn chọn cách đó?' : '',
    clarify ? 'Vị trí này sử dụng ' + clarify + '. Bạn đã làm việc với công cụ hoặc kỹ năng tương tự nào?' :
      'Khi yêu cầu dự án thay đổi, bạn cùng nhóm đã điều chỉnh kế hoạch như thế nào?',
  ].filter(Boolean);

  async function extract() {
    setState('loading');
    try {
      const result = await recruitmentApi.getCvHighlights(job._id, candidate._id);
      setHighlights(result.excerpts);
      setState('ready');
    } catch { setState('error'); }
  }

  return <section aria-label="Chuẩn bị phỏng vấn" className="space-y-3 rounded-2xl border border-line bg-bg p-4 text-sm leading-6 [overflow-wrap:anywhere]">
    <h4 className="font-semibold">PeopleAI · Chuẩn bị phỏng vấn</h4>
    {candidate.summary && <p className="whitespace-pre-line"><strong>Ứng viên tự giới thiệu</strong> · {candidate.summary}</p>}
    {!!candidate.experience?.length && <ul>{candidate.experience.map((item, index) =>
      <li key={index}>{item.title} · {item.organization}</li>)}</ul>}
    {!!candidate.skills?.length && <p>Kỹ năng tự khai · {candidate.skills.join(', ')}</p>}
    {candidate.cvUrl?.startsWith('/uploads/cvs/') ? <>
      {state !== 'ready' && <button type="button" onClick={() => void extract()} disabled={state === 'loading'} className="min-h-11 rounded-xl border border-line bg-surface px-3 font-semibold text-primary">
        {state === 'loading' ? 'Đang đọc CV…' : state === 'error' ? 'Thử đọc lại CV' : 'Trích ý chính từ CV'}
      </button>}
      {state === 'error' && <p role="alert">Chưa đọc được tệp. Hãy thử lại hoặc xem CV gốc.</p>}
      {state === 'ready' && <div role="status">
        {highlights.length ? <><p className="font-semibold">Trích từ CV đã nộp</p>
          {highlights.map(line => <blockquote className="mt-2 border-l-2 border-primary pl-3" key={line}>“{line}”</blockquote>)}</> :
          <p>Chưa tìm thấy đoạn văn bản phù hợp. Hãy kiểm tra CV gốc.</p>}
      </div>}
    </> : <p className="text-xs text-muted">Chỉ dùng dữ liệu hồ sơ. Hệ thống không tự mở liên kết CV bên ngoài.</p>}
    <h5 className="font-semibold">Câu hỏi gợi ý</h5>
    <ol className="list-decimal space-y-2 pl-5">{questions.map(question => <li key={question}>{question}</li>)}</ol>
    <p className="text-xs leading-5 text-muted">Gợi ý theo mẫu từ hồ sơ và yêu cầu vị trí. Hãy đối chiếu CV gốc trước khi sử dụng. Các câu hỏi chỉ hiển thị nội bộ.</p>
  </section>;
}

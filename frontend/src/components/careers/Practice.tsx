/**
 * [Web Tuyển dụng] Khối luyện tập câu hỏi phỏng vấn mẫu theo từng nhóm vị trí công việc.
 * @author nat
 */
import { useEffect, useRef, useState } from 'react';
import { Mic, Volume2 } from 'lucide-react';

interface Dictation {
  lang: string;
  onresult: (event: { results: { transcript: string }[][] }) => void;
  onend: () => void;
  onerror: () => void;
  start(): void;
  abort(): void;
}
type VoiceWindow = Window & {
  SpeechRecognition?: new () => Dictation;
  webkitSpeechRecognition?: new () => Dictation;
  LanguageModel?: {
    availability(): Promise<string>;
    create(): Promise<{ prompt: (input: string) => Promise<string>; destroy(): void }>;
  };
};

// [nat] Component giao diện VoiceControls (Voice Controls)
export function VoiceControls({ read, write, onListen }: { onListen?: (active: boolean) => void; read: string; write: (text: string) => void }) {
  const [status, setStatus] = useState('');
  const [listening, listen] = useState(false);
  useEffect(() => {
    onListen?.(listening);
    return () => onListen?.(false);
  }, [listening, onListen]);
  const [speaking, speak] = useState(false);
  const current = useRef<Dictation | undefined>(undefined);
  const voice = window as VoiceWindow;
  const Recognition = voice.SpeechRecognition || voice.webkitSpeechRecognition;
  const lang = 'vi-VN';
  useEffect(() => () => { current.current?.abort(); window.speechSynthesis?.cancel(); }, []);
  function record() {
    if (listening) { current.current?.abort(); return; }
    if (!Recognition) return;
    if (!window.confirm('Trình duyệt có thể gửi âm thanh tới dịch vụ nhận dạng giọng nói. Tiếp tục?')) return;
    window.speechSynthesis?.cancel();
    const mic = new Recognition();
    current.current = mic;
    mic.lang = lang;
    mic.onresult = event => write(event.results[0][0].transcript.slice(0,400));
    mic.onend = () => listen(false);
    mic.onerror = () => { listen(false); setStatus('Chưa nhận được giọng nói. Bạn có thể nhập bằng bàn phím.'); };
    setStatus('');
    try { listen(true); mic.start(); } catch { mic.onerror(); }
  }
  function say() {
    speechSynthesis.cancel();
    if (speaking) { speak(false); return; }
    const utterance = new SpeechSynthesisUtterance(read.replace(/\*/g, ''));
    utterance.lang = lang;
    utterance.onend = utterance.onerror = () => speak(false);
    speak(true);
    speechSynthesis.speak(utterance);
  }
  return <div className="flex flex-wrap items-center gap-3 text-xs text-primary">
    {Recognition && <button type="button" disabled={speaking} aria-pressed={listening} onClick={record} className="inline-flex min-h-10 items-center gap-1"><Mic size={16}/>{listening ? ('Dừng') : ('Nói')}</button>}
    {read && 'speechSynthesis' in window && <button disabled={listening} type="button" onClick={say} className="inline-flex min-h-10 items-center gap-1"><Volume2 size={16}/>{speaking ? ('Dừng đọc') : ('Nghe')}</button>}
    {status && <span role="status">{status}</span>}
  </div>;
}

// [nat] Component giao diện Practice (Practice)
export function Practice({ title, skills }: { title: string; skills: string[] }) {
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const skill = skills[0] || 'kỹ năng chính trong mô tả công việc';
  const dataRole = /data|machine learning|phân tích dữ liệu|dữ liệu/i.test(title + ' ' + skills.join(' '));
  const questions = [
    'Hãy chọn một đồ án, bài tập hoặc công việc liên quan đến vị trí ' + title + '. Mục tiêu là gì và bạn trực tiếp phụ trách phần nào?',
    'Kể về một vấn đề cụ thể bạn gặp khi dùng ' + skill + '. Bạn đã thử cách nào, vì sao chọn cách đó và điều gì đã xảy ra?',
    dataRole
      ? 'Với một bài toán dữ liệu bạn từng làm, bạn kiểm tra dữ liệu và đánh giá kết quả như thế nào? Nêu giới hạn bạn nhận ra.'
      : 'Bạn đã biết cách nào để kiểm tra kết quả công việc của mình? Nếu làm lại, bạn sẽ thay đổi điều gì?',
  ];
  async function review() {
    const model = (window as VoiceWindow).LanguageModel;
    setBusy(true);
    let modelTip = '';
    try {
      if (model && await model.availability() === 'available') {
        const session = await model.create();
        try {
          modelTip = await session.prompt('Hãy góp ý ngắn bằng tiếng Việt cho câu trả lời phỏng vấn sau. Nêu một điểm đã rõ và một điều cần bổ sung. Không chấm điểm, không bịa thành tích hoặc số liệu. Câu hỏi: ' + questions[step] + '\nCâu trả lời: ' + answer);
        } finally { session.destroy(); }
      }
    } catch { /* The browser model is optional. */ }
    finally { setBusy(false); }
    const text = answer.trim();
    const words = text ? text.split(/\s+/).length : 0;
    const hasContext = /đồ án|dự án|bài tập|thực tập|công việc|khi|trong lúc|mục tiêu/i.test(text);
    const hasContribution = /\b(tôi|mình|em)\b|phụ trách|trực tiếp|tự làm|đảm nhiệm/i.test(text);
    const hasMethod = /dùng|sử dụng|phân tích|thiết kế|xây dựng|thử nghiệm|kiểm tra|triển khai|tối ưu|python|sql|excel|machine learning/i.test(text)
      || skills.some(item => item && text.toLowerCase().includes(item.toLowerCase()));
    const hasEvidence = /\d|kết quả|hoàn thành|cải thiện|phản hồi|đạt được|giảm|tăng|độ chính xác|kiểm chứng/i.test(text);
    const hasReflection = /bài học|nếu làm lại|lần sau|cải thiện|rút ra/i.test(text);
    const line = (ok: boolean, label: string, tip: string) => `${ok ? '✓ Đã có' : '○ Nên bổ sung'} · ${label}${ok ? '' : ' — ' + tip}`;
    const checklist = [
      line(hasContext, 'Bối cảnh và mục tiêu', 'Nêu bạn đang làm đồ án, bài tập hay công việc nào và cần giải quyết việc gì.'),
      line(hasContribution, 'Phần việc của riêng bạn', 'Dùng “em/tôi đã…” rồi kể rõ hành động của bạn, tách biệt phần làm chung của nhóm.'),
      line(hasMethod, 'Cách làm và kỹ năng', `Nêu các bước bạn thực hiện và chỉ nhắc ${skill} nếu thật sự đã dùng.`),
      line(hasEvidence, 'Kết quả hoặc cách kiểm tra', 'Cho biết điều gì thay đổi hoặc bạn kiểm tra kết quả ra sao. Không cần bịa số liệu.'),
      line(hasReflection, 'Bài học rút ra', 'Kết thúc bằng điều bạn học được hoặc điều sẽ làm khác đi.'),
    ];
    const shortAnswer = words < 8
      ? 'Câu trả lời hiện quá ngắn để người phỏng vấn hiểu kinh nghiệm của bạn. Hãy chọn một ví dụ thật; nếu chưa có kinh nghiệm, có thể dùng bài tập hoặc đồ án.'
      : words < 20 ? 'Bạn mới nêu ý chính. Thêm vài câu về bối cảnh, hành động của bạn và kết quả để câu trả lời có ích hơn.' : '';
    const template = 'Khung tham khảo: Bối cảnh… / Mục tiêu… / Em trực tiếp… / Kết quả hoặc cách kiểm tra… / Bài học…';
    setFeedback([
      shortAnswer,
      modelTip.trim() ? `Gợi ý trên thiết bị: ${modelTip.trim()}` : 'Góp ý theo tiêu chí · Được xử lý trên trình duyệt',
      ...checklist,
      dataRole && 'Với câu hỏi dữ liệu, nếu đúng với trải nghiệm của bạn, hãy nói thêm dữ liệu đầu vào, cách kiểm chứng và giới hạn của kết quả.',
      template,
    ].filter(Boolean).join('\n'));
  }
  return <details id="practice" className="scroll-mt-24 mt-5 rounded-2xl bg-bg p-5">
    <summary className="cursor-pointer text-lg font-semibold">Luyện phỏng vấn với PeopleAI</summary>
    <p className="mt-3 text-sm text-muted">Luyện với câu hỏi gắn với vị trí này. Câu trả lời được góp ý theo bối cảnh, phần việc của bạn, cách làm, kết quả và bài học; không chấm điểm và không gửi cho nhà tuyển dụng.</p>
    <h3 className="mt-4 font-semibold">{step + 1}/3 · {questions[step]}</h3>
    <VoiceControls read={feedback || questions[step]} write={value => { setAnswer(value); setFeedback(''); }}/>
    <textarea className="app-input min-h-32 w-full" aria-label={questions[step]} value={answer} maxLength={3000} onChange={e => { setAnswer(e.target.value); setFeedback(''); }} disabled={busy} />
    <p className="my-3 whitespace-pre-line text-sm leading-6" role="status">{feedback}</p>
    <div className="flex flex-wrap gap-4">
      <button disabled={!answer.trim() || busy} className="rounded-xl bg-primary px-4 py-3 text-white disabled:opacity-50" onClick={review}>{busy ? '…' : 'Nhận góp ý'}</button>
      <button disabled={busy} onClick={() => { setStep((step + 1) % 3); setAnswer(''); setFeedback(''); }}>{step === 2 ? ('Luyện lại') : ('Câu tiếp theo')}</button>
    </div>
  </details>;
}

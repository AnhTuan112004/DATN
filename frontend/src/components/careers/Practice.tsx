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

export function VoiceControls({ read, write, english, onListen }: { onListen?: (active: boolean) => void; read: string; write: (text: string) => void; english: boolean }) {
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
  const lang = english ? 'en-US' : 'vi-VN';
  useEffect(() => () => { current.current?.abort(); window.speechSynthesis?.cancel(); }, []);
  function record() {
    if (listening) { current.current?.abort(); return; }
    if (!Recognition) return;
    if (!window.confirm(english ? 'Your browser may process audio online. Continue?' : 'Trình duyệt có thể gửi âm thanh tới dịch vụ nhận dạng giọng nói. Tiếp tục?')) return;
    window.speechSynthesis?.cancel();
    const mic = new Recognition();
    current.current = mic;
    mic.lang = lang;
    mic.onresult = event => write(event.results[0][0].transcript.slice(0,400));
    mic.onend = () => listen(false);
    mic.onerror = () => { listen(false); setStatus(english ? 'Use your keyboard instead.' : 'Chưa nhận được giọng nói. Bạn có thể nhập bằng bàn phím.'); };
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
    {Recognition && <button type="button" disabled={speaking} aria-pressed={listening} onClick={record} className="inline-flex min-h-10 items-center gap-1"><Mic size={16}/>{listening ? (english ? 'Stop' : 'Dừng') : (english ? 'Dictate' : 'Nói')}</button>}
    {read && 'speechSynthesis' in window && <button disabled={listening} type="button" onClick={say} className="inline-flex min-h-10 items-center gap-1"><Volume2 size={16}/>{speaking ? (english ? 'Stop' : 'Dừng đọc') : (english ? 'Listen' : 'Nghe')}</button>}
    {status && <span role="status">{status}</span>}
  </div>;
}

export function Practice({ title, skills, english }: { title: string; skills: string[]; english: boolean }) {
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const skill = skills[0] || (english ? 'your main skill' : 'kỹ năng chính của bạn');
  const questions = english ? [
    'What experience best prepares you for ' + title + '?',
    'Describe a problem you solved using ' + skill + '. What did you do yourself?',
    'How did you know that your solution worked? What would you change next time?',
  ] : [
    'Trải nghiệm nào giúp bạn sẵn sàng nhất cho vị trí ' + title + '?',
    'Kể về một vấn đề bạn từng giải quyết bằng ' + skill + '. Bạn trực tiếp làm phần nào?',
    'Bạn đã kiểm chứng kết quả thế nào? Nếu làm lại, bạn sẽ thay đổi điều gì?',
  ];
  async function review() {
    const model = (window as VoiceWindow).LanguageModel;
    setBusy(true);
    try {
      if (model && await model.availability() === 'available') {
        const session = await model.create();
        try {
          const tip = await session.prompt('Give two short coaching suggestions in ' + (english ? 'English' : 'Vietnamese') + ' on clarity and evidence only. Do not score the candidate. Question: ' + questions[step] + '\nAnswer: ' + answer);
          if (tip.trim()) { setFeedback('AI · ' + tip); return; }
        } finally { session.destroy(); }
      }
    } catch { /* The browser model is optional. */ }
    finally { setBusy(false); }
    const advice = [];
    if (answer.trim().split(/\s+/).length < 20) advice.push(english ? 'Give a specific situation and your role.' : 'Hãy nêu hoàn cảnh cụ thể và phần việc của bạn.');
    if (!/tôi|mình|\bi\b|\bmy\b/i.test(answer)) advice.push(english ? 'Describe your own contribution.' : 'Phân biệt việc bạn trực tiếp làm với việc của nhóm.');
    if (!/\d|kết quả|phản hồi|result|feedback/i.test(answer)) advice.push(english ? 'Add a measurable result or feedback.' : 'Bổ sung kết quả đo được hoặc phản hồi thực tế.');
    if (skills.length && !skills.some(s => answer.toLowerCase().includes(s.toLowerCase()))) advice.push(english ? 'Connect the example to ' + skill + '.' : 'Liên hệ ví dụ với ' + skill + ' nếu phù hợp.');
    setFeedback((english ? 'Checklist · ' : 'Gợi ý theo tiêu chí · ') + (advice.join(' ') || (english ? 'Explain one trade-off and a lesson learned.' : 'Thử bổ sung một quyết định khó và bài học rút ra.')));
  }
  return <details id="practice" className="scroll-mt-24 mt-5 rounded-2xl bg-bg p-5">
    <summary className="cursor-pointer text-lg font-semibold">{english ? 'Practice the interview' : 'Luyện phỏng vấn với PeopleAI'}</summary>
    <p className="mt-3 text-sm text-muted">{english ? 'Local practice only. Uses on-device AI when available, otherwise a checklist.' : 'Luyện tập riêng trên trình duyệt. Dùng AI trên thiết bị nếu có, hoặc góp ý theo tiêu chí. Câu trả lời không gửi cho nhà tuyển dụng.'}</p>
    <h3 className="mt-4 font-semibold">{step + 1}/3 · {questions[step]}</h3>
    <VoiceControls read={feedback || questions[step]} write={value => { setAnswer(value); setFeedback(''); }} english={english}/>
    <textarea className="app-input min-h-32 w-full" aria-label={questions[step]} value={answer} maxLength={3000} onChange={e => { setAnswer(e.target.value); setFeedback(''); }} disabled={busy} />
    <p className="my-3 text-sm leading-6" role="status">{feedback}</p>
    <div className="flex flex-wrap gap-4">
      <button disabled={!answer.trim() || busy} className="rounded-xl bg-primary px-4 py-3 text-white disabled:opacity-50" onClick={review}>{busy ? '…' : english ? 'Get feedback' : 'Nhận góp ý'}</button>
      <button disabled={busy} onClick={() => { setStep((step + 1) % 3); setAnswer(''); setFeedback(''); }}>{step === 2 ? (english ? 'Restart' : 'Luyện lại') : (english ? 'Next question' : 'Câu tiếp theo')}</button>
    </div>
  </details>;
}

/**
 * [Web Tuyển dụng] Hộp chat trợ lý tuyển dụng công khai PeopleAI Career giải đáp câu hỏi về vị trí và phúc lợi.
 * @author nat
 */
import { VoiceControls } from './Practice';
/**
 * [Tuyển dụng & Cổng công khai] Trợ lý công khai PeopleAI Career giải đáp câu hỏi tuyển dụng (tách biệt hoàn toàn với dữ liệu nội bộ).
 */
import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, Send, Sparkles, X } from 'lucide-react';
import { careerContentApi, type PublicCareerAssistantResponse } from '../../api/careerContent';
import { PeopleAIPlanet } from '../common/PeopleAIPlanet';
import { useDialogA11y } from '../../hooks/useDialogA11y';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  links?: Array<{ label: string; href: string }>;
};

const QUICK_PROMPTS = [
  "Tìm việc phù hợp với kỹ năng",
  "Tìm hiểu chế độ phúc lợi",
  "Chuẩn bị phỏng vấn",
  "Tra cứu hồ sơ (cần xác thực)",
];

const renderFormattedLines = (text: string) => text.split('\n').map((line, idx) => {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return (
    <p key={idx} className={idx > 0 ? 'mt-1.5' : ''}>
      {parts.map((part, partIdx) => (
        part.startsWith('**') && part.endsWith('**')
          ? <strong key={partIdx} className="font-semibold text-fg">{part.slice(2, -2)}</strong>
          : <React.Fragment key={partIdx}>{part}</React.Fragment>
      ))}
    </p>
  );
});

export const CareerAssistantWidget: React.FC<{ jobTitle?: string; hideLauncher?: boolean; visible?: boolean; onVisibleChange?: (open: boolean) => void }> = ({ hideLauncher, visible, onVisibleChange, jobTitle }) => {
  const [proactive, setProactive] = useState(()=>localStorage.getItem('pi-hints')!=='off');
  const [welcome, setWelcome] = useState(() => proactive && !sessionStorage.getItem('pi-welcome'));
  const [context, setContext] = useState('');
  React.useEffect(() => {
    if (!welcome) return;
    sessionStorage.setItem('pi-welcome', '1');
    const timer = setTimeout(() => setWelcome(false), 7000);
    return () => clearTimeout(timer);
  }, [welcome]);
  const [localOpen, setLocalOpen] = useState(false);
  const open = visible ?? localOpen;
  const setOpen = onVisibleChange ?? setLocalOpen;
  React.useEffect(() => {
    if (!open) return;
    const section = Array.from(document.querySelectorAll('main section[id]')).find(el => {
      const rect = el.getBoundingClientRect();
      return rect.top < innerHeight / 2 && rect.bottom > innerHeight / 2;
    });
    setContext(section?.id || '');
  }, [open]);
  const [listening, setListening] = useState(false);
  const [greeting, greet] = useState(false);
  useEffect(() => {
    greet(open);
    const timer = setTimeout(() => greet(false), 1100);
    return () => clearTimeout(timer);
  }, [open]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: "Chào bạn, mình là PeopleAI. Bạn muốn làm công việc gì? Hãy thử nhập một kỹ năng hoặc hỏi mình về cách ứng tuyển.",
    },
  ]);

  const closeDialog = useCallback(() => setOpen(false), [setOpen]);
  const dialogRef = useDialogA11y<HTMLElement>(open, closeDialog);

  const ask = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || loading) return;
    setInput('');
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: question }]);
    setLoading(true);
    try {
      const response: PublicCareerAssistantResponse = await careerContentApi.askCareerAssistant(question);
      setMessages((prev) => [...prev, {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: response.answer,
        links: response.links,
      }]);
    } catch {
      setMessages((prev) => [...prev, {
        id: `e-${Date.now()}`,
        role: 'assistant',
        text: "Không thể kết nối trợ lý nghề nghiệp lúc này. Bạn vẫn có thể xem trực tiếp danh sách việc làm đang mở hoặc mở Candidate Portal.",
        links: [
          { label: "Xem việc làm", href: '/careers#jobs' },
          { label: "Mở Candidate Portal", href: '/candidate-portal' },
        ],
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {!hideLauncher && <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Mở trợ lý nghề nghiệp PeopleAI Career"
        data-ui="career-assistant-trigger"
        className="fixed bottom-20 right-4 z-40 inline-flex min-h-12 max-sm:size-12 max-sm:justify-center max-sm:px-1 items-center gap-2.5 rounded-full border border-primary/25 bg-[#171A39] px-4 py-2.5 text-sm font-semibold text-white shadow-hard transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:bottom-6 sm:right-6"
      >
        <PeopleAIPlanet variant="chat" state={listening ? 'listening' : loading ? 'thinking' : greeting ? 'greeting' : open && messages.length > 1 ? 'responding' : 'idle'} />
        <span className="hidden sm:inline">{welcome ? ("Chào bạn, cần giúp gì?") : 'PeopleAI Career'}</span>
      </button>}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-end bg-slate-950/50 p-0 sm:p-6"
          onMouseDown={(event) => { if (event.target === event.currentTarget) closeDialog(); }}
        >
          <section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="career-assistant-title"
            data-ui="career-assistant-dialog"
            className="flex h-[82svh] max-h-[640px] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-hard sm:w-[420px] sm:rounded-3xl"
          >
            <header className="flex items-center justify-between gap-3 border-b border-line bg-[#10132B] px-5 py-4 text-white">
              <div className="flex items-center gap-3">
                <PeopleAIPlanet variant="chat" state={listening ? 'listening' : loading ? 'thinking' : greeting ? 'greeting' : open && messages.length > 1 ? 'responding' : 'idle'} />
                <div>
                  <h2 id="career-assistant-title" className="text-sm font-semibold">PeopleAI Career</h2>
                  <p className="text-[11px] text-slate-300">Trợ lý nghề nghiệp · Chỉ dữ liệu công khai</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDialog}
                aria-label="Đóng trợ lý nghề nghiệp"
                className="grid h-9 w-9 place-items-center rounded-xl border border-white/15 text-white hover:bg-white/10"
              >
                <X size={17} />
              </button>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
              {jobTitle ? <a className="block font-medium text-primary" href="#practice" onClick={() => { document.getElementById('practice')?.setAttribute('open', ''); closeDialog(); }}>Luyện phỏng vấn · {jobTitle} ↗</a> :
                <a className="block font-medium text-primary" onClick={() => { if (context === 'jobs') document.getElementById('career-match')?.setAttribute('open', ''); closeDialog(); }} href={context === 'jobs' ? '#career-match' : context === 'culture' ? '#teams' : '#jobs'}>
                  {context === 'jobs' ? ("Đối chiếu CV") : context === 'culture' ? ("Khám phá đội nhóm") : ("Tìm vị trí đang tuyển")} ↗
                </a>}
              <label className="flex min-h-10 items-center gap-2 text-xs">
                <input type="checkbox" checked={proactive} onChange={e=>{
                  setProactive(e.target.checked);
                  setWelcome(false);
                  localStorage.setItem('pi-hints',e.target.checked?'on':'off');
                }}/>
                Hiện lời chào và gợi ý
              </label>
              {proactive && !jobTitle && <a href="#career-plan" className="block font-semibold underline" onClick={()=>{
                document.getElementById('career-plan')?.setAttribute('open',''); closeDialog();
              }}>Lên lộ trình 3 tuần cho vị trí của bạn</a>}
              {messages.map((msg) => (
                <div key={msg.id} className={msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                  <div className={`max-w-[88%] rounded-2xl px-4 py-3 leading-6 ${msg.role === 'user' ? 'bg-primary text-white' : 'border border-line bg-bg text-muted'}`}>
                    {msg.role === 'user' ? msg.text : renderFormattedLines(msg.text)}
                    {!!msg.links?.length && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {msg.links.map((link) => (
                          <a
                            key={`${msg.id}-${link.href}-${link.label}`}
                            href={link.href}
                            onClick={closeDialog}
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-primary/30 bg-primary/5 px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10"
                          >
                            <span>{link.label}</span>
                            <ArrowUpRight size={13} aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <p role="status" className="inline-flex items-center gap-2 text-xs text-muted">
                  <Sparkles size={14} className="text-primary" /> Đang tìm thông tin công khai…
                </p>
              )}
            </div>

            <div className="border-t border-line bg-bg/70 p-3">
              <div className="mb-2.5 flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={loading}
                    onClick={() => void ask(prompt)}
                    className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-fg transition hover:border-primary/50 hover:text-primary disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
              <VoiceControls onListen={setListening} read={[...messages].reverse().find(m => m.role === 'assistant')?.text || ''} write={setInput} />
              <form
                className="flex items-center gap-2"
                onSubmit={(event) => { event.preventDefault(); void ask(input); }}
              >
                <label className="sr-only" htmlFor="career-assistant-input">Nhập câu hỏi nghề nghiệp</label>
                <input
                  id="career-assistant-input"
                  value={input}
                  maxLength={400}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Hỏi về kỹ năng, phúc lợi, phỏng vấn…"
                  className="app-input flex-1 text-sm"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Gửi câu hỏi"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-white disabled:opacity-50"
                >
                  <Send size={16} />
                </button>
              </form>
            </div>
          </section>
        </div>
      )}
    </>
  );
};

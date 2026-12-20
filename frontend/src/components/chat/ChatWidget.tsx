/**
 * [Chatbot HR AI & RAG] Cửa sổ Chatbot HR AI nổi ở góc dưới phải cho phép hỏi đáp phép năm, công, phiếu lương và nội quy.
 * @author nat
 */
import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  X,
  Send,
  Trash2,
  Bot,
  User,
  Loader2,
  Copy,
  Check,
  Cpu,
  FileText,
  FileSpreadsheet,
  Plus,
  Maximize2,
  Minimize2,
  Mic,
  MicOff,
  Sparkles,
  History,
  MessageSquare,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { sendChatMessage, analyzeDocumentApi, ChatMessage } from '../../api/ai';
import { MarkdownRenderer } from './MarkdownRenderer';
import { PeopleAIOrb } from '../common/PeopleAIOrb';
import { PeopleAIMascot } from '../common/PeopleAIMascot';
import { BrandWallpaper } from '../common/BrandWallpaper';

type PeopleAIPrompt = { text: string; label: string };

// Gợi ý câu hỏi theo trang và vai trò; đây chỉ là lối tắt, backend vẫn kiểm tra quyền dữ liệu.
const getPeopleAIPrompts = (pathname: string, role?: string): PeopleAIPrompt[] => {
  const selfPrompts: PeopleAIPrompt[] = [
    { text: 'Tôi còn bao nhiêu ngày phép năm?', label: 'Số dư phép' },
    { text: 'Tóm tắt chấm công tháng này của tôi', label: 'Chấm công của tôi' },
    { text: 'Tra cứu quy định nghỉ phép của công ty', label: 'Chính sách nghỉ phép' },
  ];
  const payslipPrompt: PeopleAIPrompt = { text: 'Xem phiếu lương tháng này của tôi', label: 'Phiếu lương của tôi' };
  const policyPrompt = (query: string, label: string): PeopleAIPrompt => ({ text: `Tra cứu chính sách công ty về ${query}`, label });
  const teamLeavePrompt: PeopleAIPrompt = { text: 'Thống kê tình hình nghỉ phép của phòng tôi', label: 'Nghỉ phép phòng ban' };
  const companySummaryPrompt: PeopleAIPrompt = { text: 'Tổng hợp tình hình toàn công ty cho tôi', label: 'Tổng quan công ty' };
  const recruitmentSummaryPrompt: PeopleAIPrompt = { text: 'Tổng hợp tình hình tuyển dụng hiện tại', label: 'Tổng quan tuyển dụng' };
  const normalizedRole = role || 'EMPLOYEE';
  const canViewTeam = ['CEO', 'HR_MANAGER', 'MANAGER'].includes(normalizedRole);

  if (pathname.startsWith('/payrolls') || pathname === '/payroll') {
    return [payslipPrompt, policyPrompt('thuế thu nhập cá nhân', 'Chính sách thuế'), selfPrompts[1]];
  }
  if (pathname.startsWith('/leave-requests') || pathname === '/leave') {
    return [selfPrompts[0], policyPrompt('nghỉ phép và quy trình phê duyệt', 'Quy trình nghỉ phép'), ...(canViewTeam ? [teamLeavePrompt] : [])];
  }
  if (pathname.startsWith('/attendance')) {
    return [selfPrompts[1], policyPrompt('giờ làm việc và đi muộn', 'Giờ làm việc'), selfPrompts[0]];
  }
  if (pathname.startsWith('/recruitment') || pathname.startsWith('/careers') || pathname.startsWith('/candidate-portal')) {
    return [
      ...(['CEO', 'HR_MANAGER'].includes(normalizedRole) ? [recruitmentSummaryPrompt] : []),
      policyPrompt('tuyển dụng và các bước phỏng vấn', 'Quy trình tuyển dụng'),
      policyPrompt('quyền riêng tư và xử lý dữ liệu ứng viên', 'Dữ liệu ứng viên'),
    ];
  }
  if (pathname.startsWith('/rag')) {
    return [policyPrompt('quy định và hướng dẫn nội bộ', 'Tra cứu nội quy'), policyPrompt('nghỉ phép và chấm công', 'Phép & chấm công')];
  }
  if (pathname.startsWith('/users') || pathname.startsWith('/departments')) {
    return normalizedRole === 'CEO' ? [companySummaryPrompt, teamLeavePrompt, selfPrompts[2]] : canViewTeam ? [teamLeavePrompt, selfPrompts[2], selfPrompts[0]] : selfPrompts;
  }
  if (pathname.startsWith('/retention')) {
    return normalizedRole === 'CEO' ? [companySummaryPrompt, policyPrompt('bảo mật và sử dụng dữ liệu nhân sự', 'Bảo mật dữ liệu')] : [policyPrompt('bảo mật và sử dụng dữ liệu nhân sự', 'Bảo mật dữ liệu'), ...selfPrompts.slice(0, 2)];
  }
  if (pathname.startsWith('/audit-logs')) {
    return normalizedRole === 'CEO' ? [companySummaryPrompt, policyPrompt('lưu trữ và bảo mật hồ sơ nhân sự', 'Bảo mật hồ sơ')] : selfPrompts;
  }
  if (pathname === '/' || pathname === '') {
    if (normalizedRole === 'CEO') return [companySummaryPrompt, teamLeavePrompt, payslipPrompt];
    if (canViewTeam) return [teamLeavePrompt, selfPrompts[0], selfPrompts[1]];
  }
  return selfPrompts;
};

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
  activeDocumentContext?: { fileName: string; content: string } | null;
}

// [nat] Component giao diện ChatWidget (trò chuyện AI tiện ích nổi)
export const ChatWidget: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();

  // Đổi đường dẫn hoặc vai trò sẽ cập nhật các câu hỏi gợi ý cho đúng ngữ cảnh người dùng.
  const contextualPrompts = getPeopleAIPrompts(location.pathname, user?.role);

  // 1. Quản lý trạng thái mở/đóng và toàn màn hình (SessionStorage)
  const [isOpen, setIsOpenState] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('pi_chat_widget_open') === 'true';
    }
    return false;
  });

  // Ghi trạng thái mở/đóng vào sessionStorage để giữ trải nghiệm trong phiên trình duyệt hiện tại.
  const setIsOpen = (value: boolean | ((prev: boolean) => boolean)) => {
    setIsOpenState((prev) => {
      const next = typeof value === 'function' ? value(prev) : value;
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('pi_chat_widget_open', next ? 'true' : 'false');
      }
      return next;
    });
  };

  const launcherButtonRef = useRef<HTMLButtonElement>(null);
  const historyToggle = useRef<HTMLButtonElement>(null);
  const [isSidebarOpenInWidget, setIsSidebarOpenInWidget] = useState(false);
  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus({ preventScroll: true });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.stopPropagation();
      setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.setTimeout(() => launcherButtonRef.current?.focus(), 0);
    };
  }, [isOpen]);

  const [isFullscreen, setIsFullscreenState] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('pi_chat_fullscreen') === 'true';
    }
    return false;
  });

  // Lưu riêng trạng thái toàn màn hình để khôi phục bố cục chat khi người dùng quay lại.
  const setIsFullscreen = (value: boolean | ((prev: boolean) => boolean)) => {
    setIsFullscreenState((prev) => {
      const next = typeof value === 'function' ? value(prev) : value;
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('pi_chat_fullscreen', next ? 'true' : 'false');
      }
      return next;
    });
  };

  // Drawer danh sách phiên ở chế độ Widget nổi
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const update = () => setWide(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const pinnedHistory = wide && isFullscreen;
  const drawerOpen = !pinnedHistory && isSidebarOpenInWidget;
  useEffect(() => {
    if (!isOpen || pinnedHistory) setIsSidebarOpenInWidget(false);
  }, [isOpen, pinnedHistory]);

  // 2. Bộ chọn mô hình AI
  // Mô hình được chọn chỉ là tùy chọn giao diện; máy chủ vẫn quyết định mô hình khả dụng.
  const [selectedModel, setSelectedModel] = useState<'gemini-3.5-flash' | 'gemini-3.1-flash-lite'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('pi_chat_selected_model');
      if (saved === 'gemini-3.1-flash-lite') return 'gemini-3.1-flash-lite';
    }
    return 'gemini-3.5-flash';
  });

  const handleModelChange = (model: 'gemini-3.5-flash' | 'gemini-3.1-flash-lite') => {
    setSelectedModel(model);
    if (typeof window !== 'undefined') {
      localStorage.setItem('pi_chat_selected_model', model);
    }
  };

  const [inputMessage, setInputMessage] = useState('');
  const [pendingSessions, setPendingSessions] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Cho phép các phần khác của ứng dụng mở trợ lý và điền sẵn câu hỏi qua sự kiện nội bộ.
  useEffect(() => {
    const openPeopleAI = (event: Event) => {
      setIsOpenState(true);
      sessionStorage.setItem('pi_chat_widget_open', 'true');
      const draft = (event as CustomEvent<{ draft?: string }>).detail?.draft;
      if (typeof draft === 'string') setInputMessage(draft.slice(0, 500));
    };
    window.addEventListener('peopleai:open', openPeopleAI);
    return () => window.removeEventListener('peopleai:open', openPeopleAI);
  }, []);

  // Nhận diện giọng nói tiếng Việt; dừng và giải phóng callback khi đóng chat để tránh mic chạy nền.
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const cancelDictation = () => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    recognition.onresult = recognition.onstart = recognition.onend = recognition.onerror = null;
    recognitionRef.current = null;
    recognition.abort();
  };
  useEffect(() => {
    if (!isOpen) setIsListening(false);
    return cancelDictation;
  }, [isOpen]);

  const toggleListening = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Trình duyệt của bạn chưa hỗ trợ Web Speech API. Bạn vui lòng sử dụng Google Chrome hoặc Microsoft Edge để nói qua micro.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'vi-VN';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setInputMessage((prev) => (prev ? `${prev.trim()} ${transcript}` : transcript));
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('SpeechRecognition error:', event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Lỗi khi kích hoạt micro:', err);
      setIsListening(false);
    }
  };

  // State hỗ trợ Đọc & Phân Tích Hợp Đồng / File DOCX/XLSX
  const [selectedDocFile, setSelectedDocFile] = useState<File | null>(null);
  const [documentUploadError, setDocumentUploadError] = useState('');
  const [sampleDoc, setSampleDoc] = useState<{ fileName: string; content: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Định danh người dùng
  const currentUserId = (user as any)?._id || (user as any)?.id || (user as any)?.employeeCode || (user as any)?.email;
  const sessionsStorageKey = currentUserId ? `pi_chat_sessions_${currentUserId}` : 'pi_chat_sessions_guest';

  const getWelcomeMessage = (userName?: string): ChatMessage => ({
    id: 'msg-welcome',
    sender: 'assistant',
    text: `Chào **${userName || 'bạn'}**! Tôi là **Trợ Lý Nhân Sự AI** được tích hợp mô hình ${selectedModel === 'gemini-3.1-flash-lite' ? 'Gemini 3.1 Flash-Lite' : 'Gemini 3.5 Flash'}.

* **Tra cứu thông tin nội bộ:** Hỏi số dư phép năm, phiếu lương, tóm tắt chấm công.
* **Đọc & Thẩm định tài liệu:** Bấm biểu tượng 📎 hoặc dấu **+** để nạp PDF, file Word (\`.docx\`) hoặc Excel (\`.xlsx\`) — bạn có thể hỏi bất kỳ câu hỏi nào về file!`,
    timestamp: new Date(),
    tool: 'system_welcome',
    usedModel: selectedModel,
  });

  // 4. Quản lý danh sách các phiên trò chuyện (Multi-thread sessions)
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(sessionsStorageKey);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed.map((s: any) => ({
              ...s,
              messages: (s.messages || []).map((m: any) => ({
                ...m,
                timestamp: m.timestamp ? new Date(m.timestamp) : new Date(),
              })),
            }));
          }
        }
        // Di trú lịch sử cũ nếu có
        const legacyKey = currentUserId ? `pi_chat_history_${currentUserId}` : null;
        if (legacyKey) {
          const legacySaved = localStorage.getItem(legacyKey);
          if (legacySaved) {
            const legacyParsed = JSON.parse(legacySaved);
            if (Array.isArray(legacyParsed) && legacyParsed.length > 0) {
              return [
                {
                  id: `session-migrated-${Date.now()}`,
                  title: 'Hội thoại gần đây',
                  createdAt: Date.now(),
                  updatedAt: Date.now(),
                  messages: legacyParsed.map((m: any) => ({
                    ...m,
                    timestamp: m.timestamp ? new Date(m.timestamp) : new Date(),
                  })),
                },
              ];
            }
          }
        }
      } catch (e) {
        console.warn('Lỗi đọc sessions từ localStorage:', e);
      }
    }
    return [
      {
        id: `session-${Date.now()}`,
        title: 'Cuộc trò chuyện mới',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: [getWelcomeMessage(user?.fullName)],
      },
    ];
  });

  // Phiên đang chọn
  const [currentSessionId, setCurrentSessionIdState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const savedId = sessionStorage.getItem(sessionsStorageKey + ':active') || sessionStorage.getItem('pi_chat_active_session_id');
      if (savedId && sessions.some(session => session.id === savedId)) return savedId;
    }
    return sessions[0]?.id || `session-${Date.now()}`;
  });

  const setCurrentSessionId = (id: string) => {
    setCurrentSessionIdState(id);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(sessionsStorageKey + ':active', id);
    }
  };

  // Tự động lưu sessions vào localStorage khi có thay đổi
  useEffect(() => {
    if (!sessionsStorageKey || sessions.length === 0) return;
    try {
      localStorage.setItem(sessionsStorageKey, JSON.stringify(sessions));
    } catch (e) {
      console.warn('Lỗi lưu sessions vào localStorage:', e);
    }
  }, [sessions, sessionsStorageKey]);

  // Session hiện tại
  const activeSession = sessions.find((s) => s.id === currentSessionId) || sessions[0] || {
    id: `session-${Date.now()}`,
    title: 'Cuộc trò chuyện mới',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [getWelcomeMessage(user?.fullName)],
  };

  const messages = activeSession.messages || [];
  const isLoading = pendingSessions.includes(activeSession.id);
  type DocumentContext = { fileName: string; content: string };
  const docKey = (id: string) => sessionsStorageKey + ':doc:' + id;
  const [documents, setDocuments] = useState<Record<string, DocumentContext>>(() => {
    const restored: Record<string, DocumentContext> = {};
    for (const session of sessions) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(docKey(session.id)) || 'null');
        if (typeof saved?.fileName === 'string' && typeof saved.content === 'string') restored[session.id] = saved;
      } catch { /* The session remains usable without its document. */ }
    }
    return restored;
  });
  const activeDocumentContext = documents[activeSession.id];
  const setActiveDocumentContext = (doc: DocumentContext | null, id = activeSession.id) => {
    setDocuments(previous => {
      const next = { ...previous };
      if (doc) next[id] = doc;
      else delete next[id];
      return next;
    });
    try {
      if (doc) sessionStorage.setItem(docKey(id), JSON.stringify(doc));
      else sessionStorage.removeItem(docKey(id));
    } catch { /* Keep this tab usable if storage is full. */ }
  };

  const drafts = useRef(new Map<string, { text: string; file: File | null; sample: typeof sampleDoc }>());
  const selectConversation = (id: string, discardCurrent = false) => {
    if (id !== activeSession.id) {
      cancelDictation();
      setIsListening(false);
      if (!discardCurrent && (inputMessage || selectedDocFile || sampleDoc)) {
        drafts.current.set(activeSession.id, { text: inputMessage, file: selectedDocFile, sample: sampleDoc });
      }
      const draft = drafts.current.get(id);
      drafts.current.delete(id);
      setCurrentSessionId(id);
      setSelectedDocFile(draft?.file ?? null);
      setSampleDoc(draft?.sample ?? null);
      setDocumentUploadError('');
      setInputMessage(draft?.text ?? '');
    }
    setIsSidebarOpenInWidget(false);
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  };

  // Tạo cuộc trò chuyện mới
  const createConversation = (discardCurrent = false) => {
    const newSession: ChatSession = {
      id: `session-${Date.now()}`,
      title: 'Cuộc trò chuyện mới',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [getWelcomeMessage(user?.fullName)],
    };
    setSessions((prev) => [newSession, ...prev]);
    selectConversation(newSession.id, discardCurrent);
  };
  const handleNewChat = () => createConversation();

  // Xóa một phiên trò chuyện
  const handleDeleteSession = (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (pendingSessions.includes(sessionId)) return;
    if (sessions.length <= 1) {
      if (window.confirm('Khởi động lại cuộc trò chuyện mới?')) {
        setActiveDocumentContext(null, sessionId);
        setSessions([]);
        createConversation(true);
      }
      return;
    }
    if (window.confirm('Bạn có chắc muốn xóa cuộc trò chuyện này không?')) {
      const remaining = sessions.filter((s) => s.id !== sessionId);
      drafts.current.delete(sessionId);
      setActiveDocumentContext(null, sessionId);
      setSessions(remaining);
      if (currentSessionId === sessionId) {
        selectConversation(remaining[0].id, true);
      }
    }
  };

  // Cập nhật tin nhắn trong phiên hiện tại
  const updateActiveSessionMessages = (
    updater: (prevMsgs: ChatMessage[]) => ChatMessage[],
    userPrompt?: string
  ) => {
    setSessions((prevSessions) =>
      prevSessions.map((session) => {
        if (session.id === activeSession.id) {
          const updatedMsgs = updater(session.messages || []);
          let newTitle = session.title;
          if (
            userPrompt &&
            (!session.title || session.title === 'Cuộc trò chuyện mới' || session.title === 'Hội thoại gần đây')
          ) {
            newTitle = userPrompt.slice(0, 32).trim() + (userPrompt.length > 32 ? '...' : '');
          }
          return {
            ...session,
            title: newTitle,
            updatedAt: Date.now(),
            messages: updatedMsgs.slice(-50),
          };
        }
        return session;
      })
    );
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [isOpen, messages.length, currentSessionId]);

  // Gợi ý cùng lấy từ allowlist intent hiện hành và được lọc theo trang/vai trò.
  const quickPrompts = contextualPrompts;

  // Gửi tin nhắn
  const handleSendMessage = async (textToSend?: string) => {
    const rawText = (textToSend || inputMessage).trim();
    if (!rawText && !selectedDocFile && !sampleDoc) return;
    if (isLoading) return;

    const isDocumentRequest = Boolean(selectedDocFile || sampleDoc || activeDocumentContext);
    if (isDocumentRequest && !window.confirm('Nội dung tài liệu và câu hỏi sẽ được gửi tới dịch vụ Gemini để xử lý. Chỉ tiếp tục nếu bạn có quyền chia sẻ tài liệu này và tài liệu không chứa thông tin cần giữ nội bộ. Bạn có muốn tiếp tục không?')) {
      return;
    }

    if (rawText.length > 500) {
      alert('Câu hỏi tối đa 500 ký tự để bảo đảm an toàn hệ thống.');
      return;
    }

    const userMsgId = `user-${Date.now()}`;
    const userText = rawText || 'Đọc, phân tích và tóm tắt toàn bộ tài liệu này';
    const attachmentInfo = selectedDocFile
      ? { name: selectedDocFile.name, size: selectedDocFile.size }
      : sampleDoc
      ? { name: sampleDoc.fileName, size: sampleDoc.content.length }
      : undefined;

    const newUserMsg: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text: userText,
      timestamp: new Date(),
      attachment: attachmentInfo,
    };

    updateActiveSessionMessages((prev) => [...prev, newUserMsg], rawText);
    setInputMessage('');
    setPendingSessions(previous => [...previous, activeSession.id]);

    const docFileToUpload = selectedDocFile;
    const sampleDocToUse = sampleDoc;
    setSelectedDocFile(null);
    setSampleDoc(null);

    try {
      let responseMarkdown = '';
      let toolName = 'system_chat';
      let modelName: string = selectedModel;
      let latency = 0;

      if (docFileToUpload) {
        const formData = new FormData();
        formData.append('file', docFileToUpload);
        formData.append('externalProcessingConsent', 'true');
        if (rawText) formData.append('question', rawText);
        const startTime = Date.now();
        const resData = await analyzeDocumentApi(formData);
        latency = Date.now() - startTime;
        responseMarkdown = resData?.markdown || 'Không nhận được kết quả phân tích.';
        toolName = 'document_analyzer';
        modelName = resData?.usedModel || selectedModel;
        if (resData?.extractedText) {
          setActiveDocumentContext({
            fileName: resData.fileName,
            content: resData.extractedText,
          });
        }
      } else if (sampleDocToUse) {
        const startTime = Date.now();
        const resData = await analyzeDocumentApi({
          content: sampleDocToUse.content,
          fileName: sampleDocToUse.fileName,
          question: rawText || undefined,
          externalProcessingConsent: true,
        });
        latency = Date.now() - startTime;
        responseMarkdown = resData?.markdown || 'Không nhận được kết quả phân tích.';
        toolName = 'document_analyzer';
        modelName = resData?.usedModel || selectedModel;
        if (resData?.extractedText) {
          setActiveDocumentContext({
            fileName: resData.fileName,
            content: resData.extractedText,
          });
        }
      } else if (activeDocumentContext) {
        const startTime = Date.now();
        const resData = await analyzeDocumentApi({
          content: activeDocumentContext.content,
          fileName: activeDocumentContext.fileName,
          question: rawText,
          externalProcessingConsent: true,
        });
        latency = Date.now() - startTime;
        responseMarkdown = resData?.markdown || 'Không nhận được kết quả trả lời.';
        toolName = 'document_qa';
        modelName = resData?.usedModel || selectedModel;
      } else {
        const recentUserMessages = messages
          .filter((entry) => entry.sender === 'user' && !entry.attachment)
          .slice(-3)
          .map((entry) => entry.text);
        const response = await sendChatMessage(rawText, selectedModel, recentUserMessages);
        responseMarkdown = response.markdown;
        toolName = response.tool;
        modelName = response.usedModel || selectedModel;
        latency = response.latencyMs;
      }

      const aiMsgId = `ai-${Date.now()}`;
      const newAiMsg: ChatMessage = {
        id: aiMsgId,
        sender: 'assistant',
        text: responseMarkdown,
        timestamp: new Date(),
        tool: toolName,
        usedModel: modelName,
        latencyMs: latency,
      };

      updateActiveSessionMessages((prev) => [...prev, newAiMsg]);
    } catch (err: any) {
      console.error('Lỗi khi trò chuyện với AI:', err);
      const errorMsgId = `err-${Date.now()}`;
      const rawErr =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        '';

      // Khử toàn bộ lỗi kỹ thuật / ký tự lạ ra ngoài giao diện người dùng
      let friendlyError =
        'Dạ em gặp chút gián đoạn khi kết nối với máy chủ AI. Bạn vui lòng thử lại sau giây lát nhé! ✨';

      if (rawErr && !rawErr.includes('Cast to') && !rawErr.includes('path') && !rawErr.includes('$regex') && !rawErr.includes('Object')) {
        friendlyError = rawErr;
      }

      updateActiveSessionMessages((prev) => [
        ...prev,
        {
          id: errorMsgId,
          sender: 'assistant',
          text: friendlyError,
          timestamp: new Date(),
          isError: true,
        },
      ]);
    } finally {
      setPendingSessions(previous => previous.filter(id => id !== activeSession.id));
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Render Sidebar các phiên hội thoại (Dùng chung cho cả Fullscreen và Widget Drawer)
  const renderSessionsSidebar = (isFull: boolean) => (
    <div className={`flex flex-col h-full ${isFull ? 'w-72 bg-surface-2 border-r-2 border-line' : 'w-full bg-surface-2'}`}>
      {/* Nút Tạo Phiên Mới */}
      <div className="p-3.5 border-b border-line">
        <button
          onClick={handleNewChat}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-primary text-white border border-line font-bold text-xs shadow-sm transition-all group cursor-pointer"
        >
          <Plus className="w-4 h-4 transition-transform group-hover:rotate-90 stroke-[2.5]" />
          <span>Cuộc trò chuyện mới</span>
        </button>
      </div>

      {/* Danh Sách Các Phiên Đã Lưu */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
        <div className="px-2 py-1 text-[11px] font-bold text-muted uppercase tracking-wider flex items-center gap-1.5 font-mono">
          <History className="w-3.5 h-3.5 text-primary" />
          <span>Lịch sử trò chuyện ({sessions.length})</span>
        </div>

        {sessions.map((s) => {
          const isActive = s.id === currentSessionId;
          return (
            <div
              key={s.id}
              className={`flex items-center justify-between pl-3 rounded-xl text-xs transition-colors border-2 ${
                isActive
                  ? 'bg-primary text-white font-bold border-line shadow-xs'
                  : 'text-fg border-transparent hover:border-line hover:bg-surface'
              }`}
            >
              <button type="button" aria-current={isActive ? 'true' : undefined} onClick={() => selectConversation(s.id)}
                className="flex min-h-11 items-center gap-2.5 min-w-0 flex-1 rounded-lg focus-visible:ring-2">
                <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-fg' : 'text-muted'}`} />
                <span className="truncate">{s.title || 'Cuộc trò chuyện mới'}</span>
              </button>
              <button
                type="button"
                onClick={(e) => handleDeleteSession(s.id, e)}
                aria-label={`Xóa cuộc trò chuyện · ${s.title}`}
                disabled={pendingSessions.includes(s.id)}
                title="Xóa phiên này"
                className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-rose-500/10 disabled:opacity-40"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Footer Profile ở đáy sidebar */}
      <div className="p-3 border-t border-line bg-surface flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-primary text-white border border-line flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
            {(user?.fullName || 'A')[0].toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-fg truncate">{user?.fullName || 'Nguyễn Anh Tuấn'}</div>
            <div className="text-[10px] text-muted flex items-center gap-1 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-500 border border-line"></span>
              <span>{user?.role === 'CEO' ? 'Ban Giám Đốc' : user?.role === 'HR_MANAGER' ? 'Trưởng phòng HR' : 'Nhân sự Pro'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Nút mở trợ lý PeopleAI Orb thu gọn góc phải màn hình */}
      {!isOpen && (
        <div className="md:fixed md:bottom-5 md:right-5 md:z-40">
          <button
            ref={launcherButtonRef}
            onClick={() => setIsOpen(true)}
            aria-label="Mở trợ lý PeopleAI"
            title="PeopleAI Assistant"
            className="w-11 h-11 md:w-14 md:h-14 p-1 rounded-full bg-surface border border-line shadow-lg hover:scale-105 transition-all flex items-center justify-center cursor-pointer group relative"
          >
            <PeopleAIMascot state="idle" className="h-9 w-9 md:h-11 md:w-11 transition-transform duration-200 group-hover:scale-105" />
            <span className="absolute right-16 px-3 py-1.5 rounded-xl bg-surface border border-line text-xs font-bold text-fg shadow-md opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap">
              PeopleAI Assistant
            </span>
          </button>
        </div>
      )}

      {/* Cửa Sổ Hộp Thoại Chat: Copilot Panel bên phải (Hình C1) hoặc Toàn Màn Hình */}
      {isOpen && (
        <div
          role="region"
          aria-label="Trợ lý PeopleAI"
          onKeyDown={event => {
            if (event.key === 'Escape' && drawerOpen) {
              event.preventDefault();
              event.stopPropagation();
              setIsSidebarOpenInWidget(false);
              historyToggle.current?.focus();
            }
          }}
          className={
            isFullscreen
              ? 'fixed inset-0 z-50 bg-bg text-fg flex overflow-hidden animate-fadeIn'
              : 'fixed bottom-16 right-[3vw] z-50 w-[94vw] h-[640px] max-h-[82vh] rounded-3xl sm:top-16 sm:bottom-0 sm:right-0 sm:w-[420px] sm:h-auto sm:max-h-none sm:rounded-none bg-surface border border-line sm:border-y-0 sm:border-r-0 sm:border-l shadow-2xl flex flex-col overflow-hidden animate-fadeIn'
          }
        >
          {/* TOÀN MÀN HÌNH: CỘT SIDEBAR BÊN TRÁI Y HỆT GOOGLE GEMINI */}
          {pinnedHistory && renderSessionsSidebar(true)}

          {/* KHUNG CHAT CHÍNH (CENTER / MAIN CHAT VIEW) */}
          <div className="flex-1 flex flex-col min-w-0 h-full relative bg-surface">
            {/* Thanh tiêu đề Header */}
            <div className="relative isolate overflow-hidden px-4 py-3 bg-surface border-b border-line flex items-center justify-between shrink-0">
              <BrandWallpaper variant="midnight" className="absolute inset-0 z-0 opacity-[0.12]" />
              <div className="relative z-10 flex items-center gap-2 sm:gap-2.5">
                <PeopleAIOrb size="xs" state={isLoading ? 'thinking' : 'idle'} />
                {/* Nút bật/tắt Drawer lịch sử ở chế độ Widget nhỏ */}
                {!pinnedHistory && (
                  <button
                    ref={historyToggle}
                    type="button"
                    onClick={() => setIsSidebarOpenInWidget(!isSidebarOpenInWidget)}
                    title="Danh sách cuộc trò chuyện"
                    aria-label={isSidebarOpenInWidget ? 'Đóng danh sách cuộc trò chuyện' : 'Mở danh sách cuộc trò chuyện'}
                    aria-expanded={isSidebarOpenInWidget}
                    className={`p-1.5 rounded-xl border-2 text-xs flex items-center gap-1 transition cursor-pointer font-bold ${
                      isSidebarOpenInWidget
                        ? 'bg-primary text-white border-line shadow-xs'
                        : 'bg-surface-2 hover:bg-surface text-fg border-line shadow-xs'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    <span className="text-[11px] hidden sm:inline">Lịch sử</span>
                  </button>
                )}

                {/* Bộ Chọn Mô Hình AI (Model Selector phong cách Gemini) */}
                <div className="flex items-center gap-1 p-1 rounded-xl bg-surface-2 border border-line">
                  <button
                    type="button"
                    onClick={() => handleModelChange('gemini-3.5-flash')}
                    aria-label="Chọn mô hình thông minh"
                    aria-pressed={selectedModel === 'gemini-3.5-flash'}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      selectedModel === 'gemini-3.5-flash'
                        ? 'bg-primary text-white border border-line shadow-xs'
                        : 'text-muted hover:text-fg'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 fill-current" />
                    <span className="hidden lg:inline">Thông minh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModelChange('gemini-3.1-flash-lite')}
                    aria-label="Chọn mô hình siêu tốc"
                    aria-pressed={selectedModel === 'gemini-3.1-flash-lite'}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      selectedModel === 'gemini-3.1-flash-lite'
                        ? 'bg-blue-50 dark:bg-blue-950/30 text-fg border border-line shadow-xs'
                        : 'text-muted hover:text-fg'
                    }`}
                  >
                    <Cpu className="w-3 h-3" />
                    <span className="hidden lg:inline">Siêu tốc</span>
                  </button>
                </div>
              </div>

              {/* Các nút hành động Header */}
              <div className="relative z-10 flex items-center gap-1.5 text-fg">
                {/* Nút Tạo Chat Mới */}
                <button
                  type="button"
                  onClick={handleNewChat}
                  title="Cuộc trò chuyện mới"
                  aria-label="Tạo cuộc trò chuyện mới"
                  className="p-1.5 rounded-xl border border-transparent hover:border-line hover:bg-surface-2 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>

                {/* Nút Phóng to / Thu nhỏ Toàn Màn Hình */}
                <button
                  type="button"
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  title={isFullscreen ? 'Thu nhỏ về góc màn hình' : 'Phóng to toàn màn hình Gemini'}
                  aria-label={isFullscreen ? 'Thu nhỏ cửa sổ PeopleAI' : 'Mở rộng cửa sổ PeopleAI toàn màn hình'}
                  className="p-1.5 rounded-xl border border-transparent hover:border-line hover:bg-surface-2 transition cursor-pointer text-fg"
                >
                  {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>

                {/* Nút Đóng */}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Đóng khung chat"
                  aria-label="Đóng trợ lý PeopleAI"
                  className="p-1.5 rounded-xl border border-transparent hover:border-line hover:bg-surface-2 transition cursor-pointer text-fg hover:text-rose-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Chế độ Widget nhỏ: Drawer danh sách phiên đè lên khi bật */}
            {drawerOpen && (
              <div className="absolute inset-0 top-[57px] z-30 bg-surface border-b border-line animate-fadeIn">
                {renderSessionsSidebar(false)}
              </div>
            )}

            {/* Thân cửa sổ: Danh sách tin nhắn */}
            <div inert={drawerOpen} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-bg text-fg" role="log" aria-label="Tin nhắn PeopleAI" aria-live="polite" aria-relevant="additions text" aria-busy={isLoading}>
              {/* Hero Mở Đầu: Hiển thị khi phiên mới bắt đầu */}
              {messages.length <= 1 && (
                <div className="max-w-2xl mx-auto my-auto py-8 text-center space-y-4 animate-fadeIn">
                  <div className="inline-flex p-3 rounded-2xl bg-primary text-white border border-line shadow-sm mb-2">
                    <Sparkles className="w-8 h-8 fill-ink text-fg" />
                  </div>
                  <h2 className="text-xl sm:text-3xl font-black text-fg font-display">
                    Chúng ta nên bắt đầu từ đâu?
                  </h2>
                  <p className="text-xs sm:text-sm text-muted max-w-md mx-auto leading-relaxed">
                    Hỏi bất kỳ điều gì về phiếu lương, ngày phép, quy định làm thêm giờ OT hoặc đính kèm hợp đồng để AI phân tích.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 text-left max-w-xl mx-auto">
                    {quickPrompts.slice(0, 4).map((p, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage(p.text)}
                        className="p-3 rounded-xl bg-surface hover:bg-surface-2 border border-line text-fg text-xs font-bold flex items-center justify-between group transition-all shadow-xs cursor-pointer active:translate-x-0.5 active:translate-y-0.5"
                      >
                        <span className="truncate">{p.label}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-muted group-hover:translate-x-1 group-hover:text-primary transition-all shrink-0 ml-1" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Các tin nhắn đã trao đổi */}
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  role="group"
                  aria-label={msg.sender === 'user' ? 'Tin nhắn của bạn' : 'PeopleAI trả lời'}
                  className={`flex gap-3 max-w-4xl mx-auto ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.sender === 'assistant' && (
                    <div className="w-8 h-8 rounded-xl bg-primary text-white border border-line flex items-center justify-center shrink-0 mt-0.5 shadow-xs font-bold">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[88%] sm:max-w-[80%] rounded-2xl p-4 text-xs leading-relaxed border border-line ${
                      msg.sender === 'user'
                        ? 'bg-primary text-white font-semibold rounded-tr-none shadow-sm'
                        : 'bg-surface text-fg rounded-tl-none shadow-sm'
                    }`}
                  >
                    {msg.sender === 'user' ? (
                      <div>
                        {msg.attachment && (
                          <div className="mb-2.5 p-2 rounded-xl bg-surface border border-line flex items-center gap-2 text-fg shadow-xs">
                            <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/30 text-fg border border-line flex items-center justify-center shrink-0">
                              {(msg.attachment.name || '').match(/\.(xlsx|xls|csv)$/i) ? (
                                <FileSpreadsheet className="w-4 h-4" />
                              ) : (
                                <FileText className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-fg truncate">{msg.attachment.name}</div>
                              <div className="text-[10px] text-muted font-mono">
                                {msg.attachment.size && msg.attachment.size > 0
                                  ? `${Math.round(msg.attachment.size / 1024)} KB • `
                                  : ''}
                                Tệp đính kèm đã nạp vào AI
                              </div>
                            </div>
                          </div>
                        )}
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      </div>
                    ) : (
                      <div>
                        <MarkdownRenderer content={msg.text} />

                        {/* Nút sao chép câu trả lời (đã ẩn các thông số kỹ thuật debug) */}
                        <div className="mt-2 pt-2 border-t border-line/40 flex items-center justify-end text-[10px] text-muted">
                          <button
                            onClick={() => handleCopy(msg.id, msg.text)}
                            title="Sao chép nội dung"
                            className="inline-flex items-center gap-1 hover:text-fg px-1.5 py-0.5 rounded-lg hover:bg-surface-2 transition cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>Đã chép</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Sao chép</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {msg.sender === 'user' && (
                    <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-fg border border-line flex items-center justify-center shrink-0 mt-0.5 shadow-xs font-bold">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              ))}

              {isLoading && (
                <div role="status" aria-live="polite" className="flex gap-3 justify-start items-center max-w-4xl mx-auto">
                  <PeopleAIOrb size="sm" state="thinking" />
                  <div className="bg-surface border border-line rounded-2xl rounded-tl-none p-3.5 shadow-sm text-xs flex items-center gap-2.5 text-fg font-semibold">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    <span>PeopleAI đang phân tích dữ liệu...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Thanh gợi ý ngữ cảnh theo trang hiện tại (PX15) */}
            <div inert={drawerOpen} className="px-3 sm:px-5 pt-2 bg-surface border-t border-line/60 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted shrink-0">Gợi ý:</span>
              {contextualPrompts.map((prompt) => (
                <button
                  key={prompt.text}
                  type="button"
                  onClick={() => { setInputMessage(prompt.text); inputRef.current?.focus(); }}
                  aria-label={`Điền gợi ý: ${prompt.text}`}
                  disabled={isLoading}
                  className="px-2.5 py-1 rounded-full bg-primary/10 hover:bg-primary/15 text-primary text-[11px] font-medium whitespace-nowrap transition cursor-pointer"
                >
                  {prompt.label}
                </button>
              ))}
            </div>

            {/* FOOTER: HỘP NHẬP LIỆU */}
            <div inert={drawerOpen} className="p-3 sm:p-5 bg-surface shrink-0">
              <div className="max-w-4xl mx-auto">
                {/* Ẩn file input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,application/pdf,.docx,.xlsx,.xls,.csv,.txt,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setSampleDoc(null);
                      const supported = /\.(pdf|docx|xlsx|xls|csv|txt|json)$/i.test(file.name);
                      if (!supported) {
                        setDocumentUploadError('Chọn PDF, DOCX, XLSX, XLS, CSV, TXT hoặc JSON.');
                        setSelectedDocFile(null);
                      } else if (file.size > 10 * 1024 * 1024) {
                        setDocumentUploadError('Tài liệu vượt quá giới hạn 10 MB.');
                        setSelectedDocFile(null);
                      } else {
                        setDocumentUploadError('');
                        setSelectedDocFile(file);
                      }
                      e.target.value = '';
                    }
                  }}
                />

                {documentUploadError && <p role="alert" className="mb-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">{documentUploadError}</p>}

                {/* Banner: Đang hỏi đáp theo ngữ cảnh file */}
                {activeDocumentContext && !selectedDocFile && !sampleDoc && (
                  <div className="mb-2.5 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-fg border border-line shadow-xs flex items-center justify-between text-xs font-bold">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 shrink-0" />
                      <span className="truncate">Ngữ cảnh tài liệu: <b>{activeDocumentContext.fileName}</b></span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveDocumentContext(null)}
                      className="px-2 py-0.5 rounded-lg bg-surface hover:bg-surface-2 text-fg border border-line text-[11px] font-bold flex items-center gap-1 transition shrink-0 ml-2 cursor-pointer shadow-xs"
                    >
                      <span>Thoát file</span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Banner: Tệp đính kèm chờ gửi */}
                {(selectedDocFile || sampleDoc) && (
                  <div className="mb-2.5 p-2 rounded-xl bg-surface-2 border border-line shadow-xs flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-primary text-white border border-line flex items-center justify-center shrink-0">
                        {(selectedDocFile?.name || sampleDoc?.fileName || '').match(/\.(xlsx|xls|csv)$/i) ? (
                          <FileSpreadsheet className="w-4 h-4" />
                        ) : (
                          <FileText className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-fg truncate">
                          {selectedDocFile?.name || sampleDoc?.fileName}
                        </div>
                        <div className="text-[10px] text-muted font-mono">
                          {selectedDocFile ? `${Math.round(selectedDocFile.size / 1024)} KB` : 'Tài liệu mẫu'} • Sẵn sàng để AI phân tích
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDocFile(null);
                        setSampleDoc(null);
                      }}
                      aria-label="Gỡ tệp đính kèm"
                      className="p-1 text-muted hover:text-rose-600 rounded-lg hover:bg-surface transition cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Thanh Input phong cách Giấy & Mực */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="rounded-2xl bg-surface-2 border border-line focus-within:border-primary shadow-xs p-2 sm:p-2.5 flex items-center gap-2 transition-all"
                >
                  {/* Nút + Đính kèm */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Đính kèm tài liệu"
                    title="Đính kèm PDF, Word, Excel hoặc tệp văn bản (tối đa 10 MB)"
                    className="p-2 rounded-xl text-fg hover:bg-surface border border-transparent hover:border-line transition cursor-pointer shrink-0"
                  >
                    <Plus className="w-5 h-5 stroke-[2.5]" />
                  </button>

                  {/* Nút Micro Nhận Diện Giọng Nói */}
                  <button
                    type="button"
                    onClick={toggleListening}
                    aria-label={isListening ? 'Dừng nhập giọng nói' : 'Nhập bằng giọng nói'}
                    title={isListening ? 'Đang lắng nghe... bấm để dừng' : 'Nói tiếng Việt qua Micro'}
                    className={`p-2 rounded-xl transition cursor-pointer shrink-0 border-2 ${
                      isListening
                        ? 'bg-rose-500 text-white animate-pulse border-line shadow-xs'
                        : 'text-fg hover:bg-surface border-transparent hover:border-line'
                    }`}
                  >
                    {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>

                  {/* Ô nhập văn bản */}
                  <input
                    ref={inputRef}
                    type="text"
                    aria-label="Nhập câu hỏi cho PeopleAI"
                    aria-describedby="peopleai-privacy-note"
                    placeholder={
                      isListening
                        ? 'Đang lắng nghe bạn nói tiếng Việt...'
                        : selectedDocFile || sampleDoc
                        ? 'Hỏi về tài liệu (hoặc bấm gửi để AI tóm tắt)...'
                        : activeDocumentContext
                        ? `Hỏi bất kỳ điều gì về ${activeDocumentContext.fileName}...`
                        : 'Hỏi Gemini về nhân sự, tiền lương, chính sách...'
                    }
                    value={inputMessage}
                    maxLength={500}
                    readOnly={isLoading}
                    onChange={(e) => setInputMessage(e.target.value)}
                    className="min-w-0 flex-1 text-xs sm:text-sm bg-transparent text-fg placeholder:text-muted focus:outline-none read-only:opacity-50 px-1 font-medium"
                  />

                  {/* Nút Gửi */}
                  <button
                    type="submit"
                    disabled={(!inputMessage.trim() && !selectedDocFile && !sampleDoc) || isLoading}
                    aria-label={isLoading ? 'PeopleAI đang trả lời' : 'Gửi tin nhắn'}
                    className="p-2.5 rounded-xl bg-primary text-white border border-line shadow-sm disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer shrink-0"
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin text-current" /> : <Send className="w-4 h-4 text-current" />}
                  </button>
                </form>

                <p id="peopleai-privacy-note" className="mt-2 px-2 text-[11px] leading-4 text-muted">
                  Câu hỏi và tối đa 3 tin nhắn gần nhất của bạn được gửi tới Gemini để giữ ngữ cảnh. Tránh nhập mật khẩu hoặc thông tin nhân sự nhạy cảm.
                </p>

                {/* Thanh chip gợi ý tài liệu mẫu & độ dài */}
                <div className="mt-2.5 flex items-center justify-between text-[11px] text-muted px-2 font-mono">
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                    <span className="font-bold uppercase tracking-wider text-[10px]">Mẫu nhanh:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDocFile(null);
                        setDocumentUploadError('');
                        setSampleDoc({
                          fileName: 'Hop_Dong_Lao_Dong_Mau_2026.docx',
                          content: `HỢP ĐỒNG LAO ĐỘNG SỐ: HD-2026/088
Bên A (Người sử dụng lao động): Công ty Cổ phần Công nghệ PeopleInsight
Bên B (Người lao động): Nguyễn Văn Bình (Kỹ sư phát triển phần mềm)
1. Thời hạn hợp đồng: 12 tháng kể từ 01/01/2026 đến 31/12/2026.
2. Công việc & Địa điểm: Kỹ sư Fullstack, Tòa nhà Keangnam Landmark 72, Hà Nội.
3. Chế độ tiền lương: Lương cơ bản: 28.000.000 VNĐ/tháng. Phụ cấp ăn ca: 1.200.000 VNĐ/tháng.
4. Thời giờ làm việc: 08:30 - 17:30 (Thứ 2 - Thứ 6). Làm thêm giờ được hưởng theo Điều 98 BLLĐ và được miễn thuế TNCN năm 2026.
5. Bảo hiểm xã hội: Đóng BHXH, BHYT, BHTN theo mức lương cơ bản (áp trần BHXH 50.600.000 VNĐ).
6. Quyền lợi nghỉ phép: 12 ngày phép năm nguyên lương theo Điều 113-114 BLLĐ.`,
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-surface hover:bg-surface-2 text-fg border border-line font-bold transition shadow-xs cursor-pointer active:translate-x-0.5 active:translate-y-0.5"
                    >
                      📑 HĐ Mẫu
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDocFile(null);
                        setDocumentUploadError('');
                        setSampleDoc({
                          fileName: 'Bang_Luong_Va_OT_Thang_10_2026.xlsx',
                          content: `--- BẢNG TÍNH SHEET: ChiPhiLuong_T10 ---
Mã NV,Họ và tên,Chức vụ,Lương cơ bản,Ngày công TT,Giờ OT thường,Giờ OT đêm,Thuế TNCN,Lương Net
EMP001,Nguyễn Văn An,CEO,45000000,22,0,0,3250000,37025000
EMP002,Phạm Thu Hương,HR Manager,28000000,22,6,2,725000,24335000
EMP009,Lê Minh Trí,Software Engineer,22000000,22,12,4,0,19690000
EMP010,Đặng Thu Trang,Frontend Dev,18000000,22,8,0,0,16110000
Tổng cộng,,,,,,154000000,3975000,134260000`,
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-surface hover:bg-surface-2 text-fg border border-line font-bold transition shadow-xs cursor-pointer active:translate-x-0.5 active:translate-y-0.5"
                    >
                      📊 Excel Mẫu
                    </button>
                  </div>
                  <span className="font-bold">{inputMessage.length}/500</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

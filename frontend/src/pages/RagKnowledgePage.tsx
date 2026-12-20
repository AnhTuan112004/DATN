/**
 * [Chatbot HR AI & RAG] Quản trị Kho Tri thức AI (RAG): tải lên tệp nội quy lao động PDF/DOCX để Trợ lý AI tra cứu chính xác.
 * @author nat
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  BookOpen,
  Upload,
  Plus,
  Trash2,
  Edit3,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  FileText,
  X,
} from 'lucide-react';
import { policiesApi, PolicyChunkItem } from '../api/policies';

const CATEGORY_LABELS: Record<string, string> = {
  WORKING_HOURS: 'Giờ làm việc & Chấm công',
  LEAVE_POLICY: 'Chế độ Nghỉ phép',
  OT_POLICY: 'Làm thêm giờ (OT)',
  CULTURE_POLICY: 'Văn hóa & Trang phục',
  INTERNAL_POLICY: 'Nội quy chung',
};

// [nat] Component giao diện RagKnowledgePage (Rag Knowledge trang giao diện)
export const RagKnowledgePage: React.FC = () => {
  const [items, setItems] = useState<PolicyChunkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Form nạp file hoặc nhập tay
  const [mode, setMode] = useState<'FILE' | 'TEXT'>('FILE');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('INTERNAL_POLICY');
  const [content, setContent] = useState('');

  // Modal sửa nội quy
  const [editing, setEditing] = useState<PolicyChunkItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('INTERNAL_POLICY');
  const [editContent, setEditContent] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const editDialogRef = useRef<HTMLFormElement>(null);
  const editOpenerRef = useRef<HTMLElement | null>(null);
  const wasEditingRef = useRef(false);

  useEffect(() => {
    if (editing) {
      requestAnimationFrame(() => editDialogRef.current?.querySelector<HTMLInputElement>('#edit-policy-title-input')?.focus());
    } else if (wasEditingRef.current) {
      editOpenerRef.current?.focus();
      editOpenerRef.current = null;
    }
    wasEditingRef.current = Boolean(editing);
  }, [editing]);

  // Tải kho chính sách và tài liệu nội bộ để quản trị viên kiểm tra nguồn dữ liệu RAG.
  const fetchPolicies = useCallback(async () => {
    setLoading(true);
    setListError(null);
    try {
      const res = await policiesApi.search();
      setItems(res.data || []);
    } catch (err: any) {
      setListError(err.response?.data?.error || 'Không thể tải danh sách tài liệu nội quy.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPolicies();
  }, [fetchPolicies]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const selectPolicyFile = (file?: File | null) => {
    if (!file) return;
    const clearNativeSelection = () => {
      const input = document.getElementById('policy-file') as HTMLInputElement | null;
      if (input) input.value = '';
    };
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!extension || !['pdf', 'docx', 'doc', 'txt'].includes(extension)) {
      setSelectedFile(null);
      clearNativeSelection();
      setError('Định dạng chưa hỗ trợ. Hãy chọn tệp PDF, DOCX, DOC hoặc TXT.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setSelectedFile(null);
      clearNativeSelection();
      setError('Tệp vượt quá giới hạn 10 MB. Hãy chọn tệp nhỏ hơn.');
      return;
    }
    setError(null);
    setSelectedFile(file);
  };

  // Tạo tài liệu văn bản hoặc tải tệp lên; backend trích nội dung và lập chỉ mục cho truy hồi AI.
  const handleUploadOrCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    setUploadProgress(0);
    try {
      if (mode === 'FILE') {
        if (!selectedFile) {
          setError('Vui lòng chọn tệp PDF, Word (.docx) hoặc TXT để nạp vào kho AI.');
          setSubmitting(false);
          return;
        }
        const fd = new FormData();
        fd.append('file', selectedFile);
        if (title.trim()) fd.append('title', title.trim());
        fd.append('category', category);
        await policiesApi.uploadFile(fd, setUploadProgress);
        setUploadProgress(100);
        showToast('Đã nạp tài liệu vào kho tri thức RAG thành công!');
        setSelectedFile(null);
        const fileInput = document.getElementById('policy-file') as HTMLInputElement | null;
        if (fileInput) fileInput.value = '';
        setTitle('');
      } else {
        if (!title.trim() || !content.trim()) {
          setError('Vui lòng nhập đầy đủ tiêu đề và nội dung điều khoản.');
          setSubmitting(false);
          return;
        }
        await policiesApi.create({
          title: title.trim(),
          category,
          content: content.trim(),
          sourceDocument: 'Nhập trực tiếp trên hệ thống',
        });
        showToast('Đã thêm điều khoản nội quy vào kho tri thức RAG!');
        setTitle('');
        setContent('');
      }
      await fetchPolicies();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Không thể nạp tài liệu vào kho AI');
    } finally {
      setSubmitting(false);
    }
  };

  // Xóa nguồn khỏi kho tri thức sau xác nhận để tài liệu không còn được truy hồi trong câu trả lời.
  const handleDelete = async (id: string, docTitle: string) => {
    if (deletingId || !window.confirm(`Xóa tài liệu "${docTitle}" khỏi kho tri thức AI?`)) return;
    setDeletingId(id);
    try {
      await policiesApi.remove(id);
      showToast('Đã xóa tài liệu khỏi kho tri thức AI.');
      await fetchPolicies();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Không thể xóa tài liệu');
    } finally { setDeletingId(''); }
  };

  const openEdit = (item: PolicyChunkItem) => {
    editOpenerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setEditError(null);
    setEditing(item);
    setEditTitle(item.title);
    setEditCategory(item.category || 'INTERNAL_POLICY');
    setEditContent(item.content);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || savingEdit) return;
    setEditError(null);
    setSavingEdit(true);
    try {
      await policiesApi.update(editing._id, {
        title: editTitle.trim(),
        category: editCategory,
        content: editContent.trim(),
      });
      setEditing(null);
      showToast('Đã cập nhật nội dung tài liệu!');
      fetchPolicies();
    } catch (err: any) {
      setEditError(err.response?.data?.error || 'Không thể cập nhật tài liệu');
    } finally { setSavingEdit(false); }
  };

  const handleFileDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!submitting) selectPolicyFile(event.dataTransfer.files?.[0]);
  };

  // Giao diện quản trị nguồn RAG: thêm, sửa, tải lên, xóa và theo dõi trạng thái lập chỉ mục.
  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-14 font-sans animate-fadeIn text-fg">
      {toast && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-surface border border-emerald-200 shadow-lg text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-line">
        <div className="space-y-1">
          <span className="text-[10px] font-mono font-bold text-primary bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-block">
            Trí tuệ Nhân tạo · Kho Tri thức RAG
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-fg tracking-tight">
            Kho Tri Thức &amp; Nội Quy AI
          </h1>
          <p className="text-xs sm:text-sm text-muted max-w-2xl">
            Nạp tài liệu nội quy công ty (PDF, Word, văn bản) vào kho tri thức để Trợ lý AI HR tra cứu và trích dẫn chính xác khi nhân viên hỏi.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-surface-2 p-1 rounded-xl border border-line">
          <button
            type="button"
            aria-pressed={mode === 'FILE'}
            disabled={submitting}
            onClick={() => setMode('FILE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              mode === 'FILE' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-fg'
            }`}
          >
            <Upload className="w-3.5 h-3.5" /> Nạp từ File
          </button>
          <button
            type="button"
            aria-pressed={mode === 'TEXT'}
            disabled={submitting}
            onClick={() => setMode('TEXT')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              mode === 'TEXT' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-fg'
            }`}
          >
            <Plus className="w-3.5 h-3.5" /> Nhập trực tiếp
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Khối nạp tài liệu vào MongoDB */}
      <form onSubmit={handleUploadOrCreate} className="p-5 sm:p-6 rounded-2xl bg-surface border border-line shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h2 className="text-sm font-bold text-fg flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" />
            {mode === 'FILE' ? 'Nạp tri thức từ tệp tài liệu (PDF / DOCX / TXT)' : 'Thêm điều khoản nội quy mới'}
          </h2>
        </div>

        <fieldset disabled={submitting} className="grid grid-cols-1 md:grid-cols-3 gap-4 disabled:opacity-80">
          <legend className="sr-only">Thông tin tài liệu cần nạp</legend>
          {mode === 'FILE' && (
            <div>
              <label htmlFor="policy-file" className="text-xs font-semibold text-fg block mb-1.5">Tệp tài liệu (.pdf, .docx, .doc, .txt)</label>
              <div onDragOver={(event) => event.preventDefault()} onDrop={handleFileDrop} className="rounded-xl border-2 border-dashed border-line bg-surface-2/60 p-4 text-center focus-within:border-primary">
                <Upload className="mx-auto h-5 w-5 text-primary" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-fg">Kéo thả tệp vào đây</p>
                <p className="mt-1 text-xs text-muted">hoặc <button type="button" onClick={() => document.getElementById('policy-file')?.click()} className="min-h-9 cursor-pointer font-semibold text-primary underline underline-offset-2">chọn từ thiết bị</button> · tối đa 10 MB</p>
                <input id="policy-file" type="file" accept=".pdf,.docx,.doc,.txt" disabled={submitting} onChange={(e) => selectPolicyFile(e.target.files?.[0])} className="sr-only" aria-describedby="policy-file-help" />
                <span id="policy-file-help" className="sr-only">Chỉ nhận PDF, DOCX, DOC hoặc TXT, tối đa 10 megabyte.</span>
                {selectedFile && <div className="mt-3 flex flex-wrap items-center justify-center gap-2 rounded-lg bg-surface px-3 py-2 text-xs" aria-live="polite"><FileText size={15} className="text-primary" /><span className="max-w-[16rem] truncate font-semibold text-fg">{selectedFile.name}</span><span className="text-muted">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</span><button type="button" disabled={submitting} onClick={() => { setSelectedFile(null); const input = document.getElementById('policy-file') as HTMLInputElement | null; if (input) input.value = ''; }} className="min-h-9 rounded-lg px-2 font-semibold text-muted hover:bg-surface-2" aria-label="Bỏ tệp đã chọn">Bỏ tệp</button></div>}
              </div>
            </div>
          )}

          <div className={mode === 'TEXT' ? 'md:col-span-2' : ''}>
            <label htmlFor="policy-title" className="text-xs font-semibold text-fg block mb-1.5">Tiêu đề hiển thị khi trích dẫn</label>
            <input
              id="policy-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Quy chế Làm thêm giờ & Nghỉ phép 2026"
              className="w-full px-3.5 py-2 rounded-xl bg-surface-2 border border-line text-xs text-fg focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label htmlFor="policy-category" className="text-xs font-semibold text-fg block mb-1.5">Danh mục tri thức</label>
            <select
              id="policy-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-surface-2 border border-line text-xs font-medium text-fg focus:outline-none focus:border-primary"
            >
              <option value="INTERNAL_POLICY">Nội quy chung</option>
              <option value="WORKING_HOURS">Giờ làm việc & Chấm công</option>
              <option value="LEAVE_POLICY">Chế độ Nghỉ phép</option>
              <option value="OT_POLICY">Làm thêm giờ (OT)</option>
              <option value="CULTURE_POLICY">Văn hóa & Trang phục</option>
            </select>
          </div>
        </fieldset>

        {submitting && mode === 'FILE' && <div className="space-y-1.5" role="status" aria-live="polite"><div className="flex justify-between text-xs text-muted"><span>Đang tải tệp lên kho tri thức…</span><span>{uploadProgress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${uploadProgress}%` }} /></div></div>}

        {mode === 'TEXT' && (
          <div>
            <label htmlFor="policy-content" className="text-xs font-semibold text-fg block mb-1.5">Nội dung quy định chi tiết</label>
            <textarea
              id="policy-content"
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Nhập nội dung điều khoản để AI Chatbot đọc và trả lời nhân viên..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-2 border border-line text-xs text-fg focus:outline-none focus:border-primary"
            />
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{submitting ? mode === 'FILE' ? `Đang nạp ${uploadProgress}%` : 'Đang lưu…' : mode === 'FILE' ? 'Nạp vào Kho AI' : 'Lưu điều khoản'}</span>
          </button>
        </div>
      </form>

      {/* Bảng danh sách tài liệu trong MongoDB */}
      <div className="rounded-2xl bg-surface border border-line shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-line bg-surface-2 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-fg">Danh sách tài liệu nội quy ({loading || listError ? '—' : items.length})</h3>
            <p className="text-[11px] text-muted">Trợ lý AI sẽ tìm kiếm trên các điều khoản đang lưu dưới đây</p>
          </div>
          <button
            type="button"
            aria-label="Tải lại danh sách nội quy"
            onClick={fetchPolicies}
            disabled={loading}
            className="p-2 rounded-lg border border-line bg-surface hover:bg-surface-2 text-muted hover:text-fg transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-primary' : ''}`} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line bg-surface-2/60 text-muted font-semibold">
              <tr>
                <th className="py-3 px-4">Tài liệu / Điều khoản</th>
                <th className="py-3 px-4">Danh mục</th>
                <th className="py-3 px-4">Nguồn</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr>
                  <td colSpan={4} role="status" className="py-10 text-center text-muted">Đang tải dữ liệu...</td>
                </tr>
              ) : listError ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center">
                    <p role="alert" className="text-sm font-semibold text-rose-700">{listError}</p>
                    <button type="button" onClick={() => void fetchPolicies()} className="mt-3 min-h-11 rounded-xl bg-surface-2 px-4 text-sm font-semibold text-primary hover:bg-primary/10">Thử tải lại danh sách</button>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-muted">Chưa có tài liệu nào trong kho tri thức.</td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item._id} className="hover:bg-surface-2/50 transition">
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-bold text-fg flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span>{item.title}</span>
                      </div>
                      <p className="text-[11px] text-muted mt-1 line-clamp-2">{item.content}</p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-primary border border-blue-200 dark:border-blue-900 text-[10px] font-semibold">
                        {CATEGORY_LABELS[item.category] || item.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[11px] font-mono text-muted">
                      {item.sourceDocument || 'Nội bộ'}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Sửa tài liệu ${item.title}`}
                          disabled={Boolean(deletingId)}
                          onClick={() => openEdit(item)}
                          className="p-1.5 rounded-lg border border-line hover:bg-surface-2 text-muted hover:text-fg transition cursor-pointer"
                          title="Sửa nội dung"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Xóa tài liệu ${item.title}`}
                          disabled={Boolean(deletingId)}
                          onClick={() => handleDelete(item._id, item.title)}
                          className="min-h-10 min-w-10 rounded-lg border border-line hover:bg-rose-50 text-muted hover:text-rose-600 transition cursor-pointer disabled:opacity-50"
                        >
                          {deletingId === item._id ? <RefreshCw className="mx-auto h-3.5 w-3.5 animate-spin" /> : <Trash2 className="mx-auto h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal sửa nội quy */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <form ref={editDialogRef} role="dialog" aria-modal="true" onKeyDown={(event) => {
            if (event.key === 'Escape' && !savingEdit) { event.preventDefault(); setEditing(null); return; }
            if (event.key !== 'Tab') return;
            const focusable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
              .filter((element) => element.getClientRects().length > 0);
            if (!focusable.length) { event.preventDefault(); return; }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && (document.activeElement === first || !event.currentTarget.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && (document.activeElement === last || !event.currentTarget.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
          }} onSubmit={handleSaveEdit} aria-labelledby="edit-policy-title" className="w-full max-w-lg rounded-2xl bg-surface border border-line shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 id="edit-policy-title" className="text-base font-bold text-fg">Chỉnh sửa tài liệu nội quy</h3>
              <button type="button" aria-label="Đóng chỉnh sửa tài liệu" disabled={savingEdit} onClick={() => setEditing(null)} className="min-h-10 min-w-10 grid place-items-center rounded-lg text-muted hover:text-fg cursor-pointer disabled:opacity-50">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label htmlFor="edit-policy-title-input" className="text-xs font-semibold text-fg block mb-1">Tiêu đề</label>
              <input
                id="edit-policy-title-input"
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                autoFocus
                className="w-full px-3 py-2 rounded-xl bg-surface-2 border border-line text-xs text-fg"
              />
            </div>
            <div>
              <label htmlFor="edit-policy-category" className="text-xs font-semibold text-fg block mb-1">Danh mục</label>
              <select
                id="edit-policy-category"
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-surface-2 border border-line text-xs text-fg"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="edit-policy-content" className="text-xs font-semibold text-fg block mb-1">Nội dung</label>
              <textarea
                id="edit-policy-content"
                rows={4}
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-surface-2 border border-line text-xs text-fg"
              />
            </div>
            {editError && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{editError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" disabled={savingEdit} onClick={() => setEditing(null)} className="min-h-11 px-4 rounded-xl border border-line text-xs font-semibold text-fg cursor-pointer disabled:opacity-50">
                Hủy
              </button>
              <button type="submit" disabled={savingEdit} className="min-h-11 px-4 rounded-xl bg-primary text-white text-xs font-semibold cursor-pointer disabled:opacity-50">
                {savingEdit ? 'Đang lưu…' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default RagKnowledgePage;

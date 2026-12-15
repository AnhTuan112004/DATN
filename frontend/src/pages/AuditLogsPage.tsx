/**
 * [Thông báo & Kiểm toán] Nhật ký kiểm toán bảo mật (chỉ CEO) ghi vết mọi thao tác đăng nhập, xem lương, duyệt đơn và gọi AI.
 * @author nat
 */
import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, RefreshCw, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react';
import { companiesApi } from '../api/companies';

// [nat] Component giao diện AuditLogsPage (nhật ký kiểm toán nhật ký trang giao diện)
export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [actionFilter, setActionFilter] = useState('');

  const [filters, setFilters] = useState({ from: '', to: '', employeeCode: '' });
  const [timeline, setTimeline] = useState(() => window.innerWidth < 768);
  const [detail, setDetail] = useState<(typeof logs)[number] | null>(null);
  const dialog = React.useRef<HTMLDialogElement>(null);
  const sequence = React.useRef(0);
  const viewDetail = (log: (typeof logs)[number]) => {
    setDetail(log);
    dialog.current?.showModal();
  };
  const fetchLogs = useCallback(async () => {
    const request = ++sequence.current;
    setLoading(true);
    setError(null);
    try {
      const res = await companiesApi.getAuditLogs({ ...filters, page, limit: 25, action: actionFilter || undefined });
      if (request !== sequence.current) return;
      setLogs(res.data?.items || []);
      setTotalPages(res.data?.pagination?.totalPages || 1);
      setTotal(res.data?.pagination?.total || 0);
    } catch (err: any) {
      if (request !== sequence.current) return;
      setLogs([]);
      setTotal(0);
      setError(err.response?.data?.error || 'Không thể tải nhật ký kiểm toán');
    } finally {
      if (request === sequence.current) setLoading(false);
    }
  }, [page, actionFilter, filters]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-14 font-sans animate-fadeIn text-fg">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-line">
        <div className="space-y-1">
          <span className="text-[10px] font-mono font-bold text-violet-700 bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-900 px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-block">
            Đặc quyền Tổng Giám Đốc (CEO)
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-fg tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-primary" />
            Nhật Ký Kiểm Toán Hệ Thống
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Giám sát toàn bộ thao tác nhạy cảm: xem lương người khác, khóa/mở khóa kỳ lương, duyệt đơn, thay đổi phân quyền và gọi AI Chatbot.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Lọc hành động"
            value={actionFilter}
            onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 rounded-xl bg-surface border border-line text-xs font-medium text-fg focus:outline-none focus:border-primary"
          >
            <option value="">Tất cả hành động</option>
            <option value="VIEW_SALARY_OTHER">Xem lương nhân sự khác</option>
            <option value="PAYROLL_CALCULATE">Tính bảng lương</option>
            <option value="PAYROLL_LOCK">Khóa kỳ lương</option>
            <option value="PAYROLL_UNLOCK">Mở khóa kỳ lương</option>
            <option value="UPDATE_COMPANY_SETTINGS">Sửa cấu hình công ty</option>
            <option value="AI_CHATBOT_CALL">Gọi Trợ lý AI</option>
            <option value="ADD_CONTRACT">Ký hợp đồng lao động</option>
          </select>
          <button
            type="button"
            aria-label="Làm mới nhật ký kiểm toán"
            onClick={fetchLogs}
            disabled={loading}
            className="p-2 rounded-xl border border-line bg-surface hover:bg-surface-2 text-fg transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-primary' : ''}`} />
          </button>
        </div>
      </div>

      <form className="flex flex-wrap items-end gap-3 text-sm" onSubmit={event => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        setFilters({ from: String(values.get('from')), to: String(values.get('to')), employeeCode: String(values.get('employeeCode')).trim() });
        setPage(1);
      }} onReset={()=>{setFilters({from:'',to:'',employeeCode:''});setPage(1);setActionFilter('');}}>
        <label className="grid gap-1">Từ ngày<input name="from" type="date" className="min-h-11 rounded-xl bg-surface border border-line px-2"/></label>
        <label className="grid gap-1">Đến ngày<input name="to" type="date" className="min-h-11 rounded-xl bg-surface border border-line px-2"/></label>
        <label className="grid gap-1">Mã người thực hiện<input name="employeeCode" className="min-h-11 rounded-xl bg-surface border border-line px-3"/></label>
        <button type="submit" className="min-h-11 rounded-xl bg-primary text-white px-4">Áp dụng</button>
        <button type="reset" className="min-h-11 px-2 text-primary">Xóa lọc</button>
        <button type="button" onClick={()=>setTimeline(!timeline)} className="min-h-11 rounded-xl bg-surface border border-line px-3">{timeline?'Xem bảng':'Dòng thời gian'}</button>
      </form>
      <dialog ref={dialog} aria-labelledby="audit-title" className="m-auto w-[min(92vw,38rem)] rounded-2xl bg-surface text-fg p-5 backdrop:bg-black/50" onClose={()=>setDetail(null)}>
        <form method="dialog" className="flex items-center justify-between"><h2 id="audit-title" className="font-bold">Chi tiết kiểm toán</h2><button className="min-h-11 px-3 text-primary">Đóng</button></form>
        {detail && <div className="space-y-2 break-words text-sm">
          <p>{detail.userId?.fullName || 'Hệ thống'} · {detail.action}</p>
          <p>{new Date(detail.timestamp).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} · {detail.ipAddress || 'Chưa có IP'}</p>
          <pre className="rounded-xl bg-surface-2 p-3 max-h-[52dvh] overflow-auto whitespace-pre-wrap break-all">{JSON.stringify(detail.details ?? {}, null, 2)}</pre>
        </div>}
      </dialog>
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="rounded-2xl bg-surface border border-line shadow-sm overflow-hidden">
        {timeline && !loading && logs.length > 0 ? (
          <ol className="p-4 divide-y divide-line">{logs.map(log=><li key={log._id}>
            <button type="button" className="grid text-left gap-1 w-full p-3 hover:bg-surface-2 rounded-lg" onClick={()=>viewDetail(log)}>
              <time className="text-xs text-muted">{new Date(log.timestamp).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</time>
              <strong className="text-sm break-all text-primary">{log.action}</strong>
              <span className="text-sm break-words">{log.userId?.fullName || 'Hệ thống'} · Xem chi tiết</span>
            </button>
          </li>)}</ol>
        ) : <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line bg-surface-2 text-muted font-semibold">
              <tr>
                <th className="py-3 px-4">Thời gian</th>
                <th className="py-3 px-4">Người thực hiện</th>
                <th className="py-3 px-4">Hành động</th>
                <th className="py-3 px-4">Chi tiết</th>
                <th className="py-3 px-4">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr><td colSpan={5} className="py-10 text-center text-muted">Đang tải nhật ký...</td></tr>
              ) : error ? null : logs.length === 0 ? (
                <tr><td colSpan={5} className="py-10 text-center text-muted">Chưa có bản ghi kiểm toán nào.</td></tr>
              ) : (
                logs.map((log) => (
                  <tr key={log._id} className="hover:bg-surface-2/50 transition">
                    <td className="py-3 px-4 font-mono text-[11px] text-muted whitespace-nowrap">
                      {log.timestamp ? new Date(log.timestamp).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}) : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-fg">{log.userId?.fullName || 'Hệ thống'}</div>
                      <div className="text-[10px] font-mono text-muted">{log.userId?.employeeCode || ''} · {log.userId?.role || ''}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full bg-surface-2 border border-line font-mono text-[10px] font-bold text-primary">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[11px] text-muted max-w-md truncate font-mono" title={JSON.stringify(log.details)}>
                      <button className="min-h-10 px-2 text-primary underline" type="button" onClick={()=>viewDetail(log)}>Xem chi tiết</button>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-muted">
                      {log.ipAddress || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>}

        <div className="px-4 py-3 border-t border-line flex items-center justify-between text-xs text-muted">
          <span>Trang {page} / {totalPages} · Tổng {total} bản ghi</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Trang trước"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-line transition hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Trang sau"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-line transition hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditLogsPage;

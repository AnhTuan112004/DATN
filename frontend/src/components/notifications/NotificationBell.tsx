/**
 * [Thông báo & Real-time] Chuông thông báo trên thanh đầu trang hiển thị số chưa đọc và danh sách thông báo tức thì.
 * @author nat
 */
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  FileText,
  AlertTriangle,
  Clock,
  DollarSign,
  Info,
  X,
  ExternalLink,
  Shield,
  RotateCw,
  Building,
  Star,
  AlarmClock,
  CalendarDays,
  ScanFace,
} from 'lucide-react';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { NotificationItem, NotificationType } from '../../types/notification';

// [nat] Component giao diện NotificationBell (thông báo Bell)
export const NotificationBell: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canRecruit = user?.role === 'HR_MANAGER' || user?.role === 'CEO';
  const {
    unreadCount,
    notifications,
    latestAlert,
    isConnected,
    isLoading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    setImportant,
    snooze,
    clearLatestAlert,
  } = useSocket();

  const [isOpen, setIsOpen] = useState(false);
  const [filterTab, setFilterTab] = useState<'ALL' | 'ACTION' | 'LEAVE' | 'ATTENDANCE' | 'RECRUITMENT' | 'OTHER'>('ALL');
  const [showImportant, setShowImportant] = useState(false);
  const [reminderMenuFor, setReminderMenuFor] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Phân loại thông báo cần người dùng xử lý để bộ lọc "Cần làm" gom đúng việc chờ duyệt.
  const isItemActionRequired = (item: NotificationItem) =>
    Boolean(
      item.data?.needsAction || item.data?.requiresApproval ||
        item.type === 'ROLE_PROPOSAL' ||
        item.title?.toLowerCase().includes('cần') ||
        item.title?.toLowerCase().includes('duyệt')
    );

  // Áp dụng đồng thời bộ lọc loại thông báo và cờ quan trọng lên danh sách đã tải.
  const filteredNotifications = notifications.filter((item) => {
    if (showImportant && !item.isImportant) return false;
    if (filterTab === 'ALL') return true;
    if (filterTab === 'ACTION') return isItemActionRequired(item);
    if (filterTab === 'LEAVE') return item.type === 'LEAVE_REQUEST';
    if (filterTab === 'ATTENDANCE') return item.type === 'ATTENDANCE_ALERT';
    if (filterTab === 'RECRUITMENT') return item.type === 'INTERVIEW_RESPONSE';
    return !['LEAVE_REQUEST', 'ATTENDANCE_ALERT', 'INTERVIEW_RESPONSE'].includes(item.type);
  });

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Chỉ tải dữ liệu khi mở chuông; mỗi lần mở cũng đặt lại bộ lọc và menu nhắc.
  const toggleDropdown = () => {
    if (!isOpen) {
      fetchNotifications();
    }
    setIsOpen(!isOpen);
    setShowImportant(false);
    setReminderMenuFor(null);
  };

  const remindIn = (id: string, milliseconds: number) => {
    void snooze(id, new Date(Date.now() + milliseconds).toISOString());
    setReminderMenuFor(null);
  };

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case 'INTERVIEW_RESPONSE':
        return <CalendarDays className="w-4 h-4 text-primary" />;
      case 'LEAVE_REQUEST':
        return <FileText className="w-4 h-4 text-accent" />;
      case 'ATTENDANCE_ALERT':
        return <AlertTriangle className="w-4 h-4 text-amber-600" />;
      case 'CONTRACT_EXPIRY':
        return <Clock className="w-4 h-4 text-rose-600" />;
      case 'PAYROLL_READY':
        return <DollarSign className="w-4 h-4 text-emerald-600" />;
      case 'ROLE_PROPOSAL':
        return <Shield className="w-4 h-4 text-accent" />;
      case 'TRANSFER_PROPOSAL':
        return <Building className="w-4 h-4 text-emerald-600" />;
      case 'FACE_ENROLLMENT_REQUEST':
        return <ScanFace className="w-4 h-4 text-primary" />;
      default:
        return <Info className="w-4 h-4 text-muted" />;
    }
  };

  const formatTimeAgo = (dateStr: string) => {
    try {
      const diffMs = Date.now() - new Date(dateStr).getTime();
      const diffMin = Math.floor(diffMs / 60000);
      if (diffMin < 1) return 'Vừa xong';
      if (diffMin < 60) return `${diffMin} phút trước`;
      const diffHours = Math.floor(diffMin / 60);
      if (diffHours < 24) return `${diffHours} giờ trước`;
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays} ngày trước`;
    } catch {
      return '';
    }
  };

  // Đánh dấu đã đọc trước, rồi chuyển đến màn hình phù hợp với nghiệp vụ thông báo.
  const handleNotificationClick = async (item: NotificationItem) => {
    if (!item.isRead) {
      await markAsRead(item._id);
    }
    setIsOpen(false);

    // Điều hướng theo nghiệp vụ
    if (item.type === 'INTERVIEW_RESPONSE' && canRecruit) {
      clearLatestAlert();
      navigate('/recruitment', { state: { interview: { jobId: item.data?.jobId, candidateId: item.data?.candidateId } } });
    } else if (item.type === 'LEAVE_REQUEST') {
      navigate('/leave-requests');
    } else if (item.type === 'ATTENDANCE_ALERT') {
      navigate('/attendance');
    } else if (item.type === 'CONTRACT_EXPIRY') {
      navigate('/users');
    } else if (item.type === 'PAYROLL_READY') {
      navigate('/payrolls');
    } else if (item.type === 'ROLE_PROPOSAL' || item.data?.type === 'ROLE_PROPOSAL') {
      navigate('/users');
    } else if (item.type === 'FACE_ENROLLMENT_REQUEST') {
      navigate('/users');
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Nút Chuông Thông Báo */}
      <button
        onClick={toggleDropdown}
        type="button"
        aria-label="Mở thông báo"
        aria-expanded={isOpen}
        className="p-2 rounded-xl text-fg hover:bg-surface-2 border-2 border-transparent hover:border-line transition relative focus:outline-none cursor-pointer"
        title={isConnected ? 'Thông báo thời gian thực' : 'Đang kết nối lại socket...'}
      >
        <Bell className="w-4 h-4 text-fg" />

        {/* Badge số lượng chưa đọc */}
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white font-black text-[10px] flex items-center justify-center border border-line shadow-xs animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : (
          /* Chấm nhỏ trạng thái kết nối realtime */
          <span
            className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full border border-line ${
              isConnected ? 'bg-primary' : 'bg-amber-400 animate-ping'
            }`}
          />
        )}
      </button>

      {/* Floating Toast Alert Khi Có Thông Báo Mới Đến */}
      {latestAlert && (
        <div className="fixed top-20 right-6 z-50 max-w-sm w-full bg-surface border border-line rounded-2xl p-4 shadow-md backdrop-blur-xl animate-in fade-in slide-in-from-top-4 duration-300 text-fg">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-surface-2 border border-line shrink-0 shadow-xs">
              {getNotificationIcon(latestAlert.type)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-black text-fg flex items-center justify-between font-display">
                <span className="truncate">{latestAlert.title}</span>
                <span className="text-[10px] text-accent shrink-0 ml-2 font-mono font-bold">Vừa xong</span>
              </div>
              <p className="text-xs text-muted mt-1 line-clamp-2 leading-relaxed font-medium">
                {latestAlert.message}
              </p>
              <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-line">
                <button
                  onClick={() => handleNotificationClick(latestAlert)}
                  className="inline-flex items-center gap-1 text-xs font-black text-accent hover:underline cursor-pointer"
                >
                  <span>Xem chi tiết</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
                <button
                  onClick={clearLatestAlert}
                  className="text-xs text-muted hover:text-fg p-1 border border-line rounded-lg hover:bg-surface-2 cursor-pointer transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dropdown Popover Danh Sách Thông Báo */}
      {isOpen && (
        <div role="region" aria-label="Trung tâm thông báo" className="fixed inset-x-3 top-16 sm:inset-auto sm:absolute sm:right-0 sm:top-auto sm:mt-2 sm:w-96 bg-surface border border-line rounded-2xl shadow-lg overflow-hidden z-50 text-fg animate-fadeIn">
          {/* Header Popover */}
          <div className="px-3.5 sm:px-4 py-3 border-b border-line flex flex-wrap items-center justify-between gap-2 bg-surface-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-fg font-display whitespace-nowrap">Thông báo</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500/10 border border-line text-rose-700 font-black text-[10px] shadow-xs whitespace-nowrap">
                  {unreadCount} mới
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button type="button" aria-pressed={showImportant} onClick={() => setShowImportant((current) => !current)} className={`min-h-8 rounded-lg px-2 text-xs font-semibold whitespace-nowrap ${showImportant ? 'bg-amber-100 text-amber-900' : 'text-muted hover:bg-surface'}`}>
                <Star size={13} className="mr-1 inline" /> Quan trọng
              </button>
              <button
                onClick={() => fetchNotifications()}
                className="p-1.5 rounded-lg text-fg hover:bg-surface border border-line transition cursor-pointer shadow-xs"
                title="Làm mới thông báo"
              >
                <RotateCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-accent' : ''}`} />
              </button>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-muted hover:text-fg font-bold inline-flex items-center gap-1 cursor-pointer transition whitespace-nowrap"
                  title="Đánh dấu tất cả là đã đọc"
                >
                  <CheckCheck className="w-3.5 h-3.5 text-accent" />
                  Đọc hết
                </button>
              )}
            </div>
          </div>

          {/* Bộ lọc nhóm thông báo (PX16 Unified Notification Center) */}
          <div className="px-3 py-2 border-b border-line bg-surface flex items-center gap-1 overflow-x-auto">
            {[
              { id: 'ALL', label: 'Tất cả' },
              { id: 'ACTION', label: 'Cần xử lý' },
              { id: 'LEAVE', label: 'Đơn từ' },
              { id: 'ATTENDANCE', label: 'Chấm công' },
              ...(canRecruit ? [{ id: 'RECRUITMENT', label: 'Tuyển dụng' }] : []),
              { id: 'OTHER', label: 'Hệ thống' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id as typeof filterTab)}
                aria-pressed={filterTab === tab.id}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition cursor-pointer ${
                  filterTab === tab.id
                    ? 'bg-primary text-on-primary'
                    : 'text-muted hover:bg-surface-2 hover:text-fg'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Body Popover */}
          <div className="max-h-96 overflow-y-auto divide-y divide-line bg-surface">
            {isLoading && notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted font-medium">Đang tải thông báo...</div>
            ) : filteredNotifications.length === 0 ? (
              <div className="py-10 text-center px-4 bg-surface-2/60">
                <Bell className="w-8 h-8 text-muted mx-auto mb-2 opacity-50" />
                <p className="text-xs text-fg font-bold">Chưa có thông báo trong mục này</p>
                <p className="text-[11px] text-muted mt-1 max-w-xs mx-auto leading-relaxed">
                  Các thông báo phê duyệt đơn từ, chấm công và nhắc việc sẽ tự động cập nhật tại đây.
                </p>
              </div>
            ) : (
              filteredNotifications.map((item) => {
                const isActionRequired = isItemActionRequired(item);

                return (
                  <article
                    key={item._id}
                    className={`p-3.5 transition flex items-start gap-2 relative ${
                      !item.isRead ? 'bg-primary/15' : ''
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-surface-2 border border-line shrink-0 mt-0.5 shadow-xs">
                      {getNotificationIcon(item.type)}
                    </div>
                    <button type="button" onClick={() => void handleNotificationClick(item)} className="flex-1 min-w-0 text-left hover:bg-surface-2/70 rounded-lg p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center space-x-1.5 min-w-0">
                          <h4
                            className={`text-xs truncate ${
                              !item.isRead ? 'font-black text-fg font-display' : 'font-bold text-fg'
                            }`}
                          >
                            {item.title}
                          </h4>
                          {isActionRequired && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-amber-400 text-fg border border-line shrink-0 shadow-xs">
                              {item.type === 'INTERVIEW_RESPONSE' ? 'Cần xử lý' : 'Cần duyệt'}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-muted shrink-0 font-mono font-medium">
                          {formatTimeAgo(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted mt-1 line-clamp-2 leading-relaxed font-medium">
                        {item.message}
                      </p>
                    </button>
                    <div className="relative flex shrink-0 items-center gap-1">
                      <button type="button" aria-label={item.isImportant ? 'Bỏ đánh dấu quan trọng' : 'Đánh dấu quan trọng'} aria-pressed={Boolean(item.isImportant)} onClick={() => void setImportant(item._id, !item.isImportant)} className="grid min-h-9 min-w-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-amber-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus">
                        <Star size={15} className={item.isImportant ? 'fill-amber-400 text-amber-600' : ''} />
                      </button>
                      <button type="button" aria-label="Nhắc lại thông báo sau" aria-expanded={reminderMenuFor === item._id} onClick={() => setReminderMenuFor((current) => current === item._id ? null : item._id)} className="grid min-h-9 min-w-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus">
                        <AlarmClock size={15} />
                      </button>
                      {reminderMenuFor === item._id && <div className="absolute right-0 top-10 z-20 grid min-w-36 gap-1 rounded-xl border border-line bg-surface p-1.5 shadow-md">
                        <button type="button" onClick={() => remindIn(item._id, 60 * 60 * 1000)} className="min-h-9 rounded-lg px-2 text-left text-xs font-medium hover:bg-surface-2">Nhắc sau 1 giờ</button>
                        <button type="button" onClick={() => remindIn(item._id, 24 * 60 * 60 * 1000)} className="min-h-9 rounded-lg px-2 text-left text-xs font-medium hover:bg-surface-2">Nhắc vào ngày mai</button>
                      </div>}
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Footer Popover */}
          <div className="p-3 border-t border-line bg-surface-2 flex flex-wrap items-center justify-between gap-2 px-3.5 sm:px-4 text-xs font-bold">
            <button
              onClick={() => {
                setIsOpen(false);
                navigate('/leave-requests');
              }}
              className="text-fg hover:text-accent hover:underline transition cursor-pointer whitespace-nowrap"
            >
              Xem đơn từ & phê duyệt &rarr;
            </button>
            <button
              onClick={() => {
                setIsOpen(false);
                navigate('/users');
              }}
              className="text-fg hover:text-accent hover:underline transition cursor-pointer whitespace-nowrap"
            >
              Quản lý nhân sự &rarr;
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * [Xác thực & Phiên] Hộp thoại cho phép nhân viên cập nhật thông tin liên hệ cá nhân.
 */
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { UserCheck, X, CheckCircle2, AlertCircle, Loader2, Phone, User as UserIcon } from 'lucide-react';
import { usersApi } from '../../api/users';
import { useAuth } from '../../context/AuthContext';
import { User } from '../../types/auth';
import { useDialogA11y } from '../../hooks/useDialogA11y';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: User | null;
  onProfileUpdated?: (updatedUser: any) => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  onProfileUpdated,
}) => {
  const dialogRef = useDialogA11y<HTMLDivElement>(isOpen, onClose);
  const { refreshUser } = useAuth();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [showBirthdayInHub, setShowBirthdayInHub] = useState(false);
  const [showWorkAnniversaryInHub, setShowWorkAnniversaryInHub] = useState(false);
  const [privacyLoaded, setPrivacyLoaded] = useState(false);

  useEffect(() => {
    if (user && isOpen) {
      setFullName(user.fullName || '');
      setPhone(user.phone || '');
      setErrorMsg(null);
      setSuccessMsg(null);
      setPrivacyLoaded(false);
      let active = true;
      void usersApi.getCelebrationPreferences().then((preferences) => {
        if (!active) return;
        setDateOfBirth(preferences.dateOfBirth);
        setShowBirthdayInHub(preferences.showBirthdayInHub);
        setShowWorkAnniversaryInHub(preferences.showWorkAnniversaryInHub);
      }).catch(() => {
        if (active) setErrorMsg('Không tải được tùy chọn quyền riêng tư. Hãy đóng và mở lại hồ sơ.');
      }).finally(() => { if (active) setPrivacyLoaded(true); });
      return () => { active = false; };
    }
  }, [user, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      setErrorMsg('Họ và tên phải có tối thiểu 2 ký tự.');
      return;
    }

    if (!user?._id) {
      setErrorMsg('Không tìm thấy thông tin tài khoản người dùng.');
      return;
    }
    if (!privacyLoaded) {
      setErrorMsg('Đang tải tùy chọn quyền riêng tư. Vui lòng thử lại sau.');
      return;
    }

    setLoading(true);
    try {
      const res = await usersApi.updateUser(user._id, {
        fullName: trimmedName,
        phone: phone.trim() || null,
      });

      if (res?.success) {
        try {
          await usersApi.saveCelebrationPreferences({ dateOfBirth, showBirthdayInHub, showWorkAnniversaryInHub });
        } catch {
          await refreshUser();
          setErrorMsg('Thông tin hồ sơ đã lưu, nhưng chưa lưu được tùy chọn ngày kỷ niệm. Hãy thử lưu lại.');
          return;
        }
        setSuccessMsg(res.message || 'Cập nhật họ tên thành công!');
        await refreshUser();
        if (onProfileUpdated && res.data) {
          onProfileUpdated(res.data);
        }
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setErrorMsg('Không thể cập nhật họ tên. Vui lòng thử lại.');
      }
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Có lỗi xảy ra khi cập nhật thông tin.'
      );
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-dialog-title"
      ref={dialogRef}
    >
      <div className="w-full max-w-md max-h-[92vh] bg-surface border border-line rounded-3xl shadow-md overflow-hidden flex flex-col text-fg">
        {/* Header */}
        <div className="px-6 py-4 border-b border-line bg-surface-2 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary text-white border border-line flex items-center justify-center shadow-xs">
              <UserCheck className="w-4 h-4 text-current stroke-[2.5]" />
            </div>
            <div>
              <h3 id="edit-profile-dialog-title" className="text-base font-black text-fg font-display">Cập Nhật Hồ Sơ Cá Nhân</h3>
              <p className="text-[11px] text-muted font-medium">Thay đổi họ tên hiển thị và số điện thoại liên hệ</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-muted hover:text-fg hover:bg-surface rounded-xl border border-transparent hover:border-line transition cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-status-rose text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-status-emerald text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Readonly info pills */}
          <div className="p-3 rounded-2xl bg-surface-2 border border-line/60 grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <span className="text-muted block font-mono">Mã nhân viên:</span>
              <span className="font-bold font-mono text-primary">{user?.employeeCode || 'Chưa cập nhật'}</span>
            </div>
            <div>
              <span className="text-muted block font-mono">Vai trò / Chức vụ:</span>
              <span className="font-bold text-fg">{user?.role || 'Nhân viên'}</span>
            </div>
            <div className="col-span-2 pt-1 border-t border-line/40">
              <span className="text-muted block font-mono">Email đăng nhập:</span>
              <span className="font-bold text-fg truncate block">{user?.email}</span>
            </div>
          </div>

          {/* Họ và tên */}
          <div>
            <label className="block text-xs font-bold text-fg mb-1.5 flex items-center gap-1.5">
              <UserIcon className="w-3.5 h-3.5 text-primary" />
              Họ và tên hiển thị <span className="text-status-rose">*</span>
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nhập họ và tên đầy đủ (ví dụ: Nguyễn Văn A)"
              className="w-full px-3.5 py-2.5 bg-surface border border-line rounded-xl text-xs font-bold text-fg placeholder:text-muted/60 focus:outline-none focus:border-primary transition"
            />
          </div>

          <section className="space-y-3 rounded-2xl border border-line bg-surface-2 p-4" aria-labelledby="celebration-privacy-title">
            <div><h4 id="celebration-privacy-title" className="text-sm font-bold">Ngày kỷ niệm &amp; quyền riêng tư</h4><p className="mt-1 text-xs leading-5 text-muted">Ngày sinh chỉ lưu trong hồ sơ của bạn. Tên và ngày kỷ niệm chỉ xuất hiện trong Employee Hub khi bạn bật lựa chọn tương ứng; không hiển thị năm sinh.</p></div>
            <label className="block text-xs font-semibold">Ngày sinh<input type="date" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm" /></label>
            <label className="flex items-start gap-2 text-xs leading-5"><input type="checkbox" checked={showBirthdayInHub} onChange={(event) => setShowBirthdayInHub(event.target.checked)} className="mt-1" /><span>Cho phép hiển thị sinh nhật của tôi trong Employee Hub</span></label>
            <label className="flex items-start gap-2 text-xs leading-5"><input type="checkbox" checked={showWorkAnniversaryInHub} onChange={(event) => setShowWorkAnniversaryInHub(event.target.checked)} className="mt-1" /><span>Cho phép chúc mừng kỷ niệm ngày vào làm</span></label>
          </section>

          {/* Số điện thoại */}
          <div>
            <label className="block text-xs font-bold text-fg mb-1.5 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-accent" />
              Số điện thoại liên hệ
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Nhập số điện thoại (ví dụ: 0912345678)"
              className="w-full px-3.5 py-2.5 bg-surface border border-line rounded-xl text-xs font-bold text-fg placeholder:text-muted/60 focus:outline-none focus:border-primary transition"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-xl text-xs font-bold text-fg hover:bg-surface-2 border-2 border-transparent hover:border-line transition cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl text-xs font-black text-white bg-primary border border-line shadow-xs hover:translate-x-0.5 hover:translate-y-0.5 transition flex items-center gap-1.5 cursor-pointer uppercase tracking-wider"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Đang lưu...
                </>
              ) : (
                'Lưu Thay Đổi'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

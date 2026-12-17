/**
 * [Xác thực & Phiên] Hộp thoại cho phép nhân viên cập nhật thông tin liên hệ cá nhân.
 * @author nat
 */
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { UserCheck, X, CheckCircle2, AlertCircle, Loader2, Phone, User as UserIcon, Landmark, Eye, EyeOff } from 'lucide-react';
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
  const [bankName, setBankName] = useState('');
  const [bankAccountHolder, setBankAccountHolder] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankAccountLast4, setBankAccountLast4] = useState('');
  const [bankLoading, setBankLoading] = useState(false);
  const [bankSaving, setBankSaving] = useState(false);
  const [bankError, setBankError] = useState<string | null>(null);
  const [bankSuccess, setBankSuccess] = useState<string | null>(null);
  const [showBankAccountNumber, setShowBankAccountNumber] = useState(false);

  useEffect(() => {
    if (user && isOpen) {
      setFullName(user.fullName || '');
      setPhone(user.phone || '');
      setErrorMsg(null);
      setSuccessMsg(null);
      setPrivacyLoaded(false);
      setBankError(null);
      setBankSuccess(null);
      setBankLoading(true);
      let active = true;
      void usersApi.getCelebrationPreferences().then((preferences) => {
        if (!active) return;
        setDateOfBirth(preferences.dateOfBirth);
        setShowBirthdayInHub(preferences.showBirthdayInHub);
        setShowWorkAnniversaryInHub(preferences.showWorkAnniversaryInHub);
      }).catch(() => {
        if (active) setErrorMsg('Không tải được tùy chọn quyền riêng tư. Hãy đóng và mở lại hồ sơ.');
      }).finally(() => { if (active) setPrivacyLoaded(true); });
      void usersApi.getMyBankAccount().then((account) => {
        if (!active) return;
        setBankName(account.bankName || '');
        setBankAccountHolder(account.accountHolderName || user.fullName || '');
        setBankAccountNumber(account.accountNumber || '');
        setBankAccountLast4(account.last4 || '');
      }).catch(() => {
        if (active) setBankError('Chưa tải được thông tin ngân hàng. Bạn vẫn có thể nhập và lưu thông tin mới.');
      }).finally(() => { if (active) setBankLoading(false); });
      return () => { active = false; };
    }
  }, [user, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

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
        phone: phone.trim() || null,
      });

      if (res?.success) {
        try {
          await usersApi.saveCelebrationPreferences({ dateOfBirth, showBirthdayInHub, showWorkAnniversaryInHub });
        } catch {
          await refreshUser();
          setErrorMsg('Số điện thoại đã lưu, nhưng chưa lưu được tùy chọn ngày kỷ niệm. Hãy thử lưu lại.');
          return;
        }
        setSuccessMsg('Cập nhật số điện thoại thành công!');
        await refreshUser();
        if (onProfileUpdated && res.data) {
          onProfileUpdated(res.data);
        }
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setErrorMsg('Không thể cập nhật số điện thoại. Vui lòng thử lại.');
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

  const handleSaveBankAccount = async () => {
    setBankError(null);
    setBankSuccess(null);
    const normalizedNumber = bankAccountNumber.replace(/\s/g, '');
    if (!user?._id || !bankName.trim() || !bankAccountHolder.trim() || !/^\d{6,20}$/.test(normalizedNumber)) {
      setBankError('Vui lòng nhập tên ngân hàng, tên chủ tài khoản và số tài khoản gồm 6–20 chữ số.');
      return;
    }
    setBankSaving(true);
    try {
      const saved = await usersApi.saveMyBankAccount({
        bankName: bankName.trim(),
        accountHolderName: bankAccountHolder.trim(),
        accountNumber: normalizedNumber,
      });
      setBankAccountNumber(saved.accountNumber);
      setBankAccountLast4(saved.last4);
      setBankSuccess('Đã lưu thông tin nhận lương. HR có thể xem để chuẩn bị chi trả.');
      setShowBankAccountNumber(false);
    } catch (err: any) {
      setBankError(err.response?.data?.details?.[0]?.message || err.response?.data?.error || 'Không lưu được thông tin ngân hàng. Vui lòng thử lại.');
    } finally {
      setBankSaving(false);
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
              <p className="text-[11px] text-muted font-medium">Thông tin liên hệ, quyền riêng tư và tài khoản nhận lương</p>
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

          {/* Họ và tên (chỉ đọc — không cho tự chỉnh sửa) */}
          <div>
            <label className="block text-xs font-bold text-fg mb-1.5 flex items-center gap-1.5">
              <UserIcon className="w-3.5 h-3.5 text-primary" />
              Họ và tên pháp lý
            </label>
            <input
              type="text"
              value={fullName}
              disabled
              readOnly
              className="w-full px-3.5 py-2.5 bg-surface-2 border border-line rounded-xl text-xs font-bold text-muted cursor-not-allowed"
            />
            <p className="mt-1 text-[11px] text-muted">Họ và tên theo hợp đồng lao động không thể tự thay đổi; vui lòng liên hệ HR nếu cần điều chỉnh.</p>
          </div>

          <section className="space-y-3 rounded-2xl border border-line bg-surface-2 p-4" aria-labelledby="bank-account-title">
            <div className="flex items-start gap-3">
              <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <h4 id="bank-account-title" className="text-sm font-bold">Tài khoản nhận lương</h4>
                <p className="mt-1 text-xs leading-5 text-muted">Số tài khoản được mã hóa khi lưu. Chỉ bạn và HR/CEO được xem đầy đủ; quản lý trực tiếp không có quyền truy cập.</p>
              </div>
            </div>
            {bankLoading ? (
              <p className="flex items-center gap-2 text-xs text-muted"><Loader2 className="h-4 w-4 animate-spin" />Đang tải thông tin đã lưu…</p>
            ) : (
              <>
                <label className="block text-xs font-semibold">Ngân hàng
                  <input value={bankName} onChange={(event) => setBankName(event.target.value)} maxLength={80} autoComplete="organization" placeholder="Ví dụ: Vietcombank" className="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm" />
                </label>
                <label className="block text-xs font-semibold">Tên chủ tài khoản
                  <input value={bankAccountHolder} onChange={(event) => setBankAccountHolder(event.target.value)} maxLength={120} autoComplete="name" placeholder="Nhập đúng tên trên tài khoản ngân hàng" className="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm" />
                </label>
                <label className="block text-xs font-semibold">Số tài khoản
                  <span className="mt-1 flex min-h-11 items-center rounded-xl border border-line bg-surface pr-2 focus-within:border-primary">
                    <input value={bankAccountNumber} onChange={(event) => setBankAccountNumber(event.target.value.replace(/[^\d\s]/g, ''))} inputMode="numeric" autoComplete="off" maxLength={24} type={showBankAccountNumber ? 'text' : 'password'} placeholder={bankAccountLast4 ? `Đã lưu tài khoản •••• ${bankAccountLast4}` : 'Nhập 6–20 chữ số'} className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm outline-none" />
                    <button type="button" onClick={() => setShowBankAccountNumber((shown) => !shown)} aria-label={showBankAccountNumber ? 'Ẩn số tài khoản' : 'Hiện số tài khoản'} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                      {showBankAccountNumber ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </span>
                </label>
                {bankError && <p role="alert" className="text-xs font-semibold text-status-rose">{bankError}</p>}
                {bankSuccess && <p role="status" className="text-xs font-semibold text-status-emerald">{bankSuccess}</p>}
                <button type="button" onClick={() => void handleSaveBankAccount()} disabled={bankSaving} className="min-h-11 w-full rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white disabled:opacity-60">
                  {bankSaving ? 'Đang lưu…' : 'Lưu tài khoản nhận lương'}
                </button>
              </>
            )}
          </section>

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

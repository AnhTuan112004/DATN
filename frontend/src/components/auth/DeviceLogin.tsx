/**
 * [Xác thực & Bảo mật] Thành phần đăng nhập nhanh bằng Passkey / sinh trắc học thiết bị tại màn hình Login.
 * @author nat
 */
import { useState } from 'react';
import { apiClient } from '../../api/client';

// [nat] Component giao diện PasskeySettings (khóa Passkey cấu hình hệ thống)
export function PasskeySettings({ close }: { close: () => void }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  return <dialog ref={node => { if (node && !node.open) node.showModal(); }} onCancel={close}
    className="m-auto w-[min(92vw,440px)] rounded-2xl bg-surface p-6 text-fg backdrop:bg-black/40" aria-label="Passkey">
    <form className="space-y-4" onSubmit={async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const remove = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'remove';
      if (remove && !window.confirm("Gỡ tất cả Passkey khỏi tài khoản này?")) return;
      setBusy(true);
      try {
        const { data } = await apiClient.post('/auth/device/register', { password: new FormData(form).get('password'), remove });
        if (!remove) {
          const { startRegistration } = await import('@simplewebauthn/browser');
          const response = await startRegistration({ optionsJSON: data.options });
          await apiClient.post('/auth/device/register/verify', { id: data.id, response });
        }
        setStatus(remove ? "Đã gỡ các Passkey." : "Đã đăng ký Passkey.");
      } catch { setStatus("Chưa hoàn tất. Kiểm tra mật khẩu hoặc khả năng hỗ trợ Passkey."); }
      finally { setBusy(false); form.reset(); }
    }}>
      <h2 className="text-xl font-semibold">Passkey</h2>
      <label className="block">Mật khẩu hiện tại<input className="app-input mt-2" autoComplete="current-password" required type="password" name="password" /></label>
      <button disabled={busy} className="mr-4 rounded-xl bg-primary px-4 py-3 text-white">Đăng ký</button>
      <button disabled={busy} value="remove" className="underline">Gỡ tất cả</button>
      <p role="status">{status}</p>
      <button type="button" onClick={close}>Đóng</button>
    </form>
  </dialog>;
}

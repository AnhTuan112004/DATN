import { copyText } from '../common/usePublicLanguage';
import axios from 'axios';
import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../api/client';

const publicBase = '/api/auth/device/';
type Pair = { id: string; secret: string; code: string; qr: string };

export function DeviceLogin({ email, onSuccess }: { email: string; onSuccess: () => void }) {
  const [pair, setPair] = useState<Pair>();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!pair) return;
    let active = true;
    let timer: number;
    const poll = async () => {
      try {
        const { data } = await axios.post(publicBase + 'qr/poll', { id: pair.id, secret: pair.secret });
        if (!active) return;
        if (data.pending) timer = window.setTimeout(poll, 2400);
        else if (data.success) onSuccess();
      } catch {
        if (active) { setPair(undefined); setMessage(copyText("Phiên QR đã hết hạn hoặc bị gián đoạn. Vui lòng tạo mã mới.","QR session expired or cancelled.")); }
      }
    };
    timer = window.setTimeout(poll, 2400);
    return () => { active = false; window.clearTimeout(timer); };
  }, [pair, onSuccess]);

  const begin = async (mode: 'passkey' | 'qr') => {
    setMessage('');
    setBusy(true);
    try {
      if (mode === 'qr') {
        if (!email.trim().includes('@')) return setMessage(copyText("Nhập email tài khoản trước khi tạo mã QR.","Enter your email first."));
        const { data } = await axios.post(publicBase + 'qr', { email });
        const QR = await import('qrcode');
        setPair({ ...data, qr: await QR.toDataURL(data.url, { margin: 2, width: 200 }) });
      } else {
        const { startAuthentication } = await import('@simplewebauthn/browser');
        const { data } = await axios.post(publicBase + 'passkey', {});
        const response = await startAuthentication({ optionsJSON: data.options });
        await axios.post(publicBase + 'passkey/verify', { id: data.id, response });
        onSuccess();
      }
    } catch { setMessage(copyText("Chưa thể xác nhận. Hãy dùng mật khẩu hoặc thử lại trên thiết bị đã đăng ký.","Could not confirm. Try signing in with your password.")); }
    finally { setBusy(false); }
  };
  return <div className="mt-4 text-sm text-fg">
    {!pair && <div className="grid grid-cols-2 gap-3">
      <button className="min-h-11 rounded-xl border border-line hover:bg-bg" disabled={busy} onClick={() => begin('passkey')}>Passkey</button>
      <button className="min-h-11 rounded-xl border border-line hover:bg-bg" disabled={busy} onClick={() => begin('qr')}>QR</button>
    </div>}
    {pair && <div className="text-center">
      <p>{copyText("Quét bằng điện thoại đã đăng nhập cùng tài khoản. Nhập mã sau trên điện thoại trong 2 phút.","Scan with a signed-in phone")}</p>
      <img className="mx-auto" width="200" height="200" src={pair.qr} alt={copyText("QR xác nhận đăng nhập","Sign-in confirmation QR")} />
      <strong className="block text-xl tracking-widest">{pair.code}</strong>
      {location.hostname === 'localhost' && <p className="text-xs">{copyText("Để quét từ điện thoại, cần địa chỉ HTTPS dùng chung thay cho localhost.","Your phone must be able to reach this website.")}</p>}
      <button onClick={() => setPair(undefined)} className="min-h-10 underline">{copyText("Hủy","Cancel")}</button>
    </div>}
    <p role="status" className="mt-2">{message}</p>
  </div>;
}

export function ApproveLogin() {
  const { user, isLoading } = useAuth();
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);
  if (isLoading) return <p>{copyText("Đang kiểm tra phiên…","Checking session…")}</p>;
  if (!user) return <p className="p-6">{copyText("Đăng nhập trên điện thoại rồi quét lại mã QR.","Sign in on your phone and scan again.")} <a className="underline" href="/login">{copyText("Đăng nhập","Sign in")}</a></p>;
  return <form className="mx-auto max-w-md space-y-5 p-6" onSubmit={async event => {
    event.preventDefault();
    try {
      await apiClient.post('/auth/device/qr/approve', { id: location.hash.slice(1), code: new FormData(event.currentTarget).get('code') });
      setDone(true); setMessage(copyText("Đã xác nhận. Hãy quay lại máy tính.","Confirmed. Return to your computer."));
    } catch { setMessage(copyText("Kiểm tra tài khoản, mã xác nhận và thời hạn QR.","Check the account, confirmation code and session.")); }
  }}>
    <h1 className="text-2xl font-semibold">{copyText("Đăng nhập trên máy tính","Sign in on desktop")}</h1>
    <p>{user.email} {copyText("· Chỉ nhập mã từ máy tính của bạn nếu bạn vừa yêu cầu đăng nhập.","· Enter only a code shown on your own computer.")}</p>
    {!done && <><input className="app-input" name="code" aria-label={copyText("Mã xác nhận","Confirmation code")} required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} />
      <button className="rounded-xl bg-primary p-3 text-white">{copyText("Cho phép đăng nhập","Allow sign-in")}</button></>}
    <p role="status">{message}</p>
  </form>;
}

export function PasskeySettings({ close }: { close: () => void }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  return <dialog ref={node => { if (node && !node.open) node.showModal(); }} onCancel={close}
    className="m-auto w-[min(92vw,440px)] rounded-2xl bg-surface p-6 text-fg backdrop:bg-black/40" aria-label="Passkey">
    <form className="space-y-4" onSubmit={async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const remove = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'remove';
      if (remove && !window.confirm(copyText("Gỡ tất cả Passkey khỏi tài khoản này?","Remove all passkeys from this account?"))) return;
      setBusy(true);
      try {
        const { data } = await apiClient.post('/auth/device/register', { password: new FormData(form).get('password'), remove });
        if (!remove) {
          const { startRegistration } = await import('@simplewebauthn/browser');
          const response = await startRegistration({ optionsJSON: data.options });
          await apiClient.post('/auth/device/register/verify', { id: data.id, response });
        }
        setStatus(remove ? copyText("Đã gỡ các Passkey.","Passkeys removed.") : copyText("Đã đăng ký Passkey.","Passkey registered."));
      } catch { setStatus(copyText("Chưa hoàn tất. Kiểm tra mật khẩu hoặc khả năng hỗ trợ Passkey.","Could not finish. Check your password and device.")); }
      finally { setBusy(false); form.reset(); }
    }}>
      <h2 className="text-xl font-semibold">Passkey</h2>
      <label className="block">{copyText("Mật khẩu hiện tại","Current password")}<input className="app-input mt-2" autoComplete="current-password" required type="password" name="password" /></label>
      <button disabled={busy} className="mr-4 rounded-xl bg-primary px-4 py-3 text-white">{copyText("Đăng ký","Register")}</button>
      <button disabled={busy} value="remove" className="underline">{copyText("Gỡ tất cả","Remove all")}</button>
      <p role="status">{status}</p>
      <button type="button" onClick={close}>{copyText("Đóng","Close")}</button>
    </form>
  </dialog>;
}

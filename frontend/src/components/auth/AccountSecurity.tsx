/**
 * [Xác thực & Bảo mật] Giao diện cài đặt bảo mật cá nhân: đổi mật khẩu, bật/tắt 2FA và quản lý thiết bị tin cậy.
 * @author nat
 */
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { apiClient } from '../../api/client';

interface Overview {
  pushKey?: string; subscribed?: boolean; enabled: boolean; remaining: number;
  sessions: { id: string; current: boolean; browser?: string; device?: string; at: string }[];
  history: { timestamp: string; userAgent?: string; ipAddress?: string }[];
}
const path = '/auth/security';
const date = (at: string) => at ? new Date(at).toLocaleString('vi-VN') : '';
const browser = (ua = '') => ua?.match(/(?:Edg|Firefox|Chrome|Safari)\/[0-9]+/g)?.find(v => v.startsWith('Edg')) ||
  ua?.match(/(?:Firefox|Chrome|Safari)\/[0-9]+/)?.[0] || 'Trình duyệt';
const input = 'w-full rounded-xl border border-line bg-bg p-3';

// [nat] Component giao diện AccountSecurity (Account Security)
export function AccountSecurity({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [info, setInfo] = useState<Overview>();
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState<string[]>([]);
  const [qr, setQr] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function reload() {
    setInfo((await apiClient.get<Overview>(path)).data);
  }
  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    reload().catch(() => setMessage('Chưa tải được danh sách thiết bị. Hãy mở lại cửa sổ này.'));
    return () => modal.close();
  }, []);
  async function togglePush() {
    if (!info?.pushKey) return;
    setBusy(true);
    try {
      if (!info.subscribed && await Notification.requestPermission() !== 'granted') throw new Error();
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration) throw new Error();
      const existing = await registration.pushManager.getSubscription();
      if (info.subscribed) {
        await apiClient.put(path+'/push',{ device:null });
        await existing?.unsubscribe();
      } else {
        const device = existing || await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:info.pushKey});
        await apiClient.put(path+'/push',{device:device.toJSON()});
      }
      await reload();
      setMessage('Đã cập nhật thông báo.');
    } catch { setMessage('Kiểm tra quyền thông báo và bản cài PWA.'); }
    finally { setBusy(false); }
  }
  async function perform(id?: string) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      if (id) {
        await apiClient.delete(path + '/sessions/' + encodeURIComponent(id));
        setMessage('Đã đăng xuất thiết bị.');
      } else {
        const action = info?.enabled ? 'remove' : qr ? 'enable' : 'start';
        const { data } = await apiClient.post(path + '/factor', { action, password, code });
        if (action === 'start') {
          const QR = await import('qrcode');
          setQr(await QR.toDataURL(data.uri, { margin: 2, width: 208 }));
          return;
        }
        setCodes(data.codes || []);
        setQr('');
        setPassword('');
        setCode('');
        setMessage(action === 'enable' ? 'Đã bật Authenticator.' : 'Đã tắt Authenticator.');
      }
      await reload();
    } catch {
      setMessage(id ? 'Chưa xác nhận được trạng thái thiết bị. Hãy mở lại cửa sổ này.' :
        'Không thể cập nhật. Kiểm tra mật khẩu, dùng mã mới hoặc thử lại sau.');
    } finally { setBusy(false); }
  }
  return <dialog ref={dialog} onCancel={close} aria-labelledby="security-heading"
    className="m-auto max-h-[88dvh] w-[94vw] max-w-lg overflow-auto rounded-3xl bg-surface p-5 text-sm text-fg backdrop:bg-black/50">
    <header className="flex items-center justify-between">
      <h2 id="security-heading" className="text-xl font-bold">Bảo mật tài khoản</h2>
      <button aria-label="Đóng" onClick={close} className="p-2"><X size={20}/></button>
    </header>
    <p role="status" className="my-3">{message || (!info && 'Đang tải…')}</p>
    {info && <>
      {!!codes.length && <section className="mb-4 rounded-xl border border-line p-4">
        <h3 className="font-bold">Cất mã dự phòng ở nơi an toàn</h3>
        <p>Mỗi mã dùng một lần. Bạn chỉ xem được danh sách này trong lần bật này.</p>
        <pre className="my-3 text-sm">{codes.join('\n')}</pre>
        <button className="underline" onClick={() => setCodes([])}>Tôi đã lưu mã</button>
      </section>}
      {info.enabled && <p className="mb-2">Còn {info.remaining} mã dự phòng. Tắt rồi bật lại để cấp bộ mã mới.</p>}
      <form className="space-y-3 rounded-2xl bg-surface-2 p-4" onSubmit={e => { e.preventDefault(); void perform(); }}>
        <h3 className="font-bold">Authenticator · {info.enabled ? 'Đang bật' : 'Đang tắt'}</h3>
        <p>Yêu cầu mã khi đăng nhập bằng mật khẩu. Khi bật, các thiết bị khác sẽ đăng xuất. Hãy sao lưu trong ứng dụng xác thực để tránh mất quyền truy cập.</p>
        <input type="password" className={input} autoComplete="current-password" required placeholder="Mật khẩu hiện tại" aria-label="Mật khẩu hiện tại"
          value={password} onChange={e => setPassword(e.target.value)} />
        {qr && <><img className="mx-auto" src={qr} alt="Mã thiết lập Authenticator"/>
          <p>Quét bằng ứng dụng Authenticator trong 5 phút. Giữ kín mã QR này.</p>
          <button type="button" className="underline" onClick={() => { setQr(''); setCode(''); }}>Tạo lại từ đầu</button></>}
        {(qr || info.enabled) && <input className={input} autoComplete="one-time-code" pattern={info.enabled ? "[0-9]{6}|[a-f0-9]{20}" : "[0-9]{6}"} required
          aria-label="Mã Authenticator" placeholder={info.enabled ? "Mã xác thực hoặc dự phòng" : "Mã 6 chữ số"} value={code} onChange={e => setCode(e.target.value)} />}
        <button disabled={busy} className="rounded-xl bg-accent px-4 py-3 font-bold text-white disabled:opacity-50">
          {info.enabled ? 'Tắt Authenticator' : qr ? 'Xác nhận bật' : 'Tạo mã QR'}</button>
      </form>
      {info.pushKey && 'PushManager' in window && <button className="mt-4 min-h-11 underline" disabled={busy} onClick={togglePush}>{info.subscribed?'Tắt':'Bật'} thông báo đẩy cho phiên này</button>}
      {info.subscribed && <button className="block min-h-11 underline" disabled={busy} onClick={async()=>{
        setBusy(true);
        try{
          await apiClient.post(path+'/push/test');
          setMessage('Dịch vụ đẩy đã nhận thông báo thử cho thiết bị này.');
        }catch{
          setMessage('Gửi thử không thành công. Hãy kiểm tra quyền và bật lại thông báo.');
          await reload().catch(()=>{});
        }finally{setBusy(false)}
      }}>Gửi thông báo thử đến thiết bị này</button>}
      <h3 className="mt-5 font-bold">Phiên đang hoạt động</h3>
      {info.sessions.map(s => <div key={s.id} className="flex items-center justify-between gap-2 border-b border-line py-3">
        <div>{browser(s.browser)} · {s.device}<br/>{date(s.at)}</div>
        {s.current ? 'Phiên này' : <button disabled={busy} onClick={() => perform(s.id)} className="p-2 underline">Đăng xuất</button>}
      </div>)}
      <details className="mt-4"><summary className="cursor-pointer font-bold">Đăng nhập gần đây</summary>
        {info.history.map((h,i) => <p className="my-2 break-words" key={i}>{date(h.timestamp)} · {browser(h.userAgent)} · {h.ipAddress}</p>)}
        {!info.history.length && <p>Chưa có lịch sử.</p>}
      </details>
    </>}
  </dialog>;
}

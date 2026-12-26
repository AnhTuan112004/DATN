import { useState } from 'react';
import { Copy, KeyRound, Lock, Monitor, Plus, Unlock } from 'lucide-react';
import { companiesApi, type KioskDevice, type KioskOperation } from '../api/companies';

type Props = {
  devices: KioskDevice[];
  disabled: boolean;
  setBusy: (busy: boolean) => void;
  onChange: (device: KioskDevice) => void;
};

const button = 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold hover:bg-surface-2 disabled:opacity-50';

export function KioskDevices({ devices, disabled, setBusy, onChange }: Props) {
  const [name, setName] = useState('');
  const [issued, setIssued] = useState<{ name: string; token: string } | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(change?: { device: KioskDevice; operation: KioskOperation }) {
    if (disabled || issued) return;
    if (change && change.operation !== 'UNLOCK') {
      const label = change.device.description || change.device.deviceId;
      const question = change.operation === 'ROTATE'
        ? 'Cấp lại mã cho “' + label + '”? Mã cũ sẽ hết hiệu lực ngay.'
        : 'Khóa “' + label + '”? Máy sẽ dừng nhận chấm công cho đến khi được mở khóa.';
      if (!window.confirm(question)) return;
    }
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const { device, token } = change
        ? await companiesApi.changeKiosk(change.device.deviceId, change.operation)
        : await companiesApi.createKiosk(name.trim());
      onChange(device);
      if (!change) setName('');
      const label = device.description || device.deviceId;
      if (token) setIssued({ name: label, token });
      else setMessage((device.isActive ? 'Đã mở khóa ' : 'Đã khóa ') + label + '.');
    } catch {
      setError('Không thể xác nhận thay đổi. Hãy tải lại danh sách để kiểm tra trạng thái thiết bị.');
    } finally {
      setBusy(false);
    }
  }

  async function copyCode() {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(issued.token);
      setError('');
      setMessage('Đã sao chép mã.');
    } catch {
      setError('Trình duyệt chưa cho phép sao chép. Hãy chọn mã và sao chép thủ công.');
    }
  }

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-4">
      <div>
        <h2 className="flex items-center gap-2 font-bold"><Monitor size={18} className="text-primary" />Thiết bị Kiosk</h2>
        <p className="mt-1 text-sm text-muted">Cấp mã riêng cho từng máy chấm công FaceID. Nếu mất mã, hãy cấp lại cho đúng máy.</p>
      </div>
      {issued ? (
        <div className="rounded-xl border border-primary bg-surface-2 p-4 space-y-3" role="status">
          <p className="text-sm font-semibold break-words">Mã của {issued.name} chỉ hiển thị lần này.</p>
          <div className="flex flex-wrap gap-2">
            <input className="min-w-0 flex-auto rounded-lg bg-surface border border-line px-3 py-2 font-mono text-sm"
              aria-label="Mã Kiosk mới" readOnly value={issued.token} onFocus={e => e.target.select()} />
            <button className={button} onClick={copyCode}><Copy size={14} />Sao chép mã</button>
          </div>
          <p className="text-xs text-muted">Trên máy chấm công, mở Kiosk → Cài đặt cam, dán mã rồi chọn Áp Dụng Cấu Hình.</p>
          <button className={button} onClick={() => { setIssued(null); setMessage(''); setError(''); }}>Đã lưu mã, đóng</button>
        </div>
      ) : (
        <form className="flex flex-col sm:flex-row gap-2 sm:items-end" onSubmit={event => {
          event.preventDefault();
          if (name.trim()) void submit();
        }}>
          <label className="flex-1 text-xs font-semibold">Tên hoặc vị trí thiết bị
            <input className="block w-full mt-1 rounded-lg bg-surface border border-line px-3 py-2 text-sm font-normal"
              placeholder="Ví dụ, Sảnh chính tầng 1" required maxLength={100} disabled={disabled}
              value={name} onChange={event => setName(event.target.value)} />
          </label>
          <button className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold bg-primary text-white disabled:opacity-50"
            disabled={disabled || !name.trim()}><Plus size={16} />Tạo thiết bị</button>
        </form>
      )}
      {error && <p className="text-sm text-rose-600 dark:text-rose-300" role="alert">{error}</p>}
      {message && <p className="text-sm text-primary" role="status">{message}</p>}
      {!devices.length && <p className="text-sm text-muted">{disabled ? 'Đang tải…' : 'Chưa có thiết bị Kiosk.'}</p>}
      <ul className="divide-y divide-line">
        {devices.map(device => (
          <li key={device.deviceId} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold break-words">{device.description || 'Thiết bị Kiosk'}</p>
              <p className="text-xs text-muted break-all">{device.deviceId}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
              <span className={device.isActive ? 'text-xs text-emerald-700 dark:text-emerald-300' : 'text-xs text-muted'}>
                {device.isActive ? 'Đang bật' : 'Đã khóa'}
              </span>
              <button disabled={disabled || !!issued} className={button} onClick={() => submit({ device, operation: 'ROTATE' })}>
                <KeyRound size={14} />Cấp lại mã
              </button>
              <button disabled={disabled || !!issued} className={button}
                onClick={() => submit({ device, operation: device.isActive ? 'LOCK' : 'UNLOCK' })}>
                {device.isActive ? <><Lock size={14} />Khóa</> : <><Unlock size={14} />Mở khóa</>}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * [Giao diện dùng chung] Nút "Cài ứng dụng" (PWA) và hướng dẫn cài đặt trên iOS/Android/Desktop.
 * @author nat
 */
import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../../context/PWAInstallContext';

// [nat] Component giao diện PWAInstallAction (PWAInstall Action)
export const PWAInstallAction: React.FC = () => {
  const { canInstall, isIOS, isInstalled, install } = usePWAInstall();
  const [showInstructions, setShowInstructions] = useState(false);
  if (isInstalled) return null;

  const handleClick = async () => {
    if (!isIOS && canInstall) {
      const choice = await install();
      if (choice) return;
    }
    setShowInstructions((current) => !current);
  };

  return <div className="relative">
    <button type="button" aria-label="Cài ứng dụng PeopleInsight" aria-expanded={showInstructions} onClick={() => void handleClick()} className="inline-flex min-h-9 sm:min-h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-fg transition hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus sm:px-3">
      <Download size={15} className="shrink-0 text-primary" /><span className="hidden sm:inline">Cài ứng dụng</span>
    </button>
    {showInstructions && <div role="status" className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-line bg-surface p-4 text-xs leading-5 text-fg shadow-xl">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          <p className="font-semibold text-fg">Cài ứng dụng PeopleInsight AI</p>
          {isIOS ? (
            <p className="text-muted">Trên iPhone/iPad: mở bằng <strong>Safari</strong> → bấm nút <strong>Chia sẻ (□↑)</strong> → chọn <strong>“Thêm vào Màn hình chính”</strong>.</p>
          ) : (
            <p className="text-muted">Trên <strong>Google Chrome</strong>: bấm dấu <strong>⋮</strong> góc trên phải → chọn <strong>“Thêm vào màn hình chính”</strong> → <strong>“Cài đặt”</strong>. (Máy Xiaomi/Redmi: nhớ bật quyền <em>Lối tắt màn hình chính</em> cho Chrome trong Cài đặt).</p>
          )}
        </div>
        <button type="button" aria-label="Đóng hướng dẫn cài ứng dụng" onClick={() => setShowInstructions(false)} className="grid h-7 w-7 shrink-0 place-items-center rounded-md hover:bg-surface-2"><X size={14} /></button>
      </div>
    </div>}
  </div>;
};

/**
 * [Giao diện dùng chung] Nút "Cài ứng dụng" (PWA) và hướng dẫn cài đặt trên iOS/Android/Desktop.
 */
import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../../context/PWAInstallContext';

export const PWAInstallAction: React.FC = () => {
  const { canInstall, isIOS, isInstalled, install } = usePWAInstall();
  const [showInstructions, setShowInstructions] = useState(false);
  if (!canInstall || isInstalled) return null;

  const handleClick = async () => {
    if (isIOS) { setShowInstructions((current) => !current); return; }
    await install();
  };

  return <div className="relative">
    <button type="button" aria-label={isIOS ? 'Cách cài PeopleInsight lên màn hình chính' : 'Cài ứng dụng PeopleInsight'} aria-expanded={showInstructions} onClick={() => void handleClick()} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-fg transition hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus sm:px-3">
      <Download size={16} className="shrink-0 text-primary" /><span className="hidden sm:inline">Cài ứng dụng</span>
    </button>
    {showInstructions && <div role="status" className="absolute right-0 top-12 z-50 w-64 rounded-2xl border border-line bg-surface p-4 text-xs leading-5 text-fg shadow-lg">
      <div className="flex items-start justify-between gap-3"><p>Trên iPhone/iPad, mở menu Chia sẻ trong Safari rồi chọn “Thêm vào Màn hình chính”.</p><button type="button" aria-label="Đóng hướng dẫn cài ứng dụng" onClick={() => setShowInstructions(false)} className="grid h-7 w-7 shrink-0 place-items-center rounded-md hover:bg-surface-2"><X size={14} /></button></div>
    </div>}
  </div>;
};

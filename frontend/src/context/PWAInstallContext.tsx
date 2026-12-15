/**
 * [Hệ thống cốt lõi] Theo dõi trạng thái cài đặt PWA (standalone) và cung cấp nút cài đặt ứng dụng lên điện thoại/máy tính.
 * @author nat
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

type InstallChoice = { outcome: 'accepted' | 'dismissed'; platform: string };
type DeferredInstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<InstallChoice> };

interface PWAInstallContextValue {
  canInstall: boolean;
  isIOS: boolean;
  isInstalled: boolean;
  install: () => Promise<InstallChoice | null>;
}

const PWAInstallContext = createContext<PWAInstallContextValue | null>(null);

// [nat] Component giao diện PWAInstallProvider (PWAInstall Provider)
export const PWAInstallProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<DeferredInstallPrompt | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)');
    const updateInstalled = () => setIsInstalled(standalone.matches || ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone)));
    const updatePlatform = () => setIsIOS(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as DeferredInstallPrompt);
    };
    const handleInstalled = () => { setIsInstalled(true); setDeferredPrompt(null); };
    updateInstalled();
    updatePlatform();
    standalone.addEventListener('change', updateInstalled);
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      standalone.removeEventListener('change', updateInstalled);
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return null;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (choice.outcome === 'accepted') setIsInstalled(true);
    return choice;
  }, [deferredPrompt]);

  const value = useMemo(() => ({ canInstall: Boolean(deferredPrompt) || isIOS, isIOS, isInstalled, install }), [deferredPrompt, isIOS, isInstalled, install]);
  return <PWAInstallContext.Provider value={value}>{children}</PWAInstallContext.Provider>;
};

// [nat] Hook quản lý pwainstall (usePWAInstall)
export const usePWAInstall = () => {
  const context = useContext(PWAInstallContext);
  if (!context) throw new Error('usePWAInstall must be used within PWAInstallProvider');
  return context;
};

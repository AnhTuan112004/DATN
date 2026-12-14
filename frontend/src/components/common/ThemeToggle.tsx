/**
 * [Giao diện dùng chung] Nút chuyển đổi giao diện sáng (Cloud White) và tối (Midnight AI).
 */
import React, { useState, useRef, useEffect } from 'react';
import { Palette, Check, Sun, Moon } from 'lucide-react';

export interface ThemeOption {
  id: string;
  label: string;
  desc: string;
  swatch: string;
  accent: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  { id: 'light', label: 'Cloud White', desc: 'Sáng nhẹ chuẩn AI SaaS', swatch: '#F6F8FC', accent: '#635BFF' },
  { id: 'dark', label: 'Midnight AI', desc: 'Tối sâu dịu mắt ban đêm', swatch: '#0F172A', accent: '#818CF8' },
  { id: 'lavender', label: 'Soft Lavender', desc: 'Tím dịu sáng tạo', swatch: '#F5F3FF', accent: '#635BFF' },
  { id: 'ocean', label: 'Ocean Blue', desc: 'Xanh dương thoáng đãng', swatch: '#F0F9FF', accent: '#0EA5E9' },
  { id: 'sand', label: 'Warm Sand', desc: 'Be ấm áp giảm mỏi mắt', swatch: '#FAF7F2', accent: '#D97706' },
  { id: 'emerald', label: 'Emerald Office', desc: 'Xanh ngọc cân bằng', swatch: '#F2FBF7', accent: '#10B981' },
];

export const ThemeToggle: React.FC = () => {
  const [theme, setTheme] = useState<string>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.dataset.theme || 'light';
    }
    return 'light';
  });
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const applyTheme = (id: string) => {
    document.documentElement.dataset.theme = id;
    try {
      localStorage.setItem('theme', id);
    } catch {}
    setTheme(id);
    setOpen(false);
  };

  const current = THEME_OPTIONS.find((x) => x.id === theme) || THEME_OPTIONS[0];

  return (
    <div ref={boxRef} className="relative flex items-center gap-1.5">
      <button
        onClick={() => applyTheme(theme === 'dark' ? 'light' : 'dark')}
        type="button"
        aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
        title={theme === 'dark' ? 'Chuyển nhanh: Cloud White' : 'Chuyển nhanh: Midnight AI'}
        className="h-9 w-9 grid place-items-center rounded-xl border border-line bg-surface text-fg shadow-sm hover:bg-surface-2 transition cursor-pointer"
      >
        {theme === 'dark' ? <Sun size={16} strokeWidth={2.2} /> : <Moon size={16} strokeWidth={2.2} />}
      </button>

      <button
        onClick={() => setOpen((v) => !v)}
        type="button"
        aria-label="Chọn bảng màu giao diện"
        title={`Giao diện: ${current.label}`}
        className="h-9 px-2.5 inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface text-fg text-xs font-medium shadow-sm hover:bg-surface-2 transition cursor-pointer"
      >
        <Palette size={15} className="text-primary" />
        <span className="hidden lg:inline">{current.label}</span>
      </button>

      {open && (
        <div className="absolute right-0 top-11 w-64 rounded-2xl border border-line bg-surface shadow-xl p-2 z-50 animate-fadeIn">
          <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
            Chọn không gian màu (6 Theme)
          </div>
          <div className="space-y-1 mt-1">
            {THEME_OPTIONS.map((item) => {
              const active = item.id === theme;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => applyTheme(item.id)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition cursor-pointer ${
                    active ? 'bg-primary/10 text-primary' : 'hover:bg-surface-2 text-fg'
                  }`}
                >
                  <span
                    className="h-6 w-6 rounded-lg border border-line shrink-0 flex items-center justify-center"
                    style={{ background: item.swatch }}
                  >
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: item.accent }} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate">{item.label}</div>
                    <div className="text-[11px] text-muted truncate">{item.desc}</div>
                  </div>
                  {active && <Check size={14} className="text-primary shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

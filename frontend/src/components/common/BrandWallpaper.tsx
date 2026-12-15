/**
 * [Giao diện dùng chung] Nền đồ họa thương hiệu cho màn hình đăng nhập và các khối điểm nhấn.
 * @author nat
 */
import React from 'react';

export type BrandWallpaperVariant = 'midnight' | 'cloud' | 'lavender' | 'ocean' | 'teal' | 'rose' | 'amber' | 'forest' | 'ice' | 'plum' | 'coral' | 'sky';

interface BrandWallpaperProps {
  variant: BrandWallpaperVariant;
  className?: string;
}

const palettes: Record<BrandWallpaperVariant, { light: string; mid: string; dark: string; orbit: string }> = {
  midnight: { light: '#BDB4FF', mid: '#6657DB', dark: '#1D2459', orbit: '#D8D2FF' },
  cloud: { light: '#FFFFFF', mid: '#9DA7D1', dark: '#303B72', orbit: '#BFC8F5' },
  lavender: { light: '#F6D7FF', mid: '#A879D8', dark: '#453271', orbit: '#E5D9FF' },
  ocean: { light: '#B7E9FF', mid: '#4A9FCB', dark: '#153A65', orbit: '#A7E9FF' },
  teal: { light: '#C1FFF0', mid: '#48B6A6', dark: '#164D56', orbit: '#A7F2DE' },
  rose: { light: '#FFE0ED', mid: '#D884A9', dark: '#62334F', orbit: '#FFD0E6' },
  amber: { light: '#FFF1C2', mid: '#D6A64D', dark: '#5D4827', orbit: '#FFE5A0' },
  forest: { light: '#D4F4CF', mid: '#66A77B', dark: '#214B43', orbit: '#C9F0CE' },
  ice: { light: '#F1FCFF', mid: '#8CCAD8', dark: '#315878', orbit: '#C3F2FF' },
  plum: { light: '#EBD8FF', mid: '#916EC8', dark: '#3B2C66', orbit: '#DCCAFF' },
  coral: { light: '#FFE0D5', mid: '#D98770', dark: '#633D49', orbit: '#FFD2C2' },
  sky: { light: '#E5F2FF', mid: '#799EC9', dark: '#32466F', orbit: '#C6E1FF' },
};

/** Decorative orbital artwork for brand surfaces; it never carries UI meaning. */
export const BrandWallpaper: React.FC<BrandWallpaperProps> = ({ variant, className = '' }) => {
  const id = React.useId().replace(/:/g, '');
  const palette = palettes[variant];
  return (
    <div aria-hidden="true" className={`pointer-events-none overflow-hidden ${className}`}>
      <svg viewBox="0 0 1200 620" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <radialGradient id={`${id}-sphere`} cx="34%" cy="24%" r="78%">
            <stop offset="0" stopColor={palette.light} />
            <stop offset=".34" stopColor={palette.mid} />
            <stop offset="1" stopColor={palette.dark} />
          </radialGradient>
          <radialGradient id={`${id}-shine`} cx="0" cy="0" r="1" gradientTransform="matrix(36 16 -13 28 854 195)" gradientUnits="userSpaceOnUse">
            <stop stopColor="white" stopOpacity=".95" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="900" cy="310" r="164" fill={`url(#${id}-sphere)`} />
        <circle cx="900" cy="310" r="163" stroke="white" strokeOpacity=".32" strokeWidth="2" />
        <ellipse cx="900" cy="310" rx="258" ry="95" transform="rotate(-24 900 310)" fill="none" stroke={palette.orbit} strokeOpacity=".82" strokeWidth="3" />
        <ellipse cx="900" cy="310" rx="250" ry="83" transform="rotate(34 900 310)" fill="none" stroke={palette.orbit} strokeOpacity=".58" strokeWidth="2.5" />
        <ellipse cx="855" cy="205" rx="38" ry="21" fill={`url(#${id}-shine)`} />
        <circle cx="1148" cy="196" r="7" fill="#70E5F5" />
        <circle cx="702" cy="445" r="5" fill={palette.orbit} />
      </svg>
    </div>
  );
};

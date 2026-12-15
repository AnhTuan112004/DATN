/**
 * [Tuyển dụng & Cổng công khai] Đồ họa nền 3D quỹ đạo PeopleAI trên khối Hero trang công khai.
 * @author nat
 */
import React from 'react';

export const careerHeroArtworks: Array<{ id: string; name: string; colors: [string, string, string] }> = [
  { id: 'human-ai', name: 'Human × AI', colors: ['#C4B5FD', '#7DD3FC', '#6654D9'] },
  { id: 'people-network', name: 'People Network', colors: ['#A5B4FC', '#67E8F9', '#4F46E5'] },
  { id: 'growth-path', name: 'Growth Path', colors: ['#86EFAC', '#A5B4FC', '#16A34A'] },
  { id: 'team-harmony', name: 'Team Harmony', colors: ['#FDA4AF', '#C4B5FD', '#DB2777'] },
  { id: 'innovation', name: 'Innovation Spark', colors: ['#FDE68A', '#C4B5FD', '#D97706'] },
  { id: 'signal', name: 'Insight Signal', colors: ['#67E8F9', '#A5B4FC', '#0891B2'] },
];

interface CareerHeroArtworkProps { variant: string; className?: string }

/** Đồ họa minh họa nhẹ cho khối đầu trang Tuyển dụng; các chi tiết chỉ mang tính trang trí, không phải số liệu vận hành. */
export const CareerHeroArtwork: React.FC<CareerHeroArtworkProps> = ({ variant, className = '' }) => {
  const art = careerHeroArtworks.find((item) => item.id === variant) || careerHeroArtworks[0];
  const id = React.useId().replace(/:/g, '');
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 480 480" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={`${id}-sphere`} cx="32%" cy="24%" r="78%"><stop stopColor={art.colors[0]} /><stop offset=".42" stopColor={art.colors[2]} /><stop offset="1" stopColor="#15183C" /></radialGradient>
        <radialGradient id={`${id}-halo`}><stop stopColor={art.colors[1]} stopOpacity=".32" /><stop offset="1" stopColor={art.colors[1]} stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="240" cy="240" r="216" fill={`url(#${id}-halo)`} />
      <ellipse cx="240" cy="240" rx="218" ry="87" transform="rotate(-32 240 240)" stroke={art.colors[0]} strokeOpacity=".52" strokeWidth="1.4" />
      <ellipse cx="240" cy="240" rx="192" ry="106" transform="rotate(43 240 240)" stroke={art.colors[1]} strokeOpacity=".38" strokeWidth="1.3" />
      <circle cx="240" cy="240" r="111" fill={`url(#${id}-sphere)`} />
      <circle cx="240" cy="240" r="110" stroke="white" strokeOpacity=".52" strokeWidth="1.5" />
      <ellipse cx="205" cy="183" rx="28" ry="16" transform="rotate(-31 205 183)" fill="white" fillOpacity=".28" />
      <path d="M132 275c39-34 67-19 106-43s78-46 112-35" stroke={art.colors[1]} strokeOpacity=".62" strokeWidth="2" strokeDasharray="5 8" />
      <circle cx="132" cy="275" r="6" fill={art.colors[0]} /><circle cx="238" cy="232" r="7" fill={art.colors[1]} /><circle cx="350" cy="197" r="5" fill={art.colors[0]} />
      <circle cx="360" cy="116" r="18" fill="white" fillOpacity=".08" stroke="white" strokeOpacity=".18" />
      <circle cx="118" cy="350" r="23" fill="white" fillOpacity=".06" stroke="white" strokeOpacity=".16" />
      <circle cx="240" cy="240" r="54" fill="white" fillOpacity=".08" stroke="white" strokeOpacity=".22" />
      {art.id === 'human-ai' && <><circle cx="228" cy="236" r="8" stroke="white" strokeWidth="2" /><circle cx="252" cy="236" r="8" stroke="white" strokeWidth="2" /><path d="M216 260c3-10 21-10 24 0m0 0c3-10 21-10 24 0M232 236h16m-11 16 3 4 3-4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>}
      {art.id === 'people-network' && <><circle cx="240" cy="240" r="8" fill="white" /><circle cx="217" cy="224" r="5" fill="white" /><circle cx="263" cy="224" r="5" fill="white" /><circle cx="217" cy="257" r="5" fill="white" /><circle cx="263" cy="257" r="5" fill="white" /><path d="m223 228 11 8m12 0 11-8m-17 18-18 8m24-8 18 8" stroke="white" strokeWidth="2" /></>}
      {art.id === 'growth-path' && <><path d="m218 258 14-17 11 8 21-28" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><path d="M252 221h12v12" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><circle cx="218" cy="258" r="4" fill="white" /><circle cx="243" cy="249" r="4" fill="white" /></>}
      {art.id === 'team-harmony' && <><circle cx="228" cy="232" r="7" stroke="white" strokeWidth="2" /><circle cx="252" cy="232" r="7" stroke="white" strokeWidth="2" /><path d="M216 258c1-11 23-11 24 0m0 0c1-11 23-11 24 0M229 250q11 10 22 0" stroke="white" strokeWidth="2" strokeLinecap="round" /></>}
      {art.id === 'innovation' && <><path d="M240 212v13m0 30v13m28-28h-13m-30 0h-13m48-20-9 9m-22 22-9 9m40 0-9-9m-22-22-9-9" stroke="white" strokeWidth="2.5" strokeLinecap="round" /><circle cx="240" cy="240" r="11" stroke="white" strokeWidth="2.5" /><circle cx="240" cy="240" r="4" fill="white" /></>}
      {art.id === 'signal' && <><circle cx="240" cy="240" r="7" fill="white" /><circle cx="240" cy="240" r="19" stroke="white" strokeOpacity=".9" strokeWidth="2" /><circle cx="240" cy="240" r="32" stroke="white" strokeOpacity=".55" strokeWidth="2" /><path d="M240 208v64m-32-32h64" stroke="white" strokeOpacity=".55" strokeWidth="1.5" /></>}
      <path d="M371 320l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="white" fillOpacity=".88" />
      <circle cx="100" cy="152" r="3" fill={art.colors[1]} /><circle cx="375" cy="264" r="3" fill={art.colors[0]} /><circle cx="269" cy="382" r="2.5" fill="white" fillOpacity=".82" />
    </svg>
  );
};

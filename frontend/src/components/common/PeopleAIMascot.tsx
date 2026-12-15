/**
 * [Giao diện dùng chung] Biểu tượng linh vật trợ lý PeopleAI hiển thị trên widget và màn hình chào.
 * @author nat
 */
import React from 'react';

type MascotState = 'idle' | 'thinking' | 'responding' | 'success' | 'offline';
export type PeopleAIMascotPose = 'welcome' | 'guide' | 'success' | 'thinking' | 'responding' | 'listening' | 'celebrating' | 'pointing' | 'reading' | 'supporting' | 'resting' | 'focused';

export const PEOPLE_AI_MASCOT_POSES: Array<{ pose: PeopleAIMascotPose; label: string; state: MascotState }> = [
  { pose: 'welcome', label: 'Chào mừng', state: 'idle' },
  { pose: 'guide', label: 'Hướng dẫn', state: 'idle' },
  { pose: 'success', label: 'Thành công', state: 'success' },
  { pose: 'thinking', label: 'Suy nghĩ', state: 'thinking' },
  { pose: 'responding', label: 'Trả lời', state: 'responding' },
  { pose: 'listening', label: 'Lắng nghe', state: 'thinking' },
  { pose: 'celebrating', label: 'Chúc mừng', state: 'success' },
  { pose: 'pointing', label: 'Chỉ dẫn', state: 'responding' },
  { pose: 'reading', label: 'Đọc tài liệu', state: 'thinking' },
  { pose: 'supporting', label: 'Đồng hành', state: 'responding' },
  { pose: 'resting', label: 'Tạm nghỉ', state: 'offline' },
  { pose: 'focused', label: 'Tập trung', state: 'thinking' },
];

interface PeopleAIMascotProps {
  state?: MascotState;
  pose?: PeopleAIMascotPose;
  className?: string;
}

/** PeopleAI's compact 3D companion, based on SX11 in the V1.6 visual library. */
export const PeopleAIMascot: React.FC<PeopleAIMascotProps> = ({ state = 'idle', pose, className = '' }) => {
  const poseDefinition = PEOPLE_AI_MASCOT_POSES.find((item) => item.pose === pose);
  const currentState = poseDefinition?.state || state;
  const id = React.useId().replace(/:/g, '');
  const statusColor = currentState === 'offline' ? '#F59E0B' : currentState === 'success' ? '#6EF0D0' : '#70E5F5';
  const eyes = currentState === 'success'
    ? <path d="M66 79l5 5 8-10m25 5 5 5 8-10" />
    : currentState === 'thinking'
      ? <path d="M65 81l7-7 7 7m25 0 7-7 7 7" />
      : currentState === 'offline'
        ? <path d="M67 79h11m27 0h11" />
        : <><circle cx="72" cy="79" r="4.5" fill={statusColor} stroke="none" /><circle cx="108" cy="79" r="4.5" fill={statusColor} stroke="none" /></>;
  const mouth = currentState === 'responding'
    ? <path d="M83 96q7 13 14 0q-7-5-14 0Z" fill={statusColor} stroke="none" />
    : currentState === 'success'
      ? <path d="M81 98q9 9 18 0" />
      : currentState === 'thinking'
        ? <path d="M84 100q6-4 12 0" />
        : <path d="M82 97q8 8 16 0" />;

  const poseDetail: Record<PeopleAIMascotPose, React.ReactNode> = {
    welcome: <><path d="M138 104q17-8 19-27" stroke="#C8C7FF" strokeWidth="6" strokeLinecap="round" /><circle cx="158" cy="73" r="7" fill="#C8C7FF" /><path d="m35 45 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#70E5F5" /></>,
    guide: <><path d="M42 105q-15-3-20-15" stroke="#C8C7FF" strokeWidth="6" strokeLinecap="round" /><path d="m19 88 9 1-5 8" fill="#C8C7FF" /></>,
    success: <><path d="m26 57 3 7 7 3-7 3-3 7-3-7-7-3 7-3zM151 42l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#70E5F5" /><circle cx="148" cy="112" r="3" fill="#C8C7FF" /></>,
    thinking: <><rect x="137" y="21" width="34" height="29" rx="11" fill="#171D43" /><path d="m145 49-4 7 12-6" fill="#171D43" /><text x="154" y="42" textAnchor="middle" fill="#70E5F5" fontSize="20" fontWeight="700">?</text></>,
    responding: <><rect x="134" y="23" width="39" height="23" rx="11" fill="#171D43" /><path d="m141 43-3 7 11-6" fill="#171D43" /><circle cx="145" cy="34" r="2" fill="#70E5F5" /><circle cx="153" cy="34" r="2" fill="#70E5F5" /><circle cx="161" cy="34" r="2" fill="#70E5F5" /></>,
    listening: <><path d="M31 68q-8 12 0 24m-7-31q-13 18 0 37" stroke="#70E5F5" strokeWidth="2.5" strokeLinecap="round" /><circle cx="39" cy="81" r="3" fill="#70E5F5" /></>,
    celebrating: <><path d="M49 123q-19-1-23-19m105 19q19-1 23-19" stroke="#C8C7FF" strokeWidth="6" strokeLinecap="round" /><circle cx="24" cy="100" r="6" fill="#70E5F5" /><circle cx="156" cy="100" r="6" fill="#70E5F5" /><path d="m90 13 3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#F8FAFF" /></>,
    pointing: <><path d="M139 104h23" stroke="#C8C7FF" strokeWidth="6" strokeLinecap="round" /><path d="m160 96 10 8-10 8" fill="none" stroke="#C8C7FF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></>,
    reading: <><path d="M137 119h30v25h-15q-8-5-15 0z" fill="#171D43" stroke="#70E5F5" strokeWidth="2" strokeLinejoin="round" /><path d="M152 120v23" stroke="#C8C7FF" strokeWidth="2" /></>,
    supporting: <><path d="M151 71c-7-8-20 0 0 17 20-17 7-25 0-17Z" fill="#F6A9C5" stroke="#fff" strokeOpacity=".7" strokeWidth="1.5" /></>,
    resting: <><text x="145" y="40" fill="#C8C7FF" fontSize="17" fontWeight="700">z</text><text x="158" y="28" fill="#70E5F5" fontSize="12" fontWeight="700">z</text><path d="M80 99q10-5 20 0" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" /></>,
    focused: <><circle cx="153" cy="91" r="11" stroke="#70E5F5" strokeWidth="3" /><path d="m161 99 9 9" stroke="#70E5F5" strokeWidth="3" strokeLinecap="round" /></>,
  };

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 180 180"
      className={`block h-12 w-12 shrink-0 ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id={`${id}-shell`} cx="34%" cy="24%" r="78%">
          <stop offset="0" stopColor="#E4F8FF" />
          <stop offset=".2" stopColor="#A8B9F2" />
          <stop offset=".52" stopColor="#6875B6" />
          <stop offset=".82" stopColor="#30396F" />
          <stop offset="1" stopColor="#20264E" />
        </radialGradient>
        <linearGradient id={`${id}-base`} x1="90" y1="122" x2="90" y2="158" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C8C7FF" /><stop offset="1" stopColor="#A9A8F0" />
        </linearGradient>
        <radialGradient id={`${id}-glint`} cx="0" cy="0" r="1" gradientTransform="matrix(17 8 -5 11 69 42)" gradientUnits="userSpaceOnUse">
          <stop stopColor="white" stopOpacity=".98" /><stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="90" cy="157" rx="28" ry="5" fill="#343B72" fillOpacity=".13" />
      <circle cx="90" cy="82" r="64" fill={`url(#${id}-shell)`} />
      <circle cx="90" cy="82" r="63.25" stroke="white" strokeOpacity=".34" strokeWidth="1.5" />
      <ellipse cx="68" cy="43" rx="18" ry="11" fill={`url(#${id}-glint)`} />
      <path d="M48 54q15-11 31-7" stroke="white" strokeOpacity=".45" strokeWidth="2" strokeLinecap="round" />
      <rect x="27" y="60" width="126" height="48" rx="24" fill="#171D43" />
      <path d="M38 65q20-8 43-4" stroke="white" strokeOpacity=".08" strokeWidth="1.5" strokeLinecap="round" />
      <g stroke={statusColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">{eyes}</g>
      <g stroke={statusColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">{mouth}</g>
      <path d="M70 121h40a18 18 0 0 1 18 18v4a15 15 0 0 1-15 15H67a15 15 0 0 1-15-15v-4a18 18 0 0 1 18-18Z" fill={`url(#${id}-base)`} />
      <circle cx="90" cy="139" r="9" fill="#F8FAFF" />
      <circle cx="90" cy="139" r="9" stroke="white" strokeOpacity=".6" />
      {pose && <g>{poseDetail[pose]}</g>}
    </svg>
  );
};

/**
 * [Giao diện dùng chung] Biểu tượng quả cầu AI động của trợ lý PeopleAI (trạng thái nghỉ / đang phản hồi).
 * @author nat
 */
import React from 'react';

export type PeopleAIOrbState = 'idle' | 'listening' | 'thinking' | 'responding' | 'success' | 'error' | 'offline' | 'connected';

interface PeopleAIOrbProps {
  state?: PeopleAIOrbState;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-6 h-6',
  sm: 'w-8 h-8',
  md: 'w-11 h-11',
  lg: 'w-16 h-16',
  xl: 'w-28 h-28',
};

const STATE_PALETTE: Record<PeopleAIOrbState, { from: string; via: string; to: string; ring: string }> = {
  idle: { from: '#635BFF', via: '#0EA5E9', to: '#38BDF8', ring: 'rgba(99, 91, 255, 0.25)' },
  listening: { from: '#0EA5E9', via: '#38BDF8', to: '#635BFF', ring: 'rgba(14, 165, 233, 0.35)' },
  thinking: { from: '#635BFF', via: '#0EA5E9', to: '#312E81', ring: 'rgba(99, 91, 255, 0.4)' },
  responding: { from: '#635BFF', via: '#10B981', to: '#0EA5E9', ring: 'rgba(99, 91, 255, 0.32)' },
  success: { from: '#10B981', via: '#34D399', to: '#0EA5E9', ring: 'rgba(16, 185, 129, 0.32)' },
  error: { from: '#F43F5E', via: '#FB7185', to: '#F59E0B', ring: 'rgba(244, 63, 94, 0.32)' },
  offline: { from: '#64748B', via: '#94A3B8', to: '#475569', ring: 'rgba(100, 116, 139, 0.25)' },
  connected: { from: '#0EA5E9', via: '#38BDF8', to: '#10B981', ring: 'rgba(14, 165, 233, 0.3)' },
};

export const PeopleAIOrb: React.FC<PeopleAIOrbProps> = ({
  state = 'idle',
  size = 'md',
  className = '',
}) => {
  const pal = STATE_PALETTE[state];
  const isSpinning = state === 'thinking' || state === 'listening';

  return (
    <span
      data-peopleai-state={state}
      data-ui="peopleai-orb"
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 select-none ${SIZE_MAP[size]} ${className}`}
      aria-hidden="true"
    >
      {/* Vòng hào quang */}
      <span
        className={`absolute inset-0 rounded-full blur-[6px] transition-[opacity,transform] duration-300 ${
          state === 'idle' || state === 'connected' ? 'animate-orb-breathe' : 'scale-110 opacity-90'
        }`}
        style={{ background: pal.ring }}
      />
      {/* Quả cầu lõi */}
      <span
        className={`relative z-10 flex h-[76%] w-[76%] items-center justify-center overflow-hidden rounded-full ${
          isSpinning ? 'animate-orb-spin' : state === 'offline' ? '' : 'animate-orb-breathe'
        }`}
        style={{
          background: `radial-gradient(circle at 30% 25%, #ffffff 0%, ${pal.via} 35%, ${pal.from} 70%, ${pal.to} 100%)`, // taste-skill-ignore: this radial core is the signature glass orb material described in the design file
          boxShadow: `inset -3px -4px 10px rgba(15,23,42,0.28), 0 4px 14px ${pal.ring}`,
        }}
      >
        <span
          className="absolute top-[14%] left-[18%] w-[34%] h-[22%] rounded-full bg-white/55 blur-[1px]"
          style={{ transform: 'rotate(-24deg)' }}
        />
        <span className="absolute inset-[12%] rounded-full border border-white/45 [transform:rotateX(68deg)_rotateZ(-24deg)]" />
        <span className="absolute inset-[2%] rounded-full border border-white/25 [transform:rotateY(66deg)_rotateZ(32deg)]" />
        <span className="absolute right-[16%] top-[24%] h-[8%] w-[8%] rounded-full bg-white" />
      </span>
      {size !== 'xs' && <>
        <span className="absolute inset-[5%] rounded-full border border-white/35 [transform:rotateX(68deg)_rotateZ(-22deg)]" />
        <span className={`absolute inset-0 rounded-full border border-white/25 ${isSpinning ? 'animate-orb-spin' : ''}`} style={{ transform: 'rotateX(68deg) rotateZ(32deg)' }} />
      </>}
    </span>
  );
};

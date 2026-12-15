/**
 * [Giao diện dùng chung] Bộ hình minh họa nghệ thuật cho Góc học tập và quy trình hội nhập.
 * @author nat
 */
import React from 'react';
import { BadgeCheck, Building2, Fingerprint, GraduationCap, HeartPulse, MapPin, MessageCircle, ScrollText, Sparkles, UserRoundCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export const onboardingSteps: Array<{ id: string; label: string; icon: LucideIcon; color: string; dark: string }> = [
  { id: 'welcome', label: 'Chào mừng', icon: Sparkles, color: '#A99AFF', dark: '#403787' },
  { id: 'account', label: 'Tài khoản', icon: BadgeCheck, color: '#7DD3FC', dark: '#155A80' },
  { id: 'profile', label: 'Hồ sơ nhân viên', icon: UserRoundCheck, color: '#86EFAC', dark: '#1E684F' },
  { id: 'team', label: 'Đội ngũ', icon: Building2, color: '#C4B5FD', dark: '#54418C' },
  { id: 'workplace', label: 'Nơi làm việc', icon: MapPin, color: '#FCD34D', dark: '#765123' },
  { id: 'attendance', label: 'Chấm công', icon: Fingerprint, color: '#67E8F9', dark: '#15566E' },
  { id: 'policies', label: 'Chính sách', icon: ScrollText, color: '#FDA4AF', dark: '#793C62' },
  { id: 'wellbeing', label: 'Phúc lợi', icon: HeartPulse, color: '#F9A8D4', dark: '#773B6B' },
  { id: 'learning', label: 'Học tập', icon: GraduationCap, color: '#FDBA74', dark: '#754326' },
  { id: 'assistant', label: 'PeopleAI', icon: MessageCircle, color: '#A5B4FC', dark: '#373F85' },
];

interface OnboardingArtworkProps { index: number; className?: string }

/** Lightweight code-native onboarding spot art; decorative beside its text label. */
export const OnboardingArtwork: React.FC<OnboardingArtworkProps> = ({ index, className = '' }) => {
  const step = onboardingSteps[((index % onboardingSteps.length) + onboardingSteps.length) % onboardingSteps.length];
  const Icon = step.icon;
  return (
    <span aria-hidden="true" className={`relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/50 shadow-sm ${className}`} style={{ background: `radial-gradient(circle at 28% 20%, ${step.color} 0%, ${step.dark} 92%)` }}>
      <span className="absolute -right-2 -top-3 h-8 w-8 rounded-full border border-white/35" />
      <span className="absolute bottom-1.5 left-1.5 h-1 w-1 rounded-full bg-white/70" />
      <Icon size={20} strokeWidth={1.8} className="relative text-white drop-shadow" />
    </span>
  );
};

/**
 * [Giao diện dùng chung] Trình phát hoạt ảnh Lottie nhẹ dùng trong trang Design System và trạng thái tương tác.
 * @author nat
 */
import React, { useEffect, useRef, useState } from 'react';
import type { AnimationItem } from 'lottie-web';
import { Pause, Play } from 'lucide-react';

interface LottieAnimationPreviewProps {
  id: string;
  title: string;
  path: string;
}

// [nat] Component giao diện LottieAnimationPreview (Lottie Animation Preview)
export const LottieAnimationPreview: React.FC<LottieAnimationPreviewProps> = ({ id, title, path }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<AnimationItem | null>(null);
  const isPlayingRef = useRef(false);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    let disposed = false;
    let visible = false;
    let animation: AnimationItem | null = null;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const observer = new IntersectionObserver((entries) => {
      const isVisible = entries.some((entry) => entry.isIntersecting);
      visible = isVisible;
      if (isVisible && !animation && !disposed) {
        void import('lottie-web/build/player/lottie_light').then((player) => {
          if (disposed) return;
          animation = player.default.loadAnimation({
            container,
            renderer: 'svg',
            loop: true,
            autoplay: false,
            path,
            rendererSettings: { preserveAspectRatio: 'xMidYMid meet', progressiveLoad: true },
          });
          animationRef.current = animation;
          animation.addEventListener('DOMLoaded', () => {
            if (disposed || !animation) return;
            setIsReady(true);
            if (reducedMotion) {
              animation.goToAndStop(0, true);
              isPlayingRef.current = false;
              setIsPlaying(false);
            } else {
              if (visible) animation.play();
              else animation.pause();
              isPlayingRef.current = true;
              setIsPlaying(true);
            }
          });
          animation.addEventListener('data_failed', () => { if (!disposed) setHasError(true); });
        }).catch(() => { if (!disposed) setHasError(true); });
      }
      if (!isVisible) animation?.pause();
      else if (isPlayingRef.current) animation?.play();
    }, { rootMargin: '100px' });
    observer.observe(container);

    return () => {
      disposed = true;
      observer.disconnect();
      animation?.destroy();
      animationRef.current = null;
    };
  }, [id, path]);

  const togglePlayback = () => {
    const animation = animationRef.current;
    if (!animation || !isReady) return;
    if (isPlaying) animation.pause();
    else animation.play();
    isPlayingRef.current = !isPlaying;
    setIsPlaying((value) => !value);
  };

  return <div className="flex min-w-0 flex-col rounded-xl border border-line bg-bg p-3" data-ui="lottie-preview" data-lottie-id={id}>
    <div className="grid aspect-square place-items-center overflow-hidden rounded-lg bg-surface-2" data-lottie-status={hasError ? 'error' : isReady ? 'ready' : 'loading'}>
      {!hasError ? <div ref={containerRef} aria-hidden="true" className="h-full w-full [&_svg]:h-full [&_svg]:w-full" /> : <p role="status" className="px-3 text-center text-xs text-muted">Không tải được hoạt ảnh. Hãy thử tải lại trang.</p>}
      {!isReady && !hasError && <span role="status" className="sr-only">Đang tải hoạt ảnh {title}</span>}
    </div>
    <div className="mt-3 flex min-h-10 min-w-0 items-center justify-between gap-2">
      <span className="min-w-0 whitespace-normal text-xs font-semibold leading-4" title={title}>{title}</span>
      <button type="button" disabled={!isReady || hasError} onClick={togglePlayback} aria-label={`${isPlaying ? 'Tạm dừng' : 'Phát'} hoạt ảnh ${title}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line text-primary disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus">
        {isPlaying ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
      </button>
    </div>
  </div>;
};

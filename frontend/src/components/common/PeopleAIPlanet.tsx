/**
 * [Giao diện Chung] Đồ họa biểu tượng trợ lý AI xoay nhẹ cho widget trò chuyện và màn hình chào.
 * @author nat
 */
import { lazy, Suspense, useEffect, useRef } from 'react';
import './PeopleAIPlanet.css';

const OrbSurface = lazy(() => import('./OrbSurface'));

// [nat] Component giao diện PeopleAIPlanet (People AIPlanet)
export function PeopleAIPlanet({ variant, state = 'idle' }: { variant: 'career' | 'login' | 'chat'; state?: 'listening' | 'greeting' | 'idle' | 'thinking' | 'responding' | 'email' | 'password' | 'success' | 'error' | 'offline' }) {
  const planet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = planet.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      node.toggleAttribute('data-paused', !entry.isIntersecting);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={planet} data-peopleai-state={state} className={`ai-planet ai-planet--${variant}`} data-ui="peopleai-orb" aria-hidden="true">
      <div className="ai-planet__scene">
        <div className="ai-planet__sphere">
          {variant === 'login' && navigator.hardwareConcurrency >= 4 && 'WebGL2RenderingContext' in window &&
            <Suspense fallback={null}><OrbSurface /></Suspense>}
          <span className="ai-planet__reflection" />
          <svg className="relative" viewBox="0 0 64 64" fill="currentColor">
            {state === 'success' ? <path d="M9 32L25 48L55 15" stroke="currentColor" fill="none" strokeWidth="7" strokeLinecap="round" /> : <><path d="M30 5C34 25 35 28 56 32C35 36 34 39 30 59C26 39 25 36 4 32C25 28 26 25 30 5Z" />
            <path d="M51 3Q52 12 61 13Q52 14 51 23Q50 14 41 13Q50 12 51 3Z" /></>}
          </svg>
        </div>
        <span className="ai-planet__orbit"><i /></span>
        <span className="ai-planet__orbit ai-planet__orbit--outer"><i /></span>
      </div>
    </div>
  );
}

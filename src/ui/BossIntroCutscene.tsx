import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FastForward } from 'lucide-react';
import type { Locale } from '../i18n/types';

export interface BossIntroCutsceneProps {
  locale: Locale;
  isMuted: boolean;
  volume: number;
  onComplete: () => void;
}

const SKIP_GRACE_MS = 350;
const SAFETY_TIMEOUT_MS = 9500;

export const BossIntroCutscene: React.FC<BossIntroCutsceneProps> = ({
  locale,
  isMuted,
  volume,
  onComplete,
}) => {
  const isZh = locale === 'zh';
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const doneRef = useRef(false);
  const mountedAtRef = useRef(Date.now());
  const [ready, setReady] = useState(false);

  const finishOnce = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    const el = videoRef.current;
    if (el) {
      el.pause();
    }
    onComplete();
  }, [onComplete]);

  const handleSkip = useCallback(() => {
    if (Date.now() - mountedAtRef.current < SKIP_GRACE_MS) return;
    finishOnce();
  }, [finishOnce]);

  useEffect(() => {
    mountedAtRef.current = Date.now();
    doneRef.current = false;

    const video = videoRef.current;
    if (video) {
      const clampedVol = Math.max(0, Math.min(1, volume));
      video.volume = clampedVol;
      video.muted = isMuted || clampedVol <= 0.01;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // If autoplay with audio is blocked by browser policy, fall back to muted autoplay immediately.
          video.muted = true;
          video.play().catch(() => {
            // Rely on poster + skip / safety timeout if video cannot play.
          });
        });
      }
    }

    const timer = window.setTimeout(finishOnce, SAFETY_TIMEOUT_MS);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [finishOnce, handleSkip, isMuted, volume]);

  return (
    <div
      className="fixed inset-0 z-[70] bg-black flex items-center justify-center overflow-hidden cursor-pointer select-none"
      onClick={handleSkip}
      role="dialog"
      aria-modal="true"
      aria-label={isZh ? '第 20 波双子首领登场过场' : 'Wave 20 Twin Bosses Cutscene'}
    >
      <video
        ref={videoRef}
        src="/assets/videos/boss_w20_intro.mp4"
        poster="/assets/videos/boss_w20_intro_poster.jpg"
        autoPlay
        playsInline
        preload="auto"
        onCanPlay={() => setReady(true)}
        onPlaying={() => setReady(true)}
        onEnded={finishOnce}
        onError={finishOnce}
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          ready ? 'opacity-100' : 'opacity-90'
        }`}
      />

      {/* Dramatic edge vignette for high-contrast typography */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(0,0,0,0.0) 40%, rgba(12,6,20,0.72) 100%)',
        }}
      />

      {/* Bottom-left Boss Arrival Banner */}
      <div className="absolute left-5 sm:left-9 bottom-6 sm:bottom-9 pointer-events-none max-w-xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-fuchsia-950/90 border-2 border-[#e879f9] text-fuchsia-200 text-xs sm:text-sm font-black uppercase tracking-widest shadow-xl mb-2">
          <span>☠</span>
          <span>{isZh ? '第 20 波 · 最终决战' : 'WAVE 20 · FINAL SHOWDOWN'}</span>
        </div>
        <h2 className="text-3xl sm:text-5xl font-black text-amber-300 ink-title-stroke leading-tight drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]">
          {isZh ? '异形蜂巢领主 & 深渊触手巨兽' : 'HIVE OVERLORD & ABYSSAL LEVIATHAN'}
        </h2>
      </div>

      {/* Bottom-right Skip button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleSkip();
        }}
        className="ink-btn absolute right-5 sm:right-8 bottom-6 sm:bottom-8 rounded-2xl bg-black/75 hover:bg-black/90 text-white border-2 border-amber-300/90 font-black text-xs sm:text-sm px-4 py-2.5 flex items-center gap-2"
      >
        <FastForward className="w-4 h-4 text-amber-300" />
        <span>{isZh ? '跳过动画 (Esc / Space)' : 'Skip (Esc / Space)'}</span>
      </button>
    </div>
  );
};

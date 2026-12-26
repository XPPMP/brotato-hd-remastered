import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Trophy,
  Award,
  Settings,
  Languages,
  LogOut,
  ExternalLink,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { PlayerProfileDoc } from '../cloud/types';
import type { Locale, TranslationDict } from '../i18n/types';
import { SpriteIcon } from './SpriteIcon';

export interface TitleScreenProps {
  t: TranslationDict;
  locale: Locale;
  user: User | null;
  profile: PlayerProfileDoc | null;
  cloudAvailable: boolean;
  sandboxUnlockAll: boolean;
  enableAnimatedBg?: boolean;
  authMessage?: string | null;
  standaloneAuthUrl?: string | null;
  onPlay: () => void;
  onOpenLeaderboard: () => void;
  onOpenAchievements: () => void;
  onOpenSettings: () => void;
  onToggleLocale: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  t,
  locale,
  user,
  profile,
  cloudAvailable,
  sandboxUnlockAll,
  enableAnimatedBg = true,
  authMessage,
  standaloneAuthUrl,
  onPlay,
  onOpenLeaderboard,
  onOpenAchievements,
  onOpenSettings,
  onToggleLocale,
  onSignIn,
  onSignOut,
}) => {
  const [keyartFailed, setKeyartFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isZh = locale === 'zh';

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (ev: MediaQueryListEvent) => setReducedMotion(ev.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const showVideo = enableAnimatedBg && !reducedMotion && !videoFailed;

  useEffect(() => {
    if (!showVideo) {
      setVideoReady(false);
      return;
    }
    const el = videoRef.current;
    if (el) {
      el.muted = true;
      el.play().catch(() => {
        // Autoplay fallback handled by static keyart underneath.
      });
    }
  }, [showVideo]);

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col justify-between bg-[#120e18]">
      {/* Key art or rich dark-cartoon radial fallback */}
      {!keyartFailed ? (
        <img
          src="/assets/title_keyart.png"
          alt=""
          onError={() => setKeyartFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center scale-105 opacity-85"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 38%, #4a1e5c 0%, #2a1830 34%, #15101b 72%, #0c0910 100%)',
          }}
        >
          {/* Floating decorative hand-inked silhouettes when keyart isn't loaded */}
          <div className="absolute left-[10%] top-[24%] opacity-25 float-slow">
            <SpriteIcon spriteKey="enemy_chaser" size={96} />
          </div>
          <div className="absolute right-[12%] top-[20%] opacity-25 float-slow" style={{ animationDelay: '0.8s' }}>
            <SpriteIcon spriteKey="enemy_spitter" size={110} cursed />
          </div>
          <div className="absolute left-[16%] bottom-[20%] opacity-20 float-slow" style={{ animationDelay: '1.3s' }}>
            <SpriteIcon spriteKey="wpn_shotgun" size={108} />
          </div>
          <div className="absolute right-[15%] bottom-[18%] opacity-20 float-slow" style={{ animationDelay: '0.4s' }}>
            <SpriteIcon spriteKey="wpn_laser_gun" size={104} cursed />
          </div>
        </div>
      )}

      {/* Seamless animated 1080p looping background video */}
      {showVideo && (
        <video
          ref={videoRef}
          src="/assets/videos/title_bg_loop.mp4"
          poster="/assets/title_keyart.png"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onCanPlay={() => setVideoReady(true)}
          onPlaying={() => setVideoReady(true)}
          onError={() => setVideoFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover object-center scale-105 transition-opacity duration-500 pointer-events-none ${
            videoReady ? 'opacity-90' : 'opacity-0'
          }`}
        />
      )}

      <div className="absolute inset-0 title-vignette pointer-events-none" />

      {/* Top bar: Auth badge + Language + Settings */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-7 sm:pt-6">
        <div className="flex flex-col gap-1.5">
          {user ? (
            <div className="ink-panel-sm rounded-2xl px-3 py-2 flex items-center gap-2.5">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt=""
                  className="w-8 h-8 rounded-full border-2 border-[#0f0d14] object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full border-2 border-[#0f0d14] bg-amber-400 text-slate-950 flex items-center justify-center">
                  <UserIcon className="w-4 h-4" />
                </div>
              )}
              <div className="min-w-0 leading-tight">
                <div className="text-xs font-black text-white truncate max-w-[140px]">
                  {user.displayName || (isZh ? '土豆勇士' : 'Potato Hero')}
                </div>
                <div className="text-[11px] font-bold text-emerald-400 tabular-nums">
                  {profile
                    ? `${isZh ? '最高' : 'Best'} ${profile.bestScore.toLocaleString()} · W${profile.highestWave}`
                    : t.ui.cloudSynced}
                </div>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="ink-btn ml-1 rounded-xl bg-[#3c3048] text-slate-200 p-1.5"
                title={t.ui.signOut}
                aria-label={t.ui.signOut}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {cloudAvailable && (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="ink-btn rounded-2xl bg-white text-slate-900 font-black text-xs sm:text-sm px-3.5 py-2 flex items-center gap-2"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  <span>{isZh ? '使用 Google 登录' : 'Sign in with Google'}</span>
                </button>
              )}
              {sandboxUnlockAll && (
                <span className="cursed-badge rounded-xl px-2.5 py-1 text-[11px] font-black text-white flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  {isZh ? '全解锁畅玩' : 'Sandbox'}
                </span>
              )}
            </div>
          )}

          {standaloneAuthUrl && !user && (
            <a
              href={standaloneAuthUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ink-btn w-fit rounded-xl bg-amber-400 text-slate-950 font-black text-xs px-3 py-1.5 flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {isZh ? '在浏览器中打开以登录' : 'Open in Browser to Sign In'}
            </a>
          )}
          {authMessage && !user && (
            <div className="text-xs font-bold text-amber-200 bg-black/55 border-2 border-[#0f0d14] rounded-xl px-2.5 py-1 max-w-xs">
              {authMessage}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleLocale}
            className="ink-btn rounded-xl bg-[#2f2638] text-amber-300 font-black text-xs sm:text-sm px-3 py-2 flex items-center gap-1.5"
          >
            <Languages className="w-4 h-4" />
            {isZh ? 'EN' : '中文'}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="ink-btn rounded-xl bg-[#2f2638] text-white p-2"
            aria-label={t.ui.settings}
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Center hero title + CTA */}
      <main className="relative z-10 flex flex-col items-center justify-center text-center px-4 my-auto gap-5">
        <div className="float-slow drop-shadow-[0_12px_20px_rgba(0,0,0,0.65)]">
          <SpriteIcon spriteKey="char_well_rounded_f0" size={116} />
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-fuchsia-950/85 border-2 border-[#e879f9] text-fuchsia-200 text-xs font-black uppercase tracking-widest shadow-lg">
            <span>☠</span>
            <span>{isZh ? '深渊惊骇 · 高清重制' : 'ABYSSAL TERROR · HD'}</span>
            <span>☠</span>
          </div>
          <h1 className="text-5xl sm:text-7xl font-black tracking-tight text-amber-300 ink-title-stroke leading-none">
            {isZh ? '土豆兄弟 HD' : 'BROTATO HD'}
          </h1>
          <p className="text-sm sm:text-lg font-extrabold text-slate-100/95 ink-text-stroke max-w-xl mt-1">
            {t.ui.subtitle}
          </p>
        </div>

        <div className="flex flex-col items-center gap-3 w-full max-w-xs sm:max-w-sm mt-2">
          <button
            type="button"
            onClick={onPlay}
            className="ink-btn-lg w-full rounded-2xl bg-gradient-to-b from-lime-400 to-emerald-500 text-slate-950 font-black text-2xl sm:text-3xl py-4 px-8 flex items-center justify-center gap-3 tracking-wide"
          >
            <Play className="w-7 h-7 fill-current" />
            {t.ui.play}
          </button>

          <div className="grid grid-cols-2 gap-3 w-full">
            <button
              type="button"
              onClick={onOpenAchievements}
              className="ink-btn rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 font-black text-sm py-3 px-3 flex items-center justify-center gap-1.5"
            >
              <Award className="w-5 h-5 shrink-0" />
              <span className="truncate">{t.ui.achievements}</span>
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="ink-btn rounded-2xl bg-gradient-to-b from-purple-400 to-fuchsia-600 text-white font-black text-sm py-3 px-3 flex items-center justify-center gap-1.5"
            >
              <Trophy className="w-5 h-5 shrink-0" />
              <span className="truncate">{t.ui.leaderboard}</span>
            </button>
          </div>
        </div>
      </main>

      {/* Subtle footer hint */}
      <footer className="relative z-10 flex items-center justify-center pb-4 px-4">
        <div className="text-[11px] sm:text-xs font-bold text-slate-300/80 bg-black/45 border-2 border-[#0f0d14] rounded-full px-4 py-1.5">
          {t.ui.keyboardHint}
        </div>
      </footer>
    </div>
  );
};

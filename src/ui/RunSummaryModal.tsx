import React, { useEffect, useRef, useState } from 'react';
import { Trophy, Skull, RotateCcw, Home, CloudUpload, CheckCircle2, Infinity as InfinityIcon, ExternalLink } from 'lucide-react';
import type { HudSnapshot } from '../engine/sim/types';
import type { Locale, TranslationDict } from '../i18n/types';
import { SpriteIcon } from './SpriteIcon';

export interface RunSummaryModalProps {
  t: TranslationDict;
  locale: Locale;
  hud: HudSnapshot;
  cloudAvailable: boolean;
  isSignedIn: boolean;
  submitted: boolean;
  submitting: boolean;
  enableAnimatedBg?: boolean;
  submitError?: string | null;
  standaloneAuthUrl?: string | null;
  onEnterEndless: () => void;
  onSubmitToCloud: () => void;
  onRetry: () => void;
  onReturnTitle: () => void;
}

export const RunSummaryModal: React.FC<RunSummaryModalProps> = ({
  t,
  locale,
  hud,
  cloudAvailable,
  isSignedIn,
  submitted,
  submitting,
  enableAnimatedBg = true,
  submitError,
  standaloneAuthUrl,
  onEnterEndless,
  onSubmitToCloud,
  onRetry,
  onReturnTitle,
}) => {
  const isZh = locale === 'zh';
  const isVictory = hud.phase === 'VICTORY';
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (ev: MediaQueryListEvent) => setReducedMotion(ev.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const showVictoryVideo = isVictory && enableAnimatedBg && !reducedMotion && !videoFailed;

  useEffect(() => {
    if (!showVictoryVideo) {
      setVideoReady(false);
      return;
    }
    const el = videoRef.current;
    if (el) {
      el.muted = true;
      el.play().catch(() => {});
    }
  }, [showVictoryVideo]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const statGrid = [
    { label: t.ui.score, value: Math.round(hud.telemetry.score).toLocaleString(), accent: 'text-amber-300' },
    { label: t.ui.wavesCleared, value: `${hud.telemetry.wavesCleared}`, accent: 'text-sky-300' },
    { label: t.ui.enemiesKilled, value: `${hud.telemetry.enemiesKilled}`, accent: 'text-rose-300' },
    { label: t.ui.elitesKilled, value: `${hud.telemetry.elitesKilled}`, accent: 'text-orange-300' },
    { label: t.ui.bossesKilled, value: `${hud.telemetry.bossesKilled}`, accent: 'text-fuchsia-300' },
    { label: t.ui.damageDealt, value: Math.round(hud.telemetry.damageDealt).toLocaleString(), accent: 'text-white' },
    { label: t.ui.peakDps, value: Math.round(hud.telemetry.peakDps).toLocaleString(), accent: 'text-lime-300' },
    { label: t.ui.elapsedTime, value: formatTime(hud.telemetry.elapsedSec), accent: 'text-cyan-300' },
    { label: t.ui.cursedItemsBought, value: `${hud.telemetry.cursedItemsBought}`, accent: 'text-fuchsia-300' },
    { label: t.ui.materialsCollected, value: `${Math.round(hud.telemetry.materialsCollected)}`, accent: 'text-emerald-300' },
  ];

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center p-3 sm:p-5 overflow-hidden ${
        isVictory
          ? 'justify-center lg:justify-end lg:pr-10 bg-[#0d0a12]'
          : 'justify-center bg-black/80 backdrop-blur-sm'
      }`}
    >
      {isVictory && (
        <>
          {!posterFailed && (
            <img
              src="/assets/videos/victory_outro_poster.jpg"
              alt=""
              onError={() => setPosterFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-left pointer-events-none"
            />
          )}
          {showVictoryVideo && (
            <video
              ref={videoRef}
              src="/assets/videos/victory_outro.mp4"
              poster="/assets/videos/victory_outro_poster.jpg"
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              onCanPlay={() => setVideoReady(true)}
              onPlaying={() => setVideoReady(true)}
              onError={() => setVideoFailed(true)}
              className={`absolute inset-0 w-full h-full object-cover object-left transition-opacity duration-500 pointer-events-none ${
                videoReady ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, rgba(10,8,15,0.20) 0%, rgba(10,8,15,0.58) 48%, rgba(10,8,15,0.88) 100%)',
            }}
          />
        </>
      )}

      <div
        className={`relative z-10 ink-panel rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto comic-scroll p-5 sm:p-6 flex flex-col gap-4 border-4 ${
          isVictory ? 'border-amber-400 bg-[#1e1826]/92 backdrop-blur-sm' : 'border-rose-500'
        }`}
      >
        {/* Banner */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="flex items-center gap-3">
            {isVictory ? (
              <Trophy className="w-10 h-10 text-amber-400 drop-shadow" />
            ) : (
              <Skull className="w-10 h-10 text-rose-400 drop-shadow" />
            )}
            <h2
              className={`text-4xl sm:text-5xl font-black ink-title-stroke ${
                isVictory ? 'text-amber-300' : 'text-rose-400'
              }`}
            >
              {isVictory ? t.ui.victory : t.ui.defeat}
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-black">
            <span className="ink-panel-sm rounded-xl px-2.5 py-1 flex items-center gap-1.5">
              <SpriteIcon spriteKey={`char_${hud.characterId}_f0`} size={22} />
              {t.characters[hud.characterId]?.name ?? hud.characterId}
            </span>
            <span className="ink-panel-sm rounded-xl px-2.5 py-1 text-rose-300">
              {t.dangers[hud.dangerLevel]?.name ?? `D${hud.dangerLevel}`}
            </span>
            <span className="ink-panel-sm rounded-xl px-2.5 py-1 text-cyan-300">
              {t.ui.wave} {hud.wave} {hud.isEndless ? '∞' : ''}
            </span>
          </div>
        </div>

        {/* Weapons held */}
        {hud.weapons.length > 0 && (
          <div className="ink-inset rounded-2xl p-2.5 flex flex-wrap justify-center gap-2">
            {hud.weapons.map((w) => (
              <div
                key={w.uid}
                className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center tier-${w.tier} ${
                  w.cursed ? 'cursed-card' : ''
                }`}
                title={t.weapons[w.defId]?.name ?? w.defId}
              >
                <SpriteIcon spriteKey={`wpn_${w.defId}`} size={30} cursed={w.cursed} tier={w.tier} />
              </div>
            ))}
          </div>
        )}

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {statGrid.map((s) => (
            <div key={s.label} className="ink-inset rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-bold text-slate-400 truncate">{s.label}</div>
              <div className={`text-base font-black tabular-nums mt-0.5 ${s.accent}`}>
                {s.value}
              </div>
            </div>
          ))}
        </div>

        {/* Cloud Save / Submit */}
        {cloudAvailable && (
          <div className="flex flex-col items-center gap-2">
            {submitted ? (
              <div className="w-full rounded-2xl border-3 border-emerald-400 bg-emerald-950/60 px-4 py-2.5 flex items-center justify-center gap-2 text-emerald-300 font-black text-sm">
                <CheckCircle2 className="w-5 h-5" />
                {isZh ? '已保存至云端存档并提交排行榜！' : 'Saved to cloud & submitted to leaderboard!'}
              </div>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={onSubmitToCloud}
                className="ink-btn w-full rounded-2xl bg-gradient-to-b from-purple-400 to-fuchsia-600 text-white font-black text-base py-3 px-4 flex items-center justify-center gap-2"
              >
                <CloudUpload className="w-5 h-5" />
                {submitting
                  ? t.ui.loading
                  : isSignedIn
                    ? isZh
                      ? '保存战绩并提交排行榜'
                      : 'Save Run & Submit Score'
                    : isZh
                      ? '使用 Google 登录并提交排行榜'
                      : 'Sign in with Google & Submit'}
              </button>
            )}

            {submitError && (
              <div className="text-xs font-bold text-rose-300 text-center">{submitError}</div>
            )}
            {standaloneAuthUrl && !isSignedIn && (
              <a
                href={standaloneAuthUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ink-btn rounded-xl bg-amber-400 text-slate-950 font-black text-xs px-3 py-1.5 flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {isZh ? '在浏览器中打开以登录' : 'Open in Browser to Sign In'}
              </a>
            )}
          </div>
        )}

        {/* Action buttons */}
        {isVictory && !hud.isEndless && !confirmFinish ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onEnterEndless}
              className="ink-btn-lg rounded-2xl bg-gradient-to-b from-fuchsia-400 to-purple-600 text-white font-black text-lg py-3.5 px-4 flex items-center justify-center gap-2"
            >
              <InfinityIcon className="w-6 h-6" />
              {isZh ? '进入无尽模式 (21+)' : 'Enter Endless Mode (21+)'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmFinish(true)}
              className="ink-btn-lg rounded-2xl bg-amber-400 text-slate-950 font-black text-lg py-3.5 px-4"
            >
              {isZh ? '结束并结算' : 'Finish & Submit'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onRetry}
              className="ink-btn-lg rounded-2xl bg-emerald-400 text-slate-950 font-black text-lg py-3 px-4 flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-5 h-5" />
              {t.ui.retry}
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="ink-btn-lg rounded-2xl bg-[#3c3048] text-white font-black text-lg py-3 px-4 flex items-center justify-center gap-2"
            >
              <Home className="w-5 h-5" />
              {t.ui.returnTitle}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

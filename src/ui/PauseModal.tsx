import React from 'react';
import { Play, Settings, Volume2, VolumeX, Crosshair, Home, RotateCcw } from 'lucide-react';
import type { AimMode } from '../engine/sim/types';
import type { TranslationDict } from '../i18n/types';

export interface PauseModalProps {
  t: TranslationDict;
  wave: number;
  isEndless: boolean;
  aimMode: AimMode;
  isMuted: boolean;
  onResume: () => void;
  onOpenSettings: () => void;
  onToggleAimMode: () => void;
  onToggleMute: () => void;
  onRestart: () => void;
  onQuitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  t,
  wave,
  isEndless,
  aimMode,
  isMuted,
  onResume,
  onOpenSettings,
  onToggleAimMode,
  onToggleMute,
  onRestart,
  onQuitToTitle,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="ink-panel rounded-3xl w-full max-w-md p-6 flex flex-col gap-4">
        <div className="text-center">
          <div className="text-xs font-black uppercase tracking-widest text-amber-300">
            {isEndless ? t.ui.endlessWaveLabel : `${t.ui.wave} ${wave}`}
          </div>
          <h2 className="text-4xl font-black tracking-wide text-white ink-title-stroke mt-1">
            {t.ui.paused}
          </h2>
        </div>

        <button
          type="button"
          onClick={onResume}
          className="ink-btn-lg rounded-2xl bg-emerald-500 text-slate-950 font-black text-xl py-3.5 px-5 flex items-center justify-center gap-2.5"
        >
          <Play className="w-6 h-6 fill-current" />
          {t.ui.resume}
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onToggleAimMode}
            className="ink-btn rounded-xl bg-sky-500/90 text-slate-950 font-extrabold text-sm py-2.5 px-3 flex items-center justify-center gap-2"
          >
            <Crosshair className="w-4 h-4" />
            {aimMode === 'auto' ? t.ui.aimAuto : t.ui.aimManual}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="ink-btn rounded-xl bg-amber-400 text-slate-950 font-extrabold text-sm py-2.5 px-3 flex items-center justify-center gap-2"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            {isMuted ? t.ui.unmuteAll : t.ui.muteAll}
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="ink-btn rounded-2xl bg-[#3c3246] text-white font-bold text-base py-3 px-4 flex items-center justify-center gap-2"
        >
          <Settings className="w-5 h-5" />
          {t.ui.settings}
        </button>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onRestart}
            className="ink-btn rounded-xl bg-orange-500 text-slate-950 font-black text-sm py-2.5 px-3 flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            {t.ui.retry}
          </button>
          <button
            type="button"
            onClick={onQuitToTitle}
            className="ink-btn rounded-xl bg-rose-600 text-white font-black text-sm py-2.5 px-3 flex items-center justify-center gap-1.5"
          >
            <Home className="w-4 h-4" />
            {t.ui.quitRun}
          </button>
        </div>
      </div>
    </div>
  );
};

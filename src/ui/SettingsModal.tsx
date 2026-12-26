import React from 'react';
import {
  X,
  Volume2,
  VolumeX,
  Crosshair,
  Languages,
  Sparkles,
  Activity,
  Smartphone,
  Zap,
  Film,
  Play,
} from 'lucide-react';
import type { AimMode } from '../engine/sim/types';
import type { Locale, TranslationDict } from '../i18n/types';

export interface GameSettings {
  masterVolume: number;
  bgmVolume: number;
  sfxVolume: number;
  isMuted: boolean;
  aimMode: AimMode;
  locale: Locale;
  sandboxUnlockAll: boolean;
  screenShake: boolean;
  showFps: boolean;
  showTouchControls: boolean;
  enableCutscenes: boolean;
}

export interface SettingsModalProps {
  t: TranslationDict;
  settings: GameSettings;
  onChange: (patch: Partial<GameSettings>) => void;
  onClose: () => void;
  onPreviewBossCutscene?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  t,
  settings,
  onChange,
  onClose,
  onPreviewBossCutscene,
}) => {
  const isZh = settings.locale === 'zh';

  const sliderRow = (
    label: string,
    value: number,
    onUpdate: (v: number) => void,
    colorClass: string,
  ) => (
    <div className="ink-inset rounded-2xl p-3 flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-sm font-bold">
        <span className="text-slate-100">{label}</span>
        <span className="tabular-nums text-amber-300 font-black">
          {Math.round(value * 100)}%
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onUpdate(Number(e.target.value))}
        className={`w-full h-2.5 rounded-full cursor-pointer ${colorClass}`}
      />
    </div>
  );

  const toggleRow = (
    icon: React.ReactNode,
    title: string,
    subtitle: string,
    enabled: boolean,
    onToggle: () => void,
    activeClass = 'bg-emerald-500 text-slate-950',
  ) => (
    <button
      type="button"
      onClick={onToggle}
      className="ink-btn w-full rounded-2xl bg-[#2a2332] p-3 flex items-center justify-between gap-3 text-left"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl border-2 border-[#0f0d14] bg-black/35 flex items-center justify-center shrink-0 text-amber-300">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="font-black text-sm text-white truncate">{title}</div>
          <div className="text-xs text-slate-400 truncate">{subtitle}</div>
        </div>
      </div>
      <span
        className={`shrink-0 px-3 py-1 rounded-xl border-2 border-[#0f0d14] text-xs font-black uppercase ${
          enabled ? activeClass : 'bg-slate-700 text-slate-300'
        }`}
      >
        {enabled ? (isZh ? '开启' : 'ON') : isZh ? '关闭' : 'OFF'}
      </span>
    </button>
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="ink-panel rounded-3xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b-4 border-[#0f0d14] bg-[#241d2b]">
          <h2 className="text-2xl font-black text-white ink-text-stroke">
            {t.ui.settings}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="ink-btn rounded-xl bg-rose-500 text-white p-2"
            aria-label={t.ui.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto comic-scroll flex flex-col gap-3">
          {/* Language */}
          <div className="ink-inset rounded-2xl p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Languages className="w-5 h-5 text-sky-300" />
              <span className="font-black text-sm">{t.ui.language}</span>
            </div>
            <div className="flex gap-2">
              {(['zh', 'en'] as const).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => onChange({ locale: loc })}
                  className={`ink-btn px-3.5 py-1.5 rounded-xl text-xs font-black ${
                    settings.locale === loc
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-[#362c40] text-slate-200'
                  }`}
                >
                  {loc === 'zh' ? '中文' : 'English'}
                </button>
              ))}
            </div>
          </div>

          {/* Audio sliders */}
          <div className="flex items-center justify-between px-1 pt-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-400">
              {t.ui.sound}
            </span>
            <button
              type="button"
              onClick={() => onChange({ isMuted: !settings.isMuted })}
              className="ink-btn rounded-lg px-2.5 py-1 text-xs font-black bg-[#3a3044] flex items-center gap-1.5"
            >
              {settings.isMuted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                  {t.ui.unmuteAll}
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                  {t.ui.muteAll}
                </>
              )}
            </button>
          </div>
          {sliderRow(
            isZh ? '主音量' : 'Master Volume',
            settings.masterVolume,
            (v) => onChange({ masterVolume: v, isMuted: false }),
            'accent-amber-400',
          )}
          {sliderRow(
            t.ui.musicVolume,
            settings.bgmVolume,
            (v) => onChange({ bgmVolume: v, isMuted: false }),
            'accent-purple-400',
          )}
          {sliderRow(
            t.ui.sfxVolume,
            settings.sfxVolume,
            (v) => onChange({ sfxVolume: v, isMuted: false }),
            'accent-emerald-400',
          )}

          {/* Gameplay Toggles */}
          <span className="text-xs font-black uppercase tracking-wider text-slate-400 px-1 pt-2">
            {isZh ? '操作与辅助' : 'Controls & Options'}
          </span>

          {toggleRow(
            <Crosshair className="w-5 h-5" />,
            t.ui.aimMode,
            settings.aimMode === 'auto' ? t.ui.aimAuto : t.ui.aimManual,
            settings.aimMode === 'auto',
            () => onChange({ aimMode: settings.aimMode === 'auto' ? 'manual' : 'auto' }),
            'bg-sky-400 text-slate-950',
          )}

          {toggleRow(
            <Sparkles className="w-5 h-5 text-fuchsia-300" />,
            isZh ? '全解锁畅玩开关' : 'Unlock All Sandbox',
            isZh
              ? '立即解锁全部角色、难度 0–5 与道具图鉴'
              : 'Temporarily unlock all 15 characters and Danger 0–5',
            settings.sandboxUnlockAll,
            () => onChange({ sandboxUnlockAll: !settings.sandboxUnlockAll }),
            'bg-fuchsia-400 text-slate-950',
          )}

          {toggleRow(
            <Zap className="w-5 h-5" />,
            isZh ? '屏幕震动' : 'Screen Shake',
            isZh ? '暴击与爆炸时的打击震屏反馈' : 'Impact shake on crits and explosions',
            settings.screenShake,
            () => onChange({ screenShake: !settings.screenShake }),
          )}

          {toggleRow(
            <Activity className="w-5 h-5" />,
            isZh ? '性能与实体统计' : 'FPS & Entity Overlay',
            isZh ? '显示实时帧率与同屏实体数量' : 'Display live frame rate and entity counts',
            settings.showFps,
            () => onChange({ showFps: !settings.showFps }),
          )}

          {toggleRow(
            <Smartphone className="w-5 h-5" />,
            isZh ? '虚拟摇杆控制' : 'On-Screen Touch Controls',
            isZh ? '在桌面端也显示触控移动摇杆' : 'Force virtual joystick overlay on desktop',
            settings.showTouchControls,
            () => onChange({ showTouchControls: !settings.showTouchControls }),
          )}

          {toggleRow(
            <Film className="w-5 h-5 text-amber-300" />,
            isZh ? '过场与动态背景视频' : 'Cutscenes & Animated Backgrounds',
            isZh
              ? '主界面动态背景、第 20 波双 Boss 过场与通关动画'
              : 'Title loop, Wave 20 twin-boss intro, and victory video',
            settings.enableCutscenes,
            () => onChange({ enableCutscenes: !settings.enableCutscenes }),
            'bg-amber-400 text-slate-950',
          )}

          {onPreviewBossCutscene && (
            <button
              type="button"
              onClick={onPreviewBossCutscene}
              className="ink-btn w-full rounded-2xl bg-gradient-to-r from-fuchsia-700/80 to-purple-700/80 text-white p-3 flex items-center justify-center gap-2 text-sm font-black"
            >
              <Play className="w-4 h-4 fill-current text-amber-300" />
              <span>
                {isZh ? '预览第 20 波双 Boss 过场' : 'Preview Wave 20 Boss Cutscene'}
              </span>
            </button>
          )}
        </div>

        <div className="px-6 py-3.5 border-t-4 border-[#0f0d14] bg-[#211b28] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="ink-btn rounded-xl bg-amber-400 text-slate-950 font-black px-6 py-2 text-sm"
          >
            {t.ui.close}
          </button>
        </div>
      </div>
    </div>
  );
};

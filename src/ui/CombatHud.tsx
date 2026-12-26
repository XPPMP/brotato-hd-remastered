import React from 'react';
import {
  Pause,
  Volume2,
  VolumeX,
  Crosshair,
  Shield,
  Skull,
  Package,
  ArrowUpCircle,
} from 'lucide-react';
import type { HudSnapshot } from '../engine/sim/types';
import type { Locale, TranslationDict } from '../i18n/types';
import { SpriteIcon } from './SpriteIcon';

export interface CombatHudProps {
  t: TranslationDict;
  locale: Locale;
  hud: HudSnapshot;
  showFps: boolean;
  fps: number;
  entityCount?: number;
  onPause: () => void;
  onToggleMute: () => void;
  onToggleAimMode: () => void;
}

export const CombatHud: React.FC<CombatHudProps> = ({
  t,
  locale,
  hud,
  showFps,
  fps,
  entityCount,
  onPause,
  onToggleMute,
  onToggleAimMode,
}) => {
  const isZh = locale === 'zh';
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));
  const remainingSec = Math.max(0, Math.ceil(hud.waveTimer));
  const urgent = remainingSec <= 5 && hud.bosses.length === 0;
  const totalCrates = hud.pendingCrates + hud.pendingEliteCrates;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Top row: Left vitals & currency | Center Wave & Timer | Right Utility */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Left: HP, XP, Materials */}
        <div className="flex flex-col gap-1.5 w-44 sm:w-64">
          {/* HP Bar */}
          <div className="relative h-7 sm:h-8 rounded-xl border-3 border-[#0f0d14] bg-[#1a131a] overflow-hidden shadow-[0_4px_0_#0f0d14]">
            <div
              className="h-full transition-[width] duration-100 ease-out"
              style={{
                width: `${hpPct}%`,
                background:
                  hpPct <= 28
                    ? 'linear-gradient(180deg, #ff6b6b 0%, #dc2626 55%, #991b1b 100%)'
                    : 'linear-gradient(180deg, #f87171 0%, #ef4444 55%, #b91c1c 100%)',
              }}
            />
            <div className="absolute inset-0 flex items-center justify-between px-2.5 text-xs sm:text-sm font-black text-white ink-text-stroke tabular-nums">
              <span>{t.ui.hp}</span>
              <span>
                {Math.ceil(hud.hp)} / {Math.ceil(hud.maxHp)}
              </span>
            </div>
          </div>

          {/* XP Bar */}
          <div className="relative h-5 sm:h-6 rounded-xl border-3 border-[#0f0d14] bg-[#121a21] overflow-hidden shadow-[0_3px_0_#0f0d14]">
            <div
              className="h-full transition-[width] duration-100 ease-out"
              style={{
                width: `${xpPct}%`,
                background: 'linear-gradient(180deg, #67e8f9 0%, #06b6d4 60%, #0e7490 100%)',
              }}
            />
            <div className="absolute inset-0 flex items-center justify-between px-2 text-[11px] font-black text-white ink-text-stroke tabular-nums">
              <span>
                LV.{hud.level}
              </span>
              {hud.pendingLevelUps > 0 && (
                <span className="flex items-center gap-0.5 text-amber-300 animate-pulse">
                  <ArrowUpCircle className="w-3.5 h-3.5" />+{hud.pendingLevelUps}
                </span>
              )}
            </div>
          </div>

          {/* Materials, Bag, Shield, Crates, Curse */}
          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
            <div className="ink-panel-sm rounded-xl px-2.5 py-1 flex items-center gap-1.5">
              <SpriteIcon spriteKey="prop_material_green" size={18} />
              <span className="font-black text-sm sm:text-base text-emerald-300 tabular-nums ink-text-stroke">
                {Math.floor(hud.materials)}
              </span>
              {hud.savedMaterials > 0 && (
                <span
                  className="ml-0.5 rounded-md bg-emerald-950 border border-emerald-400/70 px-1.5 py-0.2 text-[10px] font-black text-emerald-300 tabular-nums"
                  title={t.ui.savedMaterialsLabel}
                >
                  +{Math.floor(hud.savedMaterials)}
                </span>
              )}
            </div>

            {hud.shieldCharges > 0 && (
              <div className="ink-panel-sm rounded-xl px-2 py-1 flex items-center gap-1 text-sky-300 text-xs font-black tabular-nums">
                <Shield className="w-3.5 h-3.5" />
                {hud.shieldCharges}
              </div>
            )}

            {totalCrates > 0 && (
              <div className="ink-panel-sm rounded-xl px-2 py-1 flex items-center gap-1 text-amber-300 text-xs font-black tabular-nums">
                <Package className="w-3.5 h-3.5" />
                {totalCrates}
              </div>
            )}

            {hud.stats.curse > 0 && (
              <div className="cursed-badge rounded-xl px-2 py-0.5 flex items-center gap-1 text-white text-xs font-black tabular-nums">
                <span>☠</span>
                {Math.round(hud.stats.curse)}
              </div>
            )}
          </div>
        </div>

        {/* Center: Wave & Timer */}
        <div className="flex flex-col items-center leading-none">
          <div className="ink-panel-sm rounded-2xl px-4 py-1.5 sm:px-6 sm:py-2 flex flex-col items-center">
            <div className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
              <span>
                {t.ui.wave} {hud.wave}
                {!hud.isEndless && hud.maxWaves ? `/${hud.maxWaves}` : ''}
              </span>
              {hud.isEndless && (
                <span className="rounded bg-fuchsia-700 px-1.5 py-0.5 text-[9px] text-white">
                  ∞
                </span>
              )}
            </div>
            <div
              className={`text-3xl sm:text-5xl font-black tabular-nums ink-title-stroke ${
                urgent ? 'text-rose-400 animate-pulse' : 'text-white'
              }`}
            >
              {remainingSec}
            </div>
          </div>

          <div className="mt-1 flex items-center gap-2 text-[11px] font-black text-slate-200/90 ink-text-stroke tabular-nums">
            <span className="flex items-center gap-1">
              <Skull className="w-3.5 h-3.5 text-rose-400" />
              {hud.kills}
            </span>
            <span className="text-amber-300">D{hud.dangerLevel}</span>
          </div>
        </div>

        {/* Right: Aim toggle, Mute, Pause */}
        <div className="flex flex-col items-end gap-1.5 pointer-events-auto">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onToggleAimMode}
              className={`ink-btn rounded-xl px-2.5 py-2 text-xs font-black flex items-center gap-1 ${
                hud.aimMode === 'auto'
                  ? 'bg-sky-400 text-slate-950'
                  : 'bg-orange-400 text-slate-950'
              }`}
              title={t.ui.aimMode}
            >
              <Crosshair className="w-4 h-4" />
              <span className="hidden sm:inline">
                {hud.aimMode === 'auto' ? (isZh ? '自动' : 'AUTO') : isZh ? '手动' : 'MAN'}
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="ink-btn rounded-xl bg-[#2f2638] text-white p-2"
              aria-label={hud.isMuted ? t.ui.unmuteAll : t.ui.muteAll}
            >
              {hud.isMuted ? (
                <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-300" />
              )}
            </button>
            <button
              type="button"
              onClick={onPause}
              className="ink-btn rounded-xl bg-amber-400 text-slate-950 p-2"
              aria-label={t.ui.pause}
            >
              <Pause className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
            </button>
          </div>

          {showFps && (
            <div className="ink-panel-sm rounded-lg px-2 py-0.5 text-[10px] font-black tabular-nums text-lime-300 pointer-events-none">
              {Math.round(fps)} FPS · {entityCount ?? hud.enemyCount} ENT
            </div>
          )}
        </div>
      </div>

      {/* Bottom: Boss / Elite HP Bars */}
      {hud.bosses.length > 0 && (
        <div
          className={`mx-auto w-full max-w-2xl mb-1 grid gap-2 ${
            hud.bosses.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {hud.bosses.map((boss) => {
            const pct = Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100));
            const localizedName =
              t.enemies[boss.defId]?.name ?? boss.defId.replace(/_/g, ' ');
            const isBoss = boss.kind === 'boss';
            return (
              <div
                key={boss.uid}
                className={`ink-panel-sm rounded-2xl p-2 boss-pulse ${
                  boss.cursed ? 'cursed-card' : ''
                }`}
              >
                <div className="flex items-center justify-between text-xs font-black mb-1 px-1">
                  <span className="flex items-center gap-1.5 text-white truncate">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] uppercase border border-[#0f0d14] ${
                        isBoss ? 'bg-rose-600' : 'bg-amber-500 text-slate-950'
                      }`}
                    >
                      {isBoss ? t.ui.boss : t.ui.elite}
                    </span>
                    <span className="truncate">{localizedName}</span>
                    {boss.cursed && <span className="text-fuchsia-300">☠</span>}
                  </span>
                  <span className="tabular-nums text-rose-200 ml-2 shrink-0">
                    {Math.max(0, Math.ceil(boss.hp))} / {Math.ceil(boss.maxHp)}
                  </span>
                </div>
                <div className="h-3.5 rounded-lg border-2 border-[#0f0d14] bg-black/70 overflow-hidden">
                  <div
                    className="h-full transition-[width] duration-75"
                    style={{
                      width: `${pct}%`,
                      background: boss.cursed
                        ? 'linear-gradient(90deg, #a21caf 0%, #e879f9 100%)'
                        : isBoss
                          ? 'linear-gradient(90deg, #be123c 0%, #fb7185 100%)'
                          : 'linear-gradient(90deg, #d97706 0%, #facc15 100%)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

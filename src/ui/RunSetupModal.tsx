import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Lock, Sparkles, Play, ShieldAlert, Swords } from 'lucide-react';
import {
  CHARACTERS,
  CHARACTER_BY_ID,
  DANGER_CONFIGS,
  ITEM_BY_ID,
  WEAPON_BY_ID,
} from '../data';
import type {
  CharacterId,
  CosmeticId,
  CosmeticSpec,
  DangerLevel,
  StatKey,
  WeaponId,
} from '../engine/sim/types';
import { STAT_KEYS } from '../engine/sim/types';
import { mountPotatoPreview, type PotatoPreviewController } from '../engine/render/potatoRenderer';
import type { Locale, TranslationDict } from '../i18n/types';
import { SpriteIcon } from './SpriteIcon';

export interface RunSetupModalProps {
  t: TranslationDict;
  locale: Locale;
  unlockedCharacterIds: string[];
  highestDangerUnlocked: DangerLevel;
  sandboxUnlockAll: boolean;
  onStartRun: (
    characterId: CharacterId,
    startingWeaponId: WeaponId,
    dangerLevel: DangerLevel,
  ) => void;
  onClose: () => void;
}

export const RunSetupModal: React.FC<RunSetupModalProps> = ({
  t,
  locale,
  unlockedCharacterIds,
  highestDangerUnlocked,
  sandboxUnlockAll,
  onStartRun,
  onClose,
}) => {
  const isZh = locale === 'zh';
  const unlockedSet = useMemo(() => new Set(unlockedCharacterIds), [unlockedCharacterIds]);

  const [selectedCharId, setSelectedCharId] = useState<CharacterId>('well_rounded');
  const selectedChar = CHARACTER_BY_ID[selectedCharId];

  const availableWeapons = useMemo<WeaponId[]>(() => {
    const list = selectedChar.startingWeaponIds ?? [];
    if (list.length > 0) return list;
    return ['fist'];
  }, [selectedChar]);

  const [selectedWeaponId, setSelectedWeaponId] = useState<WeaponId>(
    availableWeapons[0] ?? 'pistol',
  );
  const [dangerLevel, setDangerLevel] = useState<DangerLevel>(0);

  const previewRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<PotatoPreviewController | null>(null);

  const cosmeticSpecs = useMemo(() => {
    const map: Partial<Record<CosmeticId, CosmeticSpec>> = {};
    for (const item of Object.values(ITEM_BY_ID)) {
      if (item.cosmetic) {
        map[item.id as CosmeticId] = item.cosmetic;
      }
    }
    return map;
  }, []);

  useEffect(() => {
    if (!availableWeapons.includes(selectedWeaponId)) {
      setSelectedWeaponId(availableWeapons[0] ?? 'fist');
    }
  }, [availableWeapons, selectedWeaponId]);

  const isCharUnlocked =
    sandboxUnlockAll ||
    selectedChar.unlockedByDefault ||
    unlockedSet.has(selectedChar.id);

  const isNoWeaponChar = selectedChar.maxWeapons === 0 || selectedChar.cannotBuyWeapons;

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const ctrl = mountPotatoPreview(el, {
      characterId: selectedCharId,
      weapons: isNoWeaponChar
        ? []
        : [
            {
              defId: selectedWeaponId,
              tier: 1,
              cursed: selectedCharId === 'creature',
            },
          ],
      items: (selectedChar.startingItemIds ?? []).map((defId) => ({ defId })),
      cosmeticSpecs,
      width: 210,
      height: 190,
      scale: 0.92,
      showWeapons: !isNoWeaponChar,
    });
    controllerRef.current = ctrl;
    return () => {
      ctrl.destroy();
      controllerRef.current = null;
    };
    // Mount once per modal lifetime and update via controller.update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    controllerRef.current?.update({
      characterId: selectedCharId,
      weapons: isNoWeaponChar
        ? []
        : [
            {
              defId: selectedWeaponId,
              tier: 1,
              cursed: selectedCharId === 'creature',
            },
          ],
      items: (selectedChar.startingItemIds ?? []).map((defId) => ({ defId })),
      showWeapons: !isNoWeaponChar,
    });
  }, [selectedCharId, selectedWeaponId, isNoWeaponChar, selectedChar.startingItemIds]);

  const statMods = useMemo(() => {
    const rows: Array<{ stat: StatKey; val: number }> = [];
    for (const key of STAT_KEYS) {
      const val = selectedChar.stats[key];
      if (typeof val === 'number' && val !== 0) {
        rows.push({ stat: key, val });
      }
    }
    return rows;
  }, [selectedChar]);

  const selectedWeapon = WEAPON_BY_ID[selectedWeaponId];
  const wpnTier1 = selectedWeapon?.tiers[1];

  const isDangerUnlocked = (lvl: DangerLevel) =>
    sandboxUnlockAll || lvl <= highestDangerUnlocked || lvl === 0;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 backdrop-blur-sm p-2 sm:p-4">
      <div className="ink-panel rounded-3xl w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b-4 border-[#0f0d14] bg-[#241d2c]">
          <div className="flex items-center gap-3">
            <Swords className="w-7 h-7 text-amber-400" />
            <h2 className="text-2xl font-black text-white ink-text-stroke">
              {t.ui.selectCharacter}
            </h2>
            {sandboxUnlockAll && (
              <span className="cursed-badge rounded-xl px-2.5 py-0.5 text-[11px] font-black text-white flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                {isZh ? '全解锁畅玩' : 'Sandbox'}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ink-btn rounded-xl bg-rose-500 text-white p-2"
            aria-label={t.ui.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main 2-column layout */}
        <div className="flex-1 overflow-y-auto comic-scroll p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Character Grid + Weapon Picker + Danger Picker */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Characters (15) */}
            <section>
              <div className="text-xs font-black uppercase tracking-wider text-amber-300 mb-2 px-1">
                {t.ui.characters} (15)
              </div>
              <div className="grid grid-cols-5 gap-2">
                {CHARACTERS.map((ch) => {
                  const unlocked =
                    sandboxUnlockAll || ch.unlockedByDefault || unlockedSet.has(ch.id);
                  const active = ch.id === selectedCharId;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setSelectedCharId(ch.id)}
                      className={`ink-btn relative rounded-2xl p-2 flex flex-col items-center gap-1 ${
                        active
                          ? 'bg-amber-400/25 border-amber-400 ring-2 ring-amber-300'
                          : unlocked
                            ? 'bg-[#2a2333]'
                            : 'bg-[#1a1521] opacity-75'
                      }`}
                    >
                      <SpriteIcon
                        spriteKey={`char_${ch.id}_f0`}
                        size={44}
                        className={unlocked ? '' : 'grayscale opacity-45'}
                      />
                      <span className="text-[11px] font-black text-white truncate max-w-full leading-tight">
                        {t.characters[ch.id]?.name ?? ch.id}
                      </span>
                      {!unlocked && (
                        <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-black/80 border border-slate-500 flex items-center justify-center">
                          <Lock className="w-3 h-3 text-slate-300" />
                        </div>
                      )}
                      {ch.id === 'creature' && (
                        <span className="absolute top-1 left-1 text-[10px] text-fuchsia-300">
                          ☠
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Starting Weapon */}
            <section>
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-xs font-black uppercase tracking-wider text-sky-300">
                  {t.ui.selectWeapon}
                </span>
                {isNoWeaponChar && (
                  <span className="text-[11px] font-bold text-rose-300">
                    {isZh ? '该角色无法装备武器' : 'Cannot equip weapons'}
                  </span>
                )}
              </div>
              {!isNoWeaponChar && (
                <div className="flex flex-wrap gap-2">
                  {availableWeapons.map((wid) => {
                    const wdef = WEAPON_BY_ID[wid];
                    const active = wid === selectedWeaponId;
                    return (
                      <button
                        key={wid}
                        type="button"
                        onClick={() => setSelectedWeaponId(wid)}
                        className={`ink-btn rounded-xl px-2.5 py-2 flex items-center gap-2 ${
                          active
                            ? 'bg-sky-500/30 border-sky-300 ring-2 ring-sky-300'
                            : 'bg-[#2a2333]'
                        }`}
                      >
                        <SpriteIcon
                          spriteKey={wdef?.spriteKey ?? `wpn_${wid}`}
                          size={32}
                          cursed={selectedCharId === 'creature'}
                        />
                        <div className="text-left leading-tight">
                          <div className="text-xs font-black text-white">
                            {t.weapons[wid]?.name ?? wid}
                          </div>
                          {wdef && (
                            <div className="text-[10px] font-bold text-slate-400">
                              {wdef.category === 'melee'
                                ? t.ui.weaponCategoryMelee
                                : t.ui.weaponCategoryRanged}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Danger 0–5 */}
            <section>
              <div className="text-xs font-black uppercase tracking-wider text-rose-300 mb-2 px-1">
                {t.ui.selectDanger}
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {DANGER_CONFIGS.map((dc) => {
                  const unlocked = isDangerUnlocked(dc.level);
                  const active = dangerLevel === dc.level;
                  return (
                    <button
                      key={dc.level}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => setDangerLevel(dc.level)}
                      className={`ink-btn rounded-xl py-2 px-2 flex flex-col items-center gap-0.5 ${
                        active
                          ? 'bg-rose-600 border-rose-300 text-white'
                          : unlocked
                            ? 'bg-[#2a2333] text-slate-200'
                            : 'bg-[#1a1521] text-slate-500'
                      }`}
                    >
                      <span className="text-xs font-black tabular-nums">
                        {unlocked ? `D${dc.level}` : <Lock className="w-3.5 h-3.5 inline" />}
                      </span>
                      <span className="text-[10px] font-bold opacity-85 truncate max-w-full">
                        ×{dc.scoreMult.toFixed(1)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 text-xs text-slate-300 bg-black/35 border-2 border-[#0f0d14] rounded-xl px-3 py-2 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{t.dangers[dangerLevel]?.desc}</span>
              </div>
            </section>
          </div>

          {/* Right: Live Animated Potato Preview & Details */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="ink-inset rounded-3xl p-4 flex flex-col items-center gap-2">
              <div
                ref={previewRef}
                className="w-[210px] h-[190px] flex items-center justify-center rounded-2xl bg-[radial-gradient(circle,rgba(147,51,234,0.2)_0%,rgba(15,13,20,0.2)_70%)]"
              />
              <div className="text-center">
                <h3 className="text-2xl font-black text-amber-300 ink-text-stroke">
                  {t.characters[selectedCharId]?.name ?? selectedCharId}
                </h3>
                <p className="text-xs text-slate-300 mt-0.5 max-w-xs">
                  {t.characters[selectedCharId]?.desc}
                </p>
              </div>

              {/* Traits */}
              <div className="w-full flex flex-col gap-1 mt-1">
                {(t.characters[selectedCharId]?.traits ?? []).map((tr, i) => (
                  <div
                    key={i}
                    className="text-xs font-bold text-slate-200 bg-black/35 border border-[#0f0d14] rounded-lg px-2.5 py-1"
                  >
                    • {tr}
                  </div>
                ))}
              </div>

              {/* Base stat modifiers */}
              {statMods.length > 0 && (
                <div className="w-full flex flex-wrap justify-center gap-1.5 mt-1">
                  {statMods.map(({ stat, val }) => {
                    const st = t.stats[stat];
                    return (
                      <span
                        key={stat}
                        className={`px-2 py-0.5 rounded-lg border border-[#0f0d14] text-[11px] font-black tabular-nums ${
                          val > 0
                            ? 'bg-emerald-950/90 text-emerald-300'
                            : 'bg-rose-950/90 text-rose-300'
                        }`}
                      >
                        {val > 0 ? `+${val}` : val}
                        {st?.isPercent ? '%' : ''} {st?.short ?? stat}
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Selected weapon brief */}
              {!isNoWeaponChar && wpnTier1 && (
                <div className="w-full mt-1 rounded-xl bg-[#251f2e] border-2 border-[#0f0d14] p-2.5 flex items-center justify-between text-xs font-bold">
                  <span className="text-sky-300 font-black">
                    {t.weapons[selectedWeaponId]?.name}
                  </span>
                  <span className="tabular-nums text-slate-200">
                    DMG {wpnTier1.damage} · CD {wpnTier1.cooldown.toFixed(2)}s · RNG{' '}
                    {wpnTier1.range}
                  </span>
                </div>
              )}

              {!isCharUnlocked && (
                <div className="w-full rounded-xl bg-amber-950/60 border-2 border-amber-500/70 p-2.5 text-center text-xs font-bold text-amber-200">
                  <Lock className="w-4 h-4 inline mr-1.5 -mt-0.5" />
                  {selectedChar.unlockAchievementId
                    ? t.achievements[selectedChar.unlockAchievementId]?.desc ??
                      t.ui.lockedAchievement
                    : t.ui.lockedAchievement}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!isCharUnlocked}
              onClick={() => onStartRun(selectedCharId, selectedWeaponId, dangerLevel)}
              className="ink-btn-lg mt-auto w-full rounded-2xl bg-gradient-to-b from-lime-400 to-emerald-500 text-slate-950 font-black text-2xl py-4 flex items-center justify-center gap-2.5"
            >
              <Play className="w-7 h-7 fill-current" />
              {t.ui.startWave}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

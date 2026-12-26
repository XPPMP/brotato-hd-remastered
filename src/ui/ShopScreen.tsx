import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  RefreshCw,
  Lock,
  Unlock,
  Play,
  Flame,
  Heart,
  Trash2,
  GitMerge,
  Anchor,
} from 'lucide-react';
import {
  CHARACTER_BY_ID,
  ITEM_BY_ID,
  WEAPON_BY_ID,
  WEAPON_CLASS_BONUS_BY_CLASS,
} from '../data';
import {
  STAT_KEYS,
  type CosmeticId,
  type CosmeticSpec,
  type HudSnapshot,
  type ShopSlot,
  type StatDeltaPreview,
  type StatKey,
  type Tier,
  type WeaponClass,
  type WeaponInstance,
} from '../engine/sim/types';
import { computeWeaponRecycleValue } from '../engine/sim/shop';
import { mountPotatoPreview, type PotatoPreviewController } from '../engine/render/potatoRenderer';
import type { Locale, TranslationDict } from '../i18n/types';
import { SpriteIcon } from './SpriteIcon';

const PRIMARY_STATS: StatKey[] = [
  'maxHp',
  'hpRegen',
  'lifeSteal',
  'damagePct',
  'meleeDamage',
  'rangedDamage',
  'elementalDamage',
  'attackSpeed',
  'critChance',
  'engineering',
];

const SECONDARY_STATS: StatKey[] = [
  'range',
  'armor',
  'dodge',
  'speed',
  'luck',
  'harvesting',
  'curse',
];

const TIER_LABEL: Record<Tier, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV' };
const TIER_BADGE: Record<Tier, string> = {
  1: 'bg-slate-500 text-slate-950',
  2: 'bg-sky-400 text-slate-950',
  3: 'bg-purple-400 text-slate-950',
  4: 'bg-rose-500 text-white',
};

export interface ShopScreenProps {
  t: TranslationDict;
  locale: Locale;
  hud: HudSnapshot;
  getPreviewDeltas: (slotIndex: number) => StatDeltaPreview[];
  onBuySlot: (slotIndex: number) => void;
  onToggleLockSlot: (slotIndex: number) => void;
  onReroll: () => void;
  onCombineWeapon: (weaponIndex: number) => void;
  onRecycleWeapon: (weaponIndex: number) => void;
  onNextWave: () => void;
}

export const ShopScreen: React.FC<ShopScreenProps> = ({
  t,
  locale,
  hud,
  getPreviewDeltas,
  onBuySlot,
  onToggleLockSlot,
  onReroll,
  onCombineWeapon,
  onRecycleWeapon,
  onNextWave,
}) => {
  const isZh = locale === 'zh';
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const [selectedWeaponIdx, setSelectedWeaponIdx] = useState<number | null>(null);
  const [statsTab, setStatsTab] = useState<'primary' | 'secondary'>('primary');

  const charDef = CHARACTER_BY_ID[hud.characterId];
  const usesHpCurrency = Boolean(charDef?.hpAsCurrency);
  const hasFishHook = hud.items.some((it) => it.defId === 'fish_hook' && it.count > 0);
  const fishHookCount = hud.items.reduce(
    (sum, it) => (it.defId === 'fish_hook' ? sum + it.count : sum),
    0,
  );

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
    const el = previewRef.current;
    if (!el) return;
    const ctrl = mountPotatoPreview(el, {
      characterId: hud.characterId,
      items: hud.items,
      weapons: hud.weapons,
      cosmeticSpecs,
      width: 210,
      height: 185,
      scale: 0.9,
      showWeapons: true,
      showShield: hud.shieldCharges > 0,
    });
    controllerRef.current = ctrl;
    return () => {
      ctrl.destroy();
      controllerRef.current = null;
    };
    // Mount once for the shop session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    controllerRef.current?.update({
      characterId: hud.characterId,
      items: hud.items,
      weapons: hud.weapons,
      showWeapons: true,
      showShield: hud.shieldCharges > 0,
    });
  }, [hud.characterId, hud.items, hud.weapons, hud.shieldCharges]);

  const hoverDeltaMap = useMemo(() => {
    const map = new Map<StatKey, number>();
    if (hoveredSlot === null) return map;
    const list = getPreviewDeltas(hoveredSlot);
    for (const d of list) {
      if (d.delta !== 0) map.set(d.stat, d.delta);
    }
    return map;
  }, [hoveredSlot, getPreviewDeltas]);

  const canAfford = (price: number) => {
    if (usesHpCurrency) {
      return hud.maxHp - price >= 1;
    }
    return hud.materials >= price;
  };

  const canCombineAt = (idx: number) => {
    const w = hud.weapons[idx];
    if (!w || w.tier >= 4) return false;
    return hud.weapons.some(
      (other, oIdx) => oIdx !== idx && other.defId === w.defId && other.tier === w.tier,
    );
  };

  const getRecycleValue = (w: WeaponInstance) => {
    const def = WEAPON_BY_ID[w.defId];
    return computeWeaponRecycleValue(w, def, hud.items);
  };

  const canBuySlot = (slot: ShopSlot) => {
    if (slot.purchased) return false;
    if (!canAfford(slot.price)) return false;
    if (slot.kind === 'weapon') {
      if (charDef?.cannotBuyWeapons || hud.maxWeapons === 0) return false;
      if (hud.weapons.length < hud.maxWeapons) return true;
      // Allow buying if it can auto-combine with an existing same-tier weapon
      return hud.weapons.some(
        (w) => w.defId === slot.defId && w.tier === slot.tier && w.tier < 4,
      );
    }
    const itemDef = ITEM_BY_ID[slot.defId as keyof typeof ITEM_BY_ID];
    if (itemDef?.maxStack) {
      const owned = hud.items
        .filter((it) => it.defId === slot.defId)
        .reduce((s, it) => s + it.count, 0);
      if (owned >= itemDef.maxStack) return false;
    }
    return true;
  };

  const activeClasses = useMemo(() => {
    return (Object.entries(hud.classCounts) as Array<[WeaponClass, number]>)
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);
  }, [hud.classCounts]);

  const rerollHpCost = Math.max(1, Math.round(hud.shopRerollCost / 6));
  const canReroll =
    hud.freeRerollsLeft > 0 ||
    (usesHpCurrency ? hud.maxHp - rerollHpCost >= 1 : hud.materials >= hud.shopRerollCost);

  const visibleStats = statsTab === 'primary' ? PRIMARY_STATS : SECONDARY_STATS;

  return (
    <div className="fixed inset-0 z-30 bg-[#14101a]/95 flex flex-col overflow-hidden">
      {/* Top Bar */}
      <header className="shrink-0 px-3 sm:px-6 py-3 border-b-4 border-[#0f0d14] bg-[#221b2b] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="leading-none">
            <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
              {t.ui.waveComplete} · {t.ui.wave} {Math.max(1, hud.wave - 1)}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white ink-text-stroke">
              {t.ui.shop}
            </h2>
          </div>

          <div className="ink-panel-sm rounded-2xl px-3 py-1.5 flex items-center gap-2">
            {usesHpCurrency ? (
              <>
                <Heart className="w-5 h-5 text-rose-400 fill-rose-500" />
                <span className="font-black text-lg text-rose-300 tabular-nums">
                  {Math.ceil(hud.maxHp)} HP
                </span>
                <span className="text-[10px] font-bold text-slate-400 hidden sm:inline">
                  ({Math.floor(hud.materials)} {t.ui.materials})
                </span>
              </>
            ) : (
              <>
                <SpriteIcon spriteKey="prop_material_green" size={24} />
                <span className="font-black text-xl text-emerald-300 tabular-nums ink-text-stroke">
                  {Math.floor(hud.materials)}
                </span>
              </>
            )}
          </div>

          {hud.savedMaterials > 0 && (
            <div
              className="ink-panel-sm rounded-xl px-2.5 py-1 text-xs font-black text-emerald-300 hidden md:flex items-center gap-1"
              title={t.ui.savedMaterialsLabel}
            >
              <span>💰</span>+{Math.floor(hud.savedMaterials)}
            </div>
          )}

          {hasFishHook && (
            <div className="cursed-badge rounded-xl px-2.5 py-1 text-[11px] font-black text-white hidden sm:flex items-center gap-1">
              <Anchor className="w-3.5 h-3.5" />
              +{Math.min(100, fishHookCount * 20)}%
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canReroll}
            onClick={onReroll}
            className={`ink-btn rounded-xl text-slate-950 font-black text-sm px-3.5 py-2.5 flex items-center gap-1.5 ${
              hud.freeRerollsLeft > 0 ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          >
            <RefreshCw className="w-4 h-4" />
            <span>{t.ui.reroll}</span>
            <span className="tabular-nums flex items-center gap-0.5">
              {hud.freeRerollsLeft > 0 ? (
                t.ui.free
              ) : usesHpCurrency ? (
                <>
                  -{rerollHpCost}
                  <Heart className="w-3 h-3 fill-rose-600 text-rose-700" />
                </>
              ) : (
                `-${hud.shopRerollCost}`
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={onNextWave}
            className="ink-btn-lg rounded-2xl bg-gradient-to-b from-lime-400 to-emerald-500 text-slate-950 font-black text-base sm:text-lg px-5 sm:px-7 py-2.5 flex items-center gap-2"
          >
            <Play className="w-5 h-5 fill-current" />
            {t.ui.nextWave} ({hud.wave})
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto comic-scroll p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: 4 Shop Cards + Weapons + Items */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col gap-4">
          {usesHpCurrency && (
            <div className="text-xs font-bold text-rose-200 bg-rose-950/60 border-2 border-rose-500/70 rounded-xl px-3 py-1.5 flex items-center gap-2">
              <Heart className="w-4 h-4 fill-rose-500 text-rose-400 shrink-0" />
              <span>{t.ui.hpCurrencyHint}</span>
            </div>
          )}

          {/* 4 Shop Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {hud.shopSlots.map((slot) => {
              const isWeapon = slot.kind === 'weapon';
              const wdef = isWeapon ? WEAPON_BY_ID[slot.defId as keyof typeof WEAPON_BY_ID] : null;
              const idef = !isWeapon ? ITEM_BY_ID[slot.defId as keyof typeof ITEM_BY_ID] : null;
              const text = isWeapon
                ? t.weapons[slot.defId as keyof typeof t.weapons]
                : t.items[slot.defId as keyof typeof t.items];
              const buyable = canBuySlot(slot);

              const statChips: Array<{ label: string; positive: boolean }> = [];
              if (idef) {
                const mult = slot.cursed ? slot.curseMult : 1;
                for (const key of STAT_KEYS) {
                  const raw = idef.stats[key];
                  if (typeof raw !== 'number' || raw === 0) continue;
                  const val = raw > 0 ? Math.round(raw * mult) : raw;
                  const st = t.stats[key];
                  statChips.push({
                    label: `${val > 0 ? '+' : ''}${val}${st?.isPercent ? '%' : ''} ${st?.short ?? key}`,
                    positive: val > 0,
                  });
                }
              }

              return (
                <div
                  key={slot.index}
                  onMouseEnter={() => !slot.purchased && setHoveredSlot(slot.index)}
                  onMouseLeave={() => setHoveredSlot((cur) => (cur === slot.index ? null : cur))}
                  className={`rounded-2xl border-4 p-3 flex flex-col justify-between gap-2.5 min-h-[250px] transition ${
                    slot.purchased
                      ? 'border-[#0f0d14] bg-black/30 opacity-45'
                      : slot.cursed
                        ? 'cursed-card'
                        : `tier-${slot.tier} shadow-[0_5px_0_#0f0d14]`
                  }`}
                >
                  {slot.purchased ? (
                    <div className="m-auto font-black text-slate-500 text-lg uppercase tracking-widest">
                      {t.ui.sold}
                    </div>
                  ) : (
                    <>
                      {/* Top badges + Lock */}
                      <div className="flex items-start justify-between gap-1">
                        <div className="flex flex-wrap gap-1">
                          <span
                            className={`px-1.5 py-0.5 rounded-md border-2 border-[#0f0d14] text-[10px] font-black ${
                              TIER_BADGE[slot.tier]
                            }`}
                          >
                            {TIER_LABEL[slot.tier]}
                          </span>
                          {slot.cursed && (
                            <span className="cursed-badge rounded-md px-1.5 py-0.5 text-[10px] font-black text-white flex items-center gap-0.5">
                              <Flame className="w-3 h-3" />
                              ×{slot.curseMult.toFixed(1)}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleLockSlot(slot.index)}
                          className={`ink-btn rounded-lg px-2 py-1 text-[10px] font-black flex items-center gap-1 ${
                            slot.locked
                              ? 'bg-sky-400 text-slate-950'
                              : 'bg-black/45 text-slate-200'
                          }`}
                          title={slot.locked ? t.ui.unlock : t.ui.lock}
                        >
                          {slot.locked ? (
                            <Lock className="w-3 h-3" />
                          ) : (
                            <Unlock className="w-3 h-3" />
                          )}
                        </button>
                      </div>

                      {/* Sprite + Name */}
                      <div className="flex items-center gap-2.5">
                        <div className="w-14 h-14 rounded-xl border-3 border-[#0f0d14] bg-black/45 flex items-center justify-center shrink-0">
                          <SpriteIcon
                            spriteKey={
                              wdef?.spriteKey ?? idef?.spriteKey ?? `${isWeapon ? 'wpn' : 'item'}_${slot.defId}`
                            }
                            size={44}
                            cursed={slot.cursed}
                            tier={slot.tier}
                          />
                        </div>
                        <div className="min-w-0 leading-tight">
                          <div className="font-black text-sm text-white ink-text-stroke truncate">
                            {text?.name ?? slot.defId}
                          </div>
                          <div className="text-[10px] font-bold text-slate-300/90 mt-0.5 truncate">
                            {isWeapon && wdef
                              ? wdef.classes
                                  .map((c) => t.weaponClasses[c]?.name ?? c)
                                  .join(' · ')
                              : idef?.cosmetic
                                ? isZh
                                  ? '外观道具'
                                  : 'Cosmetic'
                                : t.ui.items}
                          </div>
                        </div>
                      </div>

                      {/* Stat chips / weapon summary */}
                      <div className="flex-1 flex flex-col gap-1.5">
                        {isWeapon && wdef && (
                          <div className="text-[11px] font-bold text-slate-200 bg-black/35 rounded-xl p-2 border border-[#0f0d14] tabular-nums leading-snug">
                            <div>
                              {t.ui.weaponDamage}:{' '}
                              <span className="text-amber-300 font-black">
                                {Math.round(
                                  wdef.tiers[slot.tier].damage *
                                    (slot.cursed ? slot.curseMult : 1),
                                )}
                              </span>
                            </div>
                            <div>
                              {t.ui.weaponCooldown}: {wdef.tiers[slot.tier].cooldown.toFixed(2)}s ·{' '}
                              {t.ui.weaponRange}: {wdef.tiers[slot.tier].range}
                            </div>
                            <div>
                              {t.ui.weaponCrit}: {Math.round(wdef.tiers[slot.tier].critChance * 100)}% (×
                              {wdef.tiers[slot.tier].critMultiplier})
                            </div>
                          </div>
                        )}

                        {statChips.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {statChips.slice(0, 5).map((chip, idx) => (
                              <span
                                key={idx}
                                className={`px-1.5 py-0.5 rounded-md border border-[#0f0d14] text-[10px] font-black tabular-nums ${
                                  chip.positive
                                    ? 'bg-emerald-950/90 text-emerald-300'
                                    : 'bg-rose-950/90 text-rose-300'
                                }`}
                              >
                                {chip.label}
                              </span>
                            ))}
                          </div>
                        )}

                        {text?.desc && (
                          <p className="text-[10px] text-slate-300/90 line-clamp-2 leading-snug">
                            {text.desc}
                          </p>
                        )}

                        {slot.locked && hasFishHook && !slot.cursed && (
                          <div className="text-[10px] font-black text-fuchsia-300 flex items-center gap-1">
                            <Anchor className="w-3 h-3" />
                            {isZh
                              ? `鱼钩：下回合 ${Math.min(100, fishHookCount * 20)}% 诅咒`
                              : `Fish Hook: ${Math.min(100, fishHookCount * 20)}% curse`}
                          </div>
                        )}
                      </div>

                      {/* Buy button */}
                      <button
                        type="button"
                        disabled={!buyable}
                        onClick={() => onBuySlot(slot.index)}
                        className={`ink-btn w-full rounded-xl py-2 px-3 font-black text-sm flex items-center justify-center gap-1.5 tabular-nums ${
                          usesHpCurrency
                            ? 'bg-rose-500 text-white'
                            : 'bg-emerald-400 text-slate-950'
                        }`}
                      >
                        {usesHpCurrency ? (
                          <Heart className="w-4 h-4 fill-current" />
                        ) : (
                          <SpriteIcon spriteKey="prop_material_green" size={16} />
                        )}
                        <span>{slot.price}</span>
                        <span className="text-xs opacity-85">{t.ui.buy}</span>
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Weapons (6-12 slots) + Class Set Bonuses */}
          <div className="ink-panel-sm rounded-2xl p-3 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-amber-300">
                {t.ui.weapons} ({hud.weapons.length} / {hud.maxWeapons})
              </span>

              {/* 14 Weapon Class bonus chips */}
              <div className="flex flex-wrap gap-1.5">
                {activeClasses.map(([cls, count]) => {
                  const bonusDef = WEAPON_CLASS_BONUS_BY_CLASS[cls];
                  const activeTier = bonusDef?.thresholds
                    .filter((th) => count >= th.count)
                    .pop();
                  return (
                    <span
                      key={cls}
                      className={`px-2 py-0.5 rounded-lg border border-[#0f0d14] text-[10px] font-black tabular-nums ${
                        activeTier
                          ? 'bg-sky-500/25 border-sky-300 text-sky-200'
                          : 'bg-black/35 text-slate-400'
                      }`}
                      title={t.weaponClasses[cls]?.desc}
                    >
                      {t.weaponClasses[cls]?.name ?? cls} {count}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {Array.from({ length: Math.max(hud.maxWeapons, hud.weapons.length) }).map(
                (_, idx) => {
                  const w = hud.weapons[idx];
                  if (!w) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="ink-inset rounded-xl h-16 flex items-center justify-center text-[10px] font-black text-slate-600"
                      >
                        —
                      </div>
                    );
                  }
                  const canMerge = canCombineAt(idx);
                  const selected = selectedWeaponIdx === idx;
                  return (
                    <button
                      key={w.uid}
                      type="button"
                      onClick={() => setSelectedWeaponIdx(selected ? null : idx)}
                      className={`relative rounded-xl border-3 h-16 flex flex-col items-center justify-center transition ${
                        w.cursed ? 'cursed-card' : `tier-${w.tier}`
                      } ${selected ? 'ring-3 ring-amber-300 scale-[1.03]' : ''}`}
                    >
                      <SpriteIcon
                        spriteKey={`wpn_${w.defId}`}
                        size={38}
                        cursed={w.cursed}
                        tier={w.tier}
                      />
                      <span className="absolute bottom-0.5 right-1 text-[9px] font-black text-white ink-text-stroke">
                        {TIER_LABEL[w.tier]}
                      </span>
                      {canMerge && (
                        <span className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-amber-400 border border-[#0f0d14] text-slate-950 flex items-center justify-center animate-bounce">
                          <GitMerge className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </button>
                  );
                },
              )}
            </div>

            {/* Weapon Action Strip */}
            {selectedWeaponIdx !== null && hud.weapons[selectedWeaponIdx] && (() => {
              const w = hud.weapons[selectedWeaponIdx]!;
              const mergeable = canCombineAt(selectedWeaponIdx);
              const recycleVal = getRecycleValue(w);
              return (
                <div className="ink-inset rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <SpriteIcon spriteKey={`wpn_${w.defId}`} size={28} cursed={w.cursed} tier={w.tier} />
                    <div className="min-w-0">
                      <div className="font-black text-xs text-white truncate">
                        {t.weapons[w.defId]?.name ?? w.defId} ({t.ui.tier} {TIER_LABEL[w.tier]})
                        {w.cursed && <span className="text-fuchsia-300 ml-1">☠</span>}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {mergeable
                          ? t.ui.combineHint
                          : `${t.ui.recycle}: +${recycleVal}`}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {mergeable && (
                      <button
                        type="button"
                        onClick={() => {
                          onCombineWeapon(selectedWeaponIdx);
                          setSelectedWeaponIdx(null);
                        }}
                        className="ink-btn rounded-xl bg-amber-400 text-slate-950 font-black text-xs px-3 py-1.5 flex items-center gap-1"
                      >
                        <GitMerge className="w-3.5 h-3.5" />
                        {t.ui.combine}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onRecycleWeapon(selectedWeaponIdx);
                        setSelectedWeaponIdx(null);
                      }}
                      className="ink-btn rounded-xl bg-rose-600 text-white font-black text-xs px-3 py-1.5 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {t.ui.recycle} (+{recycleVal})
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Owned Items Grid */}
          <div className="ink-panel-sm rounded-2xl p-3">
            <div className="text-xs font-black uppercase tracking-wider text-slate-300 mb-2">
              {t.ui.owned} ({hud.items.reduce((s, it) => s + it.count, 0)})
            </div>
            {hud.items.length === 0 ? (
              <div className="text-xs text-slate-500 font-bold py-2">—</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {hud.items.map((it) => {
                  const def = ITEM_BY_ID[it.defId];
                  return (
                    <div
                      key={it.uid}
                      title={`${t.items[it.defId]?.name ?? it.defId}${it.cursed ? ` (${t.ui.cursedBadge})` : ''}`}
                      className={`relative w-11 h-11 rounded-xl border-2 flex items-center justify-center ${
                        it.cursed ? 'cursed-card' : `tier-${def?.tier ?? 1}`
                      }`}
                    >
                      <SpriteIcon
                        spriteKey={def?.spriteKey ?? `item_${it.defId}`}
                        size={30}
                        cursed={it.cursed}
                        tier={def?.tier}
                      />
                      {it.count > 1 && (
                        <span className="absolute -bottom-1 -right-1 px-1 rounded bg-[#0f0d14] border border-slate-500 text-[9px] font-black text-white tabular-nums">
                          {it.count}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Potato Cosmetic Preview + Stats Panel */}
        <aside className="lg:col-span-4 xl:col-span-3 flex flex-col gap-3">
          {/* Live Potato wearing cosmetics */}
          <div className="ink-panel-sm rounded-2xl p-3 flex flex-col items-center">
            <div
              ref={previewRef}
              className="w-[210px] h-[185px] rounded-2xl border-3 border-[#0f0d14] bg-[radial-gradient(circle,rgba(192,38,211,0.18)_0%,rgba(15,13,20,0.85)_78%)]"
            />
            <div className="mt-2 font-black text-sm text-amber-300 ink-text-stroke">
              {t.characters[hud.characterId]?.name ?? hud.characterId} · LV.{hud.level}
            </div>
          </div>

          {/* Stats Panel with Hover Deltas */}
          <div className="ink-panel-sm rounded-2xl p-3 flex-1 flex flex-col gap-2 min-h-[260px]">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setStatsTab('primary')}
                className={`ink-btn rounded-xl py-1.5 text-[11px] font-black ${
                  statsTab === 'primary'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-[#2a2333] text-slate-300'
                }`}
              >
                {t.ui.primaryStats}
              </button>
              <button
                type="button"
                onClick={() => setStatsTab('secondary')}
                className={`ink-btn rounded-xl py-1.5 text-[11px] font-black ${
                  statsTab === 'secondary'
                    ? 'bg-purple-400 text-slate-950'
                    : 'bg-[#2a2333] text-slate-300'
                }`}
              >
                {t.ui.secondaryStats}
              </button>
            </div>

            <div className="flex flex-col gap-1 overflow-y-auto comic-scroll pr-1">
              {visibleStats.map((key) => {
                const st = t.stats[key];
                const rawVal = hud.stats[key] ?? 0;
                const displayVal = Math.round(rawVal * 10) / 10;
                const delta = hoverDeltaMap.get(key);
                const valColor =
                  displayVal > 0
                    ? key === 'curse'
                      ? 'text-fuchsia-300'
                      : 'text-emerald-300'
                    : displayVal < 0
                      ? 'text-rose-400'
                      : 'text-slate-300';
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between text-xs font-bold py-1 px-2 rounded-lg bg-black/25 hover:bg-black/45"
                    title={st?.tooltip}
                  >
                    <span className="text-slate-200 truncate">{st?.label ?? key}</span>
                    <span className="flex items-center gap-1.5 tabular-nums shrink-0">
                      {delta !== undefined && (
                        <span
                          className={`text-[11px] font-black ${
                            delta > 0 ? 'text-lime-400' : 'text-rose-400'
                          }`}
                        >
                          {delta > 0 ? `+${Math.round(delta)}` : Math.round(delta)}
                        </span>
                      )}
                      <span className={`font-black ${valColor}`}>
                        {displayVal}
                        {st?.isPercent ? '%' : ''}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

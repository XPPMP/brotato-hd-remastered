import React from 'react';
import { RefreshCw, ArrowUpCircle, Package, Flame } from 'lucide-react';
import type { CrateOffer, HudSnapshot, Tier } from '../engine/sim/types';
import { ITEM_BY_ID } from '../data';
import type { Locale, TranslationDict } from '../i18n/types';
import { SpriteIcon } from './SpriteIcon';

const TIER_LABEL: Record<Tier, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
};

const TIER_BADGE: Record<Tier, string> = {
  1: 'bg-slate-500 text-slate-950',
  2: 'bg-sky-400 text-slate-950',
  3: 'bg-purple-400 text-slate-950',
  4: 'bg-rose-500 text-white',
};

export interface PostWaveModalsProps {
  t: TranslationDict;
  locale: Locale;
  hud: HudSnapshot;
  onTakeCrate: () => void;
  onRecycleCrate: () => void;
  onPickLevelUp: (offerIndex: number) => void;
  onRerollLevelUp: () => void;
}

function renderCrateStats(
  t: TranslationDict,
  offer: CrateOffer,
): Array<{ label: string; value: string; positive: boolean }> {
  const def = ITEM_BY_ID[offer.itemDefId];
  if (!def) return [];
  const mult = offer.cursed ? offer.curseMult : 1;
  const rows: Array<{ label: string; value: string; positive: boolean }> = [];
  for (const [k, raw] of Object.entries(def.stats)) {
    if (typeof raw !== 'number' || raw === 0) continue;
    const val = raw > 0 ? Math.round(raw * mult) : raw;
    const st = t.stats[k as keyof typeof t.stats];
    rows.push({
      label: st?.label ?? k,
      value: `${val > 0 ? '+' : ''}${val}${st?.isPercent ? '%' : ''}`,
      positive: val > 0,
    });
  }
  return rows;
}

export const PostWaveModals: React.FC<PostWaveModalsProps> = ({
  t,
  locale,
  hud,
  onTakeCrate,
  onRecycleCrate,
  onPickLevelUp,
  onRerollLevelUp,
}) => {
  const isZh = locale === 'zh';

  if (hud.phase === 'CRATE_OPEN' && hud.crateOffer) {
    const offer = hud.crateOffer;
    const def = ITEM_BY_ID[offer.itemDefId];
    const text = t.items[offer.itemDefId];
    const statRows = renderCrateStats(t, offer);
    const remaining = hud.pendingCrates + hud.pendingEliteCrates;

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
        <div
          className={`ink-panel rounded-3xl w-full max-w-md p-6 flex flex-col items-center gap-4 border-4 ${
            offer.cursed ? 'cursed-card' : `tier-${offer.tier}`
          }`}
        >
          <div className="flex items-center gap-2">
            <Package
              className={`w-6 h-6 ${
                offer.kind === 'elite_crate' ? 'text-rose-400' : 'text-amber-300'
              }`}
            />
            <h2 className="text-2xl font-black text-white ink-text-stroke">
              {offer.kind === 'elite_crate' ? t.ui.eliteCrate : t.ui.lootCrate}
            </h2>
            {remaining > 1 && (
              <span className="ink-panel-sm rounded-lg px-2 py-0.5 text-xs font-black text-amber-300 tabular-nums">
                ×{remaining}
              </span>
            )}
          </div>

          <div className="relative p-4 rounded-2xl border-3 border-[#0f0d14] bg-black/40">
            <SpriteIcon
              spriteKey={def?.spriteKey ?? `item_${offer.itemDefId}`}
              size={92}
              cursed={offer.cursed}
              tier={offer.tier}
            />
            <span
              className={`absolute -top-2.5 -left-2.5 px-2 py-0.5 rounded-lg border-2 border-[#0f0d14] text-xs font-black ${
                TIER_BADGE[offer.tier]
              }`}
            >
              {t.ui.tier} {TIER_LABEL[offer.tier]}
            </span>
            {offer.cursed && (
              <span className="cursed-badge absolute -top-2.5 -right-2.5 px-2 py-0.5 rounded-lg text-[11px] font-black text-white flex items-center gap-1">
                <Flame className="w-3 h-3" />
                {t.ui.cursedBadge} ×{offer.curseMult.toFixed(1)}
              </span>
            )}
          </div>

          <div className="text-center">
            <div className="text-2xl font-black text-white ink-text-stroke">
              {text?.name ?? offer.itemDefId}
            </div>
            {text?.desc && (
              <p className="text-xs text-slate-300 mt-1 max-w-sm leading-relaxed">
                {text.desc}
              </p>
            )}
          </div>

          {statRows.length > 0 && (
            <div className="w-full ink-inset rounded-2xl p-3 flex flex-wrap justify-center gap-2">
              {statRows.map((row) => (
                <span
                  key={row.label}
                  className={`px-2.5 py-1 rounded-xl border-2 border-[#0f0d14] text-xs font-black tabular-nums ${
                    row.positive
                      ? 'bg-emerald-950/90 text-emerald-300'
                      : 'bg-rose-950/90 text-rose-300'
                  }`}
                >
                  {row.value} {row.label}
                </span>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 w-full pt-1">
            <button
              type="button"
              onClick={onTakeCrate}
              className="ink-btn-lg rounded-2xl bg-emerald-400 text-slate-950 font-black text-lg py-3 px-4"
            >
              {t.ui.take}
            </button>
            <button
              type="button"
              onClick={onRecycleCrate}
              className="ink-btn-lg rounded-2xl bg-amber-400 text-slate-950 font-black text-lg py-3 px-4 flex items-center justify-center gap-1.5"
            >
              <span>{t.ui.recycle}</span>
              <span className="text-sm tabular-nums">(+{offer.recycleValue})</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'LEVEL_UP') {
    const levelUpRerollCost = Math.max(2, hud.wave);
    const canReroll = hud.materials >= levelUpRerollCost;

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6">
        <div className="ink-panel rounded-3xl w-full max-w-4xl p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ArrowUpCircle className="w-8 h-8 text-cyan-300" />
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-white ink-text-stroke leading-none">
                  {t.ui.levelUp}
                </h2>
                <p className="text-xs sm:text-sm font-bold text-slate-300 mt-1">
                  {t.ui.chooseUpgrade} · LV.{hud.level}
                  {hud.pendingLevelUps > 1 && ` (×${hud.pendingLevelUps})`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="ink-panel-sm rounded-xl px-3 py-1.5 flex items-center gap-1.5">
                <SpriteIcon spriteKey="prop_material_green" size={20} />
                <span className="font-black text-emerald-300 tabular-nums">
                  {Math.floor(hud.materials)}
                </span>
              </div>
              <button
                type="button"
                disabled={!canReroll}
                onClick={onRerollLevelUp}
                className="ink-btn rounded-xl bg-amber-400 text-slate-950 font-black text-sm px-4 py-2 flex items-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{t.ui.reroll}</span>
                <span className="tabular-nums">(-{levelUpRerollCost})</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {hud.levelUpOffers.map((offer, idx) => {
              const st = t.stats[offer.stat];
              const current = hud.stats[offer.stat] ?? 0;
              return (
                <button
                  key={offer.uid}
                  type="button"
                  onClick={() => onPickLevelUp(idx)}
                  className={`ink-btn rounded-2xl border-4 p-4 flex flex-col items-center text-center gap-2.5 tier-${offer.tier}`}
                >
                  <span
                    className={`px-2 py-0.5 rounded-lg border-2 border-[#0f0d14] text-[10px] font-black ${
                      TIER_BADGE[offer.tier]
                    }`}
                  >
                    {t.ui.tier} {TIER_LABEL[offer.tier]}
                  </span>
                  <div className="w-16 h-16 rounded-2xl border-3 border-[#0f0d14] bg-black/40 flex items-center justify-center text-3xl font-black text-amber-300 tabular-nums">
                    +{offer.amount}
                    {st?.isPercent ? '%' : ''}
                  </div>
                  <div className="font-black text-base text-white ink-text-stroke leading-tight">
                    {st?.label ?? offer.stat}
                  </div>
                  <div className="text-[11px] font-bold text-slate-300 tabular-nums">
                    {isZh ? '当前' : 'Now'}: {Math.round(current)}
                    {st?.isPercent ? '%' : ''} →{' '}
                    <span className="text-emerald-300">
                      {Math.round(current + offer.amount)}
                      {st?.isPercent ? '%' : ''}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return null;
};

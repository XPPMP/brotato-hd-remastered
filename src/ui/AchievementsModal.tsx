import React from 'react';
import { X, Award, Lock, CheckCircle2, Sparkles } from 'lucide-react';
import { ACHIEVEMENTS } from '../data';
import type { Locale, TranslationDict } from '../i18n/types';
import { SpriteIcon } from './SpriteIcon';

export interface AchievementsModalProps {
  t: TranslationDict;
  locale: Locale;
  unlockedIds: string[];
  sandboxUnlockAll: boolean;
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  t,
  locale,
  unlockedIds,
  sandboxUnlockAll,
  onClose,
}) => {
  const isZh = locale === 'zh';
  const unlockedSet = new Set(unlockedIds);
  const count = sandboxUnlockAll
    ? ACHIEVEMENTS.length
    : ACHIEVEMENTS.filter((a) => unlockedSet.has(a.id)).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5">
      <div className="ink-panel rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b-4 border-[#0f0d14] bg-[#241d2c]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Award className="w-7 h-7 text-amber-400 shrink-0" />
            <h2 className="text-2xl font-black text-white ink-text-stroke truncate">
              {t.ui.achievements}
            </h2>
            <span className="ink-panel-sm rounded-xl px-2.5 py-0.5 text-xs font-black text-amber-300 tabular-nums shrink-0">
              {count} / {ACHIEVEMENTS.length}
            </span>
            {sandboxUnlockAll && (
              <span className="cursed-badge rounded-xl px-2 py-0.5 text-[10px] font-black text-white hidden sm:flex items-center gap-1 shrink-0">
                <Sparkles className="w-3 h-3" />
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

        <div className="p-4 overflow-y-auto comic-scroll grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const isUnlocked = unlockedSet.has(ach.id) || sandboxUnlockAll;
            const text = t.achievements[ach.id];
            const charReward = ach.unlocksCharacterId
              ? t.characters[ach.unlocksCharacterId]?.name
              : undefined;

            return (
              <div
                key={ach.id}
                className={`rounded-2xl border-3 p-3 flex items-center gap-3 transition ${
                  isUnlocked
                    ? 'border-amber-400 bg-[#2e2438]'
                    : 'border-[#0f0d14] bg-[#1a1521] opacity-75'
                }`}
              >
                <div className="w-12 h-12 rounded-xl border-2 border-[#0f0d14] bg-black/45 flex items-center justify-center shrink-0">
                  {ach.unlocksCharacterId ? (
                    <SpriteIcon
                      spriteKey={`char_${ach.unlocksCharacterId}_f0`}
                      size={40}
                      className={isUnlocked ? '' : 'grayscale opacity-45'}
                    />
                  ) : isUnlocked ? (
                    <Award className="w-6 h-6 text-amber-400" />
                  ) : (
                    <Lock className="w-5 h-5 text-slate-500" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-black text-sm text-white truncate">
                      {text?.name ?? ach.id}
                    </span>
                    {isUnlocked ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    )}
                  </div>
                  <div className="text-xs text-slate-300 leading-snug mt-0.5">
                    {text?.desc ?? ach.conditionKey}
                  </div>
                  {charReward && (
                    <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-black text-amber-300 bg-amber-500/15 border border-amber-500/40 rounded-lg px-2 py-0.5">
                      {isZh ? `解锁角色：${charReward}` : `Unlocks: ${charReward}`}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

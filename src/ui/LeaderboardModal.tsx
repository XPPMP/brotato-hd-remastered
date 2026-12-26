import React, { useEffect, useState } from 'react';
import { X, Trophy, RefreshCw, History, Crown, Sparkles } from 'lucide-react';
import type { User } from 'firebase/auth';
import { CHARACTER_IDS, type CharacterId, type DangerLevel } from '../engine/sim/types';
import type { LeaderboardEntryDoc, RunRecordDoc } from '../cloud/types';
import { fetchLeaderboardEntries } from '../cloud/leaderboardService';
import type { Locale, TranslationDict } from '../i18n/types';
import { SpriteIcon } from './SpriteIcon';

export interface LeaderboardModalProps {
  t: TranslationDict;
  locale: Locale;
  user: User | null;
  runRecords: RunRecordDoc[];
  cloudAvailable: boolean;
  onSignIn: () => void;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  t,
  locale,
  user,
  runRecords,
  cloudAvailable,
  onSignIn,
  onClose,
}) => {
  const isZh = locale === 'zh';
  const [tab, setTab] = useState<'global' | 'mine'>('global');
  const [charFilter, setCharFilter] = useState<CharacterId | 'all'>('all');
  const [dangerFilter, setDangerFilter] = useState<DangerLevel | 'all'>('all');
  const [entries, setEntries] = useState<LeaderboardEntryDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLeaderboard = async () => {
    if (!cloudAvailable) return;
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchLeaderboardEntries({
        characterId: charFilter,
        dangerLevel: dangerFilter,
        limit: 50,
      });
      setEntries(rows);
    } catch {
      setError(t.ui.errorRetry);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'global') {
      void loadLeaderboard();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, charFilter, dangerFilter, cloudAvailable]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5">
      <div className="ink-panel rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b-4 border-[#0f0d14] bg-[#241d2c]">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-amber-400" />
            <h2 className="text-2xl font-black text-white ink-text-stroke">
              {t.ui.globalLeaderboard}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('global')}
              className={`ink-btn rounded-xl px-3.5 py-1.5 text-xs font-black flex items-center gap-1.5 ${
                tab === 'global'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-[#362c40] text-slate-200'
              }`}
            >
              <Crown className="w-4 h-4" />
              {t.ui.leaderboard}
            </button>
            <button
              type="button"
              onClick={() => setTab('mine')}
              className={`ink-btn rounded-xl px-3.5 py-1.5 text-xs font-black flex items-center gap-1.5 ${
                tab === 'mine'
                  ? 'bg-sky-400 text-slate-950'
                  : 'bg-[#362c40] text-slate-200'
              }`}
            >
              <History className="w-4 h-4" />
              {t.ui.personalBest}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="ink-btn rounded-xl bg-rose-500 text-white p-2"
              aria-label={t.ui.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filters */}
        {tab === 'global' && (
          <div className="px-5 py-3 border-b-3 border-[#0f0d14] bg-[#1c1623] flex flex-wrap items-center gap-2.5">
            <select
              value={charFilter}
              onChange={(e) => setCharFilter(e.target.value as CharacterId | 'all')}
              className="ink-inset rounded-xl px-3 py-1.5 text-xs font-bold text-white outline-none"
            >
              <option value="all">{t.ui.allCharacters}</option>
              {CHARACTER_IDS.map((cid) => (
                <option key={cid} value={cid}>
                  {t.characters[cid]?.name ?? cid}
                </option>
              ))}
            </select>

            <select
              value={dangerFilter}
              onChange={(e) =>
                setDangerFilter(
                  e.target.value === 'all' ? 'all' : (Number(e.target.value) as DangerLevel),
                )
              }
              className="ink-inset rounded-xl px-3 py-1.5 text-xs font-bold text-white outline-none"
            >
              <option value="all">{t.ui.allDangers}</option>
              {([0, 1, 2, 3, 4, 5] as DangerLevel[]).map((d) => (
                <option key={d} value={d}>
                  {t.dangers[d]?.name ?? `Danger ${d}`}
                </option>
              ))}
            </select>

            {cloudAvailable && (
              <button
                type="button"
                onClick={() => void loadLeaderboard()}
                className="ink-btn ml-auto rounded-xl bg-[#362c40] text-amber-300 px-3 py-1.5 text-xs font-black flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                {isZh ? '刷新' : 'Refresh'}
              </button>
            )}
          </div>
        )}

        {/* Body */}
        <div className="p-4 overflow-y-auto comic-scroll flex-1 min-h-[260px]">
          {tab === 'global' ? (
            !cloudAvailable ? (
              <div className="h-56 flex flex-col items-center justify-center gap-2 text-slate-300 text-center">
                <Sparkles className="w-8 h-8 text-amber-400" />
                <div className="font-black text-base">{t.ui.cloudOffline}</div>
                <div className="text-xs text-slate-400 max-w-sm">
                  {isZh
                    ? '云端排行暂未开启，完成本地挑战后仍可查看当前战绩。'
                    : 'Online rankings are temporarily unavailable. Local runs remain fully playable.'}
                </div>
              </div>
            ) : loading ? (
              <div className="h-56 flex items-center justify-center font-black text-amber-300 animate-pulse">
                {t.ui.loading}
              </div>
            ) : error ? (
              <div className="h-56 flex flex-col items-center justify-center gap-3">
                <div className="text-rose-300 font-bold text-sm">{error}</div>
                <button
                  type="button"
                  onClick={() => void loadLeaderboard()}
                  className="ink-btn rounded-xl bg-amber-400 text-slate-950 font-black px-4 py-2 text-xs"
                >
                  {t.ui.retry}
                </button>
              </div>
            ) : entries.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-slate-400 font-bold">
                {t.ui.noEntries}
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {entries.map((entry, idx) => {
                  const rankBg =
                    idx === 0
                      ? 'border-amber-400 bg-amber-500/15'
                      : idx === 1
                        ? 'border-slate-300 bg-slate-300/10'
                        : idx === 2
                          ? 'border-orange-400 bg-orange-500/10'
                          : 'border-[#0f0d14] bg-[#231d2b]';
                  return (
                    <div
                      key={entry.id}
                      className={`rounded-2xl border-3 p-2.5 sm:px-4 flex items-center gap-3 ${rankBg}`}
                    >
                      <div className="w-8 text-center font-black text-lg tabular-nums text-amber-300 shrink-0">
                        #{idx + 1}
                      </div>
                      <SpriteIcon
                        spriteKey={`char_${entry.characterId}_f0`}
                        size={38}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-sm text-white truncate">
                            {entry.displayName}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-rose-900/80 border border-[#0f0d14] text-[10px] font-black text-rose-200">
                            D{entry.dangerLevel}
                          </span>
                          {entry.isEndless && (
                            <span className="cursed-badge rounded px-1.5 py-0.5 text-[10px] font-black text-white">
                              ∞
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-bold text-slate-300 truncate">
                          {t.characters[entry.characterId]?.name ?? entry.characterId} ·{' '}
                          {t.ui.wave} {entry.waveReached} · {formatTime(entry.elapsedSec)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-black text-base sm:text-lg text-amber-300 tabular-nums ink-text-stroke">
                          {entry.score.toLocaleString()}
                        </div>
                        <div className="text-[11px] font-bold text-slate-400 tabular-nums">
                          {entry.kills} {t.ui.enemiesKilled}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : !user ? (
            <div className="h-56 flex flex-col items-center justify-center gap-3 text-center">
              <div className="font-bold text-slate-300 text-sm max-w-sm">
                {isZh
                  ? '使用 Google 登录后即可同步个人历史战绩与解锁进度。'
                  : 'Sign in with Google to view your synced run history and personal bests.'}
              </div>
              {cloudAvailable && (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="ink-btn rounded-xl bg-white text-slate-900 font-black px-5 py-2.5 text-sm"
                >
                  {isZh ? '使用 Google 登录' : 'Sign in with Google'}
                </button>
              )}
            </div>
          ) : runRecords.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-slate-400 font-bold">
              {t.ui.noEntries}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {runRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="ink-inset rounded-2xl p-3 flex items-center gap-3"
                >
                  <SpriteIcon spriteKey={`char_${rec.characterId}_f0`} size={38} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-white truncate">
                        {t.characters[rec.characterId]?.name ?? rec.characterId}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-black border border-[#0f0d14] ${
                          rec.victory
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-rose-700 text-white'
                        }`}
                      >
                        {rec.victory ? t.ui.victory : t.ui.defeat}
                      </span>
                      <span className="text-[11px] font-black text-amber-300">
                        D{rec.dangerLevel}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-bold tabular-nums">
                      {t.ui.wave} {rec.waveReached} · {rec.kills} {t.ui.enemiesKilled} ·{' '}
                      {formatTime(rec.elapsedSec)}
                    </div>
                  </div>
                  <div className="font-black text-base text-amber-300 tabular-nums shrink-0">
                    {rec.score.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

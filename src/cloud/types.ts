import type { CharacterId, DangerLevel, WeaponId } from '../engine/sim/types';
import type { Locale } from '../i18n/types';

export interface PlayerProfileDoc {
  ownerId: string;
  displayName: string;
  photoUrl?: string | null;
  preferredLocale: Locale;
  bestScore: number;
  highestWave: number;
  highestDanger: DangerLevel;
  totalRuns: number;
  totalWins: number;
  totalKills: number;
  unlockedCharacterIds: CharacterId[];
  unlockedAchievementIds: string[];
  favoriteCharacterId?: CharacterId;
  createdAt: string;
  updatedAt: string;
}

export interface RunRecordDoc {
  id: string;
  ownerId: string;
  displayName: string;
  characterId: CharacterId;
  dangerLevel: DangerLevel;
  seed: number;
  waveReached: number;
  wavesCleared: number;
  victory: boolean;
  isEndless: boolean;
  score: number;
  kills: number;
  elitesKilled: number;
  bossesKilled: number;
  damageDealt: number;
  damageTaken: number;
  elapsedSec: number;
  peakDps: number;
  cursedItemsBought: number;
  finalWeaponIds: WeaponId[];
  finalItemCount: number;
  createdAt: string;
}

export interface LeaderboardEntryDoc {
  id: string;
  ownerId: string;
  isPublic: boolean;
  displayName: string;
  photoUrl?: string | null;
  characterId: CharacterId;
  dangerLevel: DangerLevel;
  waveReached: number;
  victory: boolean;
  isEndless: boolean;
  score: number;
  kills: number;
  elapsedSec: number;
  finalWeaponIds: WeaponId[];
  createdAt: string;
}

export interface LeaderboardFilter {
  dangerLevel?: DangerLevel | 'all';
  characterId?: CharacterId | 'all';
  limit?: number;
  onlyVictory?: boolean;
}

export type FirestoreOperationType =
  | 'create'
  | 'get'
  | 'list'
  | 'update'
  | 'delete'
  | 'write';

export interface FirestoreErrorInfo {
  error: string;
  operationType: FirestoreOperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
    }>;
  };
}

import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type { CharacterId, DangerLevel, WeaponId } from '../engine/sim/types';
import type { Locale } from '../i18n/types';
import { db, auth, handleFirestoreError, subscribeAuth } from './firebase';
import type { PlayerProfileDoc, RunRecordDoc } from './types';

const DEFAULT_UNLOCKED_CHARACTERS: CharacterId[] = [
  'well_rounded',
  'ranger',
  'brawler',
  'crazy',
  'loud',
];

const GOOGLE_AVATAR_URL_RE =
  /^https:\/\/([a-zA-Z0-9-]+\.)?googleusercontent\.com\/[a-zA-Z0-9_./+%?=&-]+$/;

function sanitizeDisplayName(name: string | null | undefined): string {
  const cleaned = (name ?? '').trim().slice(0, 80);
  return cleaned.length > 0 && /\S/.test(cleaned) ? cleaned : 'Potato Hero';
}

function sanitizePhotoUrl(url: string | null | undefined): string | undefined {
  if (typeof url !== 'string') return undefined;
  if (url.length < 16 || url.length > 500) return undefined;
  return GOOGLE_AVATAR_URL_RE.test(url) ? url : undefined;
}

function clampInt(val: number, min: number, max: number): number {
  const n = Number.isFinite(val) ? Math.floor(val) : min;
  return Math.max(min, Math.min(max, n));
}

function clampNum(val: number, min: number, max: number): number {
  const n = Number.isFinite(val) ? val : min;
  return Math.max(min, Math.min(max, n));
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

export function buildDefaultProfile(user: User, locale: Locale): PlayerProfileDoc {
  const now = new Date().toISOString();
  const base: PlayerProfileDoc = {
    ownerId: user.uid,
    displayName: sanitizeDisplayName(user.displayName),
    preferredLocale: locale,
    bestScore: 0,
    highestWave: 0,
    highestDanger: 0,
    totalRuns: 0,
    totalWins: 0,
    totalKills: 0,
    unlockedCharacterIds: [...DEFAULT_UNLOCKED_CHARACTERS],
    unlockedAchievementIds: [],
    createdAt: now,
    updatedAt: now,
  };
  const avatar = sanitizePhotoUrl(user.photoURL);
  if (avatar) {
    base.photoUrl = avatar;
  }
  return base;
}

export async function getPlayerProfile(ownerId: string): Promise<PlayerProfileDoc | null> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== ownerId) return null;
  const path = `playerProfiles/${ownerId}`;
  try {
    const snap = await getDoc(doc(db, 'playerProfiles', ownerId));
    return snap.exists() ? (snap.data() as PlayerProfileDoc) : null;
  } catch (err) {
    handleFirestoreError(err, 'get', path);
  }
}

export async function upsertPlayerProfile(profile: PlayerProfileDoc): Promise<void> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== profile.ownerId) {
    throw new Error('Authentication required to update player profile.');
  }
  const path = `playerProfiles/${profile.ownerId}`;
  const totalRuns = clampInt(profile.totalRuns, 0, 1_000_000);
  const totalWins = clampInt(profile.totalWins, 0, totalRuns);
  const payload: PlayerProfileDoc = {
    ownerId: profile.ownerId,
    displayName: sanitizeDisplayName(profile.displayName),
    preferredLocale: profile.preferredLocale === 'en' ? 'en' : 'zh',
    bestScore: clampNum(profile.bestScore, 0, 1_000_000_000),
    highestWave: clampInt(profile.highestWave, 0, 999),
    highestDanger: clampInt(profile.highestDanger, 0, 5) as DangerLevel,
    totalRuns,
    totalWins,
    totalKills: clampInt(profile.totalKills, 0, 1_000_000_000),
    unlockedCharacterIds: Array.from(new Set(profile.unlockedCharacterIds)).slice(0, 15),
    unlockedAchievementIds: Array.from(new Set(profile.unlockedAchievementIds)).slice(0, 26),
    createdAt: profile.createdAt.slice(0, 24),
    updatedAt: new Date().toISOString(),
  };
  const avatar = sanitizePhotoUrl(profile.photoUrl);
  if (avatar) {
    payload.photoUrl = avatar;
  }
  if (profile.favoriteCharacterId) {
    payload.favoriteCharacterId = profile.favoriteCharacterId;
  }
  try {
    await setDoc(doc(db, 'playerProfiles', profile.ownerId), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, 'write', path);
  }
}

export interface SaveRunRecordInput {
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
  unlockedAchievementIds: string[];
  unlockedCharacterIds: CharacterId[];
  preferredLocale: Locale;
}

export async function saveRunRecordAndUpdateProfile(
  input: SaveRunRecordInput,
): Promise<{ record: RunRecordDoc; profile: PlayerProfileDoc }> {
  const user = auth?.currentUser;
  if (!db || !user) {
    throw new Error('Authentication required to save run record.');
  }

  const recordId = makeDocId('run');
  const now = new Date().toISOString();
  const waveReached = clampInt(input.waveReached, 1, 999);
  const wavesCleared = clampInt(input.wavesCleared, 0, waveReached);
  const victory = Boolean(input.victory && waveReached >= 20 && wavesCleared >= 20);
  const isEndless = Boolean(input.isEndless && (victory || waveReached >= 21));
  const score = clampNum(Math.round(input.score), 0, 1_000_000_000);
  const kills = clampInt(input.kills, 0, 10_000_000);
  const elitesKilled = clampInt(input.elitesKilled, 0, Math.min(100_000, kills));
  const bossesKilled = clampInt(input.bossesKilled, 0, Math.min(100_000, kills - elitesKilled));
  const rawElapsed = clampNum(Number((Number.isFinite(input.elapsedSec) ? input.elapsedSec : 0).toFixed(1)), 0, 864_000);
  const elapsedSec = score > 0 || kills > 0 ? Math.max(0.1, rawElapsed) : rawElapsed;

  const record: RunRecordDoc = {
    id: recordId,
    ownerId: user.uid,
    displayName: sanitizeDisplayName(user.displayName),
    characterId: input.characterId,
    dangerLevel: clampInt(input.dangerLevel, 0, 5) as DangerLevel,
    seed: clampInt(input.seed, -2_147_483_648, 4_294_967_295),
    waveReached,
    wavesCleared,
    victory,
    isEndless,
    score,
    kills,
    elitesKilled,
    bossesKilled,
    damageDealt: clampNum(Math.round(input.damageDealt), 0, 100_000_000_000),
    damageTaken: clampNum(Math.round(input.damageTaken), 0, 1_000_000_000),
    elapsedSec,
    peakDps: clampNum(Math.round(input.peakDps), 0, 1_000_000_000),
    cursedItemsBought: clampInt(input.cursedItemsBought, 0, 10_000),
    finalWeaponIds: input.finalWeaponIds.slice(0, 24),
    finalItemCount: clampInt(input.finalItemCount, 0, 10_000),
    createdAt: now,
  };

  try {
    await setDoc(doc(db, 'runRecords', recordId), record);
  } catch (err) {
    handleFirestoreError(err, 'create', `runRecords/${recordId}`);
  }

  const existing = await getPlayerProfile(user.uid);
  const base = existing ?? buildDefaultProfile(user, input.preferredLocale);
  const totalRuns = clampInt(base.totalRuns + 1, 0, 1_000_000);
  const totalWins = clampInt(base.totalWins + (record.victory ? 1 : 0), 0, totalRuns);
  const mergedProfile: PlayerProfileDoc = {
    ...base,
    ownerId: user.uid,
    displayName: sanitizeDisplayName(user.displayName || base.displayName),
    preferredLocale: input.preferredLocale === 'en' ? 'en' : 'zh',
    bestScore: clampNum(Math.max(base.bestScore, record.score), 0, 1_000_000_000),
    highestWave: clampInt(Math.max(base.highestWave, record.waveReached), 0, 999),
    highestDanger: clampInt(
      record.victory
        ? Math.max(base.highestDanger, Math.min(5, record.dangerLevel + 1))
        : Math.max(base.highestDanger, record.dangerLevel),
      0,
      5,
    ) as DangerLevel,
    totalRuns,
    totalWins,
    totalKills: clampInt(base.totalKills + record.kills, 0, 1_000_000_000),
    unlockedCharacterIds: Array.from(
      new Set([...base.unlockedCharacterIds, ...input.unlockedCharacterIds]),
    ).slice(0, 15),
    unlockedAchievementIds: Array.from(
      new Set([...base.unlockedAchievementIds, ...input.unlockedAchievementIds]),
    ).slice(0, 26),
    favoriteCharacterId: input.characterId,
    updatedAt: now,
  };

  const avatar = sanitizePhotoUrl(user.photoURL) ?? sanitizePhotoUrl(base.photoUrl);
  if (avatar) {
    mergedProfile.photoUrl = avatar;
  } else {
    delete mergedProfile.photoUrl;
  }

  await upsertPlayerProfile(mergedProfile);
  return { record, profile: mergedProfile };
}

export async function listUserRunRecords(ownerId: string, maxRows = 25): Promise<RunRecordDoc[]> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== ownerId) return [];
  const safeLimit = clampInt(maxRows, 1, 200);
  const path = 'runRecords';
  try {
    const q = query(
      collection(db, 'runRecords'),
      where('ownerId', '==', ownerId),
      limit(safeLimit),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as RunRecordDoc)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, 'list', path);
  }
}

export function subscribeAuthenticatedUserData(callbacks: {
  onAuthUser: (user: User | null) => void;
  onProfile: (profile: PlayerProfileDoc | null) => void;
  onRunRecords: (records: RunRecordDoc[]) => void;
  onError?: (err: unknown) => void;
}): () => void {
  let profileUnsub: Unsubscribe | null = null;
  let recordsUnsub: Unsubscribe | null = null;

  const clearListeners = () => {
    profileUnsub?.();
    profileUnsub = null;
    recordsUnsub?.();
    recordsUnsub = null;
  };

  const authUnsub = subscribeAuth((user) => {
    clearListeners();
    callbacks.onAuthUser(user);

    if (!user || !db) {
      callbacks.onProfile(null);
      callbacks.onRunRecords([]);
      return;
    }

    const profileRef = doc(db, 'playerProfiles', user.uid);
    profileUnsub = onSnapshot(
      profileRef,
      (snap) => {
        callbacks.onProfile(snap.exists() ? (snap.data() as PlayerProfileDoc) : null);
      },
      (err) => {
        try {
          handleFirestoreError(err, 'get', `playerProfiles/${user.uid}`);
        } catch (wrapped) {
          callbacks.onError?.(wrapped);
        }
      },
    );

    const recordsQuery = query(
      collection(db, 'runRecords'),
      where('ownerId', '==', user.uid),
      limit(30),
    );
    recordsUnsub = onSnapshot(
      recordsQuery,
      (snap) => {
        const rows = snap.docs
          .map((d) => d.data() as RunRecordDoc)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        callbacks.onRunRecords(rows);
      },
      (err) => {
        try {
          handleFirestoreError(err, 'list', 'runRecords');
        } catch (wrapped) {
          callbacks.onError?.(wrapped);
        }
      },
    );
  });

  return () => {
    clearListeners();
    authUnsub();
  };
}

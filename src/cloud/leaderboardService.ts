import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
  type QueryConstraint,
} from 'firebase/firestore';
import type { CharacterId, DangerLevel, WeaponId } from '../engine/sim/types';
import { auth, db, handleFirestoreError } from './firebase';
import type { LeaderboardEntryDoc, LeaderboardFilter } from './types';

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

function makeEntryId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `lb_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

export interface SubmitLeaderboardInput {
  characterId: CharacterId;
  dangerLevel: DangerLevel;
  waveReached: number;
  victory: boolean;
  isEndless: boolean;
  score: number;
  kills: number;
  elapsedSec: number;
  finalWeaponIds: WeaponId[];
}

export async function submitLeaderboardEntry(
  input: SubmitLeaderboardInput,
): Promise<LeaderboardEntryDoc> {
  const user = auth?.currentUser;
  if (!db || !user) {
    throw new Error('Authentication required to submit to leaderboard.');
  }

  const entryId = makeEntryId();
  const waveReached = clampInt(input.waveReached, 1, 999);
  const victory = Boolean(input.victory && waveReached >= 20);
  const isEndless = Boolean(input.isEndless && (victory || waveReached >= 21));
  const score = clampNum(Math.round(input.score), 0, 1_000_000_000);
  const kills = clampInt(input.kills, 0, 10_000_000);
  const rawElapsed = clampNum(
    Number((Number.isFinite(input.elapsedSec) ? input.elapsedSec : 0).toFixed(1)),
    0,
    864_000,
  );
  const elapsedSec = score > 0 || kills > 0 ? Math.max(0.1, rawElapsed) : rawElapsed;

  const entry: LeaderboardEntryDoc = {
    id: entryId,
    ownerId: user.uid,
    isPublic: true,
    displayName: sanitizeDisplayName(user.displayName),
    characterId: input.characterId,
    dangerLevel: clampInt(input.dangerLevel, 0, 5) as DangerLevel,
    waveReached,
    victory,
    isEndless,
    score,
    kills,
    elapsedSec,
    finalWeaponIds: input.finalWeaponIds.slice(0, 24),
    createdAt: new Date().toISOString(),
  };

  const avatar = sanitizePhotoUrl(user.photoURL);
  if (avatar) {
    entry.photoUrl = avatar;
  }

  try {
    await setDoc(doc(db, 'leaderboardEntries', entryId), entry);
    return entry;
  } catch (err) {
    handleFirestoreError(err, 'create', `leaderboardEntries/${entryId}`);
  }
}

export async function fetchLeaderboardEntries(
  filter: LeaderboardFilter = {},
): Promise<LeaderboardEntryDoc[]> {
  if (!db) return [];
  const rawLimit = typeof filter.limit === 'number' && Number.isFinite(filter.limit) ? filter.limit : 50;
  const maxRows = clampInt(rawLimit, 1, 200);
  const queryLimit = Math.min(200, maxRows * 2);

  const constraints: QueryConstraint[] = [where('isPublic', '==', true)];
  if (filter.characterId && filter.characterId !== 'all') {
    constraints.push(where('characterId', '==', filter.characterId));
  }
  if (filter.dangerLevel !== undefined && filter.dangerLevel !== 'all') {
    constraints.push(where('dangerLevel', '==', filter.dangerLevel));
  }
  if (filter.onlyVictory) {
    constraints.push(where('victory', '==', true));
  }

  try {
    const q = query(
      collection(db, 'leaderboardEntries'),
      ...constraints,
      limit(queryLimit),
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => d.data() as LeaderboardEntryDoc);
    rows.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.waveReached !== a.waveReached) return b.waveReached - a.waveReached;
      return b.dangerLevel - a.dangerLevel;
    });
    return rows.slice(0, maxRows);
  } catch (err) {
    handleFirestoreError(err, 'list', 'leaderboardEntries');
  }
}

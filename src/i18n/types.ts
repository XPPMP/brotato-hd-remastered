import type {
  AnyEnemyId,
  CharacterId,
  DangerLevel,
  ItemId,
  StatKey,
  WeaponClass,
  WeaponId,
} from '../engine/sim/types';

export type Locale = 'zh' | 'en';

export interface LocalizedText {
  name: string;
  desc: string;
}

export interface CharacterText extends LocalizedText {
  traits: string[];
}

export interface DangerText {
  name: string;
  desc: string;
}

export interface AchievementText {
  name: string;
  desc: string;
}

export interface UiStrings {
  title: string;
  subtitle: string;
  play: string;
  continueRun: string;
  newRun: string;
  characters: string;
  weapons: string;
  items: string;
  danger: string;
  leaderboard: string;
  achievements: string;
  settings: string;
  signIn: string;
  signOut: string;
  guestMode: string;
  signedInAs: string;
  language: string;
  sound: string;
  musicVolume: string;
  sfxVolume: string;
  aimMode: string;
  aimAuto: string;
  aimManual: string;
  startWave: string;
  nextWave: string;
  endlessMode: string;
  returnTitle: string;
  retry: string;
  resume: string;
  pause: string;
  paused: string;
  quitRun: string;
  victory: string;
  defeat: string;
  wave: string;
  waveComplete: string;
  shop: string;
  reroll: string;
  free: string;
  lock: string;
  locked: string;
  unlock: string;
  buy: string;
  owned: string;
  sold: string;
  sell: string;
  recycle: string;
  take: string;
  combine: string;
  combineHint: string;
  levelUp: string;
  chooseUpgrade: string;
  lootCrate: string;
  eliteCrate: string;
  cursed: string;
  cursedBadge: string;
  tier: string;
  stats: string;
  primaryStats: string;
  secondaryStats: string;
  classBonuses: string;
  selectCharacter: string;
  selectWeapon: string;
  selectDanger: string;
  random: string;
  lockedAchievement: string;
  unlockCondition: string;
  damageDealt: string;
  damageTaken: string;
  enemiesKilled: string;
  elitesKilled: string;
  bossesKilled: string;
  critsLanded: string;
  dodges: string;
  fruitsEaten: string;
  cratesOpened: string;
  materialsCollected: string;
  materialsSpent: string;
  cursedItemsBought: string;
  weaponsCombined: string;
  wavesCleared: string;
  elapsedTime: string;
  score: string;
  peakDps: string;
  materials: string;
  hp: string;
  xp: string;
  level: string;
  enemies: string;
  boss: string;
  elite: string;
  globalLeaderboard: string;
  personalBest: string;
  rank: string;
  player: string;
  character: string;
  allCharacters: string;
  allDangers: string;
  noEntries: string;
  cloudSynced: string;
  cloudOffline: string;
  loading: string;
  errorRetry: string;
  touchMoveHint: string;
  keyboardHint: string;
  weaponSlotsFull: string;
  hpCurrencyHint: string;
  notEnoughMaterials: string;
  maxStackReached: string;
  statPreview: string;
  weaponDamage: string;
  weaponCooldown: string;
  weaponRange: string;
  weaponCrit: string;
  weaponKnockback: string;
  weaponScaling: string;
  weaponCategoryMelee: string;
  weaponCategoryRanged: string;
  active: string;
  inactive: string;
  unlockedToast: string;
  muteAll: string;
  unmuteAll: string;
  endlessWaveLabel: string;
  savedMaterialsLabel: string;
  autoSaveNote: string;
  close: string;
  confirm: string;
  cancel: string;
}

export interface StatText {
  label: string;
  short: string;
  tooltip: string;
  isPercent?: boolean;
}

export interface TranslationDict {
  locale: Locale;
  ui: UiStrings;
  stats: Record<StatKey, StatText>;
  weaponClasses: Record<WeaponClass, LocalizedText>;
  characters: Record<CharacterId, CharacterText>;
  weapons: Record<WeaponId, LocalizedText>;
  items: Record<ItemId, LocalizedText>;
  enemies: Record<AnyEnemyId, LocalizedText>;
  dangers: Record<DangerLevel, DangerText>;
  achievements: Record<string, AchievementText>;
  tooltips: Record<string, string>;
}

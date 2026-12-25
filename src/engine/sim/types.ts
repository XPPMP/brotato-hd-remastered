/**
 * Shared simulation, content catalog, and rendering contracts for Brotato HD Remastered.
 * All canonical asset IDs match the atlas keys produced by art-director.
 */

export const STAT_KEYS = [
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
  'range',
  'armor',
  'dodge',
  'speed',
  'luck',
  'harvesting',
  'curse',
] as const;

export type StatKey = (typeof STAT_KEYS)[number];
export type Stats = Record<StatKey, number>;
export type StatModifiers = Partial<Stats>;

export type WeaponCategory = 'melee' | 'ranged';

export const WEAPON_CLASSES = [
  'precise',
  'gun',
  'blunt',
  'blade',
  'unarmed',
  'elemental',
  'ethereal',
  'tool',
  'medical',
  'explosive',
  'support',
  'primitive',
  'heavy',
  'medieval',
] as const;

export type WeaponClass = (typeof WEAPON_CLASSES)[number];

export type Tier = 1 | 2 | 3 | 4;

export type CosmeticSlot = 'head' | 'eyes' | 'face' | 'body' | 'back' | 'orbit';

export type RunPhase =
  | 'TITLE'
  | 'SETUP'
  | 'COMBAT'
  | 'CRATE_OPEN'
  | 'LEVEL_UP'
  | 'SHOP'
  | 'PAUSED'
  | 'VICTORY'
  | 'DEFEAT';

export type AimMode = 'auto' | 'manual';

export type DangerLevel = 0 | 1 | 2 | 3 | 4 | 5;

/* -------------------------------------------------------------------------- */
/* Canonical Asset IDs                                                        */
/* -------------------------------------------------------------------------- */

export const CHARACTER_IDS = [
  'well_rounded',
  'ranger',
  'brawler',
  'crazy',
  'loud',
  'multitasker',
  'one_armed',
  'engineer',
  'demon',
  'bull',
  'ghost',
  'mage',
  'glutton',
  'renegade',
  'creature',
] as const;
export type CharacterId = (typeof CHARACTER_IDS)[number];

export const ELITE_IDS = ['rhino', 'butcher', 'monk', 'abyssal_croc'] as const;
export type EliteId = (typeof ELITE_IDS)[number];

export const BOSS_IDS = ['hive_overlord', 'abyssal_leviathan'] as const;
export type BossId = (typeof BOSS_IDS)[number];

export const ENEMY_IDS = [
  'baby_alien',
  'chaser',
  'charger',
  'spitter',
  'buffer_fly',
  'tree',
  'bruiser',
  'pursuer',
  'fin',
  'loot_alien',
  'summoner',
  'horned_tank',
  'tentacle_lurker',
  'bomber',
] as const;
export type EnemyId = (typeof ENEMY_IDS)[number];

export type AnyEnemyId = EnemyId | EliteId | BossId;

export const MELEE_WEAPON_IDS = [
  'fist',
  'knife',
  'stick',
  'wrench',
  'screwdriver',
  'scissors',
  'ghost_flint',
  'ghost_axe',
  'torch',
  'spiky_shield',
  'lightning_shiv',
  'circular_saw',
  'sword',
  'hammer',
] as const;
export type MeleeWeaponId = (typeof MELEE_WEAPON_IDS)[number];

export const RANGED_WEAPON_IDS = [
  'pistol',
  'smg',
  'shotgun',
  'double_barrel',
  'revolver',
  'laser_gun',
  'shredder',
  'rocket_launcher',
  'minigun',
  'slingshot',
  'crossbow',
  'shuriken',
  'wand',
  'taser',
  'ghost_scepter',
  'medical_gun',
] as const;
export type RangedWeaponId = (typeof RANGED_WEAPON_IDS)[number];

export const WEAPON_IDS = [...MELEE_WEAPON_IDS, ...RANGED_WEAPON_IDS] as const;
export type WeaponId = (typeof WEAPON_IDS)[number];

export const COSMETIC_IDS = [
  'sunglasses',
  'glasses',
  'headphones',
  'bandana',
  'steel_helmet',
  'royal_crown',
  'demon_horns',
  'angel_halo',
  'wizard_hat',
  'hard_hat',
  'eyepatch',
  'beanie',
  'gentle_mustache',
  'battle_scar',
  'vampire_teeth',
  'clown_nose',
  'gas_mask',
  'alien_eyes',
  'laser_visor',
  'abyssal_tentacles',
  'evil_eye',
  'bow_tie',
  'face_bandage',
  'chameleon_cloak',
  'demon_tail',
  'cyberball',
  'fairy_pet',
  'baby_elephant',
  'pirate_hat',
  'chef_hat',
  'spiky_collar',
  'cursed_aura_crown',
] as const;
export type CosmeticId = (typeof COSMETIC_IDS)[number];

export const NON_COSMETIC_ITEM_IDS = [
  'fertilizer',
  'piggy_bank',
  'coupon',
  'bag',
  'metal_detector',
  'recycling_machine',
  'tractor',
  'lemonade',
  'weird_food',
  'coffee',
  'plant',
  'metal_plate',
  'bloody_hand',
  'med_turret',
  'tardigrade',
  'scared_sausage',
  'snake',
  'ricochet',
  'giant_belt',
  'dynamite',
  'plastic_explosive',
  'spicy_sauce',
  'mouse',
  'lens',
  'hunting_trophy',
  'extra_tree',
  'turret',
  'incendiary_turret',
  'laser_turret',
  'landmine',
  'pocket_factory',
  'improved_tools',
  'lumberjack_shirt',
  'fish_hook',
  'black_flag',
  'cursed_pearl',
  'deep_pearl',
  'starfish',
  'treasure_map',
  'spyglass',
  'sunken_anchor',
] as const;
export type NonCosmeticItemId = (typeof NON_COSMETIC_ITEM_IDS)[number];

export const ITEM_IDS = [...COSMETIC_IDS, ...NON_COSMETIC_ITEM_IDS] as const;
export type ItemId = (typeof ITEM_IDS)[number];

export const PROP_IDS = [
  'ground_tile',
  'wall_tile',
  'cursed_tree',
  'material_green',
  'material_cursed',
  'fruit_consumable',
  'loot_crate',
  'turret_entity',
  'landmine_entity',
] as const;
export type PropId = (typeof PROP_IDS)[number];

export const SPRITE_KEYS = {
  charFrame: (id: CharacterId, frame: 0 | 1 | 2 | 3) => `char_${id}_f${frame}`,
  eliteFrame: (id: EliteId, frame: 0 | 1 | 2 | 3) => `elite_${id}_f${frame}`,
  bossMoveFrame: (id: BossId, frame: 0 | 1 | 2 | 3) => `boss_${id}_move_f${frame}`,
  bossAtkFrame: (id: BossId, frame: 0 | 1 | 2 | 3) => `boss_${id}_atk_f${frame}`,
  enemy: (id: EnemyId) => `enemy_${id}`,
  weapon: (id: WeaponId) => `wpn_${id}`,
  cosmetic: (id: CosmeticId) => `cos_${id}`,
  item: (id: NonCosmeticItemId) => `item_${id}`,
  prop: (id: PropId) => `prop_${id}`,
} as const;

/* -------------------------------------------------------------------------- */
/* Content Definitions                                                        */
/* -------------------------------------------------------------------------- */

export interface CharacterDef {
  id: CharacterId;
  nameKey: string;
  descKey: string;
  traitKeys: string[];
  unlockedByDefault: boolean;
  unlockAchievementId?: string;
  stats: StatModifiers;
  maxWeapons: number;
  minWeapons?: number;
  cannotBuyWeapons?: boolean;
  allowedCategories?: WeaponCategory[];
  startingWeaponIds: WeaponId[];
  startingItemIds?: ItemId[];
  statGainMultipliers?: Partial<Record<StatKey, number>>;
  damagePctMult?: number;
  enemyCountMult?: number;
  shopPriceMult?: number;
  pickupRangeMult?: number;
  freeRerollsPerWave?: number;
  hpAsCurrency?: boolean;
  explosionOnHit?: { baseDamage: number; radius: number; scaling: WeaponScaling };
  specialFlags?: Record<string, number | boolean | string>;
}

export type ScalingStatKey =
  | 'meleeDamage'
  | 'rangedDamage'
  | 'elementalDamage'
  | 'engineering'
  | 'maxHp'
  | 'armor'
  | 'attackSpeed'
  | 'range'
  | 'luck'
  | 'curse';

export type WeaponScaling = Partial<Record<ScalingStatKey, number>>;

export interface WeaponTierStats {
  damage: number;
  scaling: WeaponScaling;
  cooldown: number;
  range: number;
  critChance: number;
  critMultiplier: number;
  knockback: number;
  basePrice: number;
  projectileCount?: number;
  projectileSpeed?: number;
  pierce?: number;
  pierceDamageFalloff?: number;
  bounce?: number;
  spreadRad?: number;
  lifeStealBonus?: number;
  burnDamage?: number;
  burnDuration?: number;
  explosionRadius?: number;
  explosionDamageMult?: number;
  chainCount?: number;
  healOnHit?: number;
  stackKillDamage?: number;
  stackKillAs?: number;
  stackKillHp?: number;
  stackKillsNeeded?: number;
  isSweep?: boolean;
  arcRad?: number;
  scaleWithSameWeapon?: number;
  lifestealDisabled?: boolean;
}

export interface WeaponDef {
  id: WeaponId;
  nameKey: string;
  descKey: string;
  category: WeaponCategory;
  classes: WeaponClass[];
  tiers: Record<Tier, WeaponTierStats>;
  spriteKey: string;
  projectileStyle?:
    | 'bullet'
    | 'pellet'
    | 'laser'
    | 'rocket'
    | 'shred'
    | 'stone'
    | 'bolt'
    | 'shuriken'
    | 'orb'
    | 'lightning'
    | 'ghost'
    | 'medical';
  swingStyle?: 'thrust' | 'sweep' | 'slam' | 'spin' | 'shield';
  muzzleOffset?: number;
  specialEffectKey?: string;
  specialParams?: Record<string, number | boolean | string>;
}

export interface WeaponClassBonus {
  weaponClass: WeaponClass;
  thresholds: Array<{
    count: number;
    stats: StatModifiers;
    extra?: Record<string, number>;
  }>;
}

export interface CosmeticSpec {
  slot: CosmeticSlot;
  spriteKey: string;
  offsetX: number;
  offsetY: number;
  scale: number;
  rotation?: number;
  zOrder: number;
  anchorX?: number;
  anchorY?: number;
  orbitRadius?: number;
  orbitSpeed?: number;
}

export type StructureKind =
  | 'turret'
  | 'incendiary_turret'
  | 'laser_turret'
  | 'med_turret'
  | 'landmine';

export type ItemTag =
  | 'economy'
  | 'healing'
  | 'damage'
  | 'defense'
  | 'engineering'
  | 'elemental'
  | 'explosion'
  | 'curse'
  | 'luck'
  | 'speed'
  | 'crit'
  | 'harvesting'
  | 'pickup'
  | 'structure';

export interface ItemDef {
  id: ItemId;
  nameKey: string;
  descKey: string;
  tier: Tier;
  basePrice: number;
  maxStack?: number;
  isUnique?: boolean;
  stats: StatModifiers;
  tags: ItemTag[];
  spriteKey: string;
  cosmetic?: CosmeticSpec;
  grantsStructure?: StructureKind;
  cursedEligible?: boolean;
  effectKey?: string;
  effectParams?: Record<string, number | boolean | string>;
}

export type EnemyBehavior =
  | 'chase'
  | 'charge'
  | 'spit'
  | 'buffer'
  | 'tree'
  | 'loot'
  | 'summon'
  | 'bomber'
  | 'lurk'
  | 'fin'
  | 'elite_rhino'
  | 'elite_butcher'
  | 'elite_monk'
  | 'elite_croc'
  | 'boss_hive'
  | 'boss_leviathan';

export interface EnemyDef {
  id: AnyEnemyId;
  nameKey: string;
  kind: 'enemy' | 'elite' | 'boss' | 'tree';
  behavior: EnemyBehavior;
  baseHp: number;
  hpPerWave: number;
  baseDamage: number;
  damagePerWave: number;
  speed: number;
  radius: number;
  xpValue: number;
  materialDrop: number;
  materialDropMax?: number;
  scoreValue: number;
  spriteKey: string;
  knockbackResist: number;
  isRanged?: boolean;
  projectileSpeed?: number;
  attackCooldown?: number;
  telegraphDuration?: number;
  dashSpeed?: number;
  dashDuration?: number;
  minWave?: number;
  maxWave?: number;
  spawnWeight?: number;
  curseEligible?: boolean;
}

export interface WaveSpawnEntry {
  enemyId: AnyEnemyId;
  weight: number;
  minTimeSec?: number;
  maxTimeSec?: number;
  maxCount?: number;
  groupSize?: [number, number];
}

export interface WaveScheduleEntry {
  wave: number;
  durationSec: number;
  spawnIntervalSec: number;
  spawns: WaveSpawnEntry[];
  eliteSpawn?: { enemyId: EliteId; atSec: number };
  bossSpawns?: Array<{ enemyId: BossId; atSec: number }>;
  isEndless?: boolean;
}

export interface DangerConfig {
  level: DangerLevel;
  nameKey: string;
  descKey: string;
  enemyHpMult: number;
  enemyDamageMult: number;
  enemySpeedMult: number;
  enemyCountMult: number;
  eliteWaves: number[];
  extraBossWaves?: number[];
  cursedEnemyChance: number;
  cursedItemBonus: number;
  scoreMult: number;
  unlockedByDefault: boolean;
  unlockAchievementId?: string;
}

export interface AchievementDef {
  id: string;
  nameKey: string;
  descKey: string;
  icon: string;
  conditionKey: string;
  targetValue?: number;
  unlocksCharacterId?: CharacterId;
  unlocksItemId?: ItemId;
  unlocksDanger?: DangerLevel;
}

/* -------------------------------------------------------------------------- */
/* Runtime Entities & State                                                   */
/* -------------------------------------------------------------------------- */

export interface WeaponInstance {
  uid: number;
  defId: WeaponId;
  tier: Tier;
  cursed: boolean;
  curseMult: number;
  cooldownTimer: number;
  swingProgress: number;
  aimAngle: number;
  targetX: number;
  targetY: number;
  stackBonusDamage: number;
  stackBonusAs: number;
  stackBonusHp: number;
  killCounter?: number;
  recoil?: number;
  orbitAngle?: number;
  orbitX?: number;
  orbitY?: number;
  hitEnemyIds?: number[];
}

export interface OwnedItemInstance {
  uid: number;
  defId: ItemId;
  cursed: boolean;
  curseMult: number;
  count: number;
}

export interface ShopSlot {
  index: number;
  kind: 'weapon' | 'item';
  defId: WeaponId | ItemId;
  tier: Tier;
  price: number;
  cursed: boolean;
  curseMult: number;
  locked: boolean;
  purchased: boolean;
}

export interface LevelUpOffer {
  uid: number;
  stat: StatKey;
  tier: Tier;
  amount: number;
  iconKey?: string;
}

export interface CrateOffer {
  uid: number;
  kind: 'crate' | 'elite_crate';
  itemDefId: ItemId;
  tier: Tier;
  cursed: boolean;
  curseMult: number;
  recycleValue: number;
}

export interface StatDeltaPreview {
  stat: StatKey;
  before: number;
  after: number;
  delta: number;
}

export interface PlayerState {
  characterId: CharacterId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  radius: number;
  hp: number;
  maxHp: number;
  shieldCharges: number;
  invulnTimer: number;
  hitFlashTimer: number;
  regenAccumulator: number;
  level: number;
  xp: number;
  xpToNext: number;
  pendingLevelUps: number;
  materials: number;
  savedMaterials: number;
  pendingCrates: number;
  pendingEliteCrates: number;
  maxWeapons: number;
  weapons: WeaponInstance[];
  items: OwnedItemInstance[];
  baseStats: Stats;
  computedStats: Stats;
  classCounts: Partial<Record<WeaponClass, number>>;
  activeClassBonuses: Partial<Record<WeaponClass, StatModifiers>>;
  walkTime: number;
  walkFrame: 0 | 1 | 2 | 3;
  squashX: number;
  squashY: number;
  lastDamageTime: number;
  killsThisWave: number;
  totalKills: number;
  damageTakenThisWave: number;
  rerollsUsedThisWave: number;
  freeRerollsLeft: number;
  curseCount: number;
}

export interface EnemyEntity {
  uid: number;
  defId: AnyEnemyId;
  kind: 'enemy' | 'elite' | 'boss' | 'tree';
  behavior: EnemyBehavior;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  cursed: boolean;
  curseMult: number;
  facing: number;
  hitFlashTimer: number;
  knockbackX: number;
  knockbackY: number;
  burnTimer: number;
  burnDps: number;
  burnTickAccum: number;
  slowTimer: number;
  slowFactor: number;
  state: 'move' | 'telegraph' | 'attack' | 'recover' | 'spawn';
  stateTimer: number;
  attackCooldown: number;
  aimAngle: number;
  targetX: number;
  targetY: number;
  buffedByTimer: number;
  animTime: number;
  animFrame: 0 | 1 | 2 | 3;
  xpValue: number;
  materialDrop: number;
  scoreValue: number;
  phase: number;
  patternIndex: number;
  isSummoned?: boolean;
}

export interface ProjectileEntity {
  uid: number;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  crit: boolean;
  knockback: number;
  life: number;
  maxLife: number;
  pierceLeft: number;
  pierceDamageFalloff?: number;
  bounceLeft: number;
  chainLeft: number;
  hitEnemyIds: number[];
  color: number;
  style: NonNullable<WeaponDef['projectileStyle']> | 'enemy_orb' | 'enemy_shard' | 'boss_wave';
  rotation: number;
  isElemental?: boolean;
  burnDamage?: number;
  burnDuration?: number;
  explosionRadius?: number;
  explosionDamageMult?: number;
  lifeStealBonus?: number;
  weaponUid?: number;
  weaponDefId?: WeaponId;
  cursed?: boolean;
}

export type PickupKind =
  | 'material'
  | 'material_cursed'
  | 'fruit'
  | 'crate'
  | 'elite_crate'
  | 'gold_bag';

export interface PickupEntity {
  uid: number;
  kind: PickupKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  value: number;
  magnetized: boolean;
  cursed?: boolean;
  life: number;
  bobPhase: number;
}

export interface StructureEntity {
  uid: number;
  kind: StructureKind;
  x: number;
  y: number;
  radius: number;
  cooldown: number;
  aimAngle: number;
  range: number;
  damage: number;
  life: number;
  maxLife: number;
  triggered?: boolean;
  pulseTimer: number;
  cursed?: boolean;
}

export type HazardKind =
  | 'telegraph_line'
  | 'telegraph_circle'
  | 'acid_pool'
  | 'fire_pool'
  | 'explosion'
  | 'tentacle_slam'
  | 'shockwave'
  | 'lightning_arc';

export interface HazardEntity {
  uid: number;
  kind: HazardKind;
  x: number;
  y: number;
  targetX?: number;
  targetY?: number;
  radius: number;
  width?: number;
  angle?: number;
  timer: number;
  maxTimer: number;
  damage: number;
  fromPlayer: boolean;
  triggered?: boolean;
  tickAccum?: number;
  color?: number;
}

export interface SpawnIndicator {
  uid: number;
  defId: AnyEnemyId;
  kind: 'enemy' | 'elite' | 'boss' | 'tree';
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
  radius: number;
  cursed: boolean;
}

export interface ParticleEvent {
  kind:
    | 'hit'
    | 'crit'
    | 'blood'
    | 'dust'
    | 'explosion'
    | 'heal'
    | 'level_up'
    | 'curse'
    | 'coin'
    | 'muzzle'
    | 'slash'
    | 'lightning'
    | 'burn'
    | 'smoke';
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  color: number;
  size?: number;
  count?: number;
  angle?: number;
  spread?: number;
  life?: number;
}

export interface DamageNumberEvent {
  x: number;
  y: number;
  value: number;
  kind: 'normal' | 'crit' | 'heal' | 'dodge' | 'burn' | 'curse' | 'gold' | 'player_hit';
  life?: number;
  text?: string;
}

export interface AudioEvent {
  type: 'sfx' | 'music';
  id: string;
  volume?: number;
  pitch?: number;
  pan?: number;
}

export interface RunTelemetry {
  damageDealt: number;
  damageTaken: number;
  enemiesKilled: number;
  elitesKilled: number;
  bossesKilled: number;
  critsLanded: number;
  dodges: number;
  fruitsEaten: number;
  cratesOpened: number;
  materialsCollected: number;
  materialsSpent: number;
  cursedItemsBought: number;
  weaponsCombined: number;
  rerollsUsed: number;
  wavesCleared: number;
  highestWave: number;
  elapsedSec: number;
  score: number;
  peakDps: number;
}

export interface BossHudInfo {
  uid: number;
  defId: AnyEnemyId;
  nameKey: string;
  hp: number;
  maxHp: number;
  kind: 'elite' | 'boss';
  cursed: boolean;
}

export interface HudSnapshot {
  phase: RunPhase;
  characterId: CharacterId;
  dangerLevel: DangerLevel;
  seed: number;
  wave: number;
  maxWaves: number;
  isEndless: boolean;
  waveTimer: number;
  waveDuration: number;
  hp: number;
  maxHp: number;
  shieldCharges: number;
  level: number;
  xp: number;
  xpToNext: number;
  pendingLevelUps: number;
  materials: number;
  savedMaterials: number;
  pendingCrates: number;
  pendingEliteCrates: number;
  enemyCount: number;
  bosses: BossHudInfo[];
  score: number;
  kills: number;
  aimMode: AimMode;
  stats: Stats;
  weapons: WeaponInstance[];
  maxWeapons: number;
  items: OwnedItemInstance[];
  classCounts: Partial<Record<WeaponClass, number>>;
  activeClassBonuses: Partial<Record<WeaponClass, StatModifiers>>;
  shopSlots: ShopSlot[];
  shopRerollCost: number;
  freeRerollsLeft: number;
  levelUpOffers: LevelUpOffer[];
  crateOffer: CrateOffer | null;
  canCombineCount: number;
  telemetry: RunTelemetry;
  newlyUnlockedAchievements: string[];
  isMuted: boolean;
}

export interface SimInput {
  moveX: number;
  moveY: number;
  aimX: number;
  aimY: number;
  aimMode: AimMode;
  aimActive: boolean;
  pausePressed?: boolean;
}

export interface SimState {
  phase: RunPhase;
  previousPhase: RunPhase;
  seed: number;
  rngState: number;
  tickCount: number;
  timeSec: number;
  dangerLevel: DangerLevel;
  characterId: CharacterId;
  wave: number;
  maxWaves: number;
  isEndless: boolean;
  waveTimer: number;
  waveDuration: number;
  spawnTimer: number;
  treeSpawnTimer: number;
  arenaWidth: number;
  arenaHeight: number;
  player: PlayerState;
  enemies: EnemyEntity[];
  projectiles: ProjectileEntity[];
  pickups: PickupEntity[];
  structures: StructureEntity[];
  hazards: HazardEntity[];
  spawnIndicators: SpawnIndicator[];
  shopSlots: ShopSlot[];
  shopRerollCount: number;
  shopRerollCost: number;
  levelUpOffers: LevelUpOffer[];
  crateOffer: CrateOffer | null;
  particleQueue: ParticleEvent[];
  damageNumberQueue: DamageNumberEvent[];
  audioQueue: AudioEvent[];
  telemetry: RunTelemetry;
  nextUid: number;
  hitstopTimer: number;
  screenShake: number;
  aimMode: AimMode;
  eliteSpawnedThisWave: boolean;
  bossesSpawnedThisWave: boolean;
  unlockedAchievementIds: string[];
  newlyUnlockedAchievements: string[];
  isMuted: boolean;
  lastDpsSampleTime: number;
  dpsWindowDamage: number;
}

import type {
  AchievementDef,
  CharacterDef,
  DangerConfig,
  EnemyDef,
  ItemDef,
  OwnedItemInstance,
  StatKey,
  StatModifiers,
  Stats,
  WaveScheduleEntry,
  WeaponClass,
  WeaponClassBonus,
  WeaponDef,
  WeaponInstance,
} from './types';
import { STAT_KEYS } from './types';

export interface SimCatalog {
  characters: Record<string, CharacterDef>;
  weapons: Record<string, WeaponDef>;
  weaponList: WeaponDef[];
  weaponClassBonuses: WeaponClassBonus[];
  items: Record<string, ItemDef>;
  itemList: ItemDef[];
  enemies: Record<string, EnemyDef>;
  dangerConfigs: DangerConfig[];
  waveSchedules: WaveScheduleEntry[];
  achievements: AchievementDef[];
}

export const FIXED_DT = 1 / 60;
export const ARENA_WIDTH = 2400;
export const ARENA_HEIGHT = 1600;
export const WALL_MARGIN = 48;
export const BASE_PLAYER_SPEED = 320;
export const BASE_PICKUP_RANGE = 115;
export const LIFE_STEAL_CAP_PER_SEC = 10;
export const MAX_WAVES = 20;

export function createZeroStats(): Stats {
  return {
    maxHp: 0,
    hpRegen: 0,
    lifeSteal: 0,
    damagePct: 0,
    meleeDamage: 0,
    rangedDamage: 0,
    elementalDamage: 0,
    attackSpeed: 0,
    critChance: 0,
    engineering: 0,
    range: 0,
    armor: 0,
    dodge: 0,
    speed: 0,
    luck: 0,
    harvesting: 0,
    curse: 0,
  };
}

export function cloneStats(src: Stats): Stats {
  return {
    maxHp: src.maxHp,
    hpRegen: src.hpRegen,
    lifeSteal: src.lifeSteal,
    damagePct: src.damagePct,
    meleeDamage: src.meleeDamage,
    rangedDamage: src.rangedDamage,
    elementalDamage: src.elementalDamage,
    attackSpeed: src.attackSpeed,
    critChance: src.critChance,
    engineering: src.engineering,
    range: src.range,
    armor: src.armor,
    dodge: src.dodge,
    speed: src.speed,
    luck: src.luck,
    harvesting: src.harvesting,
    curse: src.curse,
  };
}

export function createStatsFromModifiers(mods: StatModifiers): Stats {
  const s = createZeroStats();
  for (let i = 0; i < STAT_KEYS.length; i++) {
    const k = STAT_KEYS[i];
    const v = mods[k];
    if (v !== undefined) s[k] = v;
  }
  return s;
}

export function addModifiers(target: Stats, mods: StatModifiers, mult = 1): void {
  for (let i = 0; i < STAT_KEYS.length; i++) {
    const k = STAT_KEYS[i];
    const v = mods[k];
    if (v !== undefined && v !== 0) {
      target[k] += v > 0 ? v * mult : v;
    }
  }
}

export function addModifiedStatDelta(
  charDef: CharacterDef,
  stat: StatKey,
  delta: number,
  target: Stats
): void {
  if (delta === 0) return;
  let mult = 1;
  if (charDef.statGainMultipliers && charDef.statGainMultipliers[stat] !== undefined) {
    mult = charDef.statGainMultipliers[stat] as number;
  } else if (stat === 'damagePct' && charDef.damagePctMult !== undefined) {
    mult = charDef.damagePctMult;
  }
  target[stat] += delta > 0 ? delta * mult : delta;
}

export function getDodgeCap(charDef: CharacterDef): number {
  const flagCap = charDef.specialFlags?.dodgeCap;
  if (typeof flagCap === 'number' && Number.isFinite(flagCap)) {
    return flagCap;
  }
  return charDef.id === 'ghost' ? 90 : 60;
}

export function characterUsesHpCurrency(charDef: CharacterDef): boolean {
  return Boolean(charDef.hpAsCurrency || charDef.specialFlags?.shopUsesMaxHp);
}

export function characterMaterialsToHpRatio(charDef: CharacterDef): number {
  const ratio = charDef.specialFlags?.materialsToHpRatio;
  if (typeof ratio === 'number' && Number.isFinite(ratio)) return ratio;
  return charDef.id === 'demon' ? 0.5 : 0;
}

export function characterExplodesOnHit(charDef: CharacterDef): boolean {
  return Boolean(charDef.explosionOnHit || charDef.specialFlags?.explodeOnHit);
}

/**
 * Brotato armor curve:
 * - Positive armor: damage multiplier = 15 / (15 + armor)
 * - Negative armor (including Ghost -100): 1 + min(2.0, -armor / 15) (capped at 3.0x damage, no div/0)
 */
export function calculateArmorMultiplier(armor: number): number {
  return armor >= 0 ? 15 / (15 + armor) : 1 + Math.min(2.0, -armor / 15);
}

/**
 * Seconds between 1-HP ticks from HP Regeneration.
 */
export function calculateRegenInterval(hpRegen: number): number {
  return hpRegen <= 0 ? Infinity : 5 / (1 + (hpRegen - 1) / 2.25);
}

/**
 * Weapon attack cooldown adjusted by Attack Speed percentage.
 */
export function calculateAttackCooldown(baseCd: number, attackSpeed: number): number {
  return attackSpeed >= 0
    ? baseCd / (1 + attackSpeed / 100)
    : baseCd * (1 + Math.abs(attackSpeed) / 100);
}

/**
 * Effective dodge percentage clamped between 0 and character cap (60 default, 90 Ghost).
 */
export function effectiveDodge(rawDodge: number, cap: number): number {
  return Math.max(0, Math.min(cap, rawDodge));
}

export function calculateXpToNext(level: number): number {
  return (level + 3) * (level + 3);
}

export function calculateMoveSpeed(speedPct: number): number {
  return BASE_PLAYER_SPEED * Math.max(0.25, 1 + speedPct / 100);
}

/**
 * End-of-wave Harvesting update:
 * - Waves 1..20: grows by +5% (+8% per Crown), rounding up for positive harvesting.
 * - Endless Waves 21+: decays by -20% per wave for positive harvesting.
 */
export function calculateNextHarvesting(
  currentHarvesting: number,
  clearedWave: number,
  crownCount: number
): number {
  if (currentHarvesting <= 0) return currentHarvesting;
  if (clearedWave < 20) {
    const growth = 0.05 + 0.08 * Math.max(0, crownCount);
    return Math.ceil(currentHarvesting * (1 + growth));
  }
  return Math.max(0, Math.floor(currentHarvesting * 0.8));
}

/**
 * Deterministic PRNG (Mulberry32 step) mutating `state.rngState` in place.
 */
export function nextRandom(state: { rngState: number }): number {
  let t = (state.rngState = (state.rngState + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randRange(state: { rngState: number }, min: number, max: number): number {
  return min + (max - min) * nextRandom(state);
}

export function randInt(state: { rngState: number }, min: number, max: number): number {
  return min + Math.floor(nextRandom(state) * (max - min + 1));
}

/**
 * Rolls a curse multiplier in [1.3, 2.1] deterministically.
 */
export function rollCurseMultiplier(state: { rngState: number }): number {
  return Number((1.3 + nextRandom(state) * 0.8).toFixed(2));
}

/**
 * Zero-allocation rolling 1.0-second Life Steal cap tracker (max 10 HP/s).
 */
export class LifeStealTracker {
  private readonly buckets = new Float32Array(60);
  private head = 0;
  private windowSum = 0;
  readonly capPerSec: number;

  constructor(capPerSec = LIFE_STEAL_CAP_PER_SEC) {
    this.capPerSec = capPerSec;
  }

  reset(): void {
    this.buckets.fill(0);
    this.head = 0;
    this.windowSum = 0;
  }

  advanceTick(): void {
    this.head = (this.head + 1) % 60;
    this.windowSum -= this.buckets[this.head];
    if (this.windowSum < 0) this.windowSum = 0;
    this.buckets[this.head] = 0;
  }

  trySteal(amount: number): number {
    if (amount <= 0) return 0;
    const remaining = this.capPerSec - this.windowSum;
    if (remaining <= 0) return 0;
    const granted = amount < remaining ? amount : remaining;
    this.buckets[this.head] += granted;
    this.windowSum += granted;
    return granted;
  }

  getCurrentWindowTotal(): number {
    return this.windowSum;
  }
}

export interface WeaponClassComputation {
  classCounts: Partial<Record<WeaponClass, number>>;
  activeClassBonuses: Partial<Record<WeaponClass, StatModifiers>>;
  bonusStats: Stats;
}

export function computeWeaponClassBonuses(
  weapons: readonly WeaponInstance[],
  weaponDefs: Record<string, WeaponDef>,
  bonusDefs: readonly WeaponClassBonus[]
): WeaponClassComputation {
  const classCounts: Partial<Record<WeaponClass, number>> = {};
  for (let i = 0; i < weapons.length; i++) {
    const def = weaponDefs[weapons[i].defId];
    if (!def) continue;
    for (let j = 0; j < def.classes.length; j++) {
      const cls = def.classes[j];
      classCounts[cls] = (classCounts[cls] ?? 0) + 1;
    }
  }

  const activeClassBonuses: Partial<Record<WeaponClass, StatModifiers>> = {};
  const bonusStats = createZeroStats();

  for (let i = 0; i < bonusDefs.length; i++) {
    const def = bonusDefs[i];
    const count = classCounts[def.weaponClass] ?? 0;
    if (count < 2) continue;
    let best: StatModifiers | null = null;
    let bestThreshold = 0;
    for (let j = 0; j < def.thresholds.length; j++) {
      const t = def.thresholds[j];
      if (t.count <= count && t.count >= bestThreshold) {
        bestThreshold = t.count;
        best = t.stats;
      }
    }
    if (best) {
      activeClassBonuses[def.weaponClass] = best;
      addModifiers(bonusStats, best, 1);
    }
  }

  return { classCounts, activeClassBonuses, bonusStats };
}

export interface ComputePlayerStatsInput {
  charDef: CharacterDef;
  baseStats: Stats;
  weapons: readonly WeaponInstance[];
  items: readonly OwnedItemInstance[];
  weaponDefs: Record<string, WeaponDef>;
  itemDefs: Record<string, ItemDef>;
  weaponClassBonuses: readonly WeaponClassBonus[];
}

export interface ComputePlayerStatsResult {
  stats: Stats;
  classCounts: Partial<Record<WeaponClass, number>>;
  activeClassBonuses: Partial<Record<WeaponClass, StatModifiers>>;
  maxWeapons: number;
  dodgeCap: number;
  curseCount: number;
}

export function getItemCount(items: readonly OwnedItemInstance[], defId: string): number {
  let total = 0;
  for (let i = 0; i < items.length; i++) {
    if (items[i].defId === defId) total += items[i].count;
  }
  return total;
}

export function computePlayerStats(input: ComputePlayerStatsInput): ComputePlayerStatsResult {
  const { charDef, baseStats, weapons, items, weaponDefs, itemDefs, weaponClassBonuses } = input;
  const stats = cloneStats(baseStats);

  // 1. Weapon class set bonuses (2..6)
  const { classCounts, activeClassBonuses, bonusStats } = computeWeaponClassBonuses(
    weapons,
    weaponDefs,
    weaponClassBonuses
  );
  for (let i = 0; i < STAT_KEYS.length; i++) {
    const k = STAT_KEYS[i];
    if (bonusStats[k] !== 0) {
      addModifiedStatDelta(charDef, k, bonusStats[k], stats);
    }
  }

  // 2. Owned items (with cursed multiplier on positive stats)
  let curseCount = 0;
  const uniqueTier1Ids = new Set<string>();
  let bloodyHandCount = 0;
  let fairyCount = 0;
  let deepPearlCount = 0;
  let cursedPearlCount = 0;
  let cursedCrownCount = 0;
  let sunkenAnchorCount = 0;

  for (let i = 0; i < items.length; i++) {
    const inst = items[i];
    if (inst.count <= 0) continue;
    const def = itemDefs[inst.defId];
    if (!def) continue;

    if (inst.cursed) curseCount += inst.count;
    if (def.tier === 1) uniqueTier1Ids.add(def.id);
    if (inst.defId === 'bloody_hand') bloodyHandCount += inst.count;
    if (inst.defId === 'fairy_pet') fairyCount += inst.count;
    if (inst.defId === 'deep_pearl') deepPearlCount += inst.count;
    if (inst.defId === 'cursed_pearl') cursedPearlCount += inst.count;
    if (inst.defId === 'cursed_aura_crown') cursedCrownCount += inst.count;
    if (inst.defId === 'sunken_anchor') sunkenAnchorCount += inst.count;

    const cMult = inst.cursed ? Math.max(1.3, Math.min(2.1, inst.curseMult || 1.5)) : 1;
    for (let j = 0; j < STAT_KEYS.length; j++) {
      const k = STAT_KEYS[j];
      const val = def.stats[k];
      if (val !== undefined && val !== 0) {
        const scaled = val > 0 ? val * cMult * inst.count : val * inst.count;
        addModifiedStatDelta(charDef, k, scaled, stats);
      }
    }
  }

  // 3. Cursed weapons count + Multitasker per-weapon damage penalty
  for (let i = 0; i < weapons.length; i++) {
    if (weapons[i].cursed) curseCount += 1;
  }

  if (charDef.id === 'multitasker') {
    const penaltyPerWpn =
      typeof charDef.specialFlags?.damagePctPerWeapon === 'number'
        ? charDef.specialFlags.damagePctPerWeapon
        : -5;
    stats.damagePct += penaltyPerWpn * weapons.length;
  }

  // 4. Dynamic scalings
  // Renegade: +10% damage per unique Tier I item
  if (charDef.id === 'renegade') {
    const perUnique =
      typeof charDef.specialFlags?.damagePctPerUniqueTier1 === 'number'
        ? charDef.specialFlags.damagePctPerUniqueTier1
        : typeof charDef.specialFlags?.uniqueTier1DmgPct === 'number'
          ? charDef.specialFlags.uniqueTier1DmgPct
          : 10;
    addModifiedStatDelta(charDef, 'damagePct', uniqueTier1Ids.size * perUnique, stats);
  }

  // Fairy pet: +1 HP regen per unique Tier I item (from items.ts effectParams)
  if (fairyCount > 0) {
    const perTier1 =
      typeof itemDefs.fairy_pet?.effectParams?.regenPerUniqueTier1 === 'number'
        ? itemDefs.fairy_pet.effectParams.regenPerUniqueTier1
        : 1;
    addModifiedStatDelta(charDef, 'hpRegen', uniqueTier1Ids.size * perTier1 * fairyCount, stats);
  }

  // Bloody Hand: +2% damage per 1% Life Steal (positive only)
  if (bloodyHandCount > 0 && stats.lifeSteal > 0) {
    const dmgPerLs =
      typeof itemDefs.bloody_hand?.effectParams?.dmgPctPerLifeSteal === 'number'
        ? itemDefs.bloody_hand.effectParams.dmgPctPerLifeSteal
        : 2;
    addModifiedStatDelta(
      charDef,
      'damagePct',
      Math.floor(stats.lifeSteal) * dmgPerLs * bloodyHandCount,
      stats
    );
  }

  // Deep Pearl: +0.5% damage per Luck (from items.ts effectParams)
  if (deepPearlCount > 0 && stats.luck > 0) {
    const perLuck =
      typeof itemDefs.deep_pearl?.effectParams?.dmgPctPerLuck === 'number'
        ? itemDefs.deep_pearl.effectParams.dmgPctPerLuck
        : 0.5;
    addModifiedStatDelta(
      charDef,
      'damagePct',
      Math.floor(stats.luck * perLuck) * deepPearlCount,
      stats
    );
  }

  // Cursed Pearl: +0.25% damage per Luck (or fallback Curse)
  if (cursedPearlCount > 0 && stats.luck > 0) {
    const perLuck =
      typeof itemDefs.cursed_pearl?.effectParams?.dmgPctPerLuck === 'number'
        ? itemDefs.cursed_pearl.effectParams.dmgPctPerLuck
        : 0.25;
    addModifiedStatDelta(
      charDef,
      'damagePct',
      Math.floor(stats.luck * perLuck) * cursedPearlCount,
      stats
    );
  }

  // Cursed Aura Crown: +0.5% damage per Curse
  if (cursedCrownCount > 0 && stats.curse > 0) {
    const perCurse =
      typeof itemDefs.cursed_aura_crown?.effectParams?.auraDamagePctPerCurse === 'number'
        ? itemDefs.cursed_aura_crown.effectParams.auraDamagePctPerCurse
        : 0.5;
    addModifiedStatDelta(
      charDef,
      'damagePct',
      Math.floor(stats.curse * perCurse) * cursedCrownCount,
      stats
    );
  }

  // Sunken Anchor: +1% damage per Armor (positive only)
  if (sunkenAnchorCount > 0 && stats.armor > 0) {
    const perArmor =
      typeof itemDefs.sunken_anchor?.effectParams?.damagePctPerArmor === 'number'
        ? itemDefs.sunken_anchor.effectParams.damagePctPerArmor
        : 1;
    addModifiedStatDelta(
      charDef,
      'damagePct',
      Math.floor(stats.armor * perArmor) * sunkenAnchorCount,
      stats
    );
  }

  // Creature: +1% damage per 1 Curse (positive only)
  if (charDef.id === 'creature' && stats.curse > 0) {
    const perCurse =
      typeof charDef.specialFlags?.damagePctPerCurse === 'number'
        ? charDef.specialFlags.damagePctPerCurse
        : typeof charDef.specialFlags?.dmgPerCursePct === 'number'
          ? charDef.specialFlags.dmgPerCursePct
          : 1;
    addModifiedStatDelta(charDef, 'damagePct', Math.floor(stats.curse) * perCurse, stats);
  }

  // Round display stats cleanly and enforce minimum invariants
  stats.maxHp = Math.max(1, Math.round(stats.maxHp));
  stats.hpRegen = Math.round(stats.hpRegen);
  stats.lifeSteal = Math.round(stats.lifeSteal);
  stats.damagePct = Math.round(stats.damagePct);
  stats.meleeDamage = Math.round(stats.meleeDamage);
  stats.rangedDamage = Math.round(stats.rangedDamage);
  stats.elementalDamage = Math.round(stats.elementalDamage);
  stats.attackSpeed = Math.round(stats.attackSpeed);
  stats.critChance = Math.round(stats.critChance);
  stats.engineering = Math.round(stats.engineering);
  stats.range = Math.round(stats.range);
  stats.armor = Math.round(stats.armor);
  stats.dodge = Math.round(stats.dodge);
  stats.speed = Math.round(stats.speed);
  stats.luck = Math.round(stats.luck);
  stats.harvesting = Math.round(stats.harvesting);
  stats.curse = Math.max(0, Math.round(stats.curse));

  return {
    stats,
    classCounts,
    activeClassBonuses,
    maxWeapons: charDef.maxWeapons,
    dodgeCap: getDodgeCap(charDef),
    curseCount,
  };
}

export function getStatDisplayValue(stats: Stats, key: StatKey, dodgeCap: number): number {
  if (key === 'dodge') return effectiveDodge(stats.dodge, dodgeCap);
  return stats[key];
}

export function computeWeaponDamage(
  weapon: WeaponInstance,
  weaponDef: WeaponDef,
  stats: Stats,
  allWeapons: readonly WeaponInstance[],
  charDef: CharacterDef
): number {
  const tierStats = weaponDef.tiers[weapon.tier];
  let base = tierStats.damage;

  // Curse multiplier boosts weapon base damage
  const curseMult = weapon.cursed ? Math.max(1.3, Math.min(2.1, weapon.curseMult || 1.5)) : 1;
  base *= curseMult;

  // Stick / scaleWithSameWeapon bonus (counts other copies of same weapon)
  if (tierStats.scaleWithSameWeapon && tierStats.scaleWithSameWeapon > 0) {
    let sameCount = 0;
    for (let i = 0; i < allWeapons.length; i++) {
      if (allWeapons[i].defId === weapon.defId) sameCount++;
    }
    base += Math.max(0, sameCount - 1) * tierStats.scaleWithSameWeapon;
  }

  // Stat scaling contributions
  const sc = tierStats.scaling;
  if (sc.meleeDamage) base += stats.meleeDamage * sc.meleeDamage;
  if (sc.rangedDamage) base += stats.rangedDamage * sc.rangedDamage;
  if (sc.elementalDamage) base += stats.elementalDamage * sc.elementalDamage;
  if (sc.engineering) base += stats.engineering * sc.engineering;
  if (sc.maxHp) base += stats.maxHp * sc.maxHp;
  if (sc.armor) base += stats.armor * sc.armor;
  if (sc.attackSpeed) base += stats.attackSpeed * sc.attackSpeed;
  if (sc.range) base += stats.range * sc.range;
  if (sc.luck) base += stats.luck * sc.luck;
  if (sc.curse) base += stats.curse * sc.curse;

  // Apply Damage% multiplier (floor at 10% so negative damagePct doesn't invert damage)
  const pctMult = Math.max(0.1, 1 + stats.damagePct / 100);
  // Subtle character bonus if special flag applies
  const weaponBonus =
    charDef.id === 'creature' && weapon.cursed ? 1 : 1;

  return Math.max(1, base * pctMult * weaponBonus);
}

export function computeWeaponRange(
  weapon: WeaponInstance,
  weaponDef: WeaponDef,
  stats: Stats,
  charDef: CharacterDef
): number {
  const tierStats = weaponDef.tiers[weapon.tier];
  const statBonus = weaponDef.category === 'melee' ? stats.range * 0.5 : stats.range;
  let range = Math.max(60, tierStats.range + statBonus);
  if (charDef.id === 'creature' && weapon.cursed) {
    const pct = charDef.specialFlags?.cursedWeaponRangePct;
    const mult =
      typeof charDef.specialFlags?.cursedWeaponRangeMult === 'number'
        ? charDef.specialFlags.cursedWeaponRangeMult
        : typeof pct === 'number'
          ? 1 + pct / 100
          : 1.35;
    range *= mult;
  }
  return range;
}

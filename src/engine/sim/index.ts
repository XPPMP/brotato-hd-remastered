export * from './types';
export {
  FIXED_DT,
  ARENA_WIDTH,
  ARENA_HEIGHT,
  WALL_MARGIN,
  BASE_PLAYER_SPEED,
  BASE_PICKUP_RANGE,
  LIFE_STEAL_CAP_PER_SEC,
  MAX_WAVES,
  calculateArmorMultiplier,
  calculateRegenInterval,
  calculateAttackCooldown,
  effectiveDodge,
  calculateXpToNext,
  calculateMoveSpeed,
  calculateNextHarvesting,
  computePlayerStats,
  computeWeaponClassBonuses,
  computeWeaponDamage,
  computeWeaponRange,
  LifeStealTracker,
  nextRandom,
  rollCurseMultiplier,
} from './stats';
export type { SimCatalog, ComputePlayerStatsInput, ComputePlayerStatsResult } from './stats';
export { ObjectPool, EventPool, SimPools, POOL_CAPS } from './pools';
export { SpatialHash } from './spatialHash';
export { CombatSystem } from './combat';
export {
  GameSim,
  DEFAULT_SIM_CATALOG,
} from './gameSim';
export {
  SHOP_SIZE,
  applyFishHookBetweenWaves,
  computeShopRerollCost,
  computeSlotPrice,
  computeWeaponRecycleValue,
  getShopPreviewDeltas,
  getShopWave,
} from './shop';
export {
  WEAPON_GEOMETRY,
  getWeaponGeometry,
  computeWeaponSlotOffset,
  computeMuzzleWorldOffset,
} from './weaponLayout';
export type { WeaponGeometry, WeaponSlotOffset, MuzzleOffset } from './weaponLayout';
export {
  getWaveDuration,
  getDangerConfig,
  resolveWaveEnd,
} from './waves';

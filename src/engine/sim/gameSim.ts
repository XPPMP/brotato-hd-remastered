import {
  ACHIEVEMENTS,
  CHARACTER_BY_ID,
  DANGER_CONFIGS,
  ENEMY_BY_ID,
  ITEM_BY_ID,
  ITEMS,
  WAVE_SCHEDULES,
  WEAPON_BY_ID,
  WEAPON_CLASS_BONUSES,
  WEAPONS,
} from '../../data';
import type { CombatCallbacks } from './combat';
import { CombatSystem } from './combat';
import { cleanupDeadEnemies, updateEnemies, updateSpawnIndicators } from './enemies';
import { SimPools } from './pools';
import {
  buyShopSlot,
  combineWeapon,
  computeShopRerollCost,
  countCombinePairs,
  createWeaponInstance,
  getShopPreviewDeltas,
  recycleWeapon,
  refreshShop,
  rollTierForWave,
} from './shop';
import { SpatialHash } from './spatialHash';
import type { SimCatalog } from './stats';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  FIXED_DT,
  LifeStealTracker,
  MAX_WAVES,
  WALL_MARGIN,
  addModifiedStatDelta,
  calculateMoveSpeed,
  calculateXpToNext,
  cloneStats,
  computePlayerStats,
  createZeroStats,
  getItemCount,
  nextRandom,
  rollCurseMultiplier,
} from './stats';
import type {
  AudioEvent,
  BossHudInfo,
  CharacterId,
  CrateOffer,
  DamageNumberEvent,
  DangerLevel,
  HudSnapshot,
  ItemDef,
  ItemId,
  LevelUpOffer,
  ParticleEvent,
  RunPhase,
  SimInput,
  SimState,
  StatDeltaPreview,
  StatKey,
  Tier,
  WeaponDef,
  WeaponId,
  WeaponInstance,
} from './types';
import { STAT_KEYS } from './types';
import {
  checkWaveComplete,
  getDangerConfig,
  getWaveDuration,
  resolveWaveEnd,
  updatePickups,
  updateWaveSpawning,
} from './waves';

export const DEFAULT_SIM_CATALOG: SimCatalog = {
  characters: CHARACTER_BY_ID,
  weapons: WEAPON_BY_ID,
  weaponList: WEAPONS,
  weaponClassBonuses: WEAPON_CLASS_BONUSES,
  items: ITEM_BY_ID,
  itemList: ITEMS,
  enemies: ENEMY_BY_ID,
  dangerConfigs: DANGER_CONFIGS,
  waveSchedules: WAVE_SCHEDULES,
  achievements: ACHIEVEMENTS,
};

const DEFAULT_BASE_HP = 10;

const LEVEL_UP_BASE_AMOUNTS: Partial<Record<StatKey, number>> = {
  maxHp: 3,
  hpRegen: 2,
  lifeSteal: 1,
  damagePct: 5,
  meleeDamage: 2,
  rangedDamage: 1,
  elementalDamage: 1,
  attackSpeed: 5,
  critChance: 3,
  engineering: 2,
  range: 15,
  armor: 1,
  dodge: 3,
  speed: 3,
  luck: 5,
  harvesting: 5,
  curse: 2,
};

const LEVEL_UP_STATS: StatKey[] = STAT_KEYS.slice();

export class GameSim {
  readonly pools: SimPools;
  readonly enemyHash: SpatialHash;
  readonly combat: CombatSystem;
  readonly lifeStealTracker: LifeStealTracker;
  readonly catalog: SimCatalog;

  private readonly state: SimState;
  private input: SimInput = {
    moveX: 0,
    moveY: 0,
    aimX: 1,
    aimY: 0,
    aimMode: 'auto',
    aimActive: false,
    pausePressed: false,
  };
  private pendingVictoryAfterModals = false;
  private readonly callbacks: CombatCallbacks;

  constructor(seed = 1337, catalog: SimCatalog = DEFAULT_SIM_CATALOG) {
    this.catalog = catalog;
    this.pools = new SimPools();
    this.enemyHash = new SpatialHash(ARENA_WIDTH, ARENA_HEIGHT, 96, 1024);
    this.combat = new CombatSystem();
    this.lifeStealTracker = new LifeStealTracker(10);

    const zero = createZeroStats();
    this.state = {
      phase: 'TITLE',
      previousPhase: 'TITLE',
      seed: seed | 0,
      rngState: (seed | 0) || 1337,
      tickCount: 0,
      timeSec: 0,
      dangerLevel: 0,
      characterId: 'well_rounded',
      wave: 1,
      maxWaves: MAX_WAVES,
      isEndless: false,
      waveTimer: 20,
      waveDuration: 20,
      spawnTimer: 0.4,
      treeSpawnTimer: 6,
      arenaWidth: ARENA_WIDTH,
      arenaHeight: ARENA_HEIGHT,
      player: {
        characterId: 'well_rounded',
        x: ARENA_WIDTH * 0.5,
        y: ARENA_HEIGHT * 0.5,
        vx: 0,
        vy: 0,
        facing: 1,
        radius: 22,
        hp: DEFAULT_BASE_HP,
        maxHp: DEFAULT_BASE_HP,
        shieldCharges: 0,
        invulnTimer: 0,
        hitFlashTimer: 0,
        regenAccumulator: 0,
        level: 1,
        xp: 0,
        xpToNext: calculateXpToNext(1),
        pendingLevelUps: 0,
        materials: 0,
        savedMaterials: 0,
        pendingCrates: 0,
        pendingEliteCrates: 0,
        maxWeapons: 6,
        weapons: [],
        items: [],
        baseStats: cloneStats(zero),
        computedStats: cloneStats(zero),
        classCounts: {},
        activeClassBonuses: {},
        walkTime: 0,
        walkFrame: 0,
        squashX: 1,
        squashY: 1,
        lastDamageTime: -99,
        killsThisWave: 0,
        totalKills: 0,
        damageTakenThisWave: 0,
        rerollsUsedThisWave: 0,
        freeRerollsLeft: 0,
        curseCount: 0,
      },
      enemies: this.pools.enemies.active,
      projectiles: this.pools.projectiles.active,
      pickups: this.pools.pickups.active,
      structures: this.pools.structures.active,
      hazards: this.pools.hazards.active,
      spawnIndicators: this.pools.spawnIndicators.active,
      shopSlots: [],
      shopRerollCount: 0,
      shopRerollCost: 2,
      levelUpOffers: [],
      crateOffer: null,
      particleQueue: this.pools.particles.queue,
      damageNumberQueue: this.pools.damageNumbers.queue,
      audioQueue: this.pools.audio.queue,
      telemetry: createEmptyTelemetry(),
      nextUid: 1,
      hitstopTimer: 0,
      screenShake: 0,
      aimMode: 'auto',
      eliteSpawnedThisWave: false,
      bossesSpawnedThisWave: false,
      unlockedAchievementIds: [],
      newlyUnlockedAchievements: [],
      isMuted: false,
      lastDpsSampleTime: 0,
      dpsWindowDamage: 0,
    };

    this.callbacks = {
      onEnemyKilled: (_enemy, _killerWeapon, _wasCrit) => {
        // Handled during cleanupDeadEnemies for safe swap-remove
      },
      onPlayerDamaged: () => {
        // Telemetry already updated in combat.damagePlayer
      },
      onPlayerDied: () => {
        this.state.phase = 'DEFEAT';
        this.evaluateAchievements(true);
        this.pools.emitAudio('defeat', 0.7, 1.0);
      },
      onStatsDirty: () => {
        this.recomputeStats();
      },
      getDangerConfig: () => getDangerConfig(this.state, this.catalog),
    };
  }

  startRun(
    characterId: CharacterId,
    startingWeaponId?: WeaponId | null,
    danger: DangerLevel = 0,
    _sandboxUnlockAll = false
  ): void {
    const charDef = this.catalog.characters[characterId] ?? this.catalog.characters.well_rounded;
    this.pools.clearAll();
    this.enemyHash.clear();
    this.lifeStealTracker.reset();
    this.combat.resetWaveTimers();
    this.pendingVictoryAfterModals = false;

    const s = this.state;
    s.rngState = (s.seed | 0) || 1337;
    s.tickCount = 0;
    s.timeSec = 0;
    s.dangerLevel = danger;
    s.characterId = charDef.id;
    s.wave = 1;
    s.maxWaves = MAX_WAVES;
    s.isEndless = false;
    s.waveDuration = getWaveDuration(1, this.catalog);
    s.waveTimer = s.waveDuration;
    s.spawnTimer = 0.05;
    s.treeSpawnTimer = 4.0;
    s.shopSlots = [];
    s.shopRerollCount = 0;
    s.shopRerollCost = computeShopRerollCost(s);
    s.levelUpOffers = [];
    s.crateOffer = null;
    s.telemetry = createEmptyTelemetry();
    s.nextUid = 1;
    s.hitstopTimer = 0;
    s.screenShake = 0;
    s.eliteSpawnedThisWave = false;
    s.bossesSpawnedThisWave = false;
    s.newlyUnlockedAchievements = [];
    s.lastDpsSampleTime = 0;
    s.dpsWindowDamage = 0;

    // Build initial baseStats: standard potato base HP (10) + character base stats
    const base = createZeroStats();
    base.maxHp = DEFAULT_BASE_HP;
    for (let i = 0; i < STAT_KEYS.length; i++) {
      const k = STAT_KEYS[i];
      const v = charDef.stats[k];
      if (v !== undefined) base[k] += v;
    }
    base.maxHp = Math.max(1, base.maxHp);

    const p = s.player;
    p.characterId = charDef.id;
    p.x = ARENA_WIDTH * 0.5;
    p.y = ARENA_HEIGHT * 0.5;
    p.vx = 0;
    p.vy = 0;
    p.facing = 1;
    p.invulnTimer = 0;
    p.hitFlashTimer = 0;
    p.regenAccumulator = 0;
    p.level = 1;
    p.xp = 0;
    p.xpToNext = calculateXpToNext(1);
    p.pendingLevelUps = 0;
    p.materials = 0;
    p.savedMaterials = 0;
    p.pendingCrates = 0;
    p.pendingEliteCrates = 0;
    p.maxWeapons = charDef.maxWeapons;
    p.weapons = [];
    p.items = [];
    p.baseStats = base;
    p.walkTime = 0;
    p.walkFrame = 0;
    p.squashX = 1;
    p.squashY = 1;
    p.lastDamageTime = -99;
    p.killsThisWave = 0;
    p.totalKills = 0;
    p.damageTakenThisWave = 0;
    p.rerollsUsedThisWave = 0;
    p.freeRerollsLeft = charDef.freeRerollsPerWave ?? 0;

    // Grant starting items (Engineer -> turret, Mage -> snake + scared_sausage, etc.)
    if (charDef.startingItemIds) {
      for (let i = 0; i < charDef.startingItemIds.length; i++) {
        p.items.push({
          uid: s.nextUid++,
          defId: charDef.startingItemIds[i],
          cursed: false,
          curseMult: 1,
          count: 1,
        });
      }
    }

    // Grant starting weapon (skipped for Bull / 0 weapon slot characters)
    if (charDef.maxWeapons > 0 && !charDef.cannotBuyWeapons) {
      const chosenWpn =
        startingWeaponId && this.catalog.weapons[startingWeaponId]
          ? startingWeaponId
          : charDef.startingWeaponIds[0] ?? 'pistol';
      const startCursed = Boolean(charDef.specialFlags?.startWithCursedWeapon);
      const curseMult = startCursed ? rollCurseMultiplier(s) : 1;
      p.weapons.push(createWeaponInstance(s.nextUid++, chosenWpn, 1, startCursed, curseMult));
    }

    this.recomputeStats();
    p.hp = p.maxHp;
    p.shieldCharges = getItemCount(p.items, 'tardigrade');
    s.phase = 'COMBAT';

    // Spawn starting structures & initial wave enemies
    this.combat.spawnWaveStructures(s, this.pools, this.catalog);
    const dangerCfg = getDangerConfig(s, this.catalog);
    refreshShop(s, this.catalog, dangerCfg, true);
    updateWaveSpawning(s, this.pools, this.catalog, dangerCfg, 0.5);
    this.pools.emitAudio('combat', 0.6, 1.0, 0, 'music');
  }

  step(dt = FIXED_DT): void {
    const s = this.state;
    if (s.phase !== 'COMBAT') return;

    const clampedDt = dt > 0.05 ? 0.05 : dt <= 0 ? FIXED_DT : dt;

    // Screen shake decay & micro-hitstop
    if (s.screenShake > 0) {
      s.screenShake = Math.max(0, s.screenShake - clampedDt * 28);
    }
    if (s.hitstopTimer > 0) {
      s.hitstopTimer = Math.max(0, s.hitstopTimer - clampedDt);
      return;
    }

    s.tickCount += 1;
    s.timeSec += clampedDt;
    s.telemetry.elapsedSec = s.timeSec;
    s.waveTimer = Math.max(0, s.waveTimer - clampedDt);

    // Sample peak DPS every 1.0s
    if (s.timeSec - s.lastDpsSampleTime >= 1.0) {
      const elapsed = s.timeSec - s.lastDpsSampleTime;
      const dps = s.dpsWindowDamage / elapsed;
      if (dps > s.telemetry.peakDps) s.telemetry.peakDps = Math.round(dps);
      s.dpsWindowDamage = 0;
      s.lastDpsSampleTime = s.timeSec;
    }

    // Move player
    const p = s.player;
    const speed = calculateMoveSpeed(p.computedStats.speed);
    let mx = this.input.moveX;
    let my = this.input.moveY;
    const lenSq = mx * mx + my * my;
    if (lenSq > 1) {
      const inv = 1 / Math.sqrt(lenSq);
      mx *= inv;
      my *= inv;
    }
    p.vx = mx * speed;
    p.vy = my * speed;
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;

    const minX = WALL_MARGIN + p.radius;
    const maxX = ARENA_WIDTH - WALL_MARGIN - p.radius;
    const minY = WALL_MARGIN + p.radius;
    const maxY = ARENA_HEIGHT - WALL_MARGIN - p.radius;
    if (p.x < minX) p.x = minX;
    else if (p.x > maxX) p.x = maxX;
    if (p.y < minY) p.y = minY;
    else if (p.y > maxY) p.y = maxY;

    if (p.vx > 10) p.facing = 1;
    else if (p.vx < -10) p.facing = -1;

    // 4-frame walk animation & squash/stretch bounce
    const moving = lenSq > 0.02;
    if (moving) {
      p.walkTime += clampedDt * (8 + Math.min(6, Math.abs(p.computedStats.speed) * 0.05));
      p.walkFrame = ((p.walkTime | 0) & 3) as 0 | 1 | 2 | 3;
      const bounce = Math.sin(p.walkTime * 2) * 0.08;
      p.squashX = 1 - bounce;
      p.squashY = 1 + bounce;
    } else {
      p.walkFrame = 0;
      p.squashX = 1;
      p.squashY = 1;
    }

    const dangerCfg = getDangerConfig(s, this.catalog);

    // 1. Spawn indicators & wave spawner
    updateWaveSpawning(s, this.pools, this.catalog, dangerCfg, clampedDt);
    updateSpawnIndicators(s, this.pools, this.catalog, dangerCfg, clampedDt);

    // 2. Build spatial hash once for the entire tick
    this.combat.rebuildEnemyHash(this.pools.enemies.active, this.enemyHash);

    // 3. Player passives (regen, lifesteal rolling tick, Alien Eyes, Bloody Hand, Sunken Anchor)
    this.combat.updatePlayerPassiveTimers(
      s,
      this.pools,
      this.catalog,
      this.enemyHash,
      clampedDt,
      this.lifeStealTracker,
      this.callbacks
    );

    // 4. Weapons & Structures & Projectiles & Hazards
    this.combat.updateWeapons(
      s,
      this.pools,
      this.catalog,
      this.enemyHash,
      this.input,
      clampedDt,
      this.lifeStealTracker,
      this.callbacks
    );
    this.combat.updateStructures(
      s,
      this.pools,
      this.catalog,
      this.enemyHash,
      clampedDt,
      this.lifeStealTracker,
      this.callbacks
    );
    this.combat.updateProjectiles(
      s,
      this.pools,
      this.catalog,
      this.enemyHash,
      clampedDt,
      this.lifeStealTracker,
      this.callbacks
    );
    this.combat.updateHazards(
      s,
      this.pools,
      this.catalog,
      this.enemyHash,
      clampedDt,
      this.lifeStealTracker,
      this.callbacks
    );

    // 5. Enemies AI & separation & contact damage
    updateEnemies(
      s,
      this.pools,
      this.catalog,
      this.enemyHash,
      this.combat,
      this.lifeStealTracker,
      dangerCfg,
      clampedDt,
      this.callbacks
    );

    // 6. Sweep dead enemies safely once per tick
    cleanupDeadEnemies(s, this.pools, this.catalog);

    // 7. Pickups collection
    updatePickups(
      s,
      this.pools,
      this.catalog,
      this.enemyHash,
      this.combat,
      this.lifeStealTracker,
      clampedDt,
      this.callbacks
    );

    // 8. Check wave clear
    if (s.phase === 'COMBAT' && checkWaveComplete(s, this.pools)) {
      this.completeWave();
    }
  }

  private completeWave(): void {
    const s = this.state;
    resolveWaveEnd(s, this.pools, this.catalog, () => this.recomputeStats());
    this.evaluateAchievements(false);

    if (!s.isEndless && s.wave === MAX_WAVES) {
      this.pendingVictoryAfterModals = true;
      s.phase = 'VICTORY';
      this.pools.emitAudio('crate_fanfare', 0.8, 1.0);
      return;
    }

    this.advancePostWavePhase();
  }

  private advancePostWavePhase(): void {
    const s = this.state;
    const p = s.player;

    if (p.pendingEliteCrates > 0 || p.pendingCrates > 0) {
      const isElite = p.pendingEliteCrates > 0;
      s.crateOffer = this.generateCrateOffer(isElite ? 'elite_crate' : 'crate');
      s.phase = 'CRATE_OPEN';
      return;
    }
    if (p.pendingLevelUps > 0) {
      s.levelUpOffers = this.generateLevelUpOffers();
      s.phase = 'LEVEL_UP';
      return;
    }
    if (this.pendingVictoryAfterModals) {
      s.phase = 'VICTORY';
      return;
    }

    s.crateOffer = null;
    s.levelUpOffers = [];
    // Advance wave index and refresh shop (running Fish Hook on locked slots!)
    s.wave += 1;
    const dangerCfg = getDangerConfig(s, this.catalog);
    refreshShop(s, this.catalog, dangerCfg, true);
    s.phase = 'SHOP';
    this.pools.emitAudio('menu_shop', 0.6, 1.0, 0, 'music');
  }

  setInput(input: SimInput): void {
    this.input = input;
    this.state.aimMode = input.aimMode;
  }

  setPhase(phase: RunPhase): void {
    if (phase === 'PAUSED' && this.state.phase !== 'PAUSED') {
      this.state.previousPhase = this.state.phase;
    }
    this.state.phase = phase;
  }

  buyShopSlot(slotIndex: number): boolean {
    const ok = buyShopSlot(this.state, slotIndex, this.catalog, () => this.recomputeStats());
    if (ok) {
      this.pools.emitAudio('shop_clink', 0.55, 1.05);
      const slot = this.state.shopSlots[slotIndex];
      if (slot?.cursed) {
        this.pools.emitAudio('cursed_shimmer', 0.6, 1.0);
      }
    }
    return ok;
  }

  toggleLockShopSlot(slotIndex: number): boolean {
    const slot = this.state.shopSlots[slotIndex];
    if (!slot || slot.purchased) return false;
    slot.locked = !slot.locked;
    this.pools.emitAudio('wave_tick', 0.3, slot.locked ? 1.2 : 0.85);
    return true;
  }

  rerollShop(): boolean {
    const s = this.state;
    const charDef = this.catalog.characters[s.characterId];
    if (!charDef) return false;

    let usedFree = false;
    if (s.player.freeRerollsLeft > 0) {
      s.player.freeRerollsLeft -= 1;
      usedFree = true;
    } else if (charDef.hpAsCurrency || charDef.specialFlags?.shopUsesMaxHp) {
      const hpCost = Math.max(1, Math.round(s.shopRerollCost / 6));
      if (s.player.maxHp - hpCost < 1) return false;
      s.player.baseStats.maxHp = Math.max(1, s.player.baseStats.maxHp - hpCost);
      s.player.maxHp = Math.max(1, s.player.maxHp - hpCost);
      s.player.hp = Math.min(s.player.hp, s.player.maxHp);
    } else {
      if (s.player.materials < s.shopRerollCost) return false;
      s.player.materials -= s.shopRerollCost;
      s.telemetry.materialsSpent += s.shopRerollCost;
    }

    if (!usedFree) {
      s.shopRerollCount += 1;
    }
    s.player.rerollsUsedThisWave += 1;
    s.telemetry.rerollsUsed += 1;
    refreshShop(s, this.catalog, getDangerConfig(s, this.catalog), false);
    this.pools.emitAudio('shop_clink', 0.4, 0.9);
    return true;
  }

  combineWeapon(slotIndex: number): boolean {
    const ok = combineWeapon(this.state, slotIndex, () => this.recomputeStats());
    if (ok) this.pools.emitAudio('level_up', 0.5, 1.2);
    return ok;
  }

  recycleWeapon(slotIndex: number): boolean {
    const ok = recycleWeapon(this.state, slotIndex, this.catalog, () => this.recomputeStats());
    if (ok) this.pools.emitAudio('shop_clink', 0.45, 0.8);
    return ok;
  }

  startNextWave(): void {
    const s = this.state;
    this.pools.clearWaveEntities();
    this.lifeStealTracker.reset();
    this.combat.resetWaveTimers();

    s.waveDuration = getWaveDuration(s.wave, this.catalog);
    s.waveTimer = s.waveDuration;
    s.spawnTimer = 0.05;
    s.treeSpawnTimer = 4.0;
    s.eliteSpawnedThisWave = false;
    s.bossesSpawnedThisWave = false;
    s.player.x = ARENA_WIDTH * 0.5;
    s.player.y = ARENA_HEIGHT * 0.5;
    s.player.vx = 0;
    s.player.vy = 0;
    s.player.killsThisWave = 0;
    s.player.damageTakenThisWave = 0;
    s.player.invulnTimer = 0.5;
    this.recomputeStats();
    s.player.hp = s.player.maxHp;
    s.player.shieldCharges = getItemCount(s.player.items, 'tardigrade');
    s.phase = 'COMBAT';

    this.combat.spawnWaveStructures(s, this.pools, this.catalog);
    updateWaveSpawning(s, this.pools, this.catalog, getDangerConfig(s, this.catalog), 0.5);
    this.pools.emitAudio(s.wave === 20 ? 'boss' : 'combat', 0.65, 1.0, 0, 'music');
  }

  takeCrate(): boolean {
    const s = this.state;
    const offer = s.crateOffer;
    if (!offer) return false;
    if (offer.kind === 'elite_crate') s.player.pendingEliteCrates = Math.max(0, s.player.pendingEliteCrates - 1);
    else s.player.pendingCrates = Math.max(0, s.player.pendingCrates - 1);

    const existing = s.player.items.find(
      (it) => it.defId === offer.itemDefId && it.cursed === offer.cursed
    );
    if (existing) {
      existing.count += 1;
      if (offer.cursed) existing.curseMult = Math.max(existing.curseMult, offer.curseMult);
    } else {
      s.player.items.push({
        uid: s.nextUid++,
        defId: offer.itemDefId,
        cursed: offer.cursed,
        curseMult: offer.curseMult,
        count: 1,
      });
    }
    s.telemetry.cratesOpened += 1;
    s.crateOffer = null;
    this.recomputeStats();
    this.pools.emitAudio(offer.cursed ? 'cursed_shimmer' : 'crate_fanfare', 0.6, 1.1);
    this.advancePostWavePhase();
    return true;
  }

  recycleCrate(): boolean {
    const s = this.state;
    const offer = s.crateOffer;
    if (!offer) return false;
    if (offer.kind === 'elite_crate') s.player.pendingEliteCrates = Math.max(0, s.player.pendingEliteCrates - 1);
    else s.player.pendingCrates = Math.max(0, s.player.pendingCrates - 1);

    s.player.materials += offer.recycleValue;
    s.telemetry.materialsCollected += offer.recycleValue;
    s.telemetry.cratesOpened += 1;
    s.crateOffer = null;
    this.pools.emitAudio('shop_clink', 0.5, 1.0);
    this.advancePostWavePhase();
    return true;
  }

  pickLevelUp(offerIndex: number): boolean {
    const s = this.state;
    const offer = s.levelUpOffers[offerIndex];
    if (!offer) return false;
    const charDef = this.catalog.characters[s.characterId];
    if (!charDef) return false;

    addModifiedStatDelta(charDef, offer.stat, offer.amount, s.player.baseStats);
    s.player.pendingLevelUps = Math.max(0, s.player.pendingLevelUps - 1);
    s.levelUpOffers = [];
    this.recomputeStats();
    if (offer.stat === 'maxHp') {
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + Math.max(1, Math.round(offer.amount)));
    }
    this.pools.emitAudio('level_up', 0.55, 1.05);
    this.advancePostWavePhase();
    return true;
  }

  rerollLevelUp(): boolean {
    const s = this.state;
    const cost = Math.max(2, s.wave);
    if (s.player.materials < cost) return false;
    s.player.materials -= cost;
    s.telemetry.materialsSpent += cost;
    s.telemetry.rerollsUsed += 1;
    s.levelUpOffers = this.generateLevelUpOffers();
    this.pools.emitAudio('shop_clink', 0.4, 1.1);
    return true;
  }

  enterEndlessMode(): void {
    const s = this.state;
    s.isEndless = true;
    this.pendingVictoryAfterModals = false;
    this.advancePostWavePhase();
  }

  finishRun(): void {
    this.evaluateAchievements(true);
    this.state.phase = 'VICTORY';
  }

  recomputeStats(): void {
    const s = this.state;
    const charDef = this.catalog.characters[s.characterId];
    if (!charDef) return;
    const res = computePlayerStats({
      charDef,
      baseStats: s.player.baseStats,
      weapons: s.player.weapons,
      items: s.player.items,
      weaponDefs: this.catalog.weapons as Record<string, WeaponDef>,
      itemDefs: this.catalog.items as Record<string, ItemDef>,
      weaponClassBonuses: this.catalog.weaponClassBonuses,
    });
    s.player.computedStats = res.stats;
    s.player.classCounts = res.classCounts;
    s.player.activeClassBonuses = res.activeClassBonuses;
    s.player.maxHp = Math.max(1, res.stats.maxHp);
    s.player.maxWeapons = res.maxWeapons;
    s.player.curseCount = res.curseCount;
    if (s.player.hp > s.player.maxHp) {
      s.player.hp = s.player.maxHp;
    }
  }

  getHudSnapshot(): HudSnapshot {
    const s = this.state;
    const p = s.player;
    const bosses: BossHudInfo[] = [];
    for (let i = 0; i < this.pools.enemies.active.length; i++) {
      const e = this.pools.enemies.active[i];
      if ((e.kind === 'boss' || e.kind === 'elite') && e.hp > 0) {
        const def = this.catalog.enemies[e.defId];
        bosses.push({
          uid: e.uid,
          defId: e.defId,
          nameKey: def?.nameKey ?? e.defId,
          hp: e.hp,
          maxHp: e.maxHp,
          kind: e.kind,
          cursed: e.cursed,
        });
      }
    }

    return {
      phase: s.phase,
      characterId: s.characterId,
      dangerLevel: s.dangerLevel,
      seed: s.seed,
      wave: s.wave,
      maxWaves: s.maxWaves,
      isEndless: s.isEndless,
      waveTimer: s.waveTimer,
      waveDuration: s.waveDuration,
      hp: p.hp,
      maxHp: p.maxHp,
      shieldCharges: p.shieldCharges,
      level: p.level,
      xp: p.xp,
      xpToNext: p.xpToNext,
      pendingLevelUps: p.pendingLevelUps,
      materials: p.materials,
      savedMaterials: p.savedMaterials,
      pendingCrates: p.pendingCrates,
      pendingEliteCrates: p.pendingEliteCrates,
      enemyCount: this.pools.enemies.active.length,
      bosses,
      score: s.telemetry.score,
      kills: s.telemetry.enemiesKilled,
      aimMode: s.aimMode,
      stats: cloneStats(p.computedStats),
      weapons: p.weapons.map((w) => ({ ...w })),
      maxWeapons: p.maxWeapons,
      items: p.items.map((it) => ({ ...it })),
      classCounts: { ...p.classCounts },
      activeClassBonuses: { ...p.activeClassBonuses },
      shopSlots: s.shopSlots.map((sl) => ({ ...sl })),
      shopRerollCost: s.shopRerollCost,
      freeRerollsLeft: p.freeRerollsLeft,
      levelUpOffers: s.levelUpOffers.map((o) => ({ ...o })),
      crateOffer: s.crateOffer ? { ...s.crateOffer } : null,
      canCombineCount: countCombinePairs(p.weapons),
      telemetry: { ...s.telemetry },
      newlyUnlockedAchievements: s.newlyUnlockedAchievements.slice(),
      isMuted: s.isMuted,
    };
  }

  getShopPreviewDelta(slotIndex: number): StatDeltaPreview | null {
    const deltas = getShopPreviewDeltas(this.state, slotIndex, this.catalog);
    return deltas.length > 0 ? deltas[0] : null;
  }

  getShopPreviewDeltas(slotIndex: number): StatDeltaPreview[] {
    return getShopPreviewDeltas(this.state, slotIndex, this.catalog);
  }

  getState(): SimState {
    return this.state;
  }

  drainAudioEvents(): AudioEvent[] {
    return this.pools.drainAudio();
  }

  drainDamageNumbers(): DamageNumberEvent[] {
    return this.pools.drainDamageNumbers();
  }

  drainParticleEvents(): ParticleEvent[] {
    return this.pools.drainParticles();
  }

  private generateLevelUpOffers(): LevelUpOffer[] {
    const s = this.state;
    const pool = LEVEL_UP_STATS.slice();
    const offers: LevelUpOffer[] = [];
    for (let i = 0; i < 4 && pool.length > 0; i++) {
      const idx = Math.floor(nextRandom(s) * pool.length);
      const stat = pool.splice(idx, 1)[0];
      const tier = rollTierForWave(s.wave + Math.floor(s.player.level * 0.5), s.player.computedStats.luck, s);
      const base = LEVEL_UP_BASE_AMOUNTS[stat] ?? 2;
      const mult = tier === 4 ? 3 : tier === 3 ? 2 : tier === 2 ? 1.5 : 1;
      offers.push({
        uid: s.nextUid++,
        stat,
        tier,
        amount: Math.max(1, Math.round(base * mult)),
      });
    }
    return offers;
  }

  private generateCrateOffer(kind: 'crate' | 'elite_crate'): CrateOffer {
    const s = this.state;
    const tier: Tier =
      kind === 'elite_crate'
        ? (nextRandom(s) < 0.45 ? 4 : 3)
        : rollTierForWave(s.wave, s.player.computedStats.luck + 25, s);

    const eligible = this.catalog.itemList.filter((item) => {
      const owned = getItemCount(s.player.items, item.id);
      if (item.isUnique && owned >= 1) return false;
      if (item.maxStack !== undefined && owned >= item.maxStack) return false;
      return true;
    });
    const tierItems = eligible.filter((i) => i.tier === tier);
    const list = tierItems.length > 0 ? tierItems : eligible.length > 0 ? eligible : this.catalog.itemList;
    const chosen = list[Math.floor(nextRandom(s) * list.length)];
    const dangerCfg = getDangerConfig(s, this.catalog);
    const curseChance = Math.min(0.55, s.player.computedStats.curse * 0.015 + dangerCfg.cursedItemBonus);
    const cursed = chosen.cursedEligible !== false && nextRandom(s) < curseChance;
    const curseMult = cursed ? rollCurseMultiplier(s) : 1;
    const recycleMachine = getItemCount(s.player.items, 'recycling_machine');
    const recycleRate = Math.min(0.95, 0.25 + recycleMachine * 0.35);

    return {
      uid: s.nextUid++,
      kind,
      itemDefId: chosen.id as ItemId,
      tier: chosen.tier,
      cursed,
      curseMult,
      recycleValue: Math.max(10, Math.round(chosen.basePrice * recycleRate)),
    };
  }

  private evaluateAchievements(runEnded: boolean): void {
    const s = this.state;
    const p = s.player;
    const won = s.telemetry.wavesCleared >= 20 && (s.phase === 'VICTORY' || this.pendingVictoryAfterModals || s.isEndless);
    const uniqueTier1Count = new Set(
      p.items
        .filter((it) => this.catalog.items[it.defId]?.tier === 1)
        .map((it) => it.defId)
    ).size;

    for (let i = 0; i < this.catalog.achievements.length; i++) {
      const ach = this.catalog.achievements[i];
      if (s.unlockedAchievementIds.includes(ach.id)) continue;

      let unlocked = false;
      const target = ach.targetValue ?? 1;
      switch (ach.conditionKey) {
        case 'win_run_any':
          unlocked = won;
          break;
        case 'win_danger_0':
          unlocked = won && s.dangerLevel >= 0;
          break;
        case 'win_danger_1':
          unlocked = won && s.dangerLevel >= 1;
          break;
        case 'win_danger_2':
          unlocked = won && s.dangerLevel >= 2;
          break;
        case 'win_danger_3':
          unlocked = won && s.dangerLevel >= 3;
          break;
        case 'win_danger_4':
          unlocked = won && s.dangerLevel >= 4;
          break;
        case 'win_danger_5':
          unlocked = won && s.dangerLevel >= 5;
          break;
        case 'die_in_run':
          unlocked = runEnded && s.phase === 'DEFEAT';
          break;
        case 'active_structures_5':
          unlocked = this.pools.structures.active.length >= target;
          break;
        case 'dodge_attacks_10_wave':
          unlocked = s.telemetry.dodges >= target;
          break;
        case 'elemental_damage_15':
          unlocked = p.computedStats.elementalDamage >= target;
          break;
        case 'fruits_eaten_20':
          unlocked = s.telemetry.fruitsEaten >= target;
          break;
        case 'unique_tier1_items_10':
          unlocked = uniqueTier1Count >= target;
          break;
        case 'cursed_items_bought_3':
        case 'cursed_items_bought':
          unlocked = s.telemetry.cursedItemsBought >= target;
          break;
        case 'materials_held':
          unlocked = p.materials >= target;
          break;
        case 'harvesting_reached':
          unlocked = p.computedStats.harvesting >= target;
          break;
        case 'crates_opened':
          unlocked = s.telemetry.cratesOpened >= target;
          break;
        case 'reach_wave':
        case 'endless_wave':
          unlocked = s.wave >= target || s.telemetry.highestWave >= target;
          break;
        case 'crits_landed':
          unlocked = s.telemetry.critsLanded >= target;
          break;
        case 'waves_cleared':
          unlocked = s.telemetry.wavesCleared >= target;
          break;
        case 'enemies_killed':
          unlocked = s.telemetry.enemiesKilled >= target;
          break;
        case 'elites_killed':
          unlocked = s.telemetry.elitesKilled >= target;
          break;
        case 'bosses_killed':
          unlocked = s.telemetry.bossesKilled >= target;
          break;
        case 'danger_win':
          unlocked = won && s.dangerLevel >= target;
          break;
        case 'materials_collected':
          unlocked = s.telemetry.materialsCollected >= target;
          break;
        case 'weapons_combined':
          unlocked = s.telemetry.weaponsCombined >= target;
          break;
        case 'curse_reached':
          unlocked = p.computedStats.curse >= target;
          break;
        case 'dodge_reached':
          unlocked = p.computedStats.dodge >= target;
          break;
        default:
          break;
      }

      if (unlocked) {
        s.unlockedAchievementIds.push(ach.id);
        s.newlyUnlockedAchievements.push(ach.id);
      }
    }
  }
}

function createEmptyTelemetry() {
  return {
    damageDealt: 0,
    damageTaken: 0,
    enemiesKilled: 0,
    elitesKilled: 0,
    bossesKilled: 0,
    critsLanded: 0,
    dodges: 0,
    fruitsEaten: 0,
    cratesOpened: 0,
    materialsCollected: 0,
    materialsSpent: 0,
    cursedItemsBought: 0,
    weaponsCombined: 0,
    rerollsUsed: 0,
    wavesCleared: 0,
    highestWave: 1,
    elapsedSec: 0,
    score: 0,
    peakDps: 0,
  };
}

export type { WeaponInstance };

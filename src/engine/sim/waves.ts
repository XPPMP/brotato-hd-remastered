import type { CombatCallbacks, CombatSystem } from './combat';
import { queueSpawnIndicator } from './enemies';
import type { SimPools } from './pools';
import type { SpatialHash } from './spatialHash';
import type { LifeStealTracker, SimCatalog } from './stats';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BASE_PICKUP_RANGE,
  WALL_MARGIN,
  calculateNextHarvesting,
  calculateXpToNext,
  characterMaterialsToHpRatio,
  characterUsesHpCurrency,
  getItemCount,
  nextRandom,
  randInt,
  randRange,
} from './stats';
import type { AnyEnemyId, DangerConfig, EliteId, SimState, WaveScheduleEntry } from './types';

const ELITE_POOL: EliteId[] = ['rhino', 'butcher', 'monk', 'abyssal_croc'];

export function getWaveDuration(wave: number, catalog: SimCatalog): number {
  const entry = catalog.waveSchedules[wave - 1];
  if (entry) return entry.durationSec;
  if (wave === 20) return 90;
  if (wave >= 9) return 60;
  // W1=20s .. W8=55s linear +5s/wave
  return Math.min(60, 15 + wave * 5);
}

export function getDangerConfig(state: SimState, catalog: SimCatalog): DangerConfig {
  for (let i = 0; i < catalog.dangerConfigs.length; i++) {
    if (catalog.dangerConfigs[i].level === state.dangerLevel) {
      return catalog.dangerConfigs[i];
    }
  }
  return (
    catalog.dangerConfigs[0] ?? {
      level: 0,
      nameKey: 'danger.0',
      descKey: 'danger.0.desc',
      enemyHpMult: 1,
      enemyDamageMult: 1,
      enemySpeedMult: 1,
      enemyCountMult: 1,
      eliteWaves: [],
      cursedEnemyChance: 0,
      cursedItemBonus: 0,
      scoreMult: 1,
      unlockedByDefault: true,
    }
  );
}

export function updateWaveSpawning(
  state: SimState,
  pools: SimPools,
  catalog: SimCatalog,
  dangerCfg: DangerConfig,
  dt: number
): void {
  const charDef = catalog.characters[state.characterId];
  const schedule: WaveScheduleEntry | undefined = catalog.waveSchedules[state.wave - 1];
  const elapsed = state.waveDuration - state.waveTimer;

  // Elite spawn on Danger 1+ (typically W11/14/17) or Endless waves
  if (!state.eliteSpawnedThisWave) {
    const shouldSpawnElite =
      (schedule?.eliteSpawn && dangerCfg.eliteWaves.includes(state.wave)) ||
      (dangerCfg.eliteWaves.includes(state.wave) && elapsed >= 10) ||
      (state.wave > 20 && state.wave % 2 === 1 && elapsed >= 8);

    if (shouldSpawnElite) {
      const targetAt = schedule?.eliteSpawn?.atSec ?? 8;
      if (elapsed >= targetAt) {
        state.eliteSpawnedThisWave = true;
        const eliteId =
          schedule?.eliteSpawn?.enemyId ??
          ELITE_POOL[(state.wave + Math.floor(nextRandom(state) * ELITE_POOL.length)) % ELITE_POOL.length];
        const pos = pickSpawnPosAwayFromPlayer(state, 420);
        queueSpawnIndicator(state, pools, catalog, eliteId, pos.x, pos.y, dangerCfg);
        pools.emitAudio('elite_spawn', 0.65, 0.9);
      }
    }
  }

  // Wave-20 Twin Bosses (hive_overlord + abyssal_leviathan)
  if (
    !state.bossesSpawnedThisWave &&
    (state.wave === 20 || (dangerCfg.extraBossWaves && dangerCfg.extraBossWaves.includes(state.wave)))
  ) {
    state.bossesSpawnedThisWave = true;
    const bossSpawns = schedule?.bossSpawns ?? [
      { enemyId: 'hive_overlord', atSec: 1 },
      { enemyId: 'abyssal_leviathan', atSec: 1 },
    ];
    for (let i = 0; i < bossSpawns.length; i++) {
      const sideX = i === 0 ? state.arenaWidth * 0.25 : state.arenaWidth * 0.75;
      const sideY = i === 0 ? state.arenaHeight * 0.35 : state.arenaHeight * 0.65;
      queueSpawnIndicator(state, pools, catalog, bossSpawns[i].enemyId, sideX, sideY, dangerCfg, false);
    }
    pools.emitAudio('boss_roar', 0.8, 0.85);
  }

  // Periodic regular enemies
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    const enemyMult = dangerCfg.enemyCountMult * (charDef?.enemyCountMult ?? 1);
    const baseInterval = schedule?.spawnIntervalSec ?? Math.max(0.55, 2.2 - state.wave * 0.08);
    state.spawnTimer = Math.max(0.32, baseInterval / Math.max(0.4, enemyMult));

    const maxActive = Math.min(500, Math.round((45 + state.wave * 10) * enemyMult));
    if (pools.enemies.active.length + pools.spawnIndicators.active.length < maxActive) {
      const entry = pickSpawnEntry(state, schedule, elapsed, catalog);
      if (entry) {
        const minG = entry.groupSize ? entry.groupSize[0] : 1;
        const maxG = entry.groupSize ? entry.groupSize[1] : Math.min(4, 1 + Math.floor(state.wave / 4));
        const count = randInt(state, minG, maxG);
        const anchor = pickSpawnPosAwayFromPlayer(state, 310);
        for (let g = 0; g < count; g++) {
          const ox = randRange(state, -65, 65);
          const oy = randRange(state, -65, 65);
          queueSpawnIndicator(state, pools, catalog, entry.enemyId, anchor.x + ox, anchor.y + oy, dangerCfg);
        }
      }
    }
  }

  // Trees & Cursed Trees
  state.treeSpawnTimer -= dt;
  if (state.treeSpawnTimer <= 0) {
    const extraTrees = getItemCount(state.player.items, 'extra_tree');
    state.treeSpawnTimer = Math.max(3.5, 11.5 - extraTrees * 2.2);
    const pos = pickSpawnPosAwayFromPlayer(state, 220);
    const cursedTree =
      state.player.computedStats.curse > 0 &&
      nextRandom(state) < Math.min(0.45, state.player.computedStats.curse * 0.015);
    queueSpawnIndicator(state, pools, catalog, 'tree', pos.x, pos.y, dangerCfg, cursedTree);
  }
}

export function updatePickups(
  state: SimState,
  pools: SimPools,
  catalog: SimCatalog,
  enemyHash: SpatialHash,
  combat: CombatSystem,
  lifeStealTracker: LifeStealTracker,
  dt: number,
  callbacks: CombatCallbacks
): void {
  const { player } = state;
  const stats = player.computedStats;
  const charDef = catalog.characters[player.characterId];
  const pickups = pools.pickups.active;

  const rangeBonus = getItemCount(player.items, 'tractor') * 25;
  const pickupRange =
    (BASE_PICKUP_RANGE + rangeBonus + Math.max(0, stats.range * 0.15)) * (charDef?.pickupRangeMult ?? 1);
  const pickupRangeSq = pickupRange * pickupRange;

  const metalDetectorCount = getItemCount(player.items, 'metal_detector');
  const elephantCount = getItemCount(player.items, 'baby_elephant');
  const spicySauceCount = getItemCount(player.items, 'spicy_sauce');
  const lemonadeCount = getItemCount(player.items, 'lemonade');
  const weirdFoodCount = getItemCount(player.items, 'weird_food');
  const bagCount = getItemCount(player.items, 'bag');

  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i];
    p.bobPhase += dt * 4.5;
    const dx = player.x - p.x;
    const dy = player.y - p.y;
    const distSq = dx * dx + dy * dy;

    if (distSq <= pickupRangeSq) {
      p.magnetized = true;
    }
    if (p.magnetized) {
      const dist = Math.sqrt(distSq) || 1;
      const pullSpd = 680;
      p.vx = (dx / dist) * pullSpd;
      p.vy = (dy / dist) * pullSpd;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    const collectDist = player.radius + p.radius + 10;
    if (distSq <= collectDist * collectDist) {
      if (p.kind === 'material' || p.kind === 'material_cursed') {
        let gained = p.value;

        // Metal Detector: chance for +100% value
        if (metalDetectorCount > 0 && nextRandom(state) < Math.min(0.8, metalDetectorCount * 0.15)) {
          gained *= 2;
        }

        // Material Bag carryover: uncollected materials from prior wave double next-wave pickups!
        if (player.savedMaterials > 0) {
          const matched = Math.min(player.savedMaterials, gained);
          player.savedMaterials -= matched;
          gained += matched;
        }

        player.materials += gained;
        state.telemetry.materialsCollected += gained;
        addPlayerXp(state, pools, gained);
        pools.emitAudio('material_pickup', 0.35, Math.min(1.6, 0.9 + (state.tickCount % 12) * 0.04));

        // Baby Elephant: 25% chance per stack on pickup to deal Luck damage to nearby enemy
        if (elephantCount > 0 && nextRandom(state) < Math.min(0.9, 0.25 * elephantCount)) {
          const targetIdx = enemyHash.findNearest(player.x, player.y, 460, -1, true);
          if (targetIdx !== -1) {
            const target = state.enemies[targetIdx];
            if (target && target.hp > 0) {
              const eDmg = Math.max(4, Math.round(stats.luck * 0.25 * elephantCount));
              combat.applyDamageToEnemy(
                state,
                pools,
                catalog,
                enemyHash,
                target,
                eDmg,
                false,
                0,
                0,
                null,
                false,
                0,
                0,
                0,
                true,
                lifeStealTracker,
                callbacks
              );
            }
          }
        }
      } else if (p.kind === 'fruit') {
        state.telemetry.fruitsEaten += 1;
        const healAmt = 3 + lemonadeCount + weirdFoodCount * 2;
        const wasFull = player.hp >= player.maxHp;
        if (!wasFull) {
          player.hp = Math.min(player.maxHp, player.hp + healAmt);
          pools.emitDamageNumber(player.x, player.y - 26, healAmt, 'heal', 0.65);
        }
        // Glutton explodes on eating fruit (stronger at full HP!), Spicy Sauce explodes too
        if (spicySauceCount > 0 || charDef?.id === 'glutton') {
          const isGlutton = charDef?.id === 'glutton';
          const mult = Math.max(1, spicySauceCount + (isGlutton ? 1 : 0));
          const bonus = isGlutton && wasFull ? 2.0 : 1.0;
          const baseExp = isGlutton
            ? (typeof charDef?.specialFlags?.fruitExplosionBaseDamage === 'number'
                ? charDef.specialFlags.fruitExplosionBaseDamage
                : 20) + stats.luck * (typeof charDef?.specialFlags?.fruitExplosionLuckScaling === 'number' ? charDef.specialFlags.fruitExplosionLuckScaling : 1)
            : 15 + player.maxHp;
          const dmg = baseExp * mult * bonus * Math.max(0.25, 1 + stats.damagePct / 100);
          const radius = isGlutton && typeof charDef?.specialFlags?.fruitExplosionRadius === 'number'
            ? charDef.specialFlags.fruitExplosionRadius
            : 150;
          combat.triggerExplosion(
            state,
            pools,
            catalog,
            enemyHash,
            player.x,
            player.y,
            radius,
            dmg,
            true,
            0xff6a2a,
            lifeStealTracker,
            callbacks,
            null
          );
        }
        pools.emitAudio('heal', 0.4, 1.1);
      } else if (p.kind === 'crate' || p.kind === 'elite_crate') {
        if (p.kind === 'elite_crate') player.pendingEliteCrates += 1;
        else player.pendingCrates += 1;
        // Bag item: +15 materials when picking up a crate
        if (bagCount > 0) {
          const bonusGold = 15 * bagCount;
          player.materials += bonusGold;
          state.telemetry.materialsCollected += bonusGold;
          pools.emitDamageNumber(player.x, player.y - 30, bonusGold, 'gold', 0.75, `+${bonusGold}`);
        }
        pools.emitAudio('crate_fanfare', 0.6, 1.0);
      } else if (p.kind === 'gold_bag') {
        player.materials += p.value;
        state.telemetry.materialsCollected += p.value;
        pools.emitDamageNumber(player.x, player.y - 28, p.value, 'gold', 0.7, `+${p.value}`);
        pools.emitAudio('shop_clink', 0.45, 1.1);
      }

      pools.pickups.releaseAt(i);
    }
  }
}

export function addPlayerXp(state: SimState, pools: SimPools, amount: number): void {
  const { player } = state;
  if (amount <= 0) return;
  player.xp += amount;
  while (player.xp >= player.xpToNext) {
    player.xp -= player.xpToNext;
    player.level += 1;
    player.pendingLevelUps += 1;
    player.xpToNext = calculateXpToNext(player.level);
    pools.emitParticle('level_up', player.x, player.y, 0xffe45e, 14, 7);
    pools.emitAudio('level_up', 0.55, 1.0);
  }
}

export function checkWaveComplete(state: SimState, pools: SimPools): boolean {
  if (state.waveTimer <= 0) return true;
  // Early clear on Wave 20 when both bosses are dead!
  if (state.wave === 20 && state.bossesSpawnedThisWave) {
    let bossesAlive = false;
    for (let i = 0; i < pools.enemies.active.length; i++) {
      if (pools.enemies.active[i].kind === 'boss' && pools.enemies.active[i].hp > 0) {
        bossesAlive = true;
        break;
      }
    }
    for (let i = 0; i < pools.spawnIndicators.active.length; i++) {
      if (pools.spawnIndicators.active[i].kind === 'boss') {
        bossesAlive = true;
        break;
      }
    }
    if (!bossesAlive) return true;
  }
  return false;
}

export function resolveWaveEnd(
  state: SimState,
  pools: SimPools,
  catalog: SimCatalog,
  recomputeStats: () => void
): void {
  const { player } = state;
  const charDef = catalog.characters[player.characterId];
  const crownCount = getItemCount(player.items, 'royal_crown');
  const piggyCount = getItemCount(player.items, 'piggy_bank');

  // 1. Collect remaining materials into Material Bag carryover (2x next wave!)
  const pickups = pools.pickups.active;
  for (let i = 0; i < pickups.length; i++) {
    const p = pickups[i];
    if (p.kind === 'material' || p.kind === 'material_cursed') {
      player.savedMaterials += p.value;
    } else if (p.kind === 'crate') {
      player.pendingCrates += 1;
    } else if (p.kind === 'elite_crate') {
      player.pendingEliteCrates += 1;
    } else if (p.kind === 'gold_bag') {
      player.materials += p.value;
    }
  }
  pools.pickups.clear();
  pools.clearWaveEntities();

  // 2. Harvesting payout + growth (W1..20) or decay (Endless 21+)
  const h = player.computedStats.harvesting;
  if (h > 0) {
    player.materials += h;
    state.telemetry.materialsCollected += h;
    addPlayerXp(state, pools, h);
  }
  player.baseStats.harvesting = calculateNextHarvesting(player.baseStats.harvesting, state.wave, crownCount);

  // 3. Piggy Bank +20% interest on unspent materials (non-Demon)
  if (piggyCount > 0 && !characterUsesHpCurrency(charDef) && player.materials > 0) {
    const interest = Math.floor(player.materials * 0.2 * piggyCount);
    player.materials += interest;
    state.telemetry.materialsCollected += interest;
  }

  // 4. Demon material-to-MaxHP conversion (ratio 0.5 -> 2 materials = +1 Max HP)
  if (characterUsesHpCurrency(charDef) && player.materials > 0) {
    const ratio = characterMaterialsToHpRatio(charDef);
    if (ratio > 0) {
      const gainedHp = Math.floor(player.materials * ratio);
      const spent = Math.round(gainedHp / ratio);
      if (gainedHp > 0) {
        player.baseStats.maxHp += gainedHp;
        player.hp += gainedHp;
        player.materials = Math.max(0, player.materials - spent);
      }
    }
  }

  // 5. Recompute stats & record telemetry
  recomputeStats();
  player.hp = player.maxHp; // Full heal between waves (standard Brotato)
  state.telemetry.wavesCleared = Math.max(state.telemetry.wavesCleared, state.wave);
  state.telemetry.highestWave = Math.max(state.telemetry.highestWave, state.wave);
  state.telemetry.score += 100 * state.wave;
}

function pickSpawnPosAwayFromPlayer(state: SimState, minDist: number): { x: number; y: number } {
  const pad = WALL_MARGIN + 60;
  for (let tries = 0; tries < 10; tries++) {
    const x = randRange(state, pad, ARENA_WIDTH - pad);
    const y = randRange(state, pad, ARENA_HEIGHT - pad);
    if ((x - state.player.x) ** 2 + (y - state.player.y) ** 2 >= minDist * minDist) {
      return { x, y };
    }
  }
  return {
    x: state.player.x < ARENA_WIDTH * 0.5 ? ARENA_WIDTH - pad - 100 : pad + 100,
    y: state.player.y < ARENA_HEIGHT * 0.5 ? ARENA_HEIGHT - pad - 100 : pad + 100,
  };
}

function pickSpawnEntry(
  state: SimState,
  schedule: WaveScheduleEntry | undefined,
  elapsed: number,
  catalog: SimCatalog
): { enemyId: AnyEnemyId; groupSize?: [number, number] } | null {
  if (schedule && schedule.spawns.length > 0) {
    let totalWeight = 0;
    for (let i = 0; i < schedule.spawns.length; i++) {
      const s = schedule.spawns[i];
      if (s.minTimeSec !== undefined && elapsed < s.minTimeSec) continue;
      if (s.maxTimeSec !== undefined && elapsed > s.maxTimeSec) continue;
      totalWeight += s.weight;
    }
    if (totalWeight > 0) {
      let r = nextRandom(state) * totalWeight;
      for (let i = 0; i < schedule.spawns.length; i++) {
        const s = schedule.spawns[i];
        if (s.minTimeSec !== undefined && elapsed < s.minTimeSec) continue;
        if (s.maxTimeSec !== undefined && elapsed > s.maxTimeSec) continue;
        r -= s.weight;
        if (r <= 0) return { enemyId: s.enemyId, groupSize: s.groupSize };
      }
    }
  }

  // Fallback for Endless waves or missing schedule
  const ids = Object.keys(catalog.enemies) as AnyEnemyId[];
  let total = 0;
  for (let i = 0; i < ids.length; i++) {
    const d = catalog.enemies[ids[i]];
    if (d.kind === 'enemy' && (d.minWave ?? 1) <= state.wave) {
      total += d.spawnWeight ?? 10;
    }
  }
  if (total <= 0) return { enemyId: 'baby_alien' };
  let r = nextRandom(state) * total;
  for (let i = 0; i < ids.length; i++) {
    const d = catalog.enemies[ids[i]];
    if (d.kind === 'enemy' && (d.minWave ?? 1) <= state.wave) {
      r -= d.spawnWeight ?? 10;
      if (r <= 0) return { enemyId: d.id };
    }
  }
  return { enemyId: 'baby_alien' };
}

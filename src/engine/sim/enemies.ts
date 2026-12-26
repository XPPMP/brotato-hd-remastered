import type { CombatCallbacks, CombatSystem } from './combat';
import type { SimPools } from './pools';
import type { SpatialHash } from './spatialHash';
import type { LifeStealTracker, SimCatalog } from './stats';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  WALL_MARGIN,
  getItemCount,
  nextRandom,
  randRange,
} from './stats';
import type { AnyEnemyId, DangerConfig, EnemyEntity, SimState } from './types';

const sepScratch = new Int32Array(64);

export function getEndlessEnemyScale(wave: number): {
  hpMult: number;
  dmgMult: number;
  speedMult: number;
} {
  if (wave <= 20) return { hpMult: 1, dmgMult: 1, speedMult: 1 };
  const extra = wave - 20;
  return {
    hpMult: 1 + extra * 0.35 + Math.pow(extra, 1.35) * 0.12,
    dmgMult: 1 + extra * 0.22,
    speedMult: Math.min(1.6, 1 + extra * 0.03),
  };
}

export function rollEnemyCursed(
  state: SimState,
  dangerCfg: DangerConfig,
  curseEligible: boolean
): boolean {
  if (!curseEligible) return false;
  const chance = Math.min(0.65, state.player.computedStats.curse * 0.012 + dangerCfg.cursedEnemyChance);
  return chance > 0 && nextRandom(state) < chance;
}

export function queueSpawnIndicator(
  state: SimState,
  pools: SimPools,
  catalog: SimCatalog,
  defId: AnyEnemyId,
  x: number,
  y: number,
  dangerCfg: DangerConfig,
  forceCursed?: boolean
): boolean {
  const def = catalog.enemies[defId];
  if (!def) return false;
  const ind = pools.spawnIndicators.acquire();
  if (!ind) return false;

  const pad = WALL_MARGIN + Math.max(32, def.radius);
  ind.uid = state.nextUid++;
  ind.defId = defId;
  ind.kind = def.kind;
  ind.x = Math.max(pad, Math.min(ARENA_WIDTH - pad, x));
  ind.y = Math.max(pad, Math.min(ARENA_HEIGHT - pad, y));
  ind.timer = def.kind === 'boss' ? 1.25 : 1.0;
  ind.maxTimer = ind.timer;
  ind.radius = def.radius;
  ind.cursed =
    forceCursed !== undefined
      ? forceCursed
      : rollEnemyCursed(state, dangerCfg, def.curseEligible !== false && def.kind !== 'boss');
  return true;
}

export function spawnEnemyImmediate(
  state: SimState,
  pools: SimPools,
  catalog: SimCatalog,
  defId: AnyEnemyId,
  x: number,
  y: number,
  dangerCfg: DangerConfig,
  cursed = false,
  isSummoned = false
): EnemyEntity | null {
  const def = catalog.enemies[defId];
  if (!def) return null;
  const e = pools.enemies.acquire();
  if (!e) return null;

  const w = Math.max(0, state.wave - 1);
  const endless = getEndlessEnemyScale(state.wave);

  let hp = (def.baseHp + def.hpPerWave * w) * dangerCfg.enemyHpMult * endless.hpMult;
  let dmg = (def.baseDamage + def.damagePerWave * w) * dangerCfg.enemyDamageMult * endless.dmgMult;
  let spd = def.speed * dangerCfg.enemySpeedMult * endless.speedMult;
  let mat = def.materialDrop;

  // Cursed enemy multipliers: +60% HP, +25% speed, +35% dmg, 2x materials
  if (cursed) {
    hp *= 1.6;
    spd *= 1.25;
    dmg *= 1.35;
    mat *= 2;
  }

  e.uid = state.nextUid++;
  e.defId = defId;
  e.kind = def.kind;
  e.behavior = def.behavior;
  e.x = x;
  e.y = y;
  e.vx = 0;
  e.vy = 0;
  e.radius = def.radius;
  e.hp = Math.max(1, Math.round(hp));
  e.maxHp = e.hp;
  e.damage = Math.max(1, Math.round(dmg));
  e.speed = spd;
  e.cursed = cursed;
  e.curseMult = cursed ? 1.6 : 1;
  e.facing = 1;
  e.hitFlashTimer = 0;
  e.knockbackX = 0;
  e.knockbackY = 0;
  e.burnTimer = 0;
  e.burnDps = 0;
  e.burnTickAccum = 0;
  e.slowTimer = 0;
  e.slowFactor = 1;
  e.state = 'move';
  e.stateTimer = 0;
  e.attackCooldown = def.attackCooldown ? randRange(state, def.attackCooldown * 0.4, def.attackCooldown) : 2.0;
  e.aimAngle = 0;
  e.targetX = state.player.x;
  e.targetY = state.player.y;
  e.buffedByTimer = 0;
  e.animTime = randRange(state, 0, 1);
  e.animFrame = 0;
  e.xpValue = def.xpValue;
  e.materialDrop = mat;
  e.scoreValue = cursed ? Math.round(def.scoreValue * 1.5) : def.scoreValue;
  e.phase = 1;
  e.patternIndex = 0;
  e.isSummoned = isSummoned;
  return e;
}

export function updateSpawnIndicators(
  state: SimState,
  pools: SimPools,
  catalog: SimCatalog,
  dangerCfg: DangerConfig,
  dt: number
): void {
  const list = pools.spawnIndicators.active;
  for (let i = list.length - 1; i >= 0; i--) {
    const ind = list[i];
    ind.timer -= dt;
    if (ind.timer <= 0) {
      spawnEnemyImmediate(state, pools, catalog, ind.defId, ind.x, ind.y, dangerCfg, ind.cursed, false);
      pools.emitParticle(ind.cursed ? 'curse' : 'dust', ind.x, ind.y, ind.cursed ? 0xb44cff : 0xc2b29f, 5, 5);
      pools.spawnIndicators.releaseAt(i);
    }
  }
}

export function updateEnemies(
  state: SimState,
  pools: SimPools,
  catalog: SimCatalog,
  enemyHash: SpatialHash,
  combat: CombatSystem,
  lifeStealTracker: LifeStealTracker,
  dangerCfg: DangerConfig,
  dt: number,
  callbacks: CombatCallbacks
): void {
  const enemies = pools.enemies.active;
  const { player } = state;
  const minX = WALL_MARGIN;
  const maxX = ARENA_WIDTH - WALL_MARGIN;
  const minY = WALL_MARGIN;
  const maxY = ARENA_HEIGHT - WALL_MARGIN;

  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.hp <= 0) continue;

    if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
    if (e.slowTimer > 0) {
      e.slowTimer -= dt;
      if (e.slowTimer <= 0) e.slowFactor = 1;
    }
    if (e.buffedByTimer > 0) e.buffedByTimer = Math.max(0, e.buffedByTimer - dt);

    // Burn DoT tick every 0.5s
    if (e.burnTimer > 0) {
      e.burnTimer -= dt;
      e.burnTickAccum += dt;
      if (e.burnTickAccum >= 0.5) {
        e.burnTickAccum = 0;
        const burnDmg = Math.max(1, Math.round(e.burnDps * 0.5));
        e.hp -= burnDmg;
        state.telemetry.damageDealt += burnDmg;
        state.dpsWindowDamage += burnDmg;
        pools.emitDamageNumber(e.x, e.y - e.radius, burnDmg, 'burn', 0.45);
        pools.emitParticle('burn', e.x, e.y, 0xff7733, 2, 4);
        if (e.hp <= 0) {
          combat.handleEnemyDeath(state, pools, catalog, enemyHash, e, null, false, lifeStealTracker, callbacks);
          continue;
        }
      }
    }

    if (e.kind === 'tree') continue;

    // Animation loop (4 frames)
    e.animTime += dt * (e.kind === 'boss' ? 5.5 : e.kind === 'elite' ? 6 : 7);
    e.animFrame = ((e.animTime | 0) & 3) as 0 | 1 | 2 | 3;

    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    const buffMult = e.buffedByTimer > 0 ? 1.25 : 1;
    const moveSpd = e.speed * e.slowFactor * buffMult;
    const def = catalog.enemies[e.defId];

    // Boss phase transitions
    if (e.kind === 'boss' && e.phase === 1 && e.hp <= e.maxHp * 0.5) {
      e.phase = 2;
      state.screenShake = Math.max(state.screenShake, 12);
      pools.emitParticle('curse', e.x, e.y, 0xc055ff, 18, 12);
      pools.emitAudio('boss_roar', 0.7, 0.9);
      emitRadialEnemyVolley(state, pools, e.x, e.y, 16, 260, e.damage, 0xbb33ff, 'boss_wave');
    }

    e.attackCooldown -= dt;

    switch (e.behavior) {
      case 'chase':
      case 'bomber': {
        e.vx = nx * moveSpd;
        e.vy = ny * moveSpd;
        if (e.behavior === 'bomber' && dist < e.radius + player.radius + 20) {
          e.hp = 0;
          combat.handleEnemyDeath(state, pools, catalog, enemyHash, e, null, false, lifeStealTracker, callbacks);
          continue;
        }
        break;
      }

      case 'fin': {
        const waveOff = Math.sin(e.animTime * 1.4 + e.uid) * 0.75;
        e.vx = (nx - ny * waveOff) * moveSpd;
        e.vy = (ny + nx * waveOff) * moveSpd;
        break;
      }

      case 'loot': {
        // Flees from player!
        e.vx = -nx * moveSpd;
        e.vy = -ny * moveSpd;
        break;
      }

      case 'spit': {
        if (dist > 340) {
          e.vx = nx * moveSpd;
          e.vy = ny * moveSpd;
        } else if (dist < 190) {
          e.vx = -nx * moveSpd * 0.65;
          e.vy = -ny * moveSpd * 0.65;
        } else {
          e.vx *= 0.85;
          e.vy *= 0.85;
        }
        if (e.attackCooldown <= 0 && dist < 560) {
          e.attackCooldown = def?.attackCooldown ?? 2.4;
          const pSpd = def?.projectileSpeed ?? 300;
          spawnEnemyProjectile(state, pools, e.x, e.y, Math.atan2(dy, dx), pSpd, e.damage, 0x62ff85, 'enemy_orb');
        }
        break;
      }

      case 'buffer': {
        e.vx = nx * moveSpd * 0.65;
        e.vy = ny * moveSpd * 0.65;
        if (e.attackCooldown <= 0) {
          e.attackCooldown = 3.0;
          const nCount = enemyHash.queryRadius(e.x, e.y, 200, sepScratch);
          for (let k = 0; k < nCount; k++) {
            const ally = enemies[sepScratch[k]];
            if (ally && ally.hp > 0 && ally.kind !== 'tree' && ally.uid !== e.uid) {
              ally.buffedByTimer = 2.5;
            }
          }
          pools.emitParticle('curse', e.x, e.y, 0xffe45e, 6, 6);
        }
        break;
      }

      case 'summon': {
        if (dist > 360) {
          e.vx = nx * moveSpd;
          e.vy = ny * moveSpd;
        } else if (dist < 220) {
          e.vx = -nx * moveSpd * 0.6;
          e.vy = -ny * moveSpd * 0.6;
        } else {
          e.vx *= 0.85;
          e.vy *= 0.85;
        }
        if (e.attackCooldown <= 0 && enemies.length < 350) {
          e.attackCooldown = def?.attackCooldown ?? 5.5;
          const ang = randRange(state, 0, Math.PI * 2);
          queueSpawnIndicator(state, pools, catalog, 'baby_alien', e.x + Math.cos(ang) * 70, e.y + Math.sin(ang) * 70, dangerCfg, false);
        }
        break;
      }

      case 'lurk': {
        e.vx = nx * moveSpd * 0.7;
        e.vy = ny * moveSpd * 0.7;
        if (e.attackCooldown <= 0 && dist < 440) {
          e.attackCooldown = def?.attackCooldown ?? 3.6;
          spawnTelegraphCircle(state, pools, player.x, player.y, 78, 0.85, e.damage, 0xb44cff);
        }
        break;
      }

      case 'charge': {
        updateChargerState(state, pools, e, nx, ny, moveSpd, def?.telegraphDuration ?? 0.65, def?.dashSpeed ?? moveSpd * 3.1, def?.dashDuration ?? 0.45, dt, def?.attackCooldown ?? 3.2);
        break;
      }

      case 'elite_rhino': {
        const dashDone = updateChargerState(state, pools, e, nx, ny, moveSpd, 0.75, moveSpd * 3.4, 0.52, dt, 2.8);
        if (dashDone) {
          emitRadialEnemyVolley(state, pools, e.x, e.y, 8, 250, e.damage, 0xff5a36, 'enemy_shard');
        }
        break;
      }

      case 'elite_butcher': {
        e.vx = nx * moveSpd;
        e.vy = ny * moveSpd;
        if (e.attackCooldown <= 0) {
          e.attackCooldown = 2.1;
          e.state = 'attack';
          e.stateTimer = 0.35;
          emitRadialEnemyVolley(state, pools, e.x, e.y, 12, 260, e.damage, 0xff3b5c, 'enemy_shard');
        }
        break;
      }

      case 'elite_monk': {
        e.vx = nx * moveSpd * 0.65;
        e.vy = ny * moveSpd * 0.65;
        if (e.attackCooldown <= 0) {
          e.attackCooldown = 1.9;
          e.patternIndex = (e.patternIndex + 1) % 2;
          if (e.patternIndex === 0) {
            emitRadialEnemyVolley(state, pools, e.x, e.y, 10, 240, e.damage, 0xffd046, 'enemy_orb', e.animTime);
          } else {
            spawnTelegraphCircle(state, pools, player.x, player.y, 92, 0.9, e.damage, 0xff4c5b);
          }
        }
        break;
      }

      case 'elite_croc': {
        e.vx = nx * moveSpd;
        e.vy = ny * moveSpd;
        if (e.attackCooldown <= 0) {
          e.attackCooldown = 2.2;
          const baseAng = Math.atan2(dy, dx);
          for (let s = -2; s <= 2; s++) {
            spawnEnemyProjectile(state, pools, e.x, e.y, baseAng + s * 0.22, 310, e.damage, 0x6bff91, 'enemy_shard');
          }
          spawnAcidPool(state, pools, e.x, e.y, 75, 4.5, Math.max(2, Math.round(e.damage * 0.6)));
        }
        break;
      }

      case 'boss_hive': {
        // Hive Overlord: bullet rings + minion spawns + telegraphed shockwaves
        if (dist > 280) {
          e.vx = nx * moveSpd;
          e.vy = ny * moveSpd;
        } else {
          const strafe = e.phase === 2 ? 0.9 : 0.6;
          e.vx = -ny * moveSpd * strafe;
          e.vy = nx * moveSpd * strafe;
        }
        if (e.attackCooldown <= 0) {
          e.attackCooldown = e.phase === 2 ? 1.5 : 2.2;
          e.patternIndex = (e.patternIndex + 1) % 3;
          e.state = 'attack';
          e.stateTimer = 0.45;
          if (e.patternIndex === 0) {
            emitRadialEnemyVolley(state, pools, e.x, e.y, e.phase === 2 ? 20 : 14, 240, e.damage, 0x9bff4d, 'boss_wave', e.animTime * 0.5);
          } else if (e.patternIndex === 1) {
            spawnTelegraphCircle(state, pools, player.x, player.y, 120, 0.95, e.damage, 0x76ff45);
            if (enemies.length < 320) {
              for (let m = 0; m < (e.phase === 2 ? 3 : 2); m++) {
                const a = randRange(state, 0, Math.PI * 2);
                queueSpawnIndicator(state, pools, catalog, m === 0 ? 'spitter' : 'baby_alien', e.x + Math.cos(a) * 90, e.y + Math.sin(a) * 90, dangerCfg, false);
              }
            }
          } else {
            const baseAng = Math.atan2(dy, dx);
            for (let s = -3; s <= 3; s++) {
              spawnEnemyProjectile(state, pools, e.x, e.y, baseAng + s * 0.16, 320, e.damage, 0xb9ff4d, 'enemy_orb');
            }
          }
        }
        break;
      }

      case 'boss_leviathan': {
        // Abyssal Leviathan: lunges + shockwaves + tentacle slams + acid
        if (e.state === 'telegraph' || e.state === 'attack') {
          const finished = updateChargerState(state, pools, e, nx, ny, moveSpd, 0.72, moveSpd * 3.8, 0.55, dt, e.phase === 2 ? 1.7 : 2.5);
          if (finished) {
            emitRadialEnemyVolley(state, pools, e.x, e.y, e.phase === 2 ? 16 : 12, 270, e.damage, 0xc055ff, 'boss_wave');
            spawnAcidPool(state, pools, e.x, e.y, 95, 5.0, Math.max(3, Math.round(e.damage * 0.6)));
          }
        } else {
          e.vx = nx * moveSpd * (e.phase === 2 ? 1.2 : 1.0);
          e.vy = ny * moveSpd * (e.phase === 2 ? 1.2 : 1.0);
          if (e.attackCooldown <= 0) {
            e.patternIndex = (e.patternIndex + 1) % 3;
            if (e.patternIndex === 0) {
              // Start lunge charge
              e.state = 'telegraph';
              e.stateTimer = 0.72;
              e.aimAngle = Math.atan2(dy, dx);
              e.vx = 0;
              e.vy = 0;
              spawnTelegraphLine(state, pools, e.x, e.y, e.aimAngle, 460, e.radius * 1.4, 0.72, 0xc055ff);
            } else if (e.patternIndex === 1) {
              e.attackCooldown = e.phase === 2 ? 1.4 : 2.1;
              const slams = e.phase === 2 ? 3 : 2;
              for (let s = 0; s < slams; s++) {
                const ox = s === 0 ? 0 : randRange(state, -140, 140);
                const oy = s === 0 ? 0 : randRange(state, -140, 140);
                spawnTelegraphCircle(state, pools, player.x + ox, player.y + oy, 110, 0.9, e.damage, 0xbb33ff);
              }
            } else {
              e.attackCooldown = e.phase === 2 ? 1.6 : 2.2;
              emitRadialEnemyVolley(state, pools, e.x, e.y, e.phase === 2 ? 18 : 12, 260, e.damage, 0x55aaff, 'enemy_shard', e.animTime);
            }
          }
        }
        break;
      }
    }

    if (e.state === 'attack' && e.behavior !== 'charge' && e.behavior !== 'elite_rhino' && e.behavior !== 'boss_leviathan') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) e.state = 'move';
    }

    // Soft enemy-enemy separation (capped at 6 neighbors for fast 400+ horde!)
    let sepX = 0;
    let sepY = 0;
    const nCount = enemyHash.queryRadius(e.x, e.y, e.radius * 1.4, sepScratch);
    let checked = 0;
    for (let k = 0; k < nCount && checked < 6; k++) {
      const otherIdx = sepScratch[k];
      if (otherIdx === i) continue;
      const other = enemies[otherIdx];
      if (!other || other.hp <= 0 || other.kind === 'tree') continue;
      checked++;
      const sdx = e.x - other.x;
      const sdy = e.y - other.y;
      const minD = e.radius + other.radius;
      const dSq = sdx * sdx + sdy * sdy;
      if (dSq > 0.01 && dSq < minD * minD) {
        const d = Math.sqrt(dSq);
        const push = (minD - d) * 3.2;
        sepX += (sdx / d) * push;
        sepY += (sdy / d) * push;
      }
    }

    // Apply knockback decay
    e.knockbackX *= 0.84;
    e.knockbackY *= 0.84;

    e.x += (e.vx + sepX + e.knockbackX) * dt;
    e.y += (e.vy + sepY + e.knockbackY) * dt;

    // Clamp inside arena walls
    if (e.x < minX + e.radius) e.x = minX + e.radius;
    else if (e.x > maxX - e.radius) e.x = maxX - e.radius;
    if (e.y < minY + e.radius) e.y = minY + e.radius;
    else if (e.y > maxY - e.radius) e.y = maxY - e.radius;

    if (e.vx > 8) e.facing = 1;
    else if (e.vx < -8) e.facing = -1;

    // Contact damage against player
    const pdx = player.x - e.x;
    const pdy = player.y - e.y;
    const rSum = player.radius + e.radius * 0.85;
    if (pdx * pdx + pdy * pdy <= rSum * rSum) {
      combat.damagePlayer(state, pools, catalog, enemyHash, e.damage * buffMult, lifeStealTracker, callbacks);
    }
  }
}

export function cleanupDeadEnemies(
  state: SimState,
  pools: SimPools,
  catalog: SimCatalog
): void {
  const enemies = pools.enemies.active;
  const luck = state.player.computedStats.luck;
  const treasureMapCount = getItemCount(state.player.items, 'treasure_map');
  const starfishCount = getItemCount(state.player.items, 'starfish');

  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (e.hp > 0) continue;

    // Award telemetry & score
    state.telemetry.enemiesKilled += 1;
    state.telemetry.score += e.scoreValue;
    state.player.killsThisWave += 1;
    state.player.totalKills += 1;
    if (e.kind === 'elite') state.telemetry.elitesKilled += 1;
    if (e.kind === 'boss') state.telemetry.bossesKilled += 1;

    // Drop materials
    let matDrop = e.materialDrop;
    if (e.cursed && starfishCount > 0 && nextRandom(state) < Math.min(0.95, 0.25 * starfishCount)) {
      matDrop += 2;
    }
    const matCount = Math.min(e.kind === 'boss' ? 12 : e.kind === 'elite' ? 6 : 3, Math.max(1, matDrop));
    const perOrb = Math.max(1, Math.round(matDrop / matCount));
    for (let m = 0; m < matCount; m++) {
      const p = pools.pickups.acquire();
      if (!p) break;
      p.uid = state.nextUid++;
      p.kind = e.cursed ? 'material_cursed' : 'material';
      p.x = e.x + randRange(state, -18, 18);
      p.y = e.y + randRange(state, -18, 18);
      p.radius = 10;
      p.value = m === 0 ? Math.max(1, matDrop - perOrb * (matCount - 1)) : perOrb;
      p.cursed = e.cursed;
      p.life = 120;
      p.bobPhase = nextRandom(state) * Math.PI * 2;
    }

    // Loot crate / Fruit drops
    const luckFactor = Math.max(0.5, 1 + luck / 100 + treasureMapCount * 0.15);
    if (e.kind === 'elite') {
      // Guaranteed red elite crate!
      spawnPickup(state, pools, 'elite_crate', e.x, e.y, 1, e.cursed);
    } else if (e.kind === 'tree') {
      spawnPickup(state, pools, 'fruit', e.x + randRange(state, -12, 12), e.y + randRange(state, -12, 12), 1, false);
      const crateChance = Math.min(0.7, (e.cursed ? 0.35 : 0.18) * luckFactor);
      if (nextRandom(state) < crateChance) {
        spawnPickup(state, pools, 'crate', e.x, e.y, 1, e.cursed);
      }
    } else if (e.behavior === 'loot') {
      spawnPickup(state, pools, 'gold_bag', e.x, e.y, 15 + state.wave * 3, e.cursed);
      spawnPickup(state, pools, 'crate', e.x + 12, e.y, 1, e.cursed);
    } else if (e.kind === 'enemy') {
      const fruitChance = Math.min(0.18, 0.025 * luckFactor);
      const crateChance = Math.min(0.12, (e.cursed ? 0.04 : 0.012) * luckFactor);
      if (nextRandom(state) < crateChance) {
        spawnPickup(state, pools, 'crate', e.x, e.y, 1, e.cursed);
      } else if (nextRandom(state) < fruitChance) {
        spawnPickup(state, pools, 'fruit', e.x, e.y, 1, false);
      }
    }

    pools.emitParticle('blood', e.x, e.y, e.cursed ? 0xb44cff : e.kind === 'tree' ? 0x67b849 : 0x8e1f2f, e.kind === 'boss' ? 24 : 7, e.kind === 'boss' ? 12 : 6);
    pools.enemies.releaseAt(i);
    void catalog;
  }
}

export function spawnPickup(
  state: SimState,
  pools: SimPools,
  kind: 'material' | 'material_cursed' | 'fruit' | 'crate' | 'elite_crate' | 'gold_bag',
  x: number,
  y: number,
  value: number,
  cursed = false
): void {
  const p = pools.pickups.acquire();
  if (!p) return;
  p.uid = state.nextUid++;
  p.kind = kind;
  p.x = Math.max(WALL_MARGIN + 10, Math.min(ARENA_WIDTH - WALL_MARGIN - 10, x));
  p.y = Math.max(WALL_MARGIN + 10, Math.min(ARENA_HEIGHT - WALL_MARGIN - 10, y));
  p.radius = kind === 'crate' || kind === 'elite_crate' ? 16 : kind === 'fruit' ? 12 : 10;
  p.value = value;
  p.magnetized = false;
  p.cursed = cursed;
  p.life = 120;
  p.bobPhase = nextRandom(state) * Math.PI * 2;
}

function updateChargerState(
  state: SimState,
  pools: SimPools,
  e: EnemyEntity,
  nx: number,
  ny: number,
  moveSpd: number,
  telegraphDur: number,
  dashSpd: number,
  dashDur: number,
  dt: number,
  nextCd: number
): boolean {
  if (e.state === 'move') {
    e.vx = nx * moveSpd;
    e.vy = ny * moveSpd;
    if (e.attackCooldown <= 0) {
      e.state = 'telegraph';
      e.stateTimer = telegraphDur;
      e.aimAngle = Math.atan2(ny, nx);
      e.vx = 0;
      e.vy = 0;
      spawnTelegraphLine(state, pools, e.x, e.y, e.aimAngle, dashSpd * dashDur, e.radius * 1.2, telegraphDur, e.cursed ? 0xb44cff : 0xff4444);
    }
    return false;
  }
  if (e.state === 'telegraph') {
    e.vx = 0;
    e.vy = 0;
    e.stateTimer -= dt;
    if (e.stateTimer <= 0) {
      e.state = 'attack';
      e.stateTimer = dashDur;
    }
    return false;
  }
  if (e.state === 'attack') {
    e.vx = Math.cos(e.aimAngle) * dashSpd;
    e.vy = Math.sin(e.aimAngle) * dashSpd;
    e.stateTimer -= dt;
    if (e.stateTimer <= 0) {
      e.state = 'move';
      e.attackCooldown = nextCd;
      return true;
    }
    return false;
  }
  e.state = 'move';
  return false;
}

function spawnEnemyProjectile(
  state: SimState,
  pools: SimPools,
  x: number,
  y: number,
  angle: number,
  speed: number,
  damage: number,
  color: number,
  style: 'enemy_orb' | 'enemy_shard' | 'boss_wave'
): void {
  const p = pools.projectiles.acquire();
  if (!p) return;
  p.uid = state.nextUid++;
  p.fromPlayer = false;
  p.x = x;
  p.y = y;
  p.vx = Math.cos(angle) * speed;
  p.vy = Math.sin(angle) * speed;
  p.radius = style === 'boss_wave' ? 11 : 8;
  p.damage = damage;
  p.crit = false;
  p.knockback = 0;
  p.life = 4.2;
  p.maxLife = 4.2;
  p.pierceLeft = 0;
  p.bounceLeft = 0;
  p.chainLeft = 0;
  p.hitEnemyIds.length = 0;
  p.color = color;
  p.style = style;
  p.rotation = angle;
}

function emitRadialEnemyVolley(
  state: SimState,
  pools: SimPools,
  x: number,
  y: number,
  count: number,
  speed: number,
  damage: number,
  color: number,
  style: 'enemy_orb' | 'enemy_shard' | 'boss_wave',
  phaseOffset = 0
): void {
  for (let i = 0; i < count; i++) {
    const ang = phaseOffset + (Math.PI * 2 * i) / count;
    spawnEnemyProjectile(state, pools, x, y, ang, speed, damage, color, style);
  }
}

function spawnTelegraphCircle(
  state: SimState,
  pools: SimPools,
  x: number,
  y: number,
  radius: number,
  duration: number,
  damage: number,
  color: number
): void {
  const h = pools.hazards.acquire();
  if (!h) return;
  h.uid = state.nextUid++;
  h.kind = 'telegraph_circle';
  h.x = Math.max(WALL_MARGIN + 20, Math.min(ARENA_WIDTH - WALL_MARGIN - 20, x));
  h.y = Math.max(WALL_MARGIN + 20, Math.min(ARENA_HEIGHT - WALL_MARGIN - 20, y));
  h.radius = radius;
  h.timer = duration;
  h.maxTimer = duration;
  h.damage = damage;
  h.fromPlayer = false;
  h.triggered = false;
  h.color = color;
}

function spawnTelegraphLine(
  state: SimState,
  pools: SimPools,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  duration: number,
  color: number
): void {
  const h = pools.hazards.acquire();
  if (!h) return;
  h.uid = state.nextUid++;
  h.kind = 'telegraph_line';
  h.x = x;
  h.y = y;
  h.targetX = x + Math.cos(angle) * length;
  h.targetY = y + Math.sin(angle) * length;
  h.radius = length;
  h.width = width;
  h.angle = angle;
  h.timer = duration;
  h.maxTimer = duration;
  h.damage = 0;
  h.fromPlayer = false;
  h.triggered = true;
  h.color = color;
}

function spawnAcidPool(
  state: SimState,
  pools: SimPools,
  x: number,
  y: number,
  radius: number,
  duration: number,
  damage: number
): void {
  const h = pools.hazards.acquire();
  if (!h) return;
  h.uid = state.nextUid++;
  h.kind = 'acid_pool';
  h.x = x;
  h.y = y;
  h.radius = radius;
  h.timer = duration;
  h.maxTimer = duration;
  h.damage = damage;
  h.fromPlayer = false;
  h.tickAccum = 0;
  h.color = 0x52ff6e;
}

import type { SimPools } from './pools';
import type { SpatialHash } from './spatialHash';
import type { LifeStealTracker, SimCatalog } from './stats';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  WALL_MARGIN,
  calculateArmorMultiplier,
  calculateAttackCooldown,
  characterExplodesOnHit,
  computeWeaponDamage,
  computeWeaponRange,
  effectiveDodge,
  getDodgeCap,
  getItemCount,
  nextRandom,
  randRange,
} from './stats';
import { computeMuzzleWorldOffset, computeWeaponSlotOffset } from './weaponLayout';
import type {
  CharacterDef,
  DangerConfig,
  EnemyEntity,
  HazardEntity,
  ProjectileEntity,
  SimInput,
  SimState,
  StructureEntity,
  StructureKind,
  WeaponDef,
  WeaponInstance,
} from './types';

export interface CombatCallbacks {
  onEnemyKilled: (enemy: EnemyEntity, killerWeapon: WeaponInstance | null, wasCrit: boolean) => void;
  onPlayerDamaged: (actualDamage: number) => void;
  onPlayerDied: () => void;
  onStatsDirty: () => void;
  getDangerConfig: () => DangerConfig;
}

const STRUCTURE_KEYS: StructureKind[] = [
  'turret',
  'incendiary_turret',
  'laser_turret',
  'med_turret',
  'landmine',
];

const MELEE_SWING_DURATION = 0.2;
const BOSS_WAVE_MIN_RADIUS = 120;

// Pre-allocated scratch arrays (zero GC in hot loop)
const nearestEnemyBuf = new Int32Array(256);

export class CombatSystem {
  private alienEyesTimer = 3.0;
  private bloodyHandTimer = 1.0;
  private sunkenAnchorTimer = 2.5;
  private readonly treeFlags = new Uint8Array(600);
  private readonly meleeHitScratch: number[] = [];

  resetWaveTimers(): void {
    this.alienEyesTimer = 2.5;
    this.bloodyHandTimer = 1.0;
    this.sunkenAnchorTimer = 2.5;
  }

  spawnWaveStructures(state: SimState, pools: SimPools, catalog: SimCatalog): void {
    const { player } = state;
    const stats = player.computedStats;
    const nearPlayer = Boolean(catalog.characters[player.characterId]?.specialFlags?.structuresSpawnClose);
    for (let k = 0; k < STRUCTURE_KEYS.length; k++) {
      const kind = STRUCTURE_KEYS[k];
      const count = getItemCount(player.items, kind);
      let extra = 0;
      for (let i = 0; i < player.items.length; i++) {
        const inst = player.items[i];
        const def = catalog.items[inst.defId];
        if (def && def.grantsStructure === kind && inst.defId !== kind) {
          extra += inst.count;
        }
      }
      for (let i = 0; i < player.weapons.length; i++) {
        const wDef = catalog.weapons[player.weapons[i].defId];
        if (wDef?.specialParams?.grantsStructure === kind) {
          extra += 1;
        }
      }
      const total = count + extra;
      for (let n = 0; n < total; n++) {
        this.spawnStructure(state, pools, kind, stats.engineering, nearPlayer);
      }
    }
  }

  spawnStructure(
    state: SimState,
    pools: SimPools,
    kind: StructureKind,
    engineering: number,
    nearPlayer: boolean,
    px?: number,
    py?: number
  ): StructureEntity | null {
    const s = pools.structures.acquire();
    if (!s) return null;
    s.uid = state.nextUid++;
    s.kind = kind;
    const margin = WALL_MARGIN + 90;
    if (px !== undefined && py !== undefined) {
      s.x = Math.max(margin, Math.min(ARENA_WIDTH - margin, px));
      s.y = Math.max(margin, Math.min(ARENA_HEIGHT - margin, py));
    } else if (nearPlayer) {
      const ang = randRange(state, 0, Math.PI * 2);
      const dist = randRange(state, 60, 180);
      s.x = Math.max(margin, Math.min(ARENA_WIDTH - margin, state.player.x + Math.cos(ang) * dist));
      s.y = Math.max(margin, Math.min(ARENA_HEIGHT - margin, state.player.y + Math.sin(ang) * dist));
    } else {
      s.x = randRange(state, margin, ARENA_WIDTH - margin);
      s.y = randRange(state, margin, ARENA_HEIGHT - margin);
    }

    s.radius = kind === 'landmine' ? 18 : 22;
    s.cooldown = randRange(state, 0.2, 0.8);
    s.aimAngle = 0;
    s.life = state.waveDuration + 10;
    s.maxLife = s.life;
    s.triggered = false;
    s.pulseTimer = 0;
    s.cursed = false;

    switch (kind) {
      case 'turret':
        s.range = 420;
        s.damage = Math.max(8, 10 + engineering * 0.8);
        break;
      case 'incendiary_turret':
        s.range = 380;
        s.damage = Math.max(6, 7 + engineering * 0.65);
        break;
      case 'laser_turret':
        s.range = 520;
        s.damage = Math.max(18, 20 + engineering * 1.4);
        break;
      case 'med_turret':
        s.range = 600;
        s.damage = Math.max(3, 3 + engineering * 0.15);
        break;
      case 'landmine':
        s.range = 52;
        s.damage = Math.max(25, 30 + engineering * 1.5);
        break;
    }
    return s;
  }

  rebuildEnemyHash(enemies: readonly EnemyEntity[], enemyHash: SpatialHash): void {
    enemyHash.clear();
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.hp > 0) {
        enemyHash.insert(i, e.x, e.y, e.radius);
        if (i < this.treeFlags.length) {
          this.treeFlags[i] = e.kind === 'tree' ? 1 : 0;
        }
      }
    }
  }

  updatePlayerPassiveTimers(
    state: SimState,
    pools: SimPools,
    catalog: SimCatalog,
    enemyHash: SpatialHash,
    dt: number,
    lifeStealTracker: LifeStealTracker,
    callbacks: CombatCallbacks
  ): void {
    const { player } = state;
    const stats = player.computedStats;
    const charDef = catalog.characters[player.characterId];

    // Advance rolling 1-second Life Steal window
    lifeStealTracker.advanceTick();

    // Update invuln & hit flash timers
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.hitFlashTimer > 0) player.hitFlashTimer = Math.max(0, player.hitFlashTimer - dt);

    // HP Regen
    if (stats.hpRegen > 0 && player.hp > 0 && player.hp < player.maxHp) {
      player.regenAccumulator += dt;
      const interval = stats.hpRegen <= 0 ? Infinity : 5 / (1 + (stats.hpRegen - 1) / 2.25);
      while (player.regenAccumulator >= interval && player.hp < player.maxHp) {
        player.regenAccumulator -= interval;
        player.hp = Math.min(player.maxHp, player.hp + 1);
        pools.emitDamageNumber(player.x, player.y - 26, 1, 'heal', 0.55);
      }
    } else if (player.regenAccumulator > 0) {
      player.regenAccumulator = 0;
    }

    // Bloody Hand: 1 non-lethal self-damage per second during combat
    const bloodyHandCount = getItemCount(player.items, 'bloody_hand');
    if (bloodyHandCount > 0 && player.hp > 1) {
      this.bloodyHandTimer -= dt;
      if (this.bloodyHandTimer <= 0) {
        this.bloodyHandTimer = 1.0;
        player.hp = Math.max(1, player.hp - 1);
        pools.emitParticle('blood', player.x, player.y, 0xd63333, 3, 4);
      }
    }

    // Alien Eyes: periodic radial elemental bolts
    const alienEyesCount = getItemCount(player.items, 'alien_eyes');
    if (alienEyesCount > 0) {
      this.alienEyesTimer -= dt;
      if (this.alienEyesTimer <= 0) {
        this.alienEyesTimer = 3.0;
        const bolts = 6 * alienEyesCount;
        const dmg = Math.max(6, (8 + stats.maxHp * 0.5) * Math.max(0.2, 1 + stats.damagePct / 100));
        for (let i = 0; i < bolts; i++) {
          const ang = (Math.PI * 2 * i) / bolts;
          this.spawnPlayerProjectile(
            state,
            pools,
            player.x,
            player.y,
            ang,
            560,
            dmg,
            false,
            18,
            1.1,
            0,
            0,
            0,
            0x7cf58c,
            'orb',
            true,
            0,
            0,
            0,
            1,
            0,
            null
          );
        }
        pools.emitAudio('laser', 0.5, 1.2);
      }
    }

    // Sunken Anchor: pulsing shockwave when moving slowly / holding ground
    const anchorCount = getItemCount(player.items, 'sunken_anchor');
    if (anchorCount > 0) {
      const speedSq = player.vx * player.vx + player.vy * player.vy;
      if (speedSq < 12000) {
        this.sunkenAnchorTimer -= dt;
        if (this.sunkenAnchorTimer <= 0) {
          this.sunkenAnchorTimer = 2.4;
          const radius = 150 + anchorCount * 20;
          const dmg =
            Math.max(12, 18 + stats.maxHp * 0.6 + stats.armor * 1.5) *
            Math.max(0.2, 1 + stats.damagePct / 100) *
            anchorCount;
          this.triggerExplosion(
            state,
            pools,
            catalog,
            enemyHash,
            player.x,
            player.y,
            radius,
            dmg,
            true,
            0x5c85ff,
            lifeStealTracker,
            callbacks,
            null
          );
        }
      }
    }

    // Avoid unused warning if charDef checked elsewhere
    void charDef;
  }

  updateWeapons(
    state: SimState,
    pools: SimPools,
    catalog: SimCatalog,
    enemyHash: SpatialHash,
    input: SimInput,
    dt: number,
    lifeStealTracker: LifeStealTracker,
    callbacks: CombatCallbacks
  ): void {
    const { player } = state;
    const weapons = player.weapons;
    const stats = player.computedStats;
    const charDef = catalog.characters[player.characterId];
    if (!charDef || weapons.length === 0) return;

    const wCount = weapons.length;
    const useManual = input.aimMode === 'manual' && input.aimActive;
    const facingAngle = player.facing < 0 ? Math.PI : 0;
    const manualAngle = useManual ? Math.atan2(input.aimY, input.aimX) : facingAngle;

    for (let i = 0; i < wCount; i++) {
      const w = weapons[i];
      const def = catalog.weapons[w.defId];
      if (!def) continue;
      const tierStats = def.tiers[w.tier];

      if (w.recoil && w.recoil > 0) {
        w.recoil = Math.max(0, w.recoil - dt * 6);
      }

      if (w.cooldownTimer > 0) {
        w.cooldownTimer -= dt;
      }

      // Compute range and find target using snug hand slots
      const range = computeWeaponRange(w, def, stats, charDef);
      let targetIdx = -1;
      let slot = computeWeaponSlotOffset(i, wCount, w.aimAngle || facingAngle, player.facing);

      if (wCount === 1) {
        // For a single weapon, choose target from player center first so the active hand switches smoothly
        let initialAim = useManual ? manualAngle : facingAngle;
        if (!useManual) {
          targetIdx = enemyHash.findNearest(player.x, player.y, range, -1, true, this.treeFlags);
          if (targetIdx === -1) {
            targetIdx = enemyHash.findNearest(player.x, player.y, range, -1, false);
          }
          if (targetIdx !== -1) {
            const te = state.enemies[targetIdx];
            initialAim = Math.atan2(te.y - player.y, te.x - player.x);
          }
        }
        slot = computeWeaponSlotOffset(0, 1, initialAim, player.facing);
        w.orbitX = player.x + slot.ox;
        w.orbitY = player.y + slot.oy;
        w.orbitAngle = slot.restAngle;

        if (useManual) {
          w.aimAngle = manualAngle;
          w.targetX = w.orbitX + Math.cos(manualAngle) * range;
          w.targetY = w.orbitY + Math.sin(manualAngle) * range;
        } else if (targetIdx !== -1) {
          const te = state.enemies[targetIdx];
          w.targetX = te.x;
          w.targetY = te.y;
          w.aimAngle = Math.atan2(te.y - w.orbitY, te.x - w.orbitX);
        } else {
          w.aimAngle = slot.restAngle;
          w.targetX = w.orbitX + Math.cos(slot.restAngle) * 120;
          w.targetY = w.orbitY + Math.sin(slot.restAngle) * 120;
        }
      } else {
        const searchX = player.x + slot.ox;
        const searchY = player.y + slot.oy;
        if (!useManual) {
          targetIdx = enemyHash.findNearest(searchX, searchY, range, -1, true, this.treeFlags);
          if (targetIdx === -1) {
            // Fallback to trees if no combat enemies in range
            targetIdx = enemyHash.findNearest(searchX, searchY, range, -1, false);
          }
        }

        if (useManual) {
          w.aimAngle = manualAngle;
        } else if (targetIdx !== -1) {
          const te = state.enemies[targetIdx];
          w.aimAngle = Math.atan2(te.y - searchY, te.x - searchX);
        } else {
          w.aimAngle = slot.restAngle;
        }

        // Apply subtle aim lean around the slot anchor
        slot = computeWeaponSlotOffset(i, wCount, w.aimAngle, player.facing);
        w.orbitX = player.x + slot.ox;
        w.orbitY = player.y + slot.oy;
        w.orbitAngle = slot.restAngle;

        if (useManual) {
          w.targetX = w.orbitX + Math.cos(manualAngle) * range;
          w.targetY = w.orbitY + Math.sin(manualAngle) * range;
        } else if (targetIdx !== -1) {
          const te = state.enemies[targetIdx];
          w.targetX = te.x;
          w.targetY = te.y;
          w.aimAngle = Math.atan2(te.y - w.orbitY, te.x - w.orbitX);
        } else {
          w.targetX = w.orbitX + Math.cos(slot.restAngle) * 120;
          w.targetY = w.orbitY + Math.sin(slot.restAngle) * 120;
        }
      }

      // Active melee swing sweep check
      if (w.swingProgress > 0) {
        w.swingProgress += dt / MELEE_SWING_DURATION;
        if (def.category === 'melee') {
          this.performMeleeHitCheck(
            state,
            pools,
            catalog,
            enemyHash,
            w,
            def,
            range,
            charDef,
            lifeStealTracker,
            callbacks
          );
        }
        if (w.swingProgress >= 1) {
          w.swingProgress = 0;
          if (w.hitEnemyIds) w.hitEnemyIds.length = 0;
        }
      }

      // Fire when off cooldown and either auto-aim has target or manual-aim is active
      const canFire = w.cooldownTimer <= 0 && (useManual || targetIdx !== -1);
      if (canFire) {
        const baseCd = Math.max(0.05, tierStats.cooldown);
        let effAs = stats.attackSpeed;
        if (
          def.classes.includes('unarmed') &&
          typeof charDef.specialFlags?.unarmedAttackSpeedBonus === 'number'
        ) {
          effAs += charDef.specialFlags.unarmedAttackSpeedBonus;
        }
        w.cooldownTimer = Math.max(0.04, calculateAttackCooldown(baseCd, effAs));
        if (def.category === 'melee') {
          w.swingProgress = 0.01;
          if (!w.hitEnemyIds) w.hitEnemyIds = [];
          else w.hitEnemyIds.length = 0;
          pools.emitParticle(
            'slash',
            w.orbitX + Math.cos(w.aimAngle) * (range * 0.45),
            w.orbitY + Math.sin(w.aimAngle) * (range * 0.45),
            w.cursed ? 0xb44cff : 0xf4f1ea,
            1,
            range * 0.45,
            0,
            0,
            w.aimAngle,
            tierStats.arcRad ?? 1.2,
            0.16
          );
          pools.emitAudio(def.swingStyle === 'slam' ? 'heavy_thud' : 'melee_slash', 0.78, randRange(state, 0.9, 1.15));
          // Immediate initial check on swing start
          this.performMeleeHitCheck(
            state,
            pools,
            catalog,
            enemyHash,
            w,
            def,
            range,
            charDef,
            lifeStealTracker,
            callbacks
          );
        } else {
          this.fireRangedWeapon(state, pools, catalog, w, def, tierStats, charDef, range);
        }
      }
    }
  }

  private performMeleeHitCheck(
    state: SimState,
    pools: SimPools,
    catalog: SimCatalog,
    enemyHash: SpatialHash,
    w: WeaponInstance,
    def: WeaponDef,
    range: number,
    charDef: CharacterDef,
    lifeStealTracker: LifeStealTracker,
    callbacks: CombatCallbacks
  ): void {
    const { player } = state;
    const stats = player.computedStats;
    const tierStats = def.tiers[w.tier];
    const originX = w.orbitX ?? player.x;
    const originY = w.orbitY ?? player.y;
    const isSweep = Boolean(tierStats.isSweep || def.swingStyle === 'sweep' || def.swingStyle === 'spin' || def.swingStyle === 'shield');
    const halfArc = isSweep ? (tierStats.arcRad ?? 1.8) * 0.5 : 0.65;
    const count = enemyHash.queryRadius(originX, originY, range, nearestEnemyBuf);
    const hitList = w.hitEnemyIds ?? this.meleeHitScratch;

    const dirX = Math.cos(w.aimAngle);
    const dirY = Math.sin(w.aimAngle);

    for (let i = 0; i < count; i++) {
      const eIdx = nearestEnemyBuf[i];
      const e = state.enemies[eIdx];
      if (!e || e.hp <= 0) continue;
      if (this.containsId(hitList, e.uid)) continue;

      const dx = e.x - originX;
      const dy = e.y - originY;
      const distSq = dx * dx + dy * dy;
      const maxDist = range + e.radius;
      if (distSq > maxDist * maxDist) continue;

      const dist = Math.sqrt(distSq) || 1;
      const dot = (dx * dirX + dy * dirY) / dist;
      const angleOk = def.swingStyle === 'spin' || dot >= Math.cos(halfArc) || dist < e.radius + 28;
      if (!angleOk) continue;

      if (w.hitEnemyIds) w.hitEnemyIds.push(e.uid);

      const baseDmg = computeWeaponDamage(w, def, stats, player.weapons, charDef);
      const critChance = Math.max(0, Math.min(100, tierStats.critChance + stats.critChance));
      const isCrit = nextRandom(state) * 100 < critChance;
      let dmg = isCrit ? baseDmg * tierStats.critMultiplier : baseDmg;

      // Apply direct hit + procs
      this.applyDamageToEnemy(
        state,
        pools,
        catalog,
        enemyHash,
        e,
        dmg,
        isCrit,
        (dx / dist) * tierStats.knockback,
        (dy / dist) * tierStats.knockback,
        w,
        def.classes.includes('elemental'),
        tierStats.burnDamage ?? 0,
        tierStats.burnDuration ?? 0,
        tierStats.lifeStealBonus ?? 0,
        Boolean(tierStats.lifestealDisabled),
        lifeStealTracker,
        callbacks
      );

      // Lightning Shiv / chain lightning
      if (tierStats.chainCount && tierStats.chainCount > 0) {
        const chainDmg = Math.max(
          4,
          (tierStats.damage * 0.6 + stats.elementalDamage * 0.8) * Math.max(0.2, 1 + stats.damagePct / 100)
        );
        this.triggerChainLightning(
          state,
          pools,
          catalog,
          enemyHash,
          e,
          chainDmg,
          tierStats.chainCount,
          w,
          lifeStealTracker,
          callbacks
        );
      }
    }
  }

  private fireRangedWeapon(
    state: SimState,
    pools: SimPools,
    catalog: SimCatalog,
    w: WeaponInstance,
    def: WeaponDef,
    tierStats: WeaponDef['tiers'][1],
    charDef: CharacterDef,
    range: number
  ): void {
    const { player } = state;
    const stats = player.computedStats;
    const originX = w.orbitX ?? player.x;
    const originY = w.orbitY ?? player.y;
    const flipY: 1 | -1 = Math.cos(w.aimAngle) < -0.05 ? -1 : 1;
    const muzzle = computeMuzzleWorldOffset(w.defId, w.aimAngle, flipY, 1);
    const mx = originX + muzzle.dx;
    const my = originY + muzzle.dy;

    let projCount = tierStats.projectileCount ?? 1;
    let extraPierce = 0;

    // Renegade bonus: +2 projectiles, +1 pierce
    if (charDef.id === 'renegade') {
      projCount +=
        typeof charDef.specialFlags?.extraProjectiles === 'number'
          ? charDef.specialFlags.extraProjectiles
          : 2;
      extraPierce +=
        typeof charDef.specialFlags?.extraPierce === 'number'
          ? charDef.specialFlags.extraPierce
          : 1;
    }

    const ricochetCount = getItemCount(player.items, 'ricochet');
    const lensCount = getItemCount(player.items, 'lens');
    const pierce = (tierStats.pierce ?? 0) + extraPierce + lensCount;
    const bounce = (tierStats.bounce ?? 0) + ricochetCount;
    const speed = tierStats.projectileSpeed ?? 780;
    const spread = tierStats.spreadRad ?? (projCount > 1 ? 0.36 : 0.04);
    const maxLife = Math.max(0.25, (range + 160) / speed);

    const baseDmg = computeWeaponDamage(w, def, stats, player.weapons, charDef);
    const critChance = Math.max(0, Math.min(100, tierStats.critChance + stats.critChance));
    const isElemental = def.classes.includes('elemental');
    const style = def.projectileStyle ?? 'bullet';
    const color = w.cursed
      ? 0xc055ff
      : style === 'laser'
        ? 0xff4c5b
        : style === 'orb' || style === 'ghost'
          ? 0x8ef5ff
          : style === 'lightning'
            ? 0xffe45e
            : style === 'medical'
              ? 0x5eff8f
              : style === 'rocket'
                ? 0xff8a3d
                : 0xffe9a3;

    const plasticBonus = getItemCount(player.items, 'plastic_explosive') * 0.25;
    const explosionRadius = tierStats.explosionRadius ? tierStats.explosionRadius * (1 + plasticBonus) : 0;

    for (let i = 0; i < projCount; i++) {
      let ang = w.aimAngle;
      if (projCount > 1) {
        const t = i / (projCount - 1) - 0.5;
        ang += t * spread;
      } else if (spread > 0) {
        ang += randRange(state, -spread * 0.35, spread * 0.35);
      }

      const isCrit = nextRandom(state) * 100 < critChance;
      const dmg = isCrit ? baseDmg * tierStats.critMultiplier : baseDmg;

      this.spawnPlayerProjectile(
        state,
        pools,
        mx,
        my,
        ang,
        speed,
        dmg,
        isCrit,
        tierStats.knockback,
        maxLife,
        pierce,
        bounce,
        tierStats.chainCount ?? 0,
        color,
        style,
        isElemental,
        tierStats.burnDamage ?? 0,
        tierStats.burnDuration ?? 0,
        explosionRadius,
        tierStats.explosionDamageMult ?? 1,
        tierStats.lifeStealBonus ?? 0,
        w
      );
    }

    w.recoil = 1;
    pools.emitParticle('muzzle', mx, my, color, 2, 7, 0, 0, w.aimAngle, 0.4, 0.08);
    const sfx =
      style === 'laser'
        ? 'laser_zap'
        : style === 'lightning'
          ? 'lightning_zap'
          : style === 'orb' || style === 'ghost' || style === 'medical'
            ? 'wand_cast'
            : style === 'pellet'
              ? 'shotgun_blast'
              : style === 'rocket'
                ? 'rocket_launch'
                : style === 'bolt' || style === 'stone' || style === 'shuriken'
                  ? 'bow_twang'
                  : def.id === 'minigun' || def.id === 'smg'
                    ? 'smg_shot'
                    : def.id === 'revolver'
                      ? 'revolver_shot'
                      : 'gunfire';
    const fireVol =
      sfx === 'smg_shot'
        ? 0.72
        : sfx === 'shotgun_blast' || sfx === 'rocket_launch'
          ? 0.88
          : 0.82;
    pools.emitAudio(sfx, fireVol, randRange(state, 0.92, 1.08));
    void catalog;
  }

  private spawnPlayerProjectile(
    state: SimState,
    pools: SimPools,
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    crit: boolean,
    knockback: number,
    maxLife: number,
    pierce: number,
    bounce: number,
    chainCount: number,
    color: number,
    style: ProjectileEntity['style'],
    isElemental: boolean,
    burnDamage: number,
    burnDuration: number,
    explosionRadius: number,
    explosionDamageMult: number,
    lifeStealBonus: number,
    weapon: WeaponInstance | null
  ): ProjectileEntity | null {
    const p = pools.projectiles.acquire();
    if (!p) return null;
    p.uid = state.nextUid++;
    p.fromPlayer = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;
    p.radius = style === 'rocket' ? 10 : style === 'laser' ? 7 : style === 'orb' ? 8 : 6;
    p.damage = damage;
    p.crit = crit;
    p.knockback = knockback;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.pierceLeft = pierce;
    p.pierceDamageFalloff = 0.75;
    p.bounceLeft = bounce;
    p.chainLeft = chainCount;
    p.hitEnemyIds.length = 0;
    p.color = color;
    p.style = style;
    p.rotation = angle;
    p.isElemental = isElemental;
    p.burnDamage = burnDamage;
    p.burnDuration = burnDuration;
    p.explosionRadius = explosionRadius;
    p.explosionDamageMult = explosionDamageMult;
    p.lifeStealBonus = lifeStealBonus;
    p.weaponUid = weapon?.uid ?? 0;
    p.weaponDefId = weapon?.defId;
    p.cursed = weapon?.cursed ?? false;
    return p;
  }

  updateStructures(
    state: SimState,
    pools: SimPools,
    catalog: SimCatalog,
    enemyHash: SpatialHash,
    dt: number,
    lifeStealTracker: LifeStealTracker,
    callbacks: CombatCallbacks
  ): void {
    const { player } = state;
    const stats = player.computedStats;
    const improvedToolsCount = getItemCount(player.items, 'improved_tools');
    const speedFactor = improvedToolsCount > 0 ? Math.max(0.4, 1 + (stats.attackSpeed / 100) * 0.5 * improvedToolsCount) : 1;
    const structures = pools.structures.active;

    for (let i = structures.length - 1; i >= 0; i--) {
      const s = structures[i];
      s.pulseTimer += dt;
      if (s.cooldown > 0) s.cooldown -= dt * speedFactor;

      if (s.kind === 'landmine') {
        if (s.cooldown > 0) continue;
        const count = enemyHash.queryRadius(s.x, s.y, s.range, nearestEnemyBuf);
        if (count > 0) {
          const plasticBonus = getItemCount(player.items, 'plastic_explosive') * 0.25;
          const dynamiteBonus = getItemCount(player.items, 'dynamite') * 0.15;
          const radius = 120 * (1 + plasticBonus);
          const dmg = Math.max(25, (30 + stats.engineering * 1.6) * (1 + dynamiteBonus));
          this.triggerExplosion(
            state,
            pools,
            catalog,
            enemyHash,
            s.x,
            s.y,
            radius,
            dmg,
            true,
            0xff7b29,
            lifeStealTracker,
            callbacks,
            null
          );
          s.cooldown = 12.0; // Re-arms after 12s
          s.triggered = true;
        }
        continue;
      }

      if (s.kind === 'med_turret') {
        if (s.cooldown <= 0 && player.hp < player.maxHp) {
          s.cooldown = 3.2;
          const healAmt = Math.max(2, Math.round(3 + stats.engineering * 0.15));
          player.hp = Math.min(player.maxHp, player.hp + healAmt);
          pools.emitDamageNumber(player.x, player.y - 26, healAmt, 'heal', 0.65);
          pools.emitParticle('heal', s.x, s.y, 0x5eff8f, 4, 5);
        }
        continue;
      }

      if (s.cooldown <= 0) {
        const tIdx = enemyHash.findNearest(s.x, s.y, s.range, -1, true, this.treeFlags);
        if (tIdx === -1) continue;
        const target = state.enemies[tIdx];
        const ang = Math.atan2(target.y - s.y, target.x - s.x);
        s.aimAngle = ang;

        if (s.kind === 'turret') {
          s.cooldown = 0.85;
          const dmg = Math.max(6, 10 + stats.engineering * 0.8);
          this.spawnPlayerProjectile(state, pools, s.x, s.y, ang, 700, dmg, false, 8, 0.9, 0, 0, 0, 0xffe48f, 'bullet', false, 0, 0, 0, 1, 0, null);
        } else if (s.kind === 'incendiary_turret') {
          s.cooldown = 1.1;
          const dmg = Math.max(5, 8 + stats.engineering * 0.65);
          const burnDps = Math.max(4, 4 + stats.elementalDamage * 0.5 + stats.engineering * 0.35);
          this.spawnPlayerProjectile(state, pools, s.x, s.y, ang, 600, dmg, false, 5, 0.9, 0, 0, 0, 0xff7733, 'orb', true, burnDps, 3.0, 0, 1, 0, null);
        } else if (s.kind === 'laser_turret') {
          s.cooldown = 1.85;
          const dmg = Math.max(16, 22 + stats.engineering * 1.45);
          this.spawnPlayerProjectile(state, pools, s.x, s.y, ang, 950, dmg, false, 14, 0.95, 3, 0, 0, 0xff4466, 'laser', false, 0, 0, 0, 1, 0, null);
        }
      }
    }
  }

  updateProjectiles(
    state: SimState,
    pools: SimPools,
    catalog: SimCatalog,
    enemyHash: SpatialHash,
    dt: number,
    lifeStealTracker: LifeStealTracker,
    callbacks: CombatCallbacks
  ): void {
    const { player } = state;
    const projectiles = pools.projectiles.active;
    const minX = WALL_MARGIN;
    const maxX = ARENA_WIDTH - WALL_MARGIN;
    const minY = WALL_MARGIN;
    const maxY = ARENA_HEIGHT - WALL_MARGIN;

    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        if (p.fromPlayer && p.explosionRadius && p.explosionRadius > 0) {
          this.triggerExplosion(
            state,
            pools,
            catalog,
            enemyHash,
            p.x,
            p.y,
            p.explosionRadius,
            p.damage * (p.explosionDamageMult ?? 1),
            true,
            0xff7b29,
            lifeStealTracker,
            callbacks,
            this.findWeaponByUid(player.weapons, p.weaponUid)
          );
        }
        pools.projectiles.releaseAt(i);
        continue;
      }

      // Move projectile
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Wall check
      const hitWall = p.x < minX || p.x > maxX || p.y < minY || p.y > maxY;
      if (hitWall) {
        if (p.bounceLeft > 0) {
          p.bounceLeft--;
          if (p.x < minX || p.x > maxX) p.vx = -p.vx;
          if (p.y < minY || p.y > maxY) p.vy = -p.vy;
          p.x = Math.max(minX, Math.min(maxX, p.x));
          p.y = Math.max(minY, Math.min(maxY, p.y));
          p.rotation = Math.atan2(p.vy, p.vx);
        } else {
          if (p.fromPlayer && p.explosionRadius && p.explosionRadius > 0) {
            this.triggerExplosion(
              state,
              pools,
              catalog,
              enemyHash,
              p.x,
              p.y,
              p.explosionRadius,
              p.damage * (p.explosionDamageMult ?? 1),
              true,
              0xff7b29,
              lifeStealTracker,
              callbacks,
              this.findWeaponByUid(player.weapons, p.weaponUid)
            );
          }
          pools.projectiles.releaseAt(i);
          continue;
        }
      }

      if (p.fromPlayer) {
        const hitCount = enemyHash.queryRadius(p.x, p.y, p.radius, nearestEnemyBuf);
        let removed = false;
        for (let h = 0; h < hitCount; h++) {
          const eIdx = nearestEnemyBuf[h];
          const e = state.enemies[eIdx];
          if (!e || e.hp <= 0) continue;
          if (this.containsId(p.hitEnemyIds, e.uid)) continue;

          p.hitEnemyIds.push(e.uid);
          const speed = Math.hypot(p.vx, p.vy) || 1;
          const kx = (p.vx / speed) * p.knockback;
          const ky = (p.vy / speed) * p.knockback;
          const killerWeapon = this.findWeaponByUid(player.weapons, p.weaponUid);

          this.applyDamageToEnemy(
            state,
            pools,
            catalog,
            enemyHash,
            e,
            p.damage,
            p.crit,
            kx,
            ky,
            killerWeapon,
            Boolean(p.isElemental),
            p.burnDamage ?? 0,
            p.burnDuration ?? 0,
            p.lifeStealBonus ?? 0,
            false,
            lifeStealTracker,
            callbacks
          );

          // Medical gun heal on hit
          if (p.weaponDefId === 'medical_gun' && player.hp < player.maxHp) {
            const heal = killerWeapon
              ? catalog.weapons.medical_gun?.tiers[killerWeapon.tier].healOnHit ?? 1
              : 1;
            const granted = lifeStealTracker.trySteal(heal);
            if (granted > 0) {
              player.hp = Math.min(player.maxHp, player.hp + granted);
              pools.emitDamageNumber(player.x, player.y - 26, granted, 'heal', 0.45);
            }
          }

          // Taser brief slow
          if (p.weaponDefId === 'taser') {
            e.slowTimer = 1.0;
            e.slowFactor = 0.65;
          }

          // Chain lightning on projectile (e.g. taser / wand upgrade)
          if (p.chainLeft > 0) {
            this.triggerChainLightning(
              state,
              pools,
              catalog,
              enemyHash,
              e,
              p.damage * 0.65,
              p.chainLeft,
              killerWeapon,
              lifeStealTracker,
              callbacks
            );
          }

          // Rocket/shredder AoE explosion on impact
          if (p.explosionRadius && p.explosionRadius > 0) {
            this.triggerExplosion(
              state,
              pools,
              catalog,
              enemyHash,
              p.x,
              p.y,
              p.explosionRadius,
              p.damage * (p.explosionDamageMult ?? 1),
              true,
              0xff7b29,
              lifeStealTracker,
              callbacks,
              killerWeapon
            );
          }

          if (p.pierceLeft > 0) {
            p.pierceLeft--;
            p.damage *= p.pierceDamageFalloff ?? 0.75;
          } else if (p.bounceLeft > 0) {
            p.bounceLeft--;
            const nextIdx = this.findBounceTarget(state, enemyHash, e.x, e.y, p.hitEnemyIds);
            if (nextIdx !== -1) {
              const nextE = state.enemies[nextIdx];
              const ang = Math.atan2(nextE.y - p.y, nextE.x - p.x);
              p.vx = Math.cos(ang) * speed;
              p.vy = Math.sin(ang) * speed;
              p.rotation = ang;
            } else {
              removed = true;
              break;
            }
          } else {
            removed = true;
            break;
          }
        }
        if (removed) {
          pools.projectiles.releaseAt(i);
        }
      } else {
        // Enemy projectile vs player
        const dx = player.x - p.x;
        const dy = player.y - p.y;
        const rSum = player.radius + p.radius;
        if (dx * dx + dy * dy <= rSum * rSum) {
          this.damagePlayer(state, pools, catalog, enemyHash, p.damage, lifeStealTracker, callbacks);
          pools.projectiles.releaseAt(i);
        }
      }
    }
  }

  updateHazards(
    state: SimState,
    pools: SimPools,
    catalog: SimCatalog,
    enemyHash: SpatialHash,
    dt: number,
    lifeStealTracker: LifeStealTracker,
    callbacks: CombatCallbacks
  ): void {
    const hazards = pools.hazards.active;
    const { player } = state;

    for (let i = hazards.length - 1; i >= 0; i--) {
      const h = hazards[i];
      h.timer -= dt;

      if (h.kind === 'acid_pool' || h.kind === 'fire_pool') {
        h.tickAccum = (h.tickAccum ?? 0) + dt;
        if (h.tickAccum >= 0.45) {
          h.tickAccum = 0;
          if (!h.fromPlayer) {
            const dx = player.x - h.x;
            const dy = player.y - h.y;
            if (dx * dx + dy * dy <= (h.radius + player.radius * 0.5) ** 2) {
              this.damagePlayer(state, pools, catalog, enemyHash, h.damage, lifeStealTracker, callbacks);
            }
          } else {
            const count = enemyHash.queryRadius(h.x, h.y, h.radius, nearestEnemyBuf);
            for (let k = 0; k < count; k++) {
              const e = state.enemies[nearestEnemyBuf[k]];
              if (e && e.hp > 0) {
                this.applyDamageToEnemy(
                  state,
                  pools,
                  catalog,
                  enemyHash,
                  e,
                  h.damage,
                  false,
                  0,
                  0,
                  null,
                  true,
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
        }
      } else if (h.kind === 'telegraph_circle' && h.timer <= 0 && !h.triggered) {
        h.triggered = true;
        // Detonate tentacle slam / boss slam
        const dx = player.x - h.x;
        const dy = player.y - h.y;
        if (dx * dx + dy * dy <= (h.radius + player.radius * 0.6) ** 2) {
          this.damagePlayer(state, pools, catalog, enemyHash, h.damage, lifeStealTracker, callbacks);
        }
        pools.emitParticle('explosion', h.x, h.y, h.color ?? 0xbb33ff, 12, 10);
        pools.emitAudio('explosion_boom', 0.45, 0.8);
      }

      if (h.timer <= 0) {
        pools.hazards.releaseAt(i);
      }
    }
  }

  applyDamageToEnemy(
    state: SimState,
    pools: SimPools,
    catalog: SimCatalog,
    enemyHash: SpatialHash,
    e: EnemyEntity,
    rawDamage: number,
    isCrit: boolean,
    knockX: number,
    knockY: number,
    weapon: WeaponInstance | null,
    isElemental: boolean,
    burnDamage: number,
    burnDuration: number,
    lifeStealBonus: number,
    disableLifeSteal: boolean,
    lifeStealTracker: LifeStealTracker,
    callbacks: CombatCallbacks
  ): void {
    if (e.hp <= 0) return;
    const { player } = state;
    const stats = player.computedStats;
    const eDef = catalog.enemies[e.defId];

    let dmg = rawDamage;

    // Giant Belt: crits deal +10% of enemy current HP (1% on bosses)
    if (isCrit) {
      const beltCount = getItemCount(player.items, 'giant_belt');
      if (beltCount > 0) {
        const frac = e.kind === 'boss' ? 0.01 : 0.1;
        dmg += e.hp * frac * beltCount;
      }
    }

    // Lumberjack shirt: 1-hit kill trees
    if (e.kind === 'tree' && getItemCount(player.items, 'lumberjack_shirt') > 0) {
      dmg = Math.max(dmg, e.hp);
    }

    const finalDmg = Math.max(1, Math.round(dmg));
    e.hp -= finalDmg;
    e.hitFlashTimer = 0.08;
    state.telemetry.damageDealt += finalDmg;
    state.dpsWindowDamage += finalDmg;
    if (isCrit) state.telemetry.critsLanded += 1;

    // Knockback
    if (eDef && (knockX !== 0 || knockY !== 0)) {
      const resist = eDef.knockbackResist;
      e.knockbackX += knockX * (1 - resist) * 4;
      e.knockbackY += knockY * (1 - resist) * 4;
    }

    // Burn DoT (weapon burn or Scared Sausage)
    const sausageCount = getItemCount(player.items, 'scared_sausage');
    if (burnDamage > 0 && burnDuration > 0) {
      e.burnDps = Math.max(e.burnDps, burnDamage);
      e.burnTimer = Math.max(e.burnTimer, burnDuration);
    } else if (sausageCount > 0 && nextRandom(state) < Math.min(0.85, sausageCount * 0.25)) {
      const sBurn = Math.max(3, 3 + stats.elementalDamage);
      e.burnDps = Math.max(e.burnDps, sBurn);
      e.burnTimer = Math.max(e.burnTimer, 3.0);
    }

    // Damage number & particles
    pools.emitDamageNumber(
      e.x + randRange(state, -10, 10),
      e.y - e.radius - 4,
      finalDmg,
      isCrit ? 'crit' : 'normal',
      isCrit ? 0.8 : 0.58
    );
    pools.emitParticle(
      isCrit ? 'crit' : 'hit',
      e.x,
      e.y,
      isCrit ? 0xffe45e : isElemental ? 0xff8833 : 0xffffff,
      isCrit ? 7 : 4,
      isCrit ? 7 : 5
    );
    if (isCrit) {
      pools.emitAudio('crit_chime', 0.4, 1.05);
      if (e.kind === 'elite' || e.kind === 'boss') {
        state.hitstopTimer = Math.max(state.hitstopTimer, 0.025);
        state.screenShake = Math.max(state.screenShake, 8);
      }
    }

    // Life Steal roll capped at 10 HP/s rolling window
    if (!disableLifeSteal && weapon && player.hp < player.maxHp) {
      const lsPct = stats.lifeSteal + lifeStealBonus;
      if (lsPct > 0 && nextRandom(state) * 100 < lsPct) {
        const granted = lifeStealTracker.trySteal(1);
        if (granted > 0) {
          player.hp = Math.min(player.maxHp, player.hp + granted);
          pools.emitDamageNumber(player.x, player.y - 24, granted, 'heal', 0.45);
        }
      }
    }

    // Death check
    if (e.hp <= 0) {
      this.handleEnemyDeath(state, pools, catalog, enemyHash, e, weapon, isCrit, lifeStealTracker, callbacks);
    }
  }

  handleEnemyDeath(
    state: SimState,
    pools: SimPools,
    catalog: SimCatalog,
    enemyHash: SpatialHash,
    e: EnemyEntity,
    killerWeapon: WeaponInstance | null,
    wasCrit: boolean,
    lifeStealTracker: LifeStealTracker,
    callbacks: CombatCallbacks
  ): void {
    const { player } = state;
    const stats = player.computedStats;

    // Ethereal permanent kill stacking (ghost_flint, ghost_axe, ghost_scepter)
    if (killerWeapon) {
      const wDef = catalog.weapons[killerWeapon.defId];
      const tierStats = wDef?.tiers[killerWeapon.tier];
      if (
        tierStats &&
        tierStats.stackKillsNeeded &&
        tierStats.stackKillsNeeded > 0 &&
        (tierStats.stackKillDamage || tierStats.stackKillAs || tierStats.stackKillHp)
      ) {
        killerWeapon.killCounter = (killerWeapon.killCounter ?? 0) + 1;
        if (killerWeapon.killCounter >= tierStats.stackKillsNeeded) {
          killerWeapon.killCounter = 0;
          if (tierStats.stackKillDamage) {
            killerWeapon.stackBonusDamage += tierStats.stackKillDamage;
            player.baseStats.damagePct += tierStats.stackKillDamage;
          }
          if (tierStats.stackKillAs) {
            killerWeapon.stackBonusAs += tierStats.stackKillAs;
            player.baseStats.attackSpeed += tierStats.stackKillAs;
          }
          if (tierStats.stackKillHp) {
            killerWeapon.stackBonusHp += tierStats.stackKillHp;
            player.baseStats.maxHp += tierStats.stackKillHp;
            player.hp = Math.min(player.maxHp + tierStats.stackKillHp, player.hp + tierStats.stackKillHp);
          }
          callbacks.onStatsDirty();
          pools.emitParticle('curse', player.x, player.y, 0xd48cff, 8, 6);
        }
      }
    }

    // Snake: spread Burn on death
    if (e.burnTimer > 0) {
      const snakeCount = getItemCount(player.items, 'snake');
      if (snakeCount > 0) {
        const count = enemyHash.queryRadius(e.x, e.y, 240, nearestEnemyBuf);
        let spread = 0;
        for (let i = 0; i < count && spread < snakeCount; i++) {
          const other = state.enemies[nearestEnemyBuf[i]];
          if (other && other.hp > 0 && other.uid !== e.uid && other.burnTimer <= 0) {
            other.burnTimer = 3.0;
            other.burnDps = Math.max(e.burnDps, 3 + stats.elementalDamage);
            spread++;
          }
        }
      }
    }

    // Cyberball: 25% chance on death to deal Luck damage to nearby enemy
    const cyberballCount = getItemCount(player.items, 'cyberball');
    if (cyberballCount > 0 && nextRandom(state) < Math.min(0.9, 0.25 * cyberballCount)) {
      const otherIdx = enemyHash.findNearest(e.x, e.y, 500, -1, true, this.treeFlags);
      if (otherIdx !== -1) {
        const other = state.enemies[otherIdx];
        if (other && other.uid !== e.uid && other.hp > 0) {
          const cDmg = Math.max(4, Math.round(stats.luck * 0.25 * cyberballCount));
          this.applyDamageToEnemy(
            state,
            pools,
            catalog,
            enemyHash,
            other,
            cDmg,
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

    // Bomber explodes on death (enemy hazard!)
    if (e.behavior === 'bomber') {
      const h = pools.hazards.acquire();
      if (h) {
        h.uid = state.nextUid++;
        h.kind = 'telegraph_circle';
        h.x = e.x;
        h.y = e.y;
        h.radius = 95;
        h.timer = 0.55;
        h.maxTimer = 0.55;
        h.damage = e.damage;
        h.fromPlayer = false;
        h.triggered = false;
        h.color = 0xff5a36;
      }
    }

    // Pocket Factory: tree destroyed -> spawn turret
    if (e.kind === 'tree' && getItemCount(player.items, 'pocket_factory') > 0) {
      this.spawnStructure(state, pools, 'turret', stats.engineering, false, e.x, e.y);
    }

    // Hunting Trophy: crit kill -> 33% chance per stack for bonus material
    if (wasCrit) {
      const trophyCount = getItemCount(player.items, 'hunting_trophy');
      if (trophyCount > 0 && nextRandom(state) < Math.min(0.95, 0.33 * trophyCount)) {
        const bonusPickup = pools.pickups.acquire();
        if (bonusPickup) {
          bonusPickup.uid = state.nextUid++;
          bonusPickup.kind = 'material';
          bonusPickup.x = e.x + randRange(state, -14, 14);
          bonusPickup.y = e.y + randRange(state, -14, 14);
          bonusPickup.radius = 10;
          bonusPickup.value = 1;
          bonusPickup.life = 90;
          bonusPickup.bobPhase = nextRandom(state) * Math.PI * 2;
        }
      }
    }

    // Abyssal Tentacles: crit kill heals 1 HP chance
    if (wasCrit && getItemCount(player.items, 'abyssal_tentacles') > 0 && player.hp < player.maxHp) {
      if (nextRandom(state) < 0.25) {
        player.hp = Math.min(player.maxHp, player.hp + 1);
        pools.emitDamageNumber(player.x, player.y - 24, 1, 'heal', 0.45);
      }
    }

    callbacks.onEnemyKilled(e, killerWeapon, wasCrit);
  }

  triggerExplosion(
    state: SimState,
    pools: SimPools,
    catalog: SimCatalog,
    enemyHash: SpatialHash,
    x: number,
    y: number,
    radius: number,
    damage: number,
    fromPlayer: boolean,
    color: number,
    lifeStealTracker: LifeStealTracker,
    callbacks: CombatCallbacks,
    weapon: WeaponInstance | null
  ): void {
    const h = pools.hazards.acquire();
    if (h) {
      h.uid = state.nextUid++;
      h.kind = 'explosion';
      h.x = x;
      h.y = y;
      h.radius = radius;
      h.timer = 0.28;
      h.maxTimer = 0.28;
      h.damage = damage;
      h.fromPlayer = fromPlayer;
      h.triggered = true;
      h.color = color;
    }

    pools.emitParticle('explosion', x, y, color, 14, Math.min(22, radius * 0.14));
    pools.emitAudio('explosion_boom', 0.55, randRange(state, 0.85, 1.1));
    state.screenShake = Math.max(state.screenShake, Math.min(12, radius * 0.05));

    if (fromPlayer) {
      const dynamiteCount = getItemCount(state.player.items, 'dynamite');
      const scaledDmg = damage * (1 + dynamiteCount * 0.15);
      const count = enemyHash.queryRadius(x, y, radius, nearestEnemyBuf);
      for (let i = 0; i < count; i++) {
        const e = state.enemies[nearestEnemyBuf[i]];
        if (!e || e.hp <= 0) continue;
        const dx = e.x - x;
        const dy = e.y - y;
        const dist = Math.hypot(dx, dy) || 1;
        this.applyDamageToEnemy(
          state,
          pools,
          catalog,
          enemyHash,
          e,
          scaledDmg,
          false,
          (dx / dist) * 35,
          (dy / dist) * 35,
          weapon,
          true,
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

  private triggerChainLightning(
    state: SimState,
    pools: SimPools,
    catalog: SimCatalog,
    enemyHash: SpatialHash,
    originEnemy: EnemyEntity,
    damage: number,
    chains: number,
    weapon: WeaponInstance | null,
    lifeStealTracker: LifeStealTracker,
    callbacks: CombatCallbacks
  ): void {
    let currX = originEnemy.x;
    let currY = originEnemy.y;
    const hitUids = this.meleeHitScratch;
    hitUids.length = 0;
    hitUids.push(originEnemy.uid);

    for (let c = 0; c < chains; c++) {
      const count = enemyHash.queryRadius(currX, currY, 240, nearestEnemyBuf);
      let best: EnemyEntity | null = null;
      let bestDistSq = Infinity;
      for (let i = 0; i < count; i++) {
        const cand = state.enemies[nearestEnemyBuf[i]];
        if (!cand || cand.hp <= 0 || this.containsId(hitUids, cand.uid)) continue;
        const dSq = (cand.x - currX) ** 2 + (cand.y - currY) ** 2;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          best = cand;
        }
      }
      if (!best) break;
      hitUids.push(best.uid);

      const arc = pools.hazards.acquire();
      if (arc) {
        arc.uid = state.nextUid++;
        arc.kind = 'lightning_arc';
        arc.x = currX;
        arc.y = currY;
        arc.targetX = best.x;
        arc.targetY = best.y;
        arc.radius = 6;
        arc.timer = 0.14;
        arc.maxTimer = 0.14;
        arc.damage = 0;
        arc.fromPlayer = true;
        arc.color = 0xffe45e;
      }
      pools.emitParticle('lightning', best.x, best.y, 0xffe45e, 3, 5);
      this.applyDamageToEnemy(
        state,
        pools,
        catalog,
        enemyHash,
        best,
        damage,
        false,
        0,
        0,
        weapon,
        true,
        0,
        0,
        0,
        true,
        lifeStealTracker,
        callbacks
      );
      currX = best.x;
      currY = best.y;
    }
  }

  damagePlayer(
    state: SimState,
    pools: SimPools,
    catalog: SimCatalog,
    enemyHash: SpatialHash,
    rawDamage: number,
    lifeStealTracker: LifeStealTracker,
    callbacks: CombatCallbacks
  ): boolean {
    const { player } = state;
    if (player.invulnTimer > 0 || player.hp <= 0 || state.phase !== 'COMBAT') return false;

    const charDef = catalog.characters[player.characterId];
    const stats = player.computedStats;
    const dodgeCap = getDodgeCap(charDef);

    // Bull explosion triggers on any hit (including shield block!)
    const triggerBull = () => {
      if (characterExplodesOnHit(charDef)) {
        const expSpec = charDef.explosionOnHit;
        const sc = expSpec?.scaling ?? { meleeDamage: 1, rangedDamage: 1, elementalDamage: 1, maxHp: 0.5 };
        let dmg = expSpec?.baseDamage ?? 30;
        if (sc.meleeDamage) dmg += stats.meleeDamage * sc.meleeDamage;
        if (sc.rangedDamage) dmg += stats.rangedDamage * sc.rangedDamage;
        if (sc.elementalDamage) dmg += stats.elementalDamage * sc.elementalDamage;
        if (sc.maxHp) dmg += stats.maxHp * sc.maxHp;
        if (sc.armor) dmg += stats.armor * sc.armor;
        dmg *= Math.max(0.2, 1 + stats.damagePct / 100);
        this.triggerExplosion(
          state,
          pools,
          catalog,
          enemyHash,
          player.x,
          player.y,
          expSpec?.radius ?? 260,
          Math.max(25, dmg),
          true,
          0xff5226,
          lifeStealTracker,
          callbacks,
          null
        );
      }
    };

    // Tardigrade 1-hit shield charge
    if (player.shieldCharges > 0) {
      player.shieldCharges -= 1;
      player.invulnTimer = 0.45;
      pools.emitDamageNumber(player.x, player.y - 28, 0, 'dodge', 0.7, 'SHIELD');
      pools.emitAudio('dodge_whoosh', 0.5, 1.3);
      triggerBull();
      return false;
    }

    // Dodge roll (60% cap default, 90% Ghost)
    const dodgePct = effectiveDodge(stats.dodge, dodgeCap);
    if (dodgePct > 0 && nextRandom(state) * 100 < dodgePct) {
      player.invulnTimer = 0.2;
      state.telemetry.dodges += 1;
      pools.emitDamageNumber(player.x, player.y - 28, 0, 'dodge', 0.65, 'DODGE');
      pools.emitAudio('dodge_whoosh', 0.45, 1.0);
      return false;
    }

    // Armor mitigation (safe for Ghost -100)
    const mult = calculateArmorMultiplier(stats.armor);
    const actual = Math.max(1, Math.round(rawDamage * mult));
    player.hp = Math.max(0, player.hp - actual);
    player.invulnTimer = 0.55;
    player.hitFlashTimer = 0.12;
    player.lastDamageTime = state.timeSec;
    player.damageTakenThisWave += actual;
    state.telemetry.damageTaken += actual;
    state.screenShake = Math.max(state.screenShake, 9);

    pools.emitDamageNumber(player.x, player.y - 28, actual, 'player_hit', 0.7);
    pools.emitParticle('blood', player.x, player.y, 0xff3333, 8, 6);
    pools.emitAudio('player_hit', 0.6, 0.9);

    triggerBull();

    // Evil Eye retaliation pulse
    const evilEyeCount = getItemCount(player.items, 'evil_eye');
    if (evilEyeCount > 0) {
      this.triggerExplosion(
        state,
        pools,
        catalog,
        enemyHash,
        player.x,
        player.y,
        180,
        (20 + stats.curse * 2) * evilEyeCount,
        true,
        0xaa33ff,
        lifeStealTracker,
        callbacks,
        null
      );
    }

    callbacks.onPlayerDamaged(actual);
    if (player.hp <= 0) {
      callbacks.onPlayerDied();
    }
    return true;
  }

  private findBounceTarget(
    state: SimState,
    enemyHash: SpatialHash,
    x: number,
    y: number,
    excludeIds: number[]
  ): number {
    const count = enemyHash.queryRadius(x, y, 420, nearestEnemyBuf);
    let bestIdx = -1;
    let bestDistSq = Infinity;
    for (let i = 0; i < count; i++) {
      const idx = nearestEnemyBuf[i];
      const e = state.enemies[idx];
      if (!e || e.hp <= 0 || this.containsId(excludeIds, e.uid)) continue;
      const dSq = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = idx;
      }
    }
    return bestIdx;
  }

  private findWeaponByUid(weapons: WeaponInstance[], uid?: number): WeaponInstance | null {
    if (!uid) return null;
    for (let i = 0; i < weapons.length; i++) {
      if (weapons[i].uid === uid) return weapons[i];
    }
    return null;
  }

  private containsId(list: number[], id: number): boolean {
    for (let i = 0; i < list.length; i++) {
      if (list[i] === id) return true;
    }
    return false;
  }

  getBossClearMinRadius(): number {
    return BOSS_WAVE_MIN_RADIUS;
  }
}

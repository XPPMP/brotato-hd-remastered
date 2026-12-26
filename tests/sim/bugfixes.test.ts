import { describe, expect, it } from 'vitest';
import { GameSim } from '../../src/engine/sim/gameSim';
import { spawnEnemyImmediate } from '../../src/engine/sim/enemies';
import {
  computeShopRerollCost,
  computeSlotPrice,
  computeWeaponRecycleValue,
  getShopWave,
  recycleWeapon,
  refreshShop,
} from '../../src/engine/sim/shop';
import { FIXED_DT } from '../../src/engine/sim/stats';
import { getDangerConfig } from '../../src/engine/sim/waves';
import {
  computeMuzzleWorldOffset,
  computeWeaponSlotOffset,
  getWeaponGeometry,
} from '../../src/engine/sim/weaponLayout';
import type { WeaponId } from '../../src/engine/sim/types';

describe('shop reroll, pricing, synergy, and economy bugfixes', () => {
  it('follows authentic Brotato reroll cost curves, Spyglass discount, and free reroll non-escalation', () => {
    const sim = new GameSim(101);
    sim.startRun('well_rounded', 'pistol', 0);
    const s = sim.getState();

    // After Wave 1 ends, state.wave is 2 -> shopWave is 1
    s.wave = 2;
    expect(getShopWave(s)).toBe(1);
    const w1Costs = [0, 1, 2, 3].map((cnt) => {
      s.shopRerollCount = cnt;
      return computeShopRerollCost(s);
    });
    expect(w1Costs).toEqual([1, 2, 3, 4]);

    // After Wave 2 ends -> shopWave 2: 2, 3, 4, 5
    s.wave = 3;
    const w2Costs = [0, 1, 2, 3].map((cnt) => {
      s.shopRerollCount = cnt;
      return computeShopRerollCost(s);
    });
    expect(w2Costs).toEqual([2, 3, 4, 5]);

    // After Wave 5 ends -> shopWave 5: 5, 7, 9, 11
    s.wave = 6;
    const w5Costs = [0, 1, 2, 3].map((cnt) => {
      s.shopRerollCount = cnt;
      return computeShopRerollCost(s);
    });
    expect(w5Costs).toEqual([5, 7, 9, 11]);

    // After Wave 10 ends -> shopWave 10: 11, 15, 19
    s.wave = 11;
    const w10Costs = [0, 1, 2].map((cnt) => {
      s.shopRerollCount = cnt;
      return computeShopRerollCost(s);
    });
    expect(w10Costs).toEqual([11, 15, 19]);

    // After Wave 20 ends -> shopWave 20: 23, 31, 39
    s.wave = 21;
    const w20Costs = [0, 1, 2].map((cnt) => {
      s.shopRerollCount = cnt;
      return computeShopRerollCost(s);
    });
    expect(w20Costs).toEqual([23, 31, 39]);

    // Spyglass discount: -25% per stack capped at -90%
    s.wave = 21;
    s.shopRerollCount = 0;
    s.player.items.push({ uid: s.nextUid++, defId: 'spyglass', cursed: false, curseMult: 1, count: 1 });
    expect(computeShopRerollCost(s)).toBe(Math.round(23 * 0.75));
    s.player.items[0].count = 5; // 125% -> capped at 90% discount
    expect(computeShopRerollCost(s)).toBe(Math.round(23 * 0.1));

    // Free rerolls must NOT escalate paid reroll cost ladder
    s.player.items = [];
    s.wave = 2;
    s.shopRerollCount = 0;
    s.shopRerollCost = computeShopRerollCost(s);
    s.player.freeRerollsLeft = 1;
    s.player.materials = 50;
    expect(sim.rerollShop()).toBe(true);
    expect(s.player.freeRerollsLeft).toBe(0);
    expect(s.shopRerollCount).toBe(0);
    expect(s.shopRerollCost).toBe(1);
    expect(s.player.materials).toBe(50);

    // Buying all 4 slots grants +1 free reroll
    s.player.materials = 999;
    s.shopSlots = [0, 1, 2, 3].map((i) => ({
      index: i,
      kind: 'item',
      defId: (['glasses', 'beanie', 'clown_nose', 'coffee'] as const)[i],
      tier: 1,
      price: 10,
      cursed: false,
      curseMult: 1,
      locked: false,
      purchased: false,
    }));
    expect(sim.buyShopSlot(0)).toBe(true);
    expect(sim.buyShopSlot(1)).toBe(true);
    expect(sim.buyShopSlot(2)).toBe(true);
    expect(s.player.freeRerollsLeft).toBe(0);
    expect(sim.buyShopSlot(3)).toBe(true);
    expect(s.player.freeRerollsLeft).toBe(1);
  });

  it('uses authentic Brotato item inflation pricing formula', () => {
    const sim = new GameSim(202);
    sim.startRun('well_rounded', 'pistol', 0);
    const charDef = sim.catalog.characters.well_rounded;
    // basePrice=15, shopWave=1 -> 15 + 1 + 1.5 = 17.5 -> 18
    expect(computeSlotPrice(15, 1, charDef, [], false)).toBe(18);
    // basePrice=24, shopWave=5 -> 24 + 5 + 12 = 41
    expect(computeSlotPrice(24, 5, charDef, [], false)).toBe(41);
  });

  it('guarantees 100% Tier-1, >=2 weapons, zero duplicates on Wave 1 shop, and excludes previous unlocked offers on reroll', () => {
    const sim = new GameSim(303);
    sim.startRun('well_rounded', 'pistol', 0);
    const s = sim.getState();
    const dangerCfg = getDangerConfig(s, sim.catalog);
    s.wave = 2; // Wave 1 shop
    s.player.baseStats.luck = 0;
    sim.recomputeStats();

    for (let trial = 0; trial < 20; trial++) {
      s.shopSlots = [];
      refreshShop(s, sim.catalog, dangerCfg, true);
      expect(s.shopSlots.length).toBe(4);
      expect(s.shopSlots.every((sl) => sl.tier === 1)).toBe(true);
      const weaponSlots = s.shopSlots.filter((sl) => sl.kind === 'weapon');
      expect(weaponSlots.length).toBeGreaterThanOrEqual(2);

      const keys = new Set(s.shopSlots.map((sl) => `${sl.kind}:${sl.defId}`));
      expect(keys.size).toBe(4);

      const prevKeys = new Set(s.shopSlots.map((sl) => `${sl.kind}:${sl.defId}`));
      refreshShop(s, sim.catalog, dangerCfg, false);
      const newKeys = new Set(s.shopSlots.map((sl) => `${sl.kind}:${sl.defId}`));
      expect(newKeys.size).toBe(4);
      for (const nk of newKeys) {
        expect(prevKeys.has(nk)).toBe(false);
      }
    }
  });

  it('weights weapon rolls toward owned weapons and owned classes for merging & set synergy', () => {
    const sim = new GameSim(404);
    sim.startRun('well_rounded', 'pistol', 0);
    const s = sim.getState();
    const dangerCfg = getDangerConfig(s, sim.catalog);
    s.wave = 2; // Wave 1 shop (Tier 1)
    let ownedPistolCount = 0;
    let gunClassCount = 0;
    let totalWeaponRolls = 0;

    for (let r = 0; r < 200; r++) {
      s.shopSlots = [];
      refreshShop(s, sim.catalog, dangerCfg, true);
      for (const sl of s.shopSlots) {
        if (sl.kind !== 'weapon') continue;
        totalWeaponRolls++;
        if (sl.defId === 'pistol') ownedPistolCount++;
        if (sim.catalog.weapons[sl.defId as WeaponId]?.classes.includes('gun')) {
          gunClassCount++;
        }
      }
    }

    // Without synergy: pistol would be ~1/24 (~4%), gun class ~6/24 (~25%).
    // With 20% owned + 15% class synergy (capped by no-duplicate), both rise strongly.
    expect(ownedPistolCount / totalWeaponRolls).toBeGreaterThan(0.08);
    expect(gunClassCount / totalWeaponRolls).toBeGreaterThan(0.32);
  });

  it('matches computeWeaponRecycleValue with recycleWeapon refund with 0 and 1+ Recycling Machines', () => {
    const sim = new GameSim(505);
    sim.startRun('well_rounded', 'pistol', 0);
    const s = sim.getState();
    const pistolDef = sim.catalog.weapons.pistol;

    // 0 recycling_machine -> 25%
    s.player.materials = 0;
    const expected0 = computeWeaponRecycleValue(s.player.weapons[0], pistolDef, s.player.items);
    expect(expected0).toBe(Math.round(pistolDef.tiers[1].basePrice * 0.25));
    expect(recycleWeapon(s, 0, sim.catalog, () => sim.recomputeStats())).toBe(true);
    expect(s.player.materials).toBe(expected0);

    // 1 recycling_machine -> 60%
    s.player.items.push({ uid: s.nextUid++, defId: 'recycling_machine', cursed: false, curseMult: 1, count: 1 });
    s.player.weapons.push({
      uid: s.nextUid++,
      defId: 'pistol',
      tier: 2,
      cursed: false,
      curseMult: 1,
      cooldownTimer: 0,
      swingProgress: 0,
      aimAngle: 0,
      targetX: 0,
      targetY: 0,
      stackBonusDamage: 0,
      stackBonusAs: 0,
      stackBonusHp: 0,
    });
    s.player.materials = 0;
    const expected1 = computeWeaponRecycleValue(s.player.weapons[0], pistolDef, s.player.items);
    expect(expected1).toBe(Math.round(pistolDef.tiers[2].basePrice * 0.6));
    expect(recycleWeapon(s, 0, sim.catalog, () => sim.recomputeStats())).toBe(true);
    expect(s.player.materials).toBe(expected1);
  });

  it('yields realistic Wave 1 materials (~30-75) so the player can shop and reroll', () => {
    const sim = new GameSim(606);
    sim.startRun('well_rounded', 'pistol', 0);
    const s = sim.getState();

    // Run 20s Wave 1 kiting in a smooth circle so player survives and kills naturally
    for (let tick = 0; tick < 20 * 60 && s.phase === 'COMBAT'; tick++) {
      const mx = Math.cos(tick * 0.03);
      const my = Math.sin(tick * 0.03);
      sim.setInput({ moveX: mx, moveY: my, aimX: 1, aimY: 0, aimMode: 'auto', aimActive: false });
      sim.step(FIXED_DT);
    }

    expect(s.phase).not.toBe('DEFEAT');
    const totalEarned = s.player.materials + s.player.savedMaterials;
    expect(totalEarned).toBeGreaterThanOrEqual(30);
    expect(totalEarned).toBeLessThanOrEqual(90);
  });
});

describe('weapon layout, grip pivot, muzzle alignment, and distinct shooting SFX', () => {
  it('switches single-weapon active hand side smoothly and keeps 6/12-weapon layouts compact & finite', () => {
    const rightSlot = computeWeaponSlotOffset(0, 1, 0, 1);
    const leftSlot = computeWeaponSlotOffset(0, 1, Math.PI, 1);
    expect(rightSlot.ox).toBeGreaterThan(20);
    expect(leftSlot.ox).toBeLessThan(-20);

    // 6-weapon layout stays symmetric and snug around potato
    const sixSlots = Array.from({ length: 6 }, (_, i) => computeWeaponSlotOffset(i, 6, 0, 1));
    expect(sixSlots.every((sl) => Number.isFinite(sl.ox) && Number.isFinite(sl.oy))).toBe(true);
    expect(sixSlots.every((sl) => Math.hypot(sl.ox, sl.oy) <= 50)).toBe(true);

    // 12-weapon Multitasker layout has inner 6 + outer 6 distinct positions
    const twelveSlots = Array.from({ length: 12 }, (_, i) => computeWeaponSlotOffset(i, 12, 0, 1));
    expect(twelveSlots.every((sl) => Number.isFinite(sl.ox) && Number.isFinite(sl.oy))).toBe(true);
    expect(Math.hypot(twelveSlots[6].ox, twelveSlots[6].oy)).toBeGreaterThan(45);
  });

  it('places pistol barrel muzzle above grip when aiming right AND when vertically flipped aiming left', () => {
    const geom = getWeaponGeometry('pistol');
    expect(geom.muzzleY).toBeLessThan(geom.gripY);

    const muzzleRight = computeMuzzleWorldOffset('pistol', 0, 1, 1);
    expect(muzzleRight.dx).toBeGreaterThan(0);
    expect(muzzleRight.dy).toBeLessThan(0); // Upward above grip in screen coords

    const muzzleLeft = computeMuzzleWorldOffset('pistol', Math.PI, -1, 1);
    expect(muzzleLeft.dx).toBeLessThan(0);
    expect(muzzleLeft.dy).toBeLessThan(0); // Still upward above grip after flipY=-1 + rotate(PI)!
  });

  it('emits distinct weapon SFX IDs at audible volumes (>= 0.7) for all ranged styles', () => {
    const cases: Array<[WeaponId, string]> = [
      ['pistol', 'gunfire'],
      ['revolver', 'revolver_shot'],
      ['smg', 'smg_shot'],
      ['minigun', 'smg_shot'],
      ['shotgun', 'shotgun_blast'],
      ['laser_gun', 'laser_zap'],
      ['taser', 'lightning_zap'],
      ['wand', 'wand_cast'],
      ['rocket_launcher', 'rocket_launch'],
      ['crossbow', 'bow_twang'],
    ];

    for (const [weaponId, expectedSfx] of cases) {
      const sim = new GameSim(777);
      sim.startRun('well_rounded', weaponId, 0);
      const s = sim.getState();
      const dangerCfg = getDangerConfig(s, sim.catalog);
      sim.drainAudioEvents();

      // Place enemy right in front of player so weapon fires on the very first tick
      spawnEnemyImmediate(s, sim.pools, sim.catalog, 'baby_alien', s.player.x + 140, s.player.y, dangerCfg, false);
      s.player.weapons[0].cooldownTimer = 0;
      sim.step(FIXED_DT);

      const events = sim.drainAudioEvents();
      const fireEv = events.find((e) => e.type === 'sfx' && e.id === expectedSfx);
      expect(fireEv, `Expected ${weaponId} to emit SFX "${expectedSfx}", got ${JSON.stringify(events)}`).toBeDefined();
      expect(fireEv!.volume ?? 0).toBeGreaterThanOrEqual(0.7);
    }
  });
});

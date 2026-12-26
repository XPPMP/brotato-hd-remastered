import { describe, expect, it } from 'vitest';
import { GameSim } from '../../src/engine/sim/gameSim';
import { spawnPickup } from '../../src/engine/sim/enemies';
import { applyFishHookBetweenWaves } from '../../src/engine/sim/shop';
import { FIXED_DT } from '../../src/engine/sim/stats';
import { resolveWaveEnd } from '../../src/engine/sim/waves';

describe('curse, merging, Fish Hook, and Material Bag mechanics', () => {
  it('retains Cursed status when merging Cursed + Normal weapons in either order', () => {
    const sim = new GameSim(11);
    sim.startRun('well_rounded', 'pistol', 0);
    const state = sim.getState();
    state.player.weapons[0].cursed = false;
    state.player.weapons[0].tier = 1;
    state.player.weapons.push({
      uid: state.nextUid++,
      defId: 'pistol',
      tier: 1,
      cursed: true,
      curseMult: 1.75,
      cooldownTimer: 0,
      swingProgress: 0,
      aimAngle: 0,
      targetX: 0,
      targetY: 0,
      stackBonusDamage: 0,
      stackBonusAs: 0,
      stackBonusHp: 0,
    });

    // Merge normal (slot 0) with cursed (slot 1)
    expect(sim.combineWeapon(0)).toBe(true);
    expect(state.player.weapons.length).toBe(1);
    expect(state.player.weapons[0].tier).toBe(2);
    expect(state.player.weapons[0].cursed).toBe(true);
    expect(state.player.weapons[0].curseMult).toBeCloseTo(1.75, 2);

    // Reverse: merge cursed T2 (slot 0) with normal T2 (slot 1)
    state.player.weapons.push({
      uid: state.nextUid++,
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
    expect(sim.combineWeapon(0)).toBe(true);
    expect(state.player.weapons.length).toBe(1);
    expect(state.player.weapons[0].tier).toBe(3);
    expect(state.player.weapons[0].cursed).toBe(true);
    expect(state.player.weapons[0].curseMult).toBeCloseTo(1.75, 2);
  });

  it('Fish Hook curses ONLY locked unpurchased shop slots between waves', () => {
    const sim = new GameSim(22);
    sim.startRun('well_rounded', 'pistol', 0);
    const state = sim.getState();

    // Give 5 Fish Hooks -> 100% transform chance (5 * 20% = 100%)
    state.player.items.push({
      uid: state.nextUid++,
      defId: 'fish_hook',
      cursed: false,
      curseMult: 1,
      count: 5,
    });

    state.shopSlots = [
      {
        index: 0,
        kind: 'item',
        defId: 'glasses',
        tier: 1,
        price: 20,
        cursed: false,
        curseMult: 1,
        locked: true,
        purchased: false,
      },
      {
        index: 1,
        kind: 'item',
        defId: 'coupon',
        tier: 1,
        price: 20,
        cursed: false,
        curseMult: 1,
        locked: false,
        purchased: false,
      },
      {
        index: 2,
        kind: 'weapon',
        defId: 'smg',
        tier: 1,
        price: 25,
        cursed: false,
        curseMult: 1,
        locked: true,
        purchased: true,
      },
      {
        index: 3,
        kind: 'weapon',
        defId: 'knife',
        tier: 1,
        price: 15,
        cursed: false,
        curseMult: 1,
        locked: true,
        purchased: false,
      },
    ];

    const transformed = applyFishHookBetweenWaves(state);
    expect(transformed).toBe(2);
    // Locked & unpurchased -> cursed!
    expect(state.shopSlots[0].cursed).toBe(true);
    expect(state.shopSlots[0].curseMult).toBeGreaterThanOrEqual(1.3);
    expect(state.shopSlots[0].curseMult).toBeLessThanOrEqual(2.1);
    expect(state.shopSlots[3].cursed).toBe(true);
    // Unlocked -> NOT cursed!
    expect(state.shopSlots[1].cursed).toBe(false);
    // Already purchased -> NOT cursed!
    expect(state.shopSlots[2].cursed).toBe(false);
  });

  it('Material Bag carries over uncollected materials and doubles next-wave pickups', () => {
    const sim = new GameSim(33);
    sim.startRun('well_rounded', 'pistol', 0);
    const state = sim.getState();
    state.player.baseStats.harvesting = 0;
    sim.recomputeStats();
    state.player.materials = 0;

    // Leave 12 materials on ground at wave end
    spawnPickup(state, sim.pools, 'material', 400, 400, 7, false);
    spawnPickup(state, sim.pools, 'material_cursed', 500, 500, 5, true);
    resolveWaveEnd(state, sim.pools, sim.catalog, () => sim.recomputeStats());

    expect(state.player.savedMaterials).toBe(12);
    expect(state.pickups.length).toBe(0);

    // Start next wave and drop a 10-value material directly on player
    sim.startNextWave();
    spawnPickup(state, sim.pools, 'material', state.player.x, state.player.y, 10, false);
    sim.step(FIXED_DT);

    // 10 picked up + 10 matched from bag = 20 materials! 2 remaining in bag!
    expect(state.player.materials).toBe(20);
    expect(state.player.savedMaterials).toBe(2);

    // Pick up another 5-value material -> only 2 left in bag, so gains 5 + 2 = 7!
    spawnPickup(state, sim.pools, 'material', state.player.x, state.player.y, 5, false);
    sim.step(FIXED_DT);
    expect(state.player.materials).toBe(27);
    expect(state.player.savedMaterials).toBe(0);
  });

  it('handles Demon end-of-wave 50% material-to-MaxHP conversion and Piggy Bank interest', () => {
    const demonSim = new GameSim(44);
    demonSim.startRun('demon', 'ghost_scepter', 0);
    const ds = demonSim.getState();
    ds.player.baseStats.harvesting = 0;
    ds.player.baseStats.maxHp = 10;
    demonSim.recomputeStats();
    ds.player.materials = 21; // converts 20 -> +10 Max HP, leaves 1 material
    resolveWaveEnd(ds, demonSim.pools, demonSim.catalog, () => demonSim.recomputeStats());
    expect(ds.player.maxHp).toBe(20);
    expect(ds.player.materials).toBe(1);

    const piggySim = new GameSim(55);
    piggySim.startRun('well_rounded', 'pistol', 0);
    const ps = piggySim.getState();
    ps.player.baseStats.harvesting = 0;
    ps.player.items.push({
      uid: ps.nextUid++,
      defId: 'piggy_bank',
      cursed: false,
      curseMult: 1,
      count: 1,
    });
    piggySim.recomputeStats();
    ps.player.materials = 100;
    resolveWaveEnd(ps, piggySim.pools, piggySim.catalog, () => piggySim.recomputeStats());
    expect(ps.player.materials).toBe(120);
  });
});

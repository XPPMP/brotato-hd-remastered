import { describe, expect, it } from 'vitest';
import { GameSim } from '../../src/engine/sim/gameSim';
import { spawnEnemyImmediate } from '../../src/engine/sim/enemies';
import { FIXED_DT, getDodgeCap } from '../../src/engine/sim/stats';
import { getDangerConfig } from '../../src/engine/sim/waves';

describe('character special mechanics', () => {
  it('enforces Demon Max-HP shop guard strictly (>= 1 HP remaining)', () => {
    const sim = new GameSim(42);
    sim.startRun('demon', 'ghost_scepter', 0);
    const state = sim.getState();
    state.phase = 'SHOP';
    state.player.baseStats.maxHp = 5;
    sim.recomputeStats();
    expect(state.player.maxHp).toBe(5);

    // Slot 0 costs 5 Max HP -> MUST be rejected (would leave 0 HP)
    state.shopSlots[0] = {
      index: 0,
      kind: 'item',
      defId: 'glasses',
      tier: 1,
      price: 5,
      cursed: false,
      curseMult: 1,
      locked: false,
      purchased: false,
    };
    expect(sim.buyShopSlot(0)).toBe(false);
    expect(state.player.maxHp).toBe(5);

    // Slot 1 costs 4 Max HP -> ALLOWED (leaves exactly 1 HP!)
    state.shopSlots[1] = {
      index: 1,
      kind: 'item',
      defId: 'coupon',
      tier: 1,
      price: 4,
      cursed: false,
      curseMult: 1,
      locked: false,
      purchased: false,
    };
    expect(sim.buyShopSlot(1)).toBe(true);
    expect(state.player.maxHp).toBe(1);
    expect(state.player.hp).toBe(1);

    // Any further purchase costing >= 1 HP -> MUST fail
    state.shopSlots[2] = {
      index: 2,
      kind: 'item',
      defId: 'plant',
      tier: 1,
      price: 1,
      cursed: false,
      curseMult: 1,
      locked: false,
      purchased: false,
    };
    expect(sim.buyShopSlot(2)).toBe(false);
    expect(state.player.maxHp).toBe(1);
  });

  it('gives Bull 0 weapon slots, forbids buying weapons, and explodes on hit', () => {
    const sim = new GameSim(7);
    sim.startRun('bull', 'pistol', 0);
    const state = sim.getState();
    expect(state.player.maxWeapons).toBe(0);
    expect(state.player.weapons.length).toBe(0);

    // Trying to buy a weapon fails
    state.phase = 'SHOP';
    state.player.materials = 999;
    state.shopSlots[0] = {
      index: 0,
      kind: 'weapon',
      defId: 'pistol',
      tier: 1,
      price: 10,
      cursed: false,
      curseMult: 1,
      locked: false,
      purchased: false,
    };
    expect(sim.buyShopSlot(0)).toBe(false);

    // In combat, taking damage triggers explosion damaging nearby enemies
    state.phase = 'COMBAT';
    state.player.invulnTimer = 0;
    const dangerCfg = getDangerConfig(state, sim.catalog);
    const nearby = spawnEnemyImmediate(
      state,
      sim.pools,
      sim.catalog,
      'baby_alien',
      state.player.x + 50,
      state.player.y,
      dangerCfg,
      false
    )!;
    const hpBefore = nearby.hp;
    sim.combat.rebuildEnemyHash(state.enemies, sim.enemyHash);
    sim.combat.damagePlayer(
      state,
      sim.pools,
      sim.catalog,
      sim.enemyHash,
      10,
      sim.lifeStealTracker,
      {
        onEnemyKilled: () => {},
        onPlayerDamaged: () => {},
        onPlayerDied: () => {},
        onStatsDirty: () => sim.recomputeStats(),
        getDangerConfig: () => dangerCfg,
      }
    );
    expect(nearby.hp).toBeLessThan(hpBefore);
    expect(state.hazards.some((h) => h.kind === 'explosion' && h.fromPlayer)).toBe(true);
  });

  it('gives One-Armed 1 weapon slot and +200% Attack Speed', () => {
    const sim = new GameSim(99);
    sim.startRun('one_armed', 'smg', 0);
    const state = sim.getState();
    expect(state.player.maxWeapons).toBe(1);
    expect(state.player.weapons.length).toBe(1);
    expect(state.player.computedStats.attackSpeed).toBe(200);

    // Cannot equip a second distinct weapon
    state.phase = 'SHOP';
    state.player.materials = 500;
    state.shopSlots[0] = {
      index: 0,
      kind: 'weapon',
      defId: 'pistol',
      tier: 1,
      price: 15,
      cursed: false,
      curseMult: 1,
      locked: false,
      purchased: false,
    };
    expect(sim.buyShopSlot(0)).toBe(false);
    expect(state.player.weapons.length).toBe(1);
  });

  it('gives Multitasker 12 weapon slots and -5% damage per equipped weapon', () => {
    const sim = new GameSim(123);
    sim.startRun('multitasker', 'stick', 0);
    const state = sim.getState();
    expect(state.player.maxWeapons).toBe(12);
    const baseDmgPct = state.player.computedStats.damagePct; // 20 - 5*1 = 15
    expect(baseDmgPct).toBe(15);

    // Equip 11 more sticks -> 12 weapons total
    state.phase = 'SHOP';
    state.player.materials = 9999;
    for (let i = 0; i < 11; i++) {
      state.shopSlots[0] = {
        index: 0,
        kind: 'weapon',
        defId: 'stick',
        tier: 1,
        price: 10,
        cursed: false,
        curseMult: 1,
        locked: false,
        purchased: false,
      };
      expect(sim.buyShopSlot(0)).toBe(true);
    }
    expect(state.player.weapons.length).toBe(12);
    // 20 base - 5 * 12 = -40%
    expect(state.player.computedStats.damagePct).toBe(-40);

    // Ensure step handles 12 orbiting dual-ring weapons smoothly
    state.phase = 'COMBAT';
    sim.step(FIXED_DT);
    expect(state.player.weapons[11].orbitX).toBeDefined();
  });

  it('scales Creature damage by +1% per Curse and starts with a cursed weapon', () => {
    const sim = new GameSim(321);
    sim.startRun('creature', 'smg', 0);
    const state = sim.getState();
    expect(state.player.weapons[0].cursed).toBe(true);
    expect(state.player.computedStats.curse).toBe(10);
    expect(state.player.computedStats.damagePct).toBe(10);

    // Add +20 Curse -> damagePct should grow by +20
    state.player.baseStats.curse += 20;
    sim.recomputeStats();
    expect(state.player.computedStats.curse).toBe(30);
    expect(state.player.computedStats.damagePct).toBe(30);
  });

  it('gives Ghost 90% dodge cap while standard characters cap at 60%', () => {
    const sim = new GameSim(1);
    expect(getDodgeCap(sim.catalog.characters.ghost)).toBe(90);
    expect(getDodgeCap(sim.catalog.characters.well_rounded)).toBe(60);
  });
});

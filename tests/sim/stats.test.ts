import { describe, expect, it } from 'vitest';
import {
  calculateArmorMultiplier,
  calculateAttackCooldown,
  calculateNextHarvesting,
  calculateRegenInterval,
  computePlayerStats,
  createStatsFromModifiers,
  createZeroStats,
  effectiveDodge,
  LifeStealTracker,
} from '../../src/engine/sim/stats';
import type {
  CharacterDef,
  ItemDef,
  WeaponClassBonus,
  WeaponDef,
  WeaponInstance,
} from '../../src/engine/sim/types';

describe('stats formulas', () => {
  it('computes positive and negative armor multipliers safely including Ghost -100', () => {
    expect(calculateArmorMultiplier(0)).toBeCloseTo(1.0, 6);
    expect(calculateArmorMultiplier(15)).toBeCloseTo(0.5, 6);
    expect(calculateArmorMultiplier(30)).toBeCloseTo(1 / 3, 6);
    expect(calculateArmorMultiplier(-5)).toBeCloseTo(1 + 5 / 15, 6);
    expect(calculateArmorMultiplier(-15)).toBeCloseTo(2.0, 6);
    expect(calculateArmorMultiplier(-30)).toBeCloseTo(3.0, 6);
    // Ghost -100 armor must NOT divide by zero or exceed 3.0x cap
    const ghostMult = calculateArmorMultiplier(-100);
    expect(Number.isFinite(ghostMult)).toBe(true);
    expect(ghostMult).toBeCloseTo(3.0, 6);
  });

  it('clamps effective dodge to 60% default and 90% Ghost cap', () => {
    expect(effectiveDodge(-10, 60)).toBe(0);
    expect(effectiveDodge(35, 60)).toBe(35);
    expect(effectiveDodge(75, 60)).toBe(60);
    expect(effectiveDodge(75, 90)).toBe(75);
    expect(effectiveDodge(120, 90)).toBe(90);
  });

  it('computes HP regen interval curve accurately', () => {
    expect(calculateRegenInterval(0)).toBe(Infinity);
    expect(calculateRegenInterval(-5)).toBe(Infinity);
    expect(calculateRegenInterval(1)).toBeCloseTo(5.0, 6);
    expect(calculateRegenInterval(10)).toBeCloseTo(1.0, 6);
    expect(calculateRegenInterval(23.5)).toBeCloseTo(5 / 11, 6);
    expect(calculateRegenInterval(5)).toBeLessThan(calculateRegenInterval(1));
  });

  it('computes attack speed cooldown scaling for positive and negative values', () => {
    expect(calculateAttackCooldown(1.0, 0)).toBeCloseTo(1.0, 6);
    expect(calculateAttackCooldown(1.0, 100)).toBeCloseTo(0.5, 6);
    expect(calculateAttackCooldown(1.0, 50)).toBeCloseTo(2 / 3, 6);
    expect(calculateAttackCooldown(1.0, -50)).toBeCloseTo(1.5, 6);
    expect(calculateAttackCooldown(0.5, -100)).toBeCloseTo(1.0, 6);
  });

  it('caps Life Steal strictly at 10 HP per rolling 1-second window', () => {
    const tracker = new LifeStealTracker(10);
    let healed = 0;
    for (let i = 0; i < 50; i++) {
      healed += tracker.trySteal(1);
    }
    expect(healed).toBe(10);
    expect(tracker.getCurrentWindowTotal()).toBe(10);

    // Advance 59 ticks (still within 1-second window)
    for (let i = 0; i < 59; i++) {
      tracker.advanceTick();
    }
    expect(tracker.trySteal(1)).toBe(0);

    // Advance 1 more tick -> tick 0 expires, releasing the 10 HP healed on tick 0
    tracker.advanceTick();
    expect(tracker.trySteal(3)).toBe(3);
    expect(tracker.getCurrentWindowTotal()).toBe(3);
  });

  it('grows harvesting in Waves 1..20 (+5% + 8% per Crown) and decays -20% in Endless 21+', () => {
    expect(calculateNextHarvesting(100, 1, 0)).toBe(105);
    expect(calculateNextHarvesting(100, 10, 1)).toBe(113);
    expect(calculateNextHarvesting(100, 19, 2)).toBe(121);
    // Low positive harvesting still grows at least +1 via ceil
    expect(calculateNextHarvesting(10, 1, 0)).toBe(11);
    // Negative harvesting stays unchanged
    expect(calculateNextHarvesting(-15, 5, 1)).toBe(-15);
    // Endless wave 20 cleared -> moving into wave 21 decays -20%
    expect(calculateNextHarvesting(100, 20, 2)).toBe(80);
    expect(calculateNextHarvesting(80, 21, 0)).toBe(64);
    expect(calculateNextHarvesting(10, 25, 3)).toBe(8);
  });

  it('applies weapon class set bonuses (2..6), cursed multipliers, and dynamic scalings', () => {
    const charDef: CharacterDef = {
      id: 'renegade',
      nameKey: 'c.renegade',
      descKey: 'c.renegade.d',
      traitKeys: [],
      unlockedByDefault: false,
      stats: { maxHp: 10 },
      maxWeapons: 6,
      startingWeaponIds: ['pistol'],
    };

    const pistolDef: WeaponDef = {
      id: 'pistol',
      nameKey: 'w.pistol',
      descKey: 'w.pistol.d',
      category: 'ranged',
      classes: ['gun'],
      spriteKey: 'wpn_pistol',
      tiers: {
        1: { damage: 12, scaling: { rangedDamage: 1 }, cooldown: 0.9, range: 400, critChance: 5, critMultiplier: 2, knockback: 10, basePrice: 15 },
        2: { damage: 18, scaling: { rangedDamage: 1 }, cooldown: 0.85, range: 420, critChance: 8, critMultiplier: 2, knockback: 10, basePrice: 30 },
        3: { damage: 28, scaling: { rangedDamage: 1 }, cooldown: 0.8, range: 440, critChance: 10, critMultiplier: 2, knockback: 10, basePrice: 60 },
        4: { damage: 45, scaling: { rangedDamage: 1 }, cooldown: 0.7, range: 460, critChance: 15, critMultiplier: 2, knockback: 10, basePrice: 120 },
      },
    };

    const bonuses: WeaponClassBonus[] = [
      {
        weaponClass: 'gun',
        thresholds: [
          { count: 2, stats: { range: 10 } },
          { count: 4, stats: { range: 20 } },
          { count: 6, stats: { range: 30 } },
        ],
      },
    ];

    const itemDefs: Record<string, ItemDef> = {
      coupon: {
        id: 'coupon',
        nameKey: 'i.coupon',
        descKey: 'i.coupon.d',
        tier: 1,
        basePrice: 15,
        stats: { harvesting: 10, armor: -1 },
        tags: ['economy'],
        spriteKey: 'item_coupon',
      },
      glasses: {
        id: 'glasses',
        nameKey: 'i.glasses',
        descKey: 'i.glasses.d',
        tier: 1,
        basePrice: 20,
        stats: { range: 20 },
        tags: ['damage'],
        spriteKey: 'cos_glasses',
      },
      bloody_hand: {
        id: 'bloody_hand',
        nameKey: 'i.bloody_hand',
        descKey: 'i.bloody_hand.d',
        tier: 3,
        basePrice: 80,
        stats: { lifeSteal: 10 },
        tags: ['healing', 'damage'],
        spriteKey: 'item_bloody_hand',
      },
    };

    const weapons: WeaponInstance[] = [0, 1, 2, 3].map((idx) => ({
      uid: idx + 1,
      defId: 'pistol',
      tier: 1,
      cursed: idx === 0,
      curseMult: 1.5,
      cooldownTimer: 0,
      swingProgress: 0,
      aimAngle: 0,
      targetX: 0,
      targetY: 0,
      stackBonusDamage: 0,
      stackBonusAs: 0,
      stackBonusHp: 0,
    }));

    const result = computePlayerStats({
      charDef,
      baseStats: createStatsFromModifiers({ ...createZeroStats(), maxHp: 10 }),
      weapons,
      items: [
        // Cursed coupon: +10 harvesting * 1.5 = +15, negative armor stays -2 for 2 count
        { uid: 10, defId: 'coupon', cursed: true, curseMult: 1.5, count: 2 },
        { uid: 11, defId: 'glasses', cursed: false, curseMult: 1, count: 1 },
        { uid: 12, defId: 'bloody_hand', cursed: false, curseMult: 1, count: 1 },
      ],
      weaponDefs: { pistol: pistolDef },
      itemDefs,
      weaponClassBonuses: bonuses,
    });

    // 4 guns -> +20 range class bonus + 20 from glasses = 40
    expect(result.classCounts.gun).toBe(4);
    expect(result.stats.range).toBe(40);
    // Cursed coupon boosted positive harvesting 10 * 1.5 * 2 = 30, negative armor un-amplified = -2
    expect(result.stats.harvesting).toBe(30);
    expect(result.stats.armor).toBe(-2);
    // Renegade: 2 unique Tier I items (coupon, glasses) -> +20% dmg
    // Bloody Hand: 10 lifeSteal * 2 = +20% dmg
    expect(result.stats.damagePct).toBe(40);
    expect(result.curseCount).toBe(3); // 1 cursed weapon + 2 cursed coupons
  });
});

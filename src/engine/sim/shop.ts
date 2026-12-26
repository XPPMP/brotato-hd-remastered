import type { SimCatalog } from './stats';
import {
  characterUsesHpCurrency,
  computePlayerStats,
  getItemCount,
  nextRandom,
  rollCurseMultiplier,
} from './stats';
import type {
  CharacterDef,
  DangerConfig,
  ItemDef,
  ItemId,
  OwnedItemInstance,
  ShopSlot,
  SimState,
  StatDeltaPreview,
  StatKey,
  Tier,
  WeaponDef,
  WeaponId,
  WeaponInstance,
} from './types';
import { STAT_KEYS } from './types';

export const SHOP_SIZE = 4;

/**
 * Returns the completed wave index used for shop tier odds, reroll scaling, and item inflation.
 * `advancePostWavePhase()` increments `state.wave` before opening the shop, so Wave 1's shop is 1.
 */
export function getShopWave(state: Pick<SimState, 'wave'>): number {
  return Math.max(1, state.wave - 1);
}

export function rollTierForWave(shopWave: number, luck: number, state: SimState): Tier {
  const luckBonus = Math.max(0, luck) * 0.004;
  const r = nextRandom(state);
  const t4Chance =
    shopWave >= 8
      ? Math.min(0.08 + luckBonus * 0.5, (shopWave - 7) * 0.008 + luckBonus * 0.15)
      : 0;
  const t3Chance =
    shopWave >= 4
      ? Math.min(0.25 + luckBonus * 0.8, (shopWave - 3) * 0.02 + luckBonus * 0.3)
      : 0;
  const t2Chance =
    shopWave >= 2 ? Math.min(0.6, (shopWave - 1) * 0.06 + luckBonus * 0.6) : 0;
  if (r < t4Chance) return 4;
  if (r < t4Chance + t3Chance) return 3;
  if (r < t4Chance + t3Chance + t2Chance) return 2;
  return 1;
}

export function computeShopRerollCost(state: SimState): number {
  const w = getShopWave(state);
  const spyglassCount = getItemCount(state.player.items, 'spyglass');
  const discount = Math.min(0.9, spyglassCount * 0.25);
  const inc = Math.max(1, Math.floor(0.4 * w));
  const first = Math.max(1, Math.floor(0.75 * w) + inc);
  const raw = first + inc * state.shopRerollCount;
  return Math.max(1, Math.round(raw * (1 - discount)));
}

export function computeSlotPrice(
  basePrice: number,
  shopWave: number,
  charDef: CharacterDef,
  items: readonly OwnedItemInstance[],
  cursed: boolean
): number {
  const couponCount = getItemCount(items, 'coupon');
  const couponMult = Math.max(0.5, 1 - couponCount * 0.05);
  const w = Math.max(1, shopWave);
  const rawPrice = basePrice + w + basePrice * 0.1 * w;
  const charMult = charDef.shopPriceMult ?? 1;
  const cursePriceMult = cursed ? 1.15 : 1;
  const matPrice = Math.max(5, Math.round(rawPrice * couponMult * charMult * cursePriceMult));
  if (characterUsesHpCurrency(charDef)) {
    return Math.max(1, Math.round(matPrice / 6));
  }
  return matPrice;
}

/**
 * Applies Fish Hook curse transform between waves strictly to LOCKED unpurchased slots.
 */
export function applyFishHookBetweenWaves(state: SimState, catalog?: SimCatalog): number {
  const fishHookCount = getItemCount(state.player.items, 'fish_hook');
  if (fishHookCount <= 0) return 0;
  const chance = Math.min(1, fishHookCount * 0.2);
  let transformed = 0;

  for (let i = 0; i < state.shopSlots.length; i++) {
    const slot = state.shopSlots[i];
    if (slot.locked && !slot.purchased && !slot.cursed) {
      if (catalog && slot.kind === 'item') {
        const itemDef = catalog.items[slot.defId as ItemId];
        if (itemDef && itemDef.cursedEligible === false) continue;
      }
      if (nextRandom(state) < chance) {
        slot.cursed = true;
        slot.curseMult = rollCurseMultiplier(state);
        transformed++;
      }
    }
  }
  return transformed;
}

export function refreshShop(
  state: SimState,
  catalog: SimCatalog,
  dangerCfg: DangerConfig,
  isBetweenWaves: boolean
): void {
  const charDef = catalog.characters[state.characterId];
  if (!charDef) return;

  const shopWave = getShopWave(state);

  if (isBetweenWaves) {
    state.shopRerollCount = 0;
    state.player.rerollsUsedThisWave = 0;
    const treasureMapCount = getItemCount(state.player.items, 'treasure_map');
    state.player.freeRerollsLeft = (charDef.freeRerollsPerWave ?? 0) + treasureMapCount;
    // Fish Hook transforms ONLY locked unpurchased slots between waves!
    applyFishHookBetweenWaves(state, catalog);
  }

  // Track previous unlocked unpurchased offers so rerolls avoid repeating what was just shown
  const previousKeys = new Set<string>();
  if (!isBetweenWaves) {
    for (let i = 0; i < state.shopSlots.length; i++) {
      const existing = state.shopSlots[i];
      if (existing && !existing.locked && !existing.purchased) {
        previousKeys.add(`${existing.kind}:${existing.defId}`);
      }
    }
  }

  const noWeapons = Boolean(charDef.cannotBuyWeapons || charDef.maxWeapons === 0);
  const curseRollChance = Math.min(
    0.5,
    Math.max(0, state.player.computedStats.curse * 0.01 + dangerCfg.cursedItemBonus)
  );

  // Preserve locked unpurchased slots (keeping their exact locked price with zero re-inflation)
  const newSlots: ShopSlot[] = new Array(SHOP_SIZE);
  const usedKeys = new Set<string>();
  const unlockedIndices: number[] = [];
  let lockedWeapons = 0;

  for (let i = 0; i < SHOP_SIZE; i++) {
    const existing = state.shopSlots[i];
    if (existing && existing.locked && !existing.purchased) {
      newSlots[i] = existing;
      usedKeys.add(`${existing.kind}:${existing.defId}`);
      if (existing.kind === 'weapon') lockedWeapons++;
    } else {
      unlockedIndices.push(i);
    }
  }

  // Authentic Brotato weapon guarantees: W1-2 >= 2 weapons, W3-5 >= 1 weapon
  const minWeapons = noWeapons ? 0 : shopWave <= 2 ? 2 : shopWave <= 5 ? 1 : 0;
  let remainingWeaponGuarantee = Math.max(0, minWeapons - lockedWeapons);
  const openSlotChance = state.player.weapons.length < charDef.maxWeapons ? 0.45 : 0.3;

  for (let idx = 0; idx < unlockedIndices.length; idx++) {
    const slotIdx = unlockedIndices[idx];
    const remainingSlots = unlockedIndices.length - idx;
    const mustBeWeapon = !noWeapons && remainingWeaponGuarantee >= remainingSlots;
    const wantWeapon =
      !noWeapons &&
      (mustBeWeapon ||
        remainingWeaponGuarantee > 0 ||
        nextRandom(state) < openSlotChance);

    const slot = generateShopSlot(
      slotIdx,
      wantWeapon,
      shopWave,
      state,
      catalog,
      charDef,
      curseRollChance,
      usedKeys,
      previousKeys
    );
    newSlots[slotIdx] = slot;
    usedKeys.add(`${slot.kind}:${slot.defId}`);
    if (slot.kind === 'weapon' && remainingWeaponGuarantee > 0) {
      remainingWeaponGuarantee--;
    }
  }

  state.shopSlots = newSlots;
  state.shopRerollCost = computeShopRerollCost(state);
}

function generateShopSlot(
  index: number,
  wantWeapon: boolean,
  shopWave: number,
  state: SimState,
  catalog: SimCatalog,
  charDef: CharacterDef,
  curseRollChance: number,
  usedKeys: Set<string>,
  previousKeys: Set<string>
): ShopSlot {
  const tier = rollTierForWave(shopWave, state.player.computedStats.luck, state);

  if (wantWeapon && catalog.weaponList.length > 0) {
    const allowed = catalog.weaponList.filter((w) => {
      if (charDef.allowedCategories && charDef.allowedCategories.length > 0) {
        if (!charDef.allowedCategories.includes(w.category)) return false;
      }
      return true;
    });
    const baseAllowed = allowed.length > 0 ? allowed : catalog.weaponList;

    const byMinTier = baseAllowed.filter((w) => {
      const minTier =
        typeof w.specialParams?.minTier === 'number' ? w.specialParams.minTier : 1;
      return minTier <= tier;
    });
    const tierEligible = byMinTier.length > 0 ? byMinTier : baseAllowed;

    const noDup = tierEligible.filter((w) => !usedKeys.has(`weapon:${w.id}`));
    const noDupBase = noDup.length > 0 ? noDup : tierEligible;
    const noRepeat = noDupBase.filter((w) => !previousKeys.has(`weapon:${w.id}`));
    const eligiblePool = noRepeat.length > 0 ? noRepeat : noDupBase;

    // Authentic Brotato synergy weighting: 20% owned weapon, 15% owned weapon class
    let finalPool = eligiblePool;
    if (state.player.weapons.length > 0) {
      const ownedIds = new Set<WeaponId>();
      const ownedClasses = new Set<string>();
      for (let i = 0; i < state.player.weapons.length; i++) {
        const ow = state.player.weapons[i];
        ownedIds.add(ow.defId);
        const oDef = catalog.weapons[ow.defId];
        if (oDef) {
          for (let c = 0; c < oDef.classes.length; c++) {
            ownedClasses.add(oDef.classes[c]);
          }
        }
      }
      const synergyRoll = nextRandom(state);
      if (synergyRoll < 0.2) {
        const ownedMatches = eligiblePool.filter((w) => ownedIds.has(w.id));
        if (ownedMatches.length > 0) {
          finalPool = ownedMatches;
        }
      } else if (synergyRoll < 0.35) {
        const classMatches = eligiblePool.filter((w) =>
          w.classes.some((cls) => ownedClasses.has(cls))
        );
        if (classMatches.length > 0) {
          finalPool = classMatches;
        }
      }
    }

    const def = finalPool[Math.floor(nextRandom(state) * finalPool.length)];
    const minTier =
      typeof def.specialParams?.minTier === 'number' ? def.specialParams.minTier : 1;
    const finalTier = Math.max(tier, Math.min(4, minTier)) as Tier;
    const cursed = nextRandom(state) < curseRollChance;
    const curseMult = cursed ? rollCurseMultiplier(state) : 1;
    return {
      index,
      kind: 'weapon',
      defId: def.id,
      tier: finalTier,
      price: computeSlotPrice(
        def.tiers[finalTier].basePrice,
        shopWave,
        charDef,
        state.player.items,
        cursed
      ),
      cursed,
      curseMult,
      locked: false,
      purchased: false,
    };
  }

  const eligibleItems = catalog.itemList.filter((item) => {
    const owned = getItemCount(state.player.items, item.id);
    if (item.isUnique && owned >= 1) return false;
    if (item.maxStack !== undefined && owned >= item.maxStack) return false;
    return true;
  });

  const baseItems = eligibleItems.length > 0 ? eligibleItems : catalog.itemList;
  const noDupItems = baseItems.filter((item) => !usedKeys.has(`item:${item.id}`));
  const noDupBase = noDupItems.length > 0 ? noDupItems : baseItems;
  const noRepeatItems = noDupBase.filter((item) => !previousKeys.has(`item:${item.id}`));
  const freshItems = noRepeatItems.length > 0 ? noRepeatItems : noDupBase;

  // Prefer matching tier, fallback to any eligible non-duplicate item
  const tierItems = freshItems.filter((i) => i.tier === tier);
  const pool = tierItems.length > 0 ? tierItems : freshItems;
  const item = pool[Math.floor(nextRandom(state) * pool.length)];
  const cursed = item.cursedEligible !== false && nextRandom(state) < curseRollChance;
  const curseMult = cursed ? rollCurseMultiplier(state) : 1;

  return {
    index,
    kind: 'item',
    defId: item.id,
    tier: item.tier,
    price: computeSlotPrice(item.basePrice, shopWave, charDef, state.player.items, cursed),
    cursed,
    curseMult,
    locked: false,
    purchased: false,
  };
}

export function canAffordSlot(state: SimState, charDef: CharacterDef, price: number): boolean {
  if (characterUsesHpCurrency(charDef)) {
    // STRICT Demon guard: remaining Max HP must be >= 1!
    return state.player.maxHp - price >= 1;
  }
  return state.player.materials >= price;
}

export function payPrice(state: SimState, charDef: CharacterDef, price: number): boolean {
  if (!canAffordSlot(state, charDef, price)) return false;
  if (characterUsesHpCurrency(charDef)) {
    state.player.baseStats.maxHp = Math.max(1, state.player.baseStats.maxHp - price);
    state.player.maxHp = Math.max(1, state.player.maxHp - price);
    state.player.hp = Math.min(state.player.hp, state.player.maxHp);
  } else {
    state.player.materials -= price;
    state.telemetry.materialsSpent += price;
  }
  return true;
}

export function createWeaponInstance(
  nextUid: number,
  defId: WeaponId,
  tier: Tier,
  cursed: boolean,
  curseMult: number
): WeaponInstance {
  return {
    uid: nextUid,
    defId,
    tier,
    cursed,
    curseMult: cursed ? Math.max(1.3, Math.min(2.1, curseMult || 1.5)) : 1,
    cooldownTimer: 0,
    swingProgress: 0,
    aimAngle: 0,
    targetX: 0,
    targetY: 0,
    stackBonusDamage: 0,
    stackBonusAs: 0,
    stackBonusHp: 0,
    killCounter: 0,
    recoil: 0,
    orbitAngle: 0,
    orbitX: 0,
    orbitY: 0,
    hitEnemyIds: [],
  };
}

export function buyShopSlot(
  state: SimState,
  slotIndex: number,
  catalog: SimCatalog,
  recomputeStats: () => void
): boolean {
  const slot = state.shopSlots[slotIndex];
  if (!slot || slot.purchased) return false;
  const charDef = catalog.characters[state.characterId];
  if (!charDef) return false;

  if (!canAffordSlot(state, charDef, slot.price)) return false;

  if (slot.kind === 'weapon') {
    if (charDef.cannotBuyWeapons || charDef.maxWeapons === 0) return false;
    const wDef = catalog.weapons[slot.defId as WeaponId];
    if (!wDef) return false;

    if (state.player.weapons.length < charDef.maxWeapons) {
      if (!payPrice(state, charDef, slot.price)) return false;
      state.player.weapons.push(
        createWeaponInstance(state.nextUid++, wDef.id, slot.tier, slot.cursed, slot.curseMult)
      );
    } else if (slot.tier < 4) {
      // Allow auto-merge when weapon slots are full and an identical tier weapon is owned
      const matchIdx = state.player.weapons.findIndex(
        (w) => w.defId === wDef.id && w.tier === slot.tier
      );
      if (matchIdx === -1) return false;
      if (!payPrice(state, charDef, slot.price)) return false;
      const existing = state.player.weapons[matchIdx];
      existing.tier = (existing.tier + 1) as Tier;
      // Preserve cursed status if EITHER input is cursed!
      if (slot.cursed) {
        existing.cursed = true;
        existing.curseMult = Math.max(existing.curseMult, slot.curseMult);
      }
      state.telemetry.weaponsCombined += 1;
    } else {
      return false;
    }
  } else {
    const iDef = catalog.items[slot.defId as ItemId];
    if (!iDef) return false;
    const owned = getItemCount(state.player.items, iDef.id);
    if (iDef.isUnique && owned >= 1) return false;
    if (iDef.maxStack !== undefined && owned >= iDef.maxStack) return false;

    if (!payPrice(state, charDef, slot.price)) return false;
    addOwnedItem(state, iDef.id, slot.cursed, slot.curseMult);
  }

  slot.purchased = true;
  slot.locked = false;
  if (slot.cursed) state.telemetry.cursedItemsBought += 1;
  // Authentic Brotato mechanic: buying all 4 shop slots awards a free reroll
  if (
    state.shopSlots.length === SHOP_SIZE &&
    state.shopSlots.every((s) => s.purchased)
  ) {
    state.player.freeRerollsLeft += 1;
  }
  recomputeStats();
  return true;
}

export function addOwnedItem(
  state: SimState,
  itemId: ItemId,
  cursed: boolean,
  curseMult: number
): void {
  const existing = state.player.items.find(
    (it) => it.defId === itemId && it.cursed === cursed
  );
  if (existing) {
    existing.count += 1;
    if (cursed) {
      existing.curseMult = Math.max(existing.curseMult, curseMult);
    }
  } else {
    state.player.items.push({
      uid: state.nextUid++,
      defId: itemId,
      cursed,
      curseMult: cursed ? Math.max(1.3, Math.min(2.1, curseMult || 1.5)) : 1,
      count: 1,
    });
  }
}

export function combineWeapon(
  state: SimState,
  slotIndex: number,
  recomputeStats: () => void
): boolean {
  const weapons = state.player.weapons;
  const w1 = weapons[slotIndex];
  if (!w1 || w1.tier >= 4) return false;

  const pairIdx = weapons.findIndex(
    (other, idx) => idx !== slotIndex && other.defId === w1.defId && other.tier === w1.tier
  );
  if (pairIdx === -1) return false;

  const w2 = weapons[pairIdx];
  // ANY Cursed input -> merged output STAYS Cursed!
  w1.tier = (w1.tier + 1) as Tier;
  const mergedCursed = w1.cursed || w2.cursed;
  w1.cursed = mergedCursed;
  w1.curseMult = mergedCursed
    ? Math.max(w1.cursed ? w1.curseMult : 1.3, w2.cursed ? w2.curseMult : 1.3)
    : 1;
  w1.stackBonusDamage = Math.max(w1.stackBonusDamage, w2.stackBonusDamage);
  w1.stackBonusAs = Math.max(w1.stackBonusAs, w2.stackBonusAs);
  w1.stackBonusHp = Math.max(w1.stackBonusHp, w2.stackBonusHp);
  if (w1.hitEnemyIds) w1.hitEnemyIds.length = 0;

  weapons.splice(pairIdx, 1);
  state.telemetry.weaponsCombined += 1;
  recomputeStats();
  return true;
}

export function computeWeaponRecycleValue(
  weapon: Pick<WeaponInstance, 'tier'>,
  weaponDef: WeaponDef | undefined,
  items: readonly Pick<OwnedItemInstance, 'defId' | 'count'>[]
): number {
  const basePrice = weaponDef ? weaponDef.tiers[weapon.tier].basePrice : 20;
  let recycleMachine = 0;
  for (let i = 0; i < items.length; i++) {
    if (items[i].defId === 'recycling_machine') {
      recycleMachine += items[i].count;
    }
  }
  const rate = Math.min(0.95, 0.25 + recycleMachine * 0.35);
  return Math.max(1, Math.round(basePrice * rate));
}

export function recycleWeapon(
  state: SimState,
  slotIndex: number,
  catalog: SimCatalog,
  recomputeStats: () => void
): boolean {
  const weapons = state.player.weapons;
  const w = weapons[slotIndex];
  if (!w) return false;
  const charDef = catalog.characters[state.characterId];
  if (charDef?.minWeapons !== undefined && weapons.length <= charDef.minWeapons) {
    return false;
  }
  const def = catalog.weapons[w.defId];
  const refund = computeWeaponRecycleValue(w, def, state.player.items);

  weapons.splice(slotIndex, 1);
  state.player.materials += refund;
  recomputeStats();
  return true;
}

export function countCombinePairs(weapons: readonly WeaponInstance[]): number {
  let pairs = 0;
  const buckets = new Map<string, number>();
  for (let i = 0; i < weapons.length; i++) {
    const w = weapons[i];
    if (w.tier >= 4) continue;
    const key = `${w.defId}:${w.tier}`;
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  for (const cnt of buckets.values()) {
    pairs += Math.floor(cnt / 2);
  }
  return pairs;
}

export function getShopPreviewDeltas(
  state: SimState,
  slotIndex: number,
  catalog: SimCatalog
): StatDeltaPreview[] {
  const slot = state.shopSlots[slotIndex];
  if (!slot || slot.purchased) return [];
  const charDef = catalog.characters[state.characterId];
  if (!charDef) return [];

  const before = state.player.computedStats;
  const simWeapons = state.player.weapons.slice();
  const simItems = state.player.items.map((it) => ({ ...it }));

  if (slot.kind === 'weapon') {
    const wDef = catalog.weapons[slot.defId as WeaponId];
    if (!wDef) return [];
    if (simWeapons.length < charDef.maxWeapons) {
      simWeapons.push(createWeaponInstance(-1, wDef.id, slot.tier, slot.cursed, slot.curseMult));
    }
  } else {
    const iDef: ItemDef | undefined = catalog.items[slot.defId as ItemId];
    if (!iDef) return [];
    const existing = simItems.find((it) => it.defId === iDef.id && it.cursed === slot.cursed);
    if (existing) existing.count += 1;
    else {
      simItems.push({
        uid: -1,
        defId: iDef.id,
        cursed: slot.cursed,
        curseMult: slot.curseMult,
        count: 1,
      });
    }
  }

  const after = computePlayerStats({
    charDef,
    baseStats: state.player.baseStats,
    weapons: simWeapons,
    items: simItems,
    weaponDefs: catalog.weapons as Record<string, WeaponDef>,
    itemDefs: catalog.items as Record<string, ItemDef>,
    weaponClassBonuses: catalog.weaponClassBonuses,
  }).stats;

  const deltas: StatDeltaPreview[] = [];
  for (let i = 0; i < STAT_KEYS.length; i++) {
    const key: StatKey = STAT_KEYS[i];
    const d = after[key] - before[key];
    if (d !== 0) {
      deltas.push({ stat: key, before: before[key], after: after[key], delta: d });
    }
  }
  return deltas;
}

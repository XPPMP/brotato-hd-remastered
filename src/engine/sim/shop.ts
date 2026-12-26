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

export function rollTierForWave(wave: number, luck: number, state: SimState): Tier {
  const luckBonus = Math.max(0, luck) * 0.004;
  const r = nextRandom(state);
  const t4Chance = wave >= 8 ? Math.min(0.38, (wave - 7) * 0.03 + luckBonus * 0.4) : 0;
  const t3Chance = wave >= 4 ? Math.min(0.45, (wave - 3) * 0.05 + luckBonus * 0.7) : 0;
  const t2Chance = wave >= 2 ? Math.min(0.55, 0.15 + wave * 0.04 + luckBonus) : 0.06 + luckBonus * 0.5;
  if (r < t4Chance) return 4;
  if (r < t4Chance + t3Chance) return 3;
  if (r < t4Chance + t3Chance + t2Chance) return 2;
  return 1;
}

export function computeShopRerollCost(state: SimState): number {
  const spyglassCount = getItemCount(state.player.items, 'spyglass');
  const discount = Math.min(0.75, spyglassCount * 0.25);
  const base = Math.max(2, Math.round((2 + state.wave) * (1 + 0.5 * state.shopRerollCount)));
  return Math.max(1, Math.round(base * (1 - discount)));
}

export function computeSlotPrice(
  basePrice: number,
  wave: number,
  charDef: CharacterDef,
  items: readonly OwnedItemInstance[],
  cursed: boolean
): number {
  const couponCount = getItemCount(items, 'coupon');
  const couponMult = Math.max(0.5, 1 - couponCount * 0.05);
  const waveMult = 1 + 0.08 * Math.max(0, wave - 1);
  const charMult = charDef.shopPriceMult ?? 1;
  const cursePriceMult = cursed ? 1.15 : 1;
  const matPrice = Math.max(5, Math.round(basePrice * waveMult * couponMult * charMult * cursePriceMult));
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

  if (isBetweenWaves) {
    state.shopRerollCount = 0;
    state.player.rerollsUsedThisWave = 0;
    const treasureMapCount = getItemCount(state.player.items, 'treasure_map');
    state.player.freeRerollsLeft = (charDef.freeRerollsPerWave ?? 0) + treasureMapCount;
    // Fish Hook transforms ONLY locked unpurchased slots between waves!
    applyFishHookBetweenWaves(state, catalog);
  }

  const noWeapons = Boolean(charDef.cannotBuyWeapons || charDef.maxWeapons === 0);
  const curseRollChance = Math.min(
    0.5,
    Math.max(0, state.player.computedStats.curse * 0.01 + dangerCfg.cursedItemBonus)
  );

  // Preserve locked unpurchased slots
  const newSlots: ShopSlot[] = new Array(SHOP_SIZE);
  let weaponCount = 0;

  for (let i = 0; i < SHOP_SIZE; i++) {
    const existing = state.shopSlots[i];
    if (existing && existing.locked && !existing.purchased) {
      newSlots[i] = existing;
      if (existing.kind === 'weapon') weaponCount++;
    } else {
      const wantWeapon =
        !noWeapons && (weaponCount === 0 || (i < 2 && nextRandom(state) < 0.55));
      const slot = generateShopSlot(
        i,
        wantWeapon,
        state,
        catalog,
        charDef,
        curseRollChance
      );
      newSlots[i] = slot;
      if (slot.kind === 'weapon') weaponCount++;
    }
  }

  state.shopSlots = newSlots;
  state.shopRerollCost = computeShopRerollCost(state);
}

function generateShopSlot(
  index: number,
  wantWeapon: boolean,
  state: SimState,
  catalog: SimCatalog,
  charDef: CharacterDef,
  curseRollChance: number
): ShopSlot {
  const tier = rollTierForWave(state.wave, state.player.computedStats.luck, state);

  if (wantWeapon && catalog.weaponList.length > 0) {
    const candidates = catalog.weaponList.filter((w) => {
      if (charDef.allowedCategories && charDef.allowedCategories.length > 0) {
        if (!charDef.allowedCategories.includes(w.category)) return false;
      }
      const minTier =
        typeof w.specialParams?.minTier === 'number' ? w.specialParams.minTier : 1;
      return minTier <= tier;
    });
    const list =
      candidates.length > 0
        ? candidates
        : catalog.weaponList.filter(
            (w) =>
              !charDef.allowedCategories ||
              charDef.allowedCategories.length === 0 ||
              charDef.allowedCategories.includes(w.category)
          );
    const finalPool = list.length > 0 ? list : catalog.weaponList;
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
        state.wave,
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

  // Prefer matching tier, fallback to any eligible
  const tierItems = eligibleItems.filter((i) => i.tier === tier);
  const pool =
    tierItems.length > 0
      ? tierItems
      : eligibleItems.length > 0
        ? eligibleItems
        : catalog.itemList;
  const item = pool[Math.floor(nextRandom(state) * pool.length)];
  const cursed = item.cursedEligible !== false && nextRandom(state) < curseRollChance;
  const curseMult = cursed ? rollCurseMultiplier(state) : 1;

  return {
    index,
    kind: 'item',
    defId: item.id,
    tier: item.tier,
    price: computeSlotPrice(item.basePrice, state.wave, charDef, state.player.items, cursed),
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
  const basePrice = def ? def.tiers[w.tier].basePrice : 20;
  const recycleMachine = getItemCount(state.player.items, 'recycling_machine');
  const rate = Math.min(0.95, 0.25 + recycleMachine * 0.35);
  const refund = Math.max(1, Math.round(basePrice * rate));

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

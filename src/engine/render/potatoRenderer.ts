import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { Renderer } from 'pixi.js';
import { MELEE_WEAPON_IDS } from '../sim/types';
import type {
  CharacterId,
  CosmeticId,
  CosmeticSpec,
  ItemId,
  OwnedItemInstance,
  PlayerState,
  WeaponId,
  WeaponInstance,
} from '../sim/types';
import { computeMuzzleWorldOffset, computeWeaponSlotOffset, getWeaponGeometry } from '../sim/weaponLayout';
import { AssetLoader } from './assetLoader';
import {
  HIT_FLASH_DURATION_SEC,
  createCursedAuraFilter,
  createCursedHaloTexture,
  createHitFlashFilter,
  createSoftGlowTexture,
} from './shaders';

const MELEE_SET = new Set<string>(MELEE_WEAPON_IDS);

const SLOT_ORDER: Record<CosmeticSpec['slot'], number> = {
  back: 0,
  body: 1,
  head: 2,
  face: 3,
  eyes: 4,
  orbit: 5,
};

/**
 * Built-in cosmetic anchor definitions for all 32 canonical cosmetics so live previews
 * and gameplay rendering align seamlessly on the animated potato silhouette even before
 * external catalog metadata is passed.
 */
export const DEFAULT_COSMETIC_SPECS: Record<CosmeticId, CosmeticSpec> = {
  // BACK (behind potato body)
  chameleon_cloak: { slot: 'back', spriteKey: 'cos_chameleon_cloak', offsetX: -12, offsetY: 6, scale: 0.72, zOrder: 1 },
  demon_tail: { slot: 'back', spriteKey: 'cos_demon_tail', offsetX: -26, offsetY: 18, scale: 0.56, zOrder: 2 },
  abyssal_tentacles: { slot: 'back', spriteKey: 'cos_abyssal_tentacles', offsetX: -4, offsetY: 10, scale: 0.9, zOrder: 3 },

  // BODY (chest / neck)
  bow_tie: { slot: 'body', spriteKey: 'cos_bow_tie', offsetX: 3, offsetY: 22, scale: 0.34, zOrder: 11 },
  spiky_collar: { slot: 'body', spriteKey: 'cos_spiky_collar', offsetX: 0, offsetY: 18, scale: 0.52, zOrder: 12 },

  // HEAD (hats, crowns, horns, halos)
  headphones: { slot: 'head', spriteKey: 'cos_headphones', offsetX: 0, offsetY: -10, scale: 0.68, zOrder: 21 },
  bandana: { slot: 'head', spriteKey: 'cos_bandana', offsetX: 1, offsetY: -18, scale: 0.58, zOrder: 22 },
  beanie: { slot: 'head', spriteKey: 'cos_beanie', offsetX: 0, offsetY: -27, scale: 0.6, zOrder: 24 },
  hard_hat: { slot: 'head', spriteKey: 'cos_hard_hat', offsetX: 1, offsetY: -27, scale: 0.64, zOrder: 25 },
  steel_helmet: { slot: 'head', spriteKey: 'cos_steel_helmet', offsetX: 0, offsetY: -25, scale: 0.68, zOrder: 26 },
  pirate_hat: { slot: 'head', spriteKey: 'cos_pirate_hat', offsetX: 0, offsetY: -31, scale: 0.72, zOrder: 27 },
  wizard_hat: { slot: 'head', spriteKey: 'cos_wizard_hat', offsetX: 0, offsetY: -38, scale: 0.76, zOrder: 28 },
  chef_hat: { slot: 'head', spriteKey: 'cos_chef_hat', offsetX: 0, offsetY: -36, scale: 0.68, zOrder: 29 },
  royal_crown: { slot: 'head', spriteKey: 'cos_royal_crown', offsetX: 0, offsetY: -34, scale: 0.52, zOrder: 30 },
  cursed_aura_crown: { slot: 'head', spriteKey: 'cos_cursed_aura_crown', offsetX: 0, offsetY: -36, scale: 0.58, zOrder: 31 },
  demon_horns: { slot: 'head', spriteKey: 'cos_demon_horns', offsetX: 0, offsetY: -28, scale: 0.6, zOrder: 32 },
  angel_halo: { slot: 'head', spriteKey: 'cos_angel_halo', offsetX: 0, offsetY: -46, scale: 0.56, zOrder: 33 },

  // FACE (scars, noses, masks, mustaches)
  battle_scar: { slot: 'face', spriteKey: 'cos_battle_scar', offsetX: -12, offsetY: -4, scale: 0.34, zOrder: 41 },
  face_bandage: { slot: 'face', spriteKey: 'cos_face_bandage', offsetX: 11, offsetY: 11, scale: 0.3, zOrder: 42 },
  gentle_mustache: { slot: 'face', spriteKey: 'cos_gentle_mustache', offsetX: 4, offsetY: 9, scale: 0.44, zOrder: 43 },
  vampire_teeth: { slot: 'face', spriteKey: 'cos_vampire_teeth', offsetX: 4, offsetY: 13, scale: 0.34, zOrder: 44 },
  clown_nose: { slot: 'face', spriteKey: 'cos_clown_nose', offsetX: 4, offsetY: 4, scale: 0.24, zOrder: 45 },
  gas_mask: { slot: 'face', spriteKey: 'cos_gas_mask', offsetX: 3, offsetY: 10, scale: 0.5, zOrder: 46 },

  // EYES (glasses, visors, eyepatch, evil eye)
  eyepatch: { slot: 'eyes', spriteKey: 'cos_eyepatch', offsetX: -8, offsetY: -2, scale: 0.36, zOrder: 51 },
  glasses: { slot: 'eyes', spriteKey: 'cos_glasses', offsetX: 3, offsetY: -2, scale: 0.56, zOrder: 52 },
  sunglasses: { slot: 'eyes', spriteKey: 'cos_sunglasses', offsetX: 3, offsetY: -2, scale: 0.58, zOrder: 53 },
  alien_eyes: { slot: 'eyes', spriteKey: 'cos_alien_eyes', offsetX: 3, offsetY: -3, scale: 0.58, zOrder: 54 },
  laser_visor: { slot: 'eyes', spriteKey: 'cos_laser_visor', offsetX: 4, offsetY: -3, scale: 0.62, zOrder: 55 },
  evil_eye: { slot: 'eyes', spriteKey: 'cos_evil_eye', offsetX: 1, offsetY: -20, scale: 0.34, zOrder: 56 },

  // ORBITING PETS
  cyberball: { slot: 'orbit', spriteKey: 'cos_cyberball', offsetX: 0, offsetY: 0, scale: 0.36, zOrder: 61, orbitRadius: 56, orbitSpeed: 2.2 },
  fairy_pet: { slot: 'orbit', spriteKey: 'cos_fairy_pet', offsetX: 0, offsetY: 0, scale: 0.38, zOrder: 62, orbitRadius: 62, orbitSpeed: 1.7 },
  baby_elephant: { slot: 'orbit', spriteKey: 'cos_baby_elephant', offsetX: 0, offsetY: 0, scale: 0.42, zOrder: 63, orbitRadius: 68, orbitSpeed: 1.25 },
};

function isCosmeticId(id: string): id is CosmeticId {
  return id in DEFAULT_COSMETIC_SPECS;
}

interface WeaponVisual {
  group: Container;
  aura: Sprite;
  hand: Graphics;
  sprite: Sprite;
  muzzle: Sprite;
  slash: Graphics;
  flipY: 1 | -1;
}

interface CosmeticVisual {
  aura: Sprite;
  sprite: Sprite;
}

export interface PotatoPreviewOptions {
  characterId: CharacterId;
  items?: Array<Pick<OwnedItemInstance, 'defId' | 'cursed'> | { defId: ItemId; cursed?: boolean }>;
  weapons?: Array<Pick<WeaponInstance, 'defId' | 'tier' | 'cursed'> | { defId: WeaponId; tier?: 1 | 2 | 3 | 4; cursed?: boolean }>;
  cosmeticSpecs?: Partial<Record<CosmeticId, CosmeticSpec>>;
  width?: number;
  height?: number;
  scale?: number;
  showWeapons?: boolean;
  showShield?: boolean;
}

export interface PotatoPreviewController {
  update: (next: Partial<PotatoPreviewOptions>) => void;
  destroy: () => void;
}

const TIER_TINTS: Record<number, number> = {
  1: 0xffffff,
  2: 0xdbeafe,
  3: 0xf3e8ff,
  4: 0xffe4e6,
};

/**
 * Renders the player potato hero with 4-frame walk animation, squash-and-stretch bounce,
 * facing flipX, invulnerability blink, shield bubble, 32 stacked slot-sorted cosmetic overlays,
 * orbiting pets, and 6–12 orbiting floating weapons (dual-ring for Multitasker).
 */
export class PotatoRenderer {
  public readonly container = new Container();
  private readonly backAura = new Sprite();
  private readonly bodyRig = new Container();
  private readonly backCosLayer = new Container();
  private readonly bodySprite = new Sprite();
  private readonly frontCosLayer = new Container();
  private readonly shieldGraphic = new Graphics();
  private readonly weaponsLayer = new Container();
  private readonly orbitLayer = new Container();

  private readonly cosmeticPool: CosmeticVisual[] = [];
  private readonly orbitPool: CosmeticVisual[] = [];
  private readonly weaponPool: WeaponVisual[] = [];

  private haloTex: Texture;
  private glowTex: Texture;
  private lastCharId: CharacterId | null = null;
  private lastFrame = -1;
  private smoothFacingSign = 1;
  private cosmeticSpecs: Partial<Record<CosmeticId, CosmeticSpec>> = {};
  private sortedBuffer: Array<{ id: CosmeticId; spec: CosmeticSpec; cursed: boolean }> = [];
  private orbitBuffer: Array<{ id: CosmeticId; spec: CosmeticSpec; cursed: boolean }> = [];
  private cursedFilter = createCursedAuraFilter();
  private hitFlash = createHitFlashFilter();
  private hasCursedEquipped = false;
  private lastCosmeticSignature = '';

  constructor(renderer: Renderer, cosmeticSpecs?: Partial<Record<CosmeticId, CosmeticSpec>>) {
    if (cosmeticSpecs) {
      this.cosmeticSpecs = cosmeticSpecs;
    }
    this.haloTex = createCursedHaloTexture(renderer, 128);
    this.glowTex = createSoftGlowTexture(renderer, 72, 0xfef08a);

    this.backAura.texture = this.haloTex;
    this.backAura.anchor.set(0.5);
    this.backAura.blendMode = 'add';
    this.backAura.alpha = 0;

    this.bodySprite.anchor.set(0.5, 0.62);
    this.bodyRig.addChild(this.backCosLayer, this.bodySprite, this.frontCosLayer);

    this.container.addChild(this.backAura, this.bodyRig, this.weaponsLayer, this.orbitLayer, this.shieldGraphic);
  }

  public setCosmeticSpecs(specs?: Partial<Record<CosmeticId, CosmeticSpec>>): void {
    this.cosmeticSpecs = specs ?? {};
  }

  private getCosmeticVisual(pool: CosmeticVisual[], parent: Container, idx: number): CosmeticVisual {
    while (pool.length <= idx) {
      const aura = new Sprite(this.haloTex);
      aura.anchor.set(0.5);
      aura.blendMode = 'add';
      aura.visible = false;

      const sprite = new Sprite();
      sprite.anchor.set(0.5);
      sprite.visible = false;

      parent.addChild(aura, sprite);
      pool.push({ aura, sprite });
    }
    return pool[idx];
  }

  private getWeaponVisual(idx: number): WeaponVisual {
    while (this.weaponPool.length <= idx) {
      const group = new Container();

      const aura = new Sprite(this.haloTex);
      aura.anchor.set(0.5);
      aura.blendMode = 'add';
      aura.visible = false;

      const sprite = new Sprite();
      sprite.anchor.set(0.28, 0.62);

      const hand = new Graphics();
      hand
        .circle(0, 0, 5.2)
        .fill({ color: 0xe6b57e })
        .stroke({ width: 2.2, color: 0x0f0d14 });
      hand.visible = false;

      const muzzle = new Sprite(this.glowTex);
      muzzle.anchor.set(0.5);
      muzzle.blendMode = 'add';
      muzzle.visible = false;

      const slash = new Graphics();
      slash.visible = false;

      group.addChild(aura, slash, sprite, hand, muzzle);
      this.weaponsLayer.addChild(group);
      this.weaponPool.push({ group, aura, hand, sprite, muzzle, slash, flipY: 1 });
    }
    return this.weaponPool[idx];
  }

  public updateFromPlayer(
    player: PlayerState,
    loader: AssetLoader,
    timeSec: number,
    _dt: number,
    interpX: number,
    interpY: number
  ): void {
    this.container.position.set(interpX, interpY);

    // Character body 4-frame sprite
    const frames = loader.getCharacterFrames(player.characterId);
    const frameIdx = Math.max(0, Math.min(3, player.walkFrame)) as 0 | 1 | 2 | 3;
    if (this.lastCharId !== player.characterId || this.lastFrame !== frameIdx || this.bodySprite.texture !== frames[frameIdx]) {
      this.bodySprite.texture = frames[frameIdx];
      this.lastCharId = player.characterId;
      this.lastFrame = frameIdx;
    }

    // Fit body cleanly around ~68px visual diameter regardless of 128px fallback or 512px 4K atlas frame
    const baseTexW = Math.max(1, this.bodySprite.texture.width);
    const targetBodySize = player.radius * 3.1;
    const bodyScale = targetBodySize / baseTexW;

    // Facing flipX: sim stores player.facing as +1 (right) or -1 (left) sign
    if (player.facing < 0) {
      this.smoothFacingSign = -1;
    } else if (player.facing > 0) {
      this.smoothFacingSign = 1;
    }

    // Squash & stretch bounce driven by sim + gentle idle breathe
    const speed = Math.hypot(player.vx, player.vy);
    const idleBob = speed < 15 ? Math.sin(timeSec * 3.8) * 1.8 : 0;
    const squashX = player.squashX || 1;
    const squashY = player.squashY || 1;
    this.bodyRig.position.set(0, 6 + idleBob);
    this.bodyRig.scale.set(this.smoothFacingSign * squashX, squashY);

    this.bodySprite.scale.set(bodyScale);
    this.bodySprite.position.set(0, 0);

    // Invulnerability blink & pure white hit flash (0.08s)
    if (player.hitFlashTimer > 0) {
      const flashRatio = Math.min(1, player.hitFlashTimer / HIT_FLASH_DURATION_SEC);
      this.hitFlash.setAmount(flashRatio);
      if (this.bodySprite.filters == null || this.bodySprite.filters.length === 0) {
        this.bodySprite.filters = [this.hitFlash.filter];
      }
      this.bodySprite.tint = 0xffffff;
      this.bodySprite.alpha = 1;
      this.bodySprite.scale.set(bodyScale * 1.07);
    } else {
      if (this.bodySprite.filters != null) {
        this.bodySprite.filters = null;
      }
      if (player.invulnTimer > 0) {
        const blink = Math.sin(timeSec * 42) > 0;
        this.bodySprite.tint = blink ? 0xffcbd4 : 0xffffff;
        this.bodySprite.alpha = blink ? 0.52 : 0.96;
      } else {
        this.bodySprite.tint = 0xffffff;
        this.bodySprite.alpha = 1;
      }
    }

    // Cursed aura behind player when holding curse / cursed items
    const hasCurse = player.curseCount > 0 || player.computedStats.curse > 0;
    this.hasCursedEquipped = hasCurse;
    if (hasCurse) {
      const pulse = 0.28 + Math.sin(timeSec * 5.2) * 0.1;
      this.backAura.alpha = Math.min(0.62, pulse + Math.min(0.25, player.curseCount * 0.03));
      const s = 1.05 + Math.sin(timeSec * 4.5) * 0.08;
      this.backAura.scale.set(s * (targetBodySize / 92));
      this.cursedFilter.update(timeSec, Math.min(1, 0.4 + player.curseCount * 0.08));
    } else {
      this.backAura.alpha = 0;
    }

    // Cosmetics & orbiting pets
    this.renderCosmetics(player.items, loader, timeSec, targetBodySize / 68);

    // Orbiting floating weapons (6 single ring, 7-12 dual ring)
    this.renderWeapons(player.weapons, loader, timeSec, player.radius, false, player.x, player.y);

    // Tardigrade shield bubble
    this.renderShield(player.shieldCharges, player.radius, timeSec);
  }

  public updatePreview(opts: PotatoPreviewOptions, loader: AssetLoader, timeSec: number): void {
    if (opts.cosmeticSpecs) {
      this.cosmeticSpecs = opts.cosmeticSpecs;
    }

    const frames = loader.getCharacterFrames(opts.characterId);
    const frameIdx = Math.floor(timeSec * 4.5) % 4 as 0 | 1 | 2 | 3;
    this.bodySprite.texture = frames[frameIdx];

    const baseTexW = Math.max(1, this.bodySprite.texture.width);
    const targetBodySize = 90;
    const bodyScale = targetBodySize / baseTexW;
    const breathe = Math.sin(timeSec * 3.4);

    this.bodyRig.position.set(0, 12 + breathe * 2.5);
    this.bodyRig.scale.set(1 + breathe * 0.025, 1 - breathe * 0.025);
    this.bodySprite.scale.set(bodyScale);
    this.bodySprite.tint = 0xffffff;
    this.bodySprite.alpha = 1;

    const items = opts.items ?? [];
    const anyCursed = items.some((it) => it.cursed) || (opts.weapons ?? []).some((w) => w.cursed);
    this.hasCursedEquipped = anyCursed;
    if (anyCursed) {
      this.backAura.alpha = 0.46 + Math.sin(timeSec * 5.0) * 0.14;
      this.backAura.scale.set(1.25 + Math.sin(timeSec * 4.2) * 0.09);
      this.cursedFilter.update(timeSec, 0.9);
      this.bodySprite.filters = null;
    } else {
      this.backAura.alpha = 0;
    }

    this.renderCosmetics(items, loader, timeSec, targetBodySize / 68);

    if (opts.showWeapons !== false && opts.weapons && opts.weapons.length > 0) {
      const synth: WeaponInstance[] = opts.weapons.map((w, idx) => {
        const count = opts.weapons!.length;
        const angle = (idx / Math.max(1, count)) * Math.PI * 2 + timeSec * 0.45;
        return {
          uid: idx,
          defId: w.defId,
          tier: w.tier ?? 1,
          cursed: Boolean(w.cursed),
          curseMult: 1,
          cooldownTimer: 0,
          swingProgress: 0,
          aimAngle: Math.sin(timeSec * 1.4 + idx) * 0.25 + (Math.cos(angle) < 0 ? Math.PI : 0),
          targetX: 0,
          targetY: 0,
          stackBonusDamage: 0,
          stackBonusAs: 0,
          stackBonusHp: 0,
          recoil: 0,
          orbitAngle: angle,
        };
      });
      this.renderWeapons(synth, loader, timeSec, 28, true);
    } else {
      for (let i = 0; i < this.weaponPool.length; i++) {
        this.weaponPool[i].group.visible = false;
      }
    }

    this.renderShield(opts.showShield ? 1 : 0, 30, timeSec);
  }

  private renderCosmetics(
    items: Array<{ defId: ItemId; cursed?: boolean }>,
    loader: AssetLoader,
    timeSec: number,
    unitScale: number
  ): void {
    this.sortedBuffer.length = 0;
    this.orbitBuffer.length = 0;
    const seen = new Set<CosmeticId>();

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!isCosmeticId(it.defId)) continue;
      if (seen.has(it.defId)) continue;
      seen.add(it.defId);
      const spec = this.cosmeticSpecs[it.defId] ?? DEFAULT_COSMETIC_SPECS[it.defId];
      if (spec.slot === 'orbit') {
        this.orbitBuffer.push({ id: it.defId, spec, cursed: Boolean(it.cursed) });
      } else {
        this.sortedBuffer.push({ id: it.defId, spec, cursed: Boolean(it.cursed) });
      }
    }

    this.sortedBuffer.sort((a, b) => {
      const sDiff = SLOT_ORDER[a.spec.slot] - SLOT_ORDER[b.spec.slot];
      return sDiff !== 0 ? sDiff : a.spec.zOrder - b.spec.zOrder;
    });

    const sig = this.sortedBuffer.map((e) => `${e.id}:${e.cursed ? 1 : 0}`).join('|');
    const orderChanged = sig !== this.lastCosmeticSignature;
    this.lastCosmeticSignature = sig;

    for (let i = 0; i < this.sortedBuffer.length; i++) {
      const entry = this.sortedBuffer[i];
      const tex = loader.getCosmeticTexture(entry.id);
      const isBack = entry.spec.slot === 'back';
      const parent = isBack ? this.backCosLayer : this.frontCosLayer;
      const vis = this.getCosmeticVisual(this.cosmeticPool, parent, i);
      if (orderChanged || vis.sprite.parent !== parent) {
        parent.addChild(vis.aura, vis.sprite);
      }

      const normScale = (96 / Math.max(1, tex.width)) * entry.spec.scale * unitScale * 0.72;
      vis.sprite.texture = tex;
      vis.sprite.position.set(entry.spec.offsetX * unitScale, (entry.spec.offsetY - 10) * unitScale);
      vis.sprite.scale.set(normScale);
      vis.sprite.rotation = entry.spec.rotation ?? 0;
      vis.sprite.anchor.set(entry.spec.anchorX ?? 0.5, entry.spec.anchorY ?? 0.5);
      vis.sprite.visible = true;
      vis.sprite.tint = entry.cursed ? 0xf5d0fe : 0xffffff;

      if (entry.cursed) {
        vis.aura.position.copyFrom(vis.sprite.position);
        vis.aura.scale.set(entry.spec.scale * unitScale * 0.9 + Math.sin(timeSec * 6 + i) * 0.06);
        vis.aura.alpha = 0.42 + Math.sin(timeSec * 6.5 + i) * 0.14;
        vis.aura.visible = true;
      } else {
        vis.aura.visible = false;
      }
    }

    for (let i = this.sortedBuffer.length; i < this.cosmeticPool.length; i++) {
      this.cosmeticPool[i].sprite.visible = false;
      this.cosmeticPool[i].aura.visible = false;
    }

    // Orbiting pets (cyberball, fairy_pet, baby_elephant)
    for (let i = 0; i < this.orbitBuffer.length; i++) {
      const entry = this.orbitBuffer[i];
      const tex = loader.getCosmeticTexture(entry.id);
      const vis = this.getCosmeticVisual(this.orbitPool, this.orbitLayer, i);
      const radius = (entry.spec.orbitRadius ?? 56) * unitScale;
      const speed = entry.spec.orbitSpeed ?? 1.8;
      const phase = (i / Math.max(1, this.orbitBuffer.length)) * Math.PI * 2;
      const angle = timeSec * speed + phase;
      const ox = Math.cos(angle) * radius;
      const oy = Math.sin(angle) * radius * 0.65 - 6 + Math.sin(timeSec * 5 + i) * 4;

      const normScale = (96 / Math.max(1, tex.width)) * entry.spec.scale * unitScale * 0.72;
      vis.sprite.texture = tex;
      vis.sprite.position.set(ox, oy);
      vis.sprite.scale.set(Math.cos(angle) < 0 ? -normScale : normScale, normScale);
      vis.sprite.rotation = Math.sin(timeSec * 4 + i) * 0.08;
      vis.sprite.tint = entry.cursed ? 0xf5d0fe : 0xffffff;
      vis.sprite.visible = true;

      if (entry.cursed || entry.id === 'fairy_pet') {
        vis.aura.position.set(ox, oy);
        vis.aura.scale.set(entry.cursed ? 0.45 * unitScale : 0.3 * unitScale);
        vis.aura.tint = entry.cursed ? 0xc084fc : 0xf9a8d4;
        vis.aura.alpha = entry.cursed ? 0.55 : 0.25;
        vis.aura.visible = true;
      } else {
        vis.aura.visible = false;
      }
    }

    for (let i = this.orbitBuffer.length; i < this.orbitPool.length; i++) {
      this.orbitPool[i].sprite.visible = false;
      this.orbitPool[i].aura.visible = false;
    }
  }

  private renderWeapons(
    weapons: WeaponInstance[],
    loader: AssetLoader,
    timeSec: number,
    _playerRadius: number,
    isPreview = false,
    playerX = 0,
    playerY = 0
  ): void {
    const count = weapons.length;

    for (let i = 0; i < count; i++) {
      const w = weapons[i];
      const vis = this.getWeaponVisual(i);
      const tex = loader.getWeaponTexture(w.defId);
      const isMelee = MELEE_SET.has(w.defId);
      const geom = getWeaponGeometry(w.defId);

      // Compute snug hand slot position (falling back to weaponLayout if sim orbit not set)
      let ox: number;
      let oy: number;
      const hasWorldOrbit =
        !isPreview &&
        typeof w.orbitX === 'number' &&
        typeof w.orbitY === 'number' &&
        !(w.orbitX === 0 && w.orbitY === 0);
      const relX = hasWorldOrbit ? w.orbitX! - playerX : 0;
      const relY = hasWorldOrbit ? w.orbitY! - playerY : 0;
      if (hasWorldOrbit && Math.hypot(relX, relY) < 200) {
        ox = relX;
        oy = relY;
      } else {
        const slot = computeWeaponSlotOffset(i, count, w.aimAngle || 0, this.smoothFacingSign);
        ox = slot.ox;
        oy = slot.oy + Math.sin(timeSec * 4.2 + i) * 1.8;
      }

      const aim = w.aimAngle || 0;
      const cosA = Math.cos(aim);
      const sinA = Math.sin(aim);

      // Smooth vertical flip hysteresis prevents grip jumping around straight up/down
      if (cosA < -0.12) vis.flipY = -1;
      else if (cosA > 0.12) vis.flipY = 1;

      // Melee thrust/swing kick vs ranged recoil kick (tighter so grip stays seated in hand)
      const swingP = Math.max(0, Math.min(1, w.swingProgress || 0));
      const recoil = Math.max(0, w.recoil || 0);
      const thrustOffset = isMelee ? Math.sin(swingP * Math.PI) * 34 : -recoil * 9;
      const swingArcRot = isMelee && swingP > 0 ? Math.sin(swingP * Math.PI) * 0.35 : 0;

      vis.group.visible = true;
      vis.group.position.set(ox + cosA * thrustOffset, oy + sinA * thrustOffset);
      vis.group.rotation = aim + swingArcRot;

      const scaleMult = isPreview ? 1.05 : 1;
      const targetW = geom.targetW * scaleMult;
      const texW = Math.max(1, tex.width);
      const texH = Math.max(1, tex.height);
      const wScale = targetW / texW;
      const targetH = texH * wScale;

      vis.sprite.texture = tex;
      vis.sprite.anchor.set(geom.gripX, geom.gripY);
      vis.sprite.scale.set(wScale, vis.flipY * wScale);
      vis.sprite.tint = w.cursed ? 0xf5d0fe : (TIER_TINTS[w.tier] ?? 0xffffff);

      // Subtle floating potato hand nub on extra slots so triggers visibly sit in a hand
      vis.hand.visible = count >= 3 && i >= 2;

      // Cursed weapon pulsing purple aura centered on weapon silhouette
      if (w.cursed) {
        vis.aura.visible = true;
        vis.aura.position.set((0.5 - geom.gripX) * targetW, (0.5 - geom.gripY) * targetH * vis.flipY);
        vis.aura.scale.set(0.56 + Math.sin(timeSec * 7.2 + i) * 0.08);
        vis.aura.alpha = 0.56 + Math.sin(timeSec * 6.0 + i) * 0.16;
      } else {
        vis.aura.visible = false;
      }

      // Ranged muzzle flash aligned precisely with barrel tip
      if (!isMelee && recoil > 0.35) {
        const muzzle = computeMuzzleWorldOffset(w.defId, 0, vis.flipY, scaleMult);
        vis.muzzle.visible = true;
        vis.muzzle.position.set(muzzle.localX, muzzle.localY);
        const mScale = (0.38 + recoil * 0.48) * (w.cursed ? 1.15 : 1);
        vis.muzzle.scale.set(mScale);
        vis.muzzle.tint = w.cursed ? 0xe879f9 : 0xfef08a;
        vis.muzzle.alpha = Math.min(1, recoil * 1.2);
      } else {
        vis.muzzle.visible = false;
      }

      // Melee arc slash trail
      if (isMelee && swingP > 0.04 && swingP < 0.96) {
        vis.slash.visible = true;
        vis.slash.clear();
        const alpha = Math.sin(swingP * Math.PI) * 0.72;
        const arcColor = w.cursed ? 0xd946ef : 0xf8fafc;
        vis.slash
          .arc(10, 0, 38, -0.78, 0.78)
          .stroke({ width: 8 * (1 - swingP * 0.45), color: arcColor, alpha, cap: 'round' });
        vis.slash
          .arc(10, 0, 30, -0.58, 0.58)
          .stroke({ width: 4, color: w.cursed ? 0xf5d0fe : 0xfde047, alpha: alpha * 0.9, cap: 'round' });
      } else {
        vis.slash.visible = false;
      }
    }

    for (let i = count; i < this.weaponPool.length; i++) {
      this.weaponPool[i].group.visible = false;
    }
  }

  private renderShield(charges: number, radius: number, timeSec: number): void {
    this.shieldGraphic.clear();
    if (charges <= 0) return;
    const r = radius + 16 + Math.sin(timeSec * 4.5) * 1.8;
    this.shieldGraphic
      .circle(0, 0, r)
      .fill({ color: 0x38bdf8, alpha: 0.14 })
      .stroke({ width: 3.5, color: 0x7dd3fc, alpha: 0.85 });
    // Specular curved highlight arc
    const start = timeSec * 1.1;
    this.shieldGraphic
      .arc(0, 0, r - 4, start, start + 0.9)
      .stroke({ width: 3, color: 0xe0f2fe, alpha: 0.78, cap: 'round' });
  }

  public isCursedFilterActive(): boolean {
    return this.hasCursedEquipped;
  }

  public destroy(): void {
    this.bodySprite.filters = null;
    this.hitFlash.filter.destroy();
    this.cursedFilter.filter.destroy();
    this.haloTex.destroy(true);
    this.glowTex.destroy(true);
    this.container.destroy({ children: true });
  }
}

/* -------------------------------------------------------------------------- */
/* Lightweight HTML5 2D Canvas Preview (avoids creating a second WebGL context */
/* or calling PixiJS Application.destroy(true) which wipes global batch pools) */
/* -------------------------------------------------------------------------- */

interface CanvasAtlasRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface CanvasAtlasFrame {
  img: HTMLImageElement;
  rect: CanvasAtlasRect;
  rotated: boolean;
}

type ManifestAtlasEntry =
  | string
  | { name?: string; json?: string; data?: string; image?: string };

const CANVAS_ATLAS_BASE = '/assets/atlases/';
let canvasAtlasCache: Map<string, CanvasAtlasFrame> | null = null;
let canvasAtlasPromise: Promise<Map<string, CanvasAtlasFrame>> | null = null;

function resolvePreviewAtlasUrl(rawPath: string, baseDir = CANVAS_ATLAS_BASE): string {
  if (!rawPath) return '';
  if (rawPath.startsWith('/') || /^https?:\/\//i.test(rawPath)) return rawPath;
  return `${baseDir}${rawPath.replace(/^\.?\//, '')}`;
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function getCanvasAtlasIndex(): Promise<Map<string, CanvasAtlasFrame>> {
  if (canvasAtlasCache) return Promise.resolve(canvasAtlasCache);
  if (canvasAtlasPromise) return canvasAtlasPromise;

  canvasAtlasPromise = (async () => {
    const map = new Map<string, CanvasAtlasFrame>();
    try {
      const manifestRes = await fetch(`${CANVAS_ATLAS_BASE}manifest.json`);
      if (manifestRes.ok) {
        const manifest = (await manifestRes.json()) as {
          atlases?: ManifestAtlasEntry[] | Record<string, ManifestAtlasEntry>;
        };
        const rawAtlases = manifest.atlases;
        const list: ManifestAtlasEntry[] = Array.isArray(rawAtlases)
          ? rawAtlases
          : rawAtlases && typeof rawAtlases === 'object'
            ? Object.values(rawAtlases)
            : [];

        await Promise.all(
          list.map(async (entry) => {
            const rawJson =
              typeof entry === 'string'
                ? entry.endsWith('.json')
                  ? entry
                  : `${entry}.json`
                : entry.data || entry.json || (entry.name ? `${entry.name}.json` : '');
            const jsonUrl = resolvePreviewAtlasUrl(rawJson, CANVAS_ATLAS_BASE);
            if (!jsonUrl) return;
            const res = await fetch(jsonUrl);
            if (!res.ok) return;
            const sheet = (await res.json()) as {
              frames?: Record<string, { frame: CanvasAtlasRect; rotated?: boolean }>;
              meta?: { image?: string };
            };
            const dir = jsonUrl.slice(0, jsonUrl.lastIndexOf('/') + 1);
            const rawImage = (typeof entry === 'object' && entry.image) || sheet.meta?.image || '';
            const imageUrl = resolvePreviewAtlasUrl(rawImage, dir);
            if (!imageUrl || !sheet.frames) return;
            const img = await loadImage(imageUrl);
            if (!img) return;
            for (const [key, data] of Object.entries(sheet.frames)) {
              const normalized = key.replace(/\.(png|webp|jpg)$/i, '');
              const frameObj: CanvasAtlasFrame = {
                img,
                rect: data.frame,
                rotated: Boolean(data.rotated),
              };
              map.set(key, frameObj);
              map.set(normalized, frameObj);
            }
          })
        );
      }
    } catch {
      // Fall back to clean silhouette drawing while/if atlases are unavailable.
    }
    canvasAtlasCache = map;
    return map;
  })();

  return canvasAtlasPromise;
}

function drawAtlasFrame(
  ctx: CanvasRenderingContext2D,
  frame: CanvasAtlasFrame,
  drawW: number,
  drawH: number,
  anchorX = 0.5,
  anchorY = 0.5
): void {
  const { img, rect, rotated } = frame;
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  if (rotated) {
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(img, rect.x, rect.y, rect.h, rect.w, -drawH * anchorY, -drawW * anchorX, drawH, drawW);
  } else {
    ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, -drawW * anchorX, -drawH * anchorY, drawW, drawH);
  }
  ctx.restore();
}

function drawRadialGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  innerColor: string,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const grad = ctx.createRadialGradient(x, y, radius * 0.08, x, y, radius);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.5, 'rgba(168, 85, 247, 0.35)');
  grad.addColorStop(1, 'rgba(107, 33, 168, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Mounts a live animated HTML5 2D Canvas potato wearing all equipped cosmetics/weapons inside
 * any React container (`ShopScreen` and `RunSetupModal`). Uses zero extra WebGL contexts so it
 * can mount and unmount freely without touching PixiJS's primary renderer or batch pools.
 */
export function mountPotatoPreview(
  container: HTMLElement,
  opts: PotatoPreviewOptions
): PotatoPreviewController {
  let state: PotatoPreviewOptions = { ...opts };
  let destroyed = false;
  let rafId = 0;
  let atlas = canvasAtlasCache;
  let lastTs = performance.now();
  let timeSec = 0;

  const width = Math.max(80, opts.width ?? (container.clientWidth || 200));
  const height = Math.max(80, opts.height ?? (container.clientHeight || 200));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  canvas.style.pointerEvents = 'none';
  container.innerHTML = '';
  container.appendChild(canvas);

  const ctx = canvas.getContext('2d');

  if (!atlas) {
    void getCanvasAtlasIndex().then((loaded) => {
      if (!destroyed) {
        atlas = loaded;
      }
    });
  }

  const renderFrame = (now: number) => {
    if (destroyed || !ctx) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;
    timeSec += dt;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const curScale = state.scale ?? Math.min(width, height) / 195;
    const cx = width / 2;
    const cy = height / 2 + 4;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(curScale, curScale);

    // 1. Soft spotlight ellipse underneath preview potato
    ctx.save();
    ctx.fillStyle = 'rgba(5, 6, 11, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 54, 42, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const items = state.items ?? [];
    const weapons = state.showWeapons !== false ? (state.weapons ?? []) : [];
    const anyCursed = items.some((it) => it.cursed) || weapons.some((w) => w.cursed);

    // 2. Pulsing purple cursed aura behind potato
    if (anyCursed) {
      drawRadialGlow(
        ctx,
        0,
        0,
        74 + Math.sin(timeSec * 4.2) * 5,
        'rgba(232, 121, 249, 0.55)',
        0.5 + Math.sin(timeSec * 5.0) * 0.14
      );
    }

    // Collect & slot-sort equipped cosmetics
    const sortedCos: Array<{ id: CosmeticId; spec: CosmeticSpec; cursed: boolean }> = [];
    const orbitCos: Array<{ id: CosmeticId; spec: CosmeticSpec; cursed: boolean }> = [];
    const seen = new Set<CosmeticId>();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!isCosmeticId(it.defId) || seen.has(it.defId)) continue;
      seen.add(it.defId);
      const spec = state.cosmeticSpecs?.[it.defId] ?? DEFAULT_COSMETIC_SPECS[it.defId];
      if (spec.slot === 'orbit') {
        orbitCos.push({ id: it.defId, spec, cursed: Boolean(it.cursed) });
      } else {
        sortedCos.push({ id: it.defId, spec, cursed: Boolean(it.cursed) });
      }
    }
    sortedCos.sort((a, b) => {
      const sDiff = SLOT_ORDER[a.spec.slot] - SLOT_ORDER[b.spec.slot];
      return sDiff !== 0 ? sDiff : a.spec.zOrder - b.spec.zOrder;
    });

    const targetBodySize = 90;
    const unitScale = targetBodySize / 68;
    const breathe = Math.sin(timeSec * 3.4);

    const drawCosmetic = (entry: { id: CosmeticId; spec: CosmeticSpec; cursed: boolean }, idx: number) => {
      const x = entry.spec.offsetX * unitScale;
      const y = (entry.spec.offsetY - 10) * unitScale;
      if (entry.cursed) {
        drawRadialGlow(ctx, x, y, 28 * entry.spec.scale * unitScale, 'rgba(217, 70, 239, 0.55)', 0.5);
      }
      const frame = atlas?.get(entry.spec.spriteKey) ?? atlas?.get(`cos_${entry.id}`);
      if (!frame) return;
      const drawW = 96 * entry.spec.scale * unitScale * 0.72;
      const ratio = frame.rect.h / Math.max(1, frame.rect.w);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(entry.spec.rotation ?? 0);
      drawAtlasFrame(ctx, frame, drawW, drawW * ratio, entry.spec.anchorX ?? 0.5, entry.spec.anchorY ?? 0.5);
      ctx.restore();
      void idx;
    };

    // 3. Animated potato rig (back cosmetics + body + front cosmetics)
    ctx.save();
    ctx.translate(0, 12 + breathe * 2.5);
    ctx.scale(1 + breathe * 0.025, 1 - breathe * 0.025);

    for (let i = 0; i < sortedCos.length; i++) {
      if (sortedCos[i].spec.slot === 'back') drawCosmetic(sortedCos[i], i);
    }

    const frameIdx = Math.floor(timeSec * 4.5) % 4;
    const bodyFrame =
      atlas?.get(`char_${state.characterId}_f${frameIdx}`) ??
      atlas?.get(`char_${state.characterId}_f0`);
    if (bodyFrame) {
      const bodyRatio = bodyFrame.rect.h / Math.max(1, bodyFrame.rect.w);
      drawAtlasFrame(ctx, bodyFrame, targetBodySize, targetBodySize * bodyRatio, 0.5, 0.62);
    } else {
      ctx.save();
      ctx.fillStyle = '#d9a066';
      ctx.strokeStyle = '#0f0d14';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, -10, 32, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f0d14';
      ctx.beginPath();
      ctx.arc(-10, -14, 3.5, 0, Math.PI * 2);
      ctx.arc(10, -14, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = 0; i < sortedCos.length; i++) {
      if (sortedCos[i].spec.slot !== 'back') drawCosmetic(sortedCos[i], i);
    }
    ctx.restore();

    // 4. Equipped weapons using exact grip anchors and snug slots
    const wCount = weapons.length;
    for (let i = 0; i < wCount; i++) {
      const w = weapons[i];
      const geom = getWeaponGeometry(w.defId);
      const slot = computeWeaponSlotOffset(i, wCount, 0, 1);
      const ox = slot.ox * (wCount === 1 ? 1.08 : 1);
      const oy = slot.oy + Math.sin(timeSec * 4.2 + i) * 1.8;
      const aimAngle = slot.restAngle + Math.sin(timeSec * 1.8 + i) * 0.14;
      const flipY: 1 | -1 = Math.cos(aimAngle) < -0.1 ? -1 : 1;
      const drawW = geom.targetW * 1.05;
      const drawH = drawW * geom.aspectRatio;

      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(aimAngle);

      if (w.cursed) {
        drawRadialGlow(
          ctx,
          (0.5 - geom.gripX) * drawW,
          (0.5 - geom.gripY) * drawH * flipY,
          30 + Math.sin(timeSec * 6.5 + i) * 3,
          'rgba(232, 121, 249, 0.6)',
          0.6
        );
      }

      const wFrame = atlas?.get(`wpn_${w.defId}`);
      if (wFrame) {
        ctx.save();
        ctx.scale(1, flipY);
        const fRatio = wFrame.rect.h / Math.max(1, wFrame.rect.w);
        drawAtlasFrame(ctx, wFrame, drawW, drawW * fRatio, geom.gripX, geom.gripY);
        ctx.restore();
      }

      if (wCount >= 3 && i >= 2) {
        ctx.fillStyle = '#e6b57e';
        ctx.strokeStyle = '#0f0d14';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5. Orbiting pets
    for (let i = 0; i < orbitCos.length; i++) {
      const entry = orbitCos[i];
      const radius = (entry.spec.orbitRadius ?? 56) * unitScale;
      const speed = entry.spec.orbitSpeed ?? 1.8;
      const phase = (i / Math.max(1, orbitCos.length)) * Math.PI * 2;
      const angle = timeSec * speed + phase;
      const ox = Math.cos(angle) * radius;
      const oy = Math.sin(angle) * radius * 0.65 - 6 + Math.sin(timeSec * 5 + i) * 4;
      if (entry.cursed || entry.id === 'fairy_pet') {
        drawRadialGlow(
          ctx,
          ox,
          oy,
          entry.cursed ? 24 : 18,
          entry.cursed ? 'rgba(192, 132, 252, 0.6)' : 'rgba(249, 168, 212, 0.4)',
          entry.cursed ? 0.55 : 0.35
        );
      }
      const pFrame = atlas?.get(entry.spec.spriteKey) ?? atlas?.get(`cos_${entry.id}`);
      if (pFrame) {
        const drawW = 96 * entry.spec.scale * unitScale * 0.72;
        const pRatio = pFrame.rect.h / Math.max(1, pFrame.rect.w);
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(Math.sin(timeSec * 4 + i) * 0.08);
        ctx.scale(Math.cos(angle) < 0 ? -1 : 1, 1);
        drawAtlasFrame(ctx, pFrame, drawW, drawW * pRatio, 0.5, 0.5);
        ctx.restore();
      }
    }

    // 6. Optional Tardigrade shield bubble
    if (state.showShield) {
      const r = 46 + Math.sin(timeSec * 4.5) * 1.8;
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const start = timeSec * 1.1;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.78)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r - 4, start, start + 0.9);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    rafId = requestAnimationFrame(renderFrame);
  };

  rafId = requestAnimationFrame(renderFrame);

  return {
    update: (next: Partial<PotatoPreviewOptions>) => {
      state = { ...state, ...next };
    },
    destroy: () => {
      destroyed = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    },
  };
}

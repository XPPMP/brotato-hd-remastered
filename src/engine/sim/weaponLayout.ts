import type { WeaponId } from './types';

export interface WeaponGeometry {
  /** Normalized grip / trigger pivot X (0..1) inside the weapon sprite frame. */
  gripX: number;
  /** Normalized grip / trigger pivot Y (0..1) inside the weapon sprite frame. */
  gripY: number;
  /** Normalized barrel muzzle tip X (0..1) inside the weapon sprite frame. */
  muzzleX: number;
  /** Normalized barrel muzzle tip Y (0..1) inside the weapon sprite frame. */
  muzzleY: number;
  /** Target world-space sprite width in pixels (before preview scaling). */
  targetW: number;
  /** Frame height / width ratio measured from the weapons_items atlas. */
  aspectRatio: number;
}

export interface WeaponSlotOffset {
  ox: number;
  oy: number;
  restAngle: number;
}

export interface MuzzleOffset {
  /** Local offset relative to the grip pivot before rotating by aimAngle. */
  localX: number;
  localY: number;
  /** World-space offset from grip pivot after rotating by aimAngle. */
  dx: number;
  dy: number;
}

const DEFAULT_GEOMETRY: WeaponGeometry = {
  gripX: 0.28,
  gripY: 0.62,
  muzzleX: 0.94,
  muzzleY: 0.42,
  targetW: 44,
  aspectRatio: 0.56,
};

/**
 * Per-weapon grip/trigger anchors, barrel muzzle tips, and display sizing measured directly
 * from `public/assets/atlases/weapons_items.png` so weapons pivot cleanly at the hand grip
 * when aiming in any direction and bullets exit directly from the barrel tip.
 */
export const WEAPON_GEOMETRY: Record<WeaponId, WeaponGeometry> = {
  // Ranged weapons
  pistol: { gripX: 0.30, gripY: 0.68, muzzleX: 0.96, muzzleY: 0.28, targetW: 40, aspectRatio: 172 / 230 },
  revolver: { gripX: 0.28, gripY: 0.66, muzzleX: 0.96, muzzleY: 0.30, targetW: 44, aspectRatio: 126 / 230 },
  smg: { gripX: 0.32, gripY: 0.64, muzzleX: 0.97, muzzleY: 0.32, targetW: 46, aspectRatio: 139 / 230 },
  shotgun: { gripX: 0.32, gripY: 0.64, muzzleX: 0.97, muzzleY: 0.34, targetW: 52, aspectRatio: 92 / 230 },
  double_barrel: { gripX: 0.26, gripY: 0.66, muzzleX: 0.97, muzzleY: 0.30, targetW: 50, aspectRatio: 77 / 230 },
  laser_gun: { gripX: 0.28, gripY: 0.70, muzzleX: 0.96, muzzleY: 0.35, targetW: 48, aspectRatio: 142 / 230 },
  medical_gun: { gripX: 0.24, gripY: 0.72, muzzleX: 0.96, muzzleY: 0.44, targetW: 46, aspectRatio: 135 / 230 },
  taser: { gripX: 0.26, gripY: 0.72, muzzleX: 0.95, muzzleY: 0.36, targetW: 42, aspectRatio: 140 / 230 },
  crossbow: { gripX: 0.30, gripY: 0.66, muzzleX: 0.96, muzzleY: 0.46, targetW: 48, aspectRatio: 139 / 230 },
  rocket_launcher: { gripX: 0.36, gripY: 0.76, muzzleX: 0.96, muzzleY: 0.44, targetW: 54, aspectRatio: 109 / 230 },
  minigun: { gripX: 0.26, gripY: 0.58, muzzleX: 0.96, muzzleY: 0.48, targetW: 54, aspectRatio: 133 / 230 },
  shredder: { gripX: 0.34, gripY: 0.70, muzzleX: 0.96, muzzleY: 0.50, targetW: 50, aspectRatio: 124 / 230 },
  slingshot: { gripX: 0.24, gripY: 0.50, muzzleX: 0.88, muzzleY: 0.50, targetW: 40, aspectRatio: 117 / 230 },
  wand: { gripX: 0.24, gripY: 0.52, muzzleX: 0.92, muzzleY: 0.50, targetW: 46, aspectRatio: 68 / 230 },
  ghost_scepter: { gripX: 0.25, gripY: 0.54, muzzleX: 0.90, muzzleY: 0.50, targetW: 48, aspectRatio: 126 / 230 },
  shuriken: { gripX: 0.50, gripY: 0.50, muzzleX: 0.85, muzzleY: 0.50, targetW: 34, aspectRatio: 230 / 229 },

  // Melee weapons
  circular_saw: { gripX: 0.22, gripY: 0.52, muzzleX: 0.88, muzzleY: 0.50, targetW: 48, aspectRatio: 121 / 230 },
  fist: { gripX: 0.20, gripY: 0.50, muzzleX: 0.90, muzzleY: 0.50, targetW: 38, aspectRatio: 124 / 230 },
  ghost_axe: { gripX: 0.22, gripY: 0.50, muzzleX: 0.88, muzzleY: 0.50, targetW: 50, aspectRatio: 152 / 230 },
  ghost_flint: { gripX: 0.20, gripY: 0.50, muzzleX: 0.90, muzzleY: 0.50, targetW: 46, aspectRatio: 115 / 229 },
  hammer: { gripX: 0.22, gripY: 0.50, muzzleX: 0.88, muzzleY: 0.50, targetW: 52, aspectRatio: 106 / 230 },
  knife: { gripX: 0.22, gripY: 0.50, muzzleX: 0.92, muzzleY: 0.50, targetW: 44, aspectRatio: 68 / 230 },
  lightning_shiv: { gripX: 0.20, gripY: 0.50, muzzleX: 0.92, muzzleY: 0.50, targetW: 46, aspectRatio: 98 / 230 },
  scissors: { gripX: 0.24, gripY: 0.54, muzzleX: 0.90, muzzleY: 0.50, targetW: 46, aspectRatio: 128 / 230 },
  screwdriver: { gripX: 0.24, gripY: 0.50, muzzleX: 0.92, muzzleY: 0.50, targetW: 44, aspectRatio: 48 / 230 },
  spiky_shield: { gripX: 0.32, gripY: 0.50, muzzleX: 0.88, muzzleY: 0.50, targetW: 40, aspectRatio: 230 / 228 },
  stick: { gripX: 0.22, gripY: 0.50, muzzleX: 0.92, muzzleY: 0.50, targetW: 48, aspectRatio: 73 / 230 },
  sword: { gripX: 0.20, gripY: 0.50, muzzleX: 0.94, muzzleY: 0.50, targetW: 54, aspectRatio: 73 / 230 },
  torch: { gripX: 0.22, gripY: 0.50, muzzleX: 0.88, muzzleY: 0.50, targetW: 46, aspectRatio: 89 / 230 },
  wrench: { gripX: 0.24, gripY: 0.62, muzzleX: 0.90, muzzleY: 0.44, targetW: 48, aspectRatio: 77 / 230 },
};

export function getWeaponGeometry(defId: WeaponId): WeaponGeometry {
  return WEAPON_GEOMETRY[defId] ?? DEFAULT_GEOMETRY;
}

/**
 * Computes the grip anchor position (relative to player center) for each equipped weapon slot,
 * hugging the potato's hands tightly instead of floating on a wide 52px ring.
 */
export function computeWeaponSlotOffset(
  index: number,
  totalCount: number,
  aimAngle: number,
  playerFacing: number
): WeaponSlotOffset {
  const facingSign = playerFacing < 0 ? -1 : 1;
  const cosA = Math.cos(aimAngle);
  const sinA = Math.sin(aimAngle);

  if (totalCount <= 1) {
    const side = cosA < -0.08 ? -1 : cosA > 0.08 ? 1 : facingSign;
    return {
      ox: side * 27 + cosA * 4,
      oy: 3 + sinA * 5,
      restAngle: side < 0 ? Math.PI : 0,
    };
  }

  const leanX = cosA * 3;
  const leanY = sinA * 3;

  const innerCount = Math.min(6, totalCount);
  if (index < 6) {
    let bx = 0;
    let by = 0;
    let restAngle = facingSign < 0 ? Math.PI : 0;

    if (innerCount === 2) {
      if (index === 0) {
        bx = -30;
        by = 3;
        restAngle = Math.PI;
      } else {
        bx = 30;
        by = 3;
        restAngle = 0;
      }
    } else if (innerCount === 3) {
      if (index === 0) {
        bx = -32;
        by = 6;
        restAngle = Math.PI;
      } else if (index === 1) {
        bx = 32;
        by = 6;
        restAngle = 0;
      } else {
        bx = 0;
        by = -34;
        restAngle = facingSign < 0 ? Math.PI : 0;
      }
    } else if (innerCount === 4) {
      const table: Array<[number, number, number]> = [
        [-34, -14, Math.PI],
        [34, -14, 0],
        [-34, 18, Math.PI],
        [34, 18, 0],
      ];
      [bx, by, restAngle] = table[index];
    } else if (innerCount === 5) {
      const table: Array<[number, number, number]> = [
        [-36, -14, Math.PI],
        [36, -14, 0],
        [-34, 18, Math.PI],
        [34, 18, 0],
        [0, -38, facingSign < 0 ? Math.PI : 0],
      ];
      [bx, by, restAngle] = table[index];
    } else {
      const table: Array<[number, number, number]> = [
        [-36, -22, Math.PI],
        [36, -22, 0],
        [-40, 4, Math.PI],
        [40, 4, 0],
        [-34, 28, Math.PI],
        [34, 28, 0],
      ];
      [bx, by, restAngle] = table[index];
    }

    return {
      ox: bx + leanX,
      oy: by + leanY,
      restAngle,
    };
  }

  // Outer staggered ring for Multitasker (slots 6..11)
  const outerIdx = index - 6;
  const outerCount = Math.max(1, totalCount - 6);
  const angle = (outerIdx / outerCount) * Math.PI * 2 + Math.PI / outerCount - Math.PI / 2;
  return {
    ox: Math.cos(angle) * 64 + leanX,
    oy: Math.sin(angle) * 54 + leanY,
    restAngle: angle,
  };
}

/**
 * Computes the barrel muzzle position relative to the weapon's grip pivot (0, 0),
 * accounting for vertical sprite flip when aiming left.
 */
export function computeMuzzleWorldOffset(
  defId: WeaponId,
  aimAngle: number,
  flipY: 1 | -1,
  scaleMult = 1
): MuzzleOffset {
  const geom = getWeaponGeometry(defId);
  const w = geom.targetW * scaleMult;
  const h = w * geom.aspectRatio;
  const localX = (geom.muzzleX - geom.gripX) * w;
  const localY = (geom.muzzleY - geom.gripY) * h * flipY;
  const cosA = Math.cos(aimAngle);
  const sinA = Math.sin(aimAngle);
  return {
    localX,
    localY,
    dx: localX * cosA - localY * sinA,
    dy: localX * sinA + localY * cosA,
  };
}

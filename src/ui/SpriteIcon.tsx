import React, { useEffect, useState } from 'react';
import type { Tier } from '../engine/sim/types';

interface AtlasFrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface AtlasFrameData {
  frame: AtlasFrameRect;
  rotated?: boolean;
  trimmed?: boolean;
  spriteSourceSize?: AtlasFrameRect;
  sourceSize?: { w: number; h: number };
}

interface AtlasEntry {
  imageUrl: string;
  sizeW: number;
  sizeH: number;
  frame: AtlasFrameData;
}

type AtlasIndex = Map<string, AtlasEntry>;

let atlasPromise: Promise<AtlasIndex> | null = null;
let cachedIndex: AtlasIndex | null = null;

const ATLAS_BASE_DIR = '/assets/atlases/';

type ManifestAtlasEntry =
  | string
  | { name?: string; json?: string; data?: string; image?: string };

function resolveAtlasUrl(rawPath: string, baseDir = ATLAS_BASE_DIR): string {
  if (!rawPath) return '';
  if (rawPath.startsWith('/') || /^https?:\/\//i.test(rawPath)) {
    return rawPath;
  }
  return `${baseDir}${rawPath.replace(/^\.?\//, '')}`;
}

async function loadAtlasIndex(): Promise<AtlasIndex> {
  if (cachedIndex) return cachedIndex;
  const index: AtlasIndex = new Map();
  try {
    const manifestRes = await fetch(`${ATLAS_BASE_DIR}manifest.json`);
    if (!manifestRes.ok) {
      cachedIndex = index;
      return index;
    }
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
      list.map(async (item) => {
        const rawJson =
          typeof item === 'string'
            ? item.endsWith('.json')
              ? item
              : `${item}.json`
            : item.data || item.json || (item.name ? `${item.name}.json` : '');
        const jsonPath = resolveAtlasUrl(rawJson, ATLAS_BASE_DIR);
        if (!jsonPath) return;
        const res = await fetch(jsonPath);
        if (!res.ok) return;
        const sheet = (await res.json()) as {
          frames?: Record<string, AtlasFrameData>;
          meta?: { image?: string; size?: { w: number; h: number } };
        };
        const dir = jsonPath.slice(0, jsonPath.lastIndexOf('/') + 1);
        const rawImage =
          (typeof item === 'object' && item.image) || sheet.meta?.image || '';
        const imageUrl = resolveAtlasUrl(rawImage, dir);
        if (!imageUrl) return;
        const sizeW = sheet.meta?.size?.w ?? 2048;
        const sizeH = sheet.meta?.size?.h ?? 2048;
        if (sheet.frames) {
          for (const [key, frame] of Object.entries(sheet.frames)) {
            index.set(key, { imageUrl, sizeW, sizeH, frame });
          }
        }
      }),
    );
  } catch {
    // Gracefully fall back to procedural SVG emblems if atlases are not copied yet.
  }
  cachedIndex = index;
  return index;
}

function getAtlasIndex(): Promise<AtlasIndex> {
  if (!atlasPromise) {
    atlasPromise = loadAtlasIndex();
  }
  return atlasPromise;
}

const HASH_COLORS = [
  '#f59e0b',
  '#38bdf8',
  '#a78bfa',
  '#fb7185',
  '#4ade80',
  '#fb923c',
  '#facc15',
  '#2dd4bf',
  '#e879f9',
  '#60a5fa',
];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const TIER_ACCENT: Record<Tier, string> = {
  1: '#cbd5e1',
  2: '#38bdf8',
  3: '#c084fc',
  4: '#fb3f65',
};

function renderFallbackSvg(spriteKey: string, cursed?: boolean, tier?: Tier): React.ReactNode {
  const hash = hashString(spriteKey);
  const fill = cursed
    ? '#c026d3'
    : tier
      ? TIER_ACCENT[tier]
      : HASH_COLORS[hash % HASH_COLORS.length]!;
  const secondary = cursed ? '#f5d0fe' : '#fde68a';

  if (spriteKey.startsWith('char_')) {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <ellipse cx="32" cy="54" rx="18" ry="6" fill="rgba(0,0,0,0.4)" />
        <path
          d="M17 34 C16 17, 25 10, 34 11 C45 12, 50 22, 49 36 C48 48, 41 53, 31 53 C21 53, 17 46, 17 34 Z"
          fill="#d9a066"
          stroke="#0f0d14"
          strokeWidth="4.5"
        />
        <ellipse cx="26" cy="24" rx="5" ry="3" fill={fill} opacity="0.45" />
        <circle cx="25" cy="31" r="3.4" fill="#0f0d14" />
        <circle cx="39" cy="31" r="3.4" fill="#0f0d14" />
        <circle cx="24" cy="29.8" r="1.2" fill="#fff" />
        <circle cx="38" cy="29.8" r="1.2" fill="#fff" />
        <path d="M26 40 Q32 45 38 40" stroke="#0f0d14" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <circle cx="19" cy="36" r="2.2" fill="#b47b47" />
        <circle cx="44" cy="26" r="2.5" fill="#b47b47" />
        <rect x="20" y="10" width="24" height="7" rx="3" fill={fill} stroke="#0f0d14" strokeWidth="3.5" />
      </svg>
    );
  }

  if (spriteKey.startsWith('wpn_')) {
    const isMelee =
      /(fist|knife|stick|wrench|screwdriver|scissors|ghost_flint|ghost_axe|torch|spiky_shield|lightning_shiv|circular_saw|sword|hammer)/.test(
        spriteKey,
      );
    if (isMelee) {
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <g transform="rotate(-35 32 32)">
            <rect x="8" y="28" width="16" height="8" rx="3" fill="#7c4a2d" stroke="#0f0d14" strokeWidth="4" />
            <rect x="22" y="23" width="6" height="18" rx="2" fill="#facc15" stroke="#0f0d14" strokeWidth="3.5" />
            <path d="M28 24 L50 26 L56 32 L50 38 L28 40 Z" fill={fill} stroke="#0f0d14" strokeWidth="4" strokeLinejoin="round" />
            <line x1="31" y1="29" x2="49" y2="30" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
          </g>
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect x="10" y="22" width="38" height="15" rx="3" fill={fill} stroke="#0f0d14" strokeWidth="4" />
        <rect x="44" y="24" width="12" height="8" rx="2" fill="#475569" stroke="#0f0d14" strokeWidth="3.5" />
        <path d="M16 37 L26 37 L22 51 L13 51 Z" fill="#5b3a29" stroke="#0f0d14" strokeWidth="4" strokeLinejoin="round" />
        <rect x="29" y="36" width="8" height="7" rx="2" fill="#1e293b" stroke="#0f0d14" strokeWidth="3" />
        <circle cx="52" cy="28" r="2.2" fill={secondary} />
      </svg>
    );
  }

  if (spriteKey.startsWith('cos_')) {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <path
          d="M14 40 Q32 10 50 40 Z"
          fill={fill}
          stroke="#0f0d14"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        <rect x="10" y="36" width="44" height="10" rx="5" fill={secondary} stroke="#0f0d14" strokeWidth="4" />
        <circle cx="32" cy="26" r="5" fill="#fff" opacity="0.38" />
      </svg>
    );
  }

  if (spriteKey.startsWith('enemy_') || spriteKey.startsWith('elite_') || spriteKey.startsWith('boss_')) {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <path
          d="M12 36 Q14 14 32 14 Q50 14 52 36 Q52 52 32 52 Q12 52 12 36 Z"
          fill={cursed ? '#a21caf' : '#e11d48'}
          stroke="#0f0d14"
          strokeWidth="4.5"
        />
        <polygon points="18,19 24,7 29,18" fill="#fde047" stroke="#0f0d14" strokeWidth="3" />
        <polygon points="46,19 40,7 35,18" fill="#fde047" stroke="#0f0d14" strokeWidth="3" />
        <circle cx="24" cy="33" r="4.5" fill="#fef08a" stroke="#0f0d14" strokeWidth="2.8" />
        <circle cx="40" cy="33" r="4.5" fill="#fef08a" stroke="#0f0d14" strokeWidth="2.8" />
        <path d="M22 44 L27 41 L32 44 L37 41 L42 44" stroke="#0f0d14" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  if (spriteKey === 'prop_material_green' || spriteKey === 'prop_material_cursed') {
    const isCursed = spriteKey.includes('cursed');
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <polygon
          points="32,8 52,22 45,50 19,50 12,22"
          fill={isCursed ? '#d946ef' : '#4ade80'}
          stroke="#0f0d14"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        <polygon points="32,16 42,25 32,40 22,25" fill={isCursed ? '#f5d0fe' : '#bbf7d0'} opacity="0.65" />
      </svg>
    );
  }

  if (spriteKey === 'prop_loot_crate') {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect x="10" y="16" width="44" height="36" rx="6" fill="#dc2626" stroke="#0f0d14" strokeWidth="4.5" />
        <rect x="10" y="29" width="44" height="8" fill="#facc15" stroke="#0f0d14" strokeWidth="3.5" />
        <rect x="27" y="25" width="10" height="16" rx="2" fill="#fef08a" stroke="#0f0d14" strokeWidth="3.5" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <rect x="11" y="11" width="42" height="42" rx="10" fill={fill} stroke="#0f0d14" strokeWidth="4.5" />
      <circle cx="32" cy="32" r="11" fill={secondary} stroke="#0f0d14" strokeWidth="3.5" />
      <circle cx="29" cy="29" r="3" fill="#fff" opacity="0.7" />
    </svg>
  );
}

export interface SpriteIconProps {
  spriteKey: string;
  size?: number;
  className?: string;
  cursed?: boolean;
  tier?: Tier;
  alt?: string;
}

export const SpriteIcon: React.FC<SpriteIconProps> = ({
  spriteKey,
  size = 48,
  className = '',
  cursed = false,
  tier,
  alt = '',
}) => {
  const [entry, setEntry] = useState<AtlasEntry | null>(() => cachedIndex?.get(spriteKey) ?? null);

  useEffect(() => {
    let mounted = true;
    const hit = cachedIndex?.get(spriteKey);
    if (hit) {
      setEntry(hit);
      return;
    }
    getAtlasIndex().then((idx) => {
      if (!mounted) return;
      setEntry(idx.get(spriteKey) ?? null);
    });
    return () => {
      mounted = false;
    };
  }, [spriteKey]);

  const styleSize: React.CSSProperties = {
    width: size,
    height: size,
  };

  if (entry) {
    const f = entry.frame.frame;
    const srcW = entry.frame.sourceSize?.w ?? f.w;
    const srcH = entry.frame.sourceSize?.h ?? f.h;
    const maxDim = Math.max(srcW, srcH, 1);
    const scale = size / maxDim;
    const drawW = f.w * scale;
    const drawH = f.h * scale;
    const offsetX = entry.frame.spriteSourceSize?.x ?? (srcW - f.w) / 2;
    const offsetY = entry.frame.spriteSourceSize?.y ?? (srcH - f.h) / 2;

    return (
      <div
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        className={`relative shrink-0 overflow-hidden select-none pointer-events-none ${className}`}
        style={styleSize}
      >
        <div
          style={{
            position: 'absolute',
            left: (size - srcW * scale) / 2 + offsetX * scale,
            top: (size - srcH * scale) / 2 + offsetY * scale,
            width: drawW,
            height: drawH,
            backgroundImage: `url("${entry.imageUrl}")`,
            backgroundRepeat: 'no-repeat',
            backgroundSize: `${entry.sizeW * scale}px ${entry.sizeH * scale}px`,
            backgroundPosition: `-${f.x * scale}px -${f.y * scale}px`,
            filter: cursed ? 'drop-shadow(0 0 6px #e879f9)' : undefined,
          }}
        />
      </div>
    );
  }

  return (
    <div
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      className={`relative shrink-0 flex items-center justify-center select-none pointer-events-none ${className}`}
      style={{
        ...styleSize,
        filter: cursed ? 'drop-shadow(0 0 6px #e879f9)' : undefined,
      }}
    >
      {renderFallbackSvg(spriteKey, cursed, tier)}
    </div>
  );
};

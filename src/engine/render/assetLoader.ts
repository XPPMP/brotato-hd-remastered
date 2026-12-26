import { Assets, Graphics, Spritesheet, Texture } from 'pixi.js';
import type { Renderer, SpritesheetData } from 'pixi.js';
import {
  BOSS_IDS,
  CHARACTER_IDS,
  COSMETIC_IDS,
  ELITE_IDS,
  ENEMY_IDS,
  NON_COSMETIC_ITEM_IDS,
  PROP_IDS,
  SPRITE_KEYS,
  WEAPON_IDS,
} from '../sim/types';
import type {
  BossId,
  CharacterId,
  CosmeticId,
  EliteId,
  EnemyId,
  NonCosmeticItemId,
  PropId,
  WeaponId,
} from '../sim/types';

const ATLAS_BASE_URL = '/assets/atlases';
const DEFAULT_ATLAS_FILES = [
  'characters.json',
  'enemies_bosses.json',
  'weapons_items.json',
  'cosmetics_arena.json',
];

const INK = 0x111116;

const CHARACTER_COLORS: Record<CharacterId, { body: number; accent: number; belly: number }> = {
  well_rounded: { body: 0xd9a86c, accent: 0xf4cf98, belly: 0xb5834a },
  ranger: { body: 0xc99c62, accent: 0x4b7f52, belly: 0xa67c47 },
  brawler: { body: 0xd6965c, accent: 0xc83e3e, belly: 0xb0723e },
  crazy: { body: 0xe3b37a, accent: 0xef4444, belly: 0xba8850 },
  loud: { body: 0xe09f6d, accent: 0xf59e0b, belly: 0xb87647 },
  multitasker: { body: 0xcea069, accent: 0x3b82f6, belly: 0x9c7442 },
  one_armed: { body: 0xd69f62, accent: 0x7c3aed, belly: 0xad783f },
  engineer: { body: 0xcfa26b, accent: 0xfbbf24, belly: 0x9c7342 },
  demon: { body: 0xb93838, accent: 0x2a0f18, belly: 0x8c2323 },
  bull: { body: 0x8c5a3c, accent: 0xd97706, belly: 0x6b4129 },
  ghost: { body: 0xdbeafe, accent: 0x93c5fd, belly: 0x94a3b8 },
  mage: { body: 0x9d7bd8, accent: 0x38bdf8, belly: 0x6d4da8 },
  glutton: { body: 0xd8a878, accent: 0xec4899, belly: 0xb58152 },
  renegade: { body: 0xa38768, accent: 0x10b981, belly: 0x735c44 },
  creature: { body: 0x6d489c, accent: 0xe879f9, belly: 0x45286e },
};

const ENEMY_COLORS: Record<string, { body: number; accent: number }> = {
  baby_alien: { body: 0xb9428c, accent: 0xf472b6 },
  chaser: { body: 0x9e3068, accent: 0xfb7185 },
  charger: { body: 0xd94848, accent: 0xfbbf24 },
  spitter: { body: 0x6d9c3a, accent: 0xbef264 },
  buffer_fly: { body: 0x38bdf8, accent: 0xfef08a },
  tree: { body: 0x4c6b36, accent: 0x6e472b },
  bruiser: { body: 0x7f1d45, accent: 0xf43f5e },
  pursuer: { body: 0xbe123c, accent: 0xfda4af },
  fin: { body: 0x0e7490, accent: 0x67e8f9 },
  loot_alien: { body: 0xeab308, accent: 0xfef9c3 },
  summoner: { body: 0x6b21a8, accent: 0xc084fc },
  horned_tank: { body: 0x57534e, accent: 0xef4444 },
  tentacle_lurker: { body: 0x4c1d95, accent: 0xe879f9 },
  bomber: { body: 0xc2410c, accent: 0xfde047 },
  rhino: { body: 0x7c2d12, accent: 0xfb923c },
  butcher: { body: 0x881337, accent: 0xfecdd3 },
  monk: { body: 0x581c87, accent: 0xe879f9 },
  abyssal_croc: { body: 0x134e4a, accent: 0xa855f7 },
  hive_overlord: { body: 0x831843, accent: 0xf472b6 },
  abyssal_leviathan: { body: 0x2e1065, accent: 0x22d3ee },
};

function isJsonResponse(res: Response): boolean {
  const ct = res.headers.get('content-type') ?? '';
  return ct.includes('application/json') || ct.includes('+json') || (!ct.includes('text/html') && res.ok);
}

function extractAtlasFilenames(manifest: unknown): string[] {
  if (!manifest) return [];
  const pickJson = (entry: unknown): string | undefined => {
    if (typeof entry === 'string') return entry;
    if (!entry || typeof entry !== 'object') return undefined;
    const rec = entry as { data?: string; json?: string; url?: string; file?: string; path?: string };
    return rec.data ?? rec.json ?? rec.url ?? rec.file ?? rec.path;
  };
  if (Array.isArray(manifest)) {
    return manifest
      .map(pickJson)
      .filter((s): s is string => typeof s === 'string' && s.endsWith('.json'));
  }
  if (typeof manifest === 'object') {
    const obj = manifest as Record<string, unknown>;
    const list = obj.atlases ?? obj.sheets ?? obj.files;
    if (Array.isArray(list)) {
      return extractAtlasFilenames(list);
    }
    if (list && typeof list === 'object') {
      return Object.values(list as Record<string, unknown>)
        .map(pickJson)
        .filter((s): s is string => typeof s === 'string' && s.endsWith('.json'));
    }
  }
  return [];
}

function normalizeAtlasUrl(entry: string): string {
  if (entry.startsWith('http://') || entry.startsWith('https://') || entry.startsWith('/')) {
    return entry;
  }
  return `${ATLAS_BASE_URL}/${entry.replace(/^\.\//, '')}`;
}

/**
 * Loads all PixiJS v8 JSON spritesheet atlases listed in `/assets/atlases/manifest.json`
 * and caches both real textures and 4-frame animation arrays. Falls back transparently
 * to crisp HD hand-inked procedural PixiJS textures for any key not yet present.
 */
export class AssetLoader {
  private readonly realTextures = new Map<string, Texture>();
  private readonly fallbackTextures = new Map<string, Texture>();
  private readonly frameCache = new Map<string, [Texture, Texture, Texture, Texture]>();
  private readonly loadedSheets: Spritesheet[] = [];
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private renderer: Renderer | null = null;

  public isLoaded(): boolean {
    return this.loaded;
  }

  public getRealTextureCount(): number {
    return this.realTextures.size;
  }

  public hasRealTexture(key: string): boolean {
    return this.realTextures.has(key);
  }

  public async load(renderer: Renderer): Promise<void> {
    this.renderer = renderer;
    if (this.loaded) return;
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = this.doLoad().finally(() => {
      this.loadingPromise = null;
    });
    return this.loadingPromise;
  }

  private async doLoad(): Promise<void> {
    let atlasEntries: string[] = [];
    try {
      const res = await fetch(`${ATLAS_BASE_URL}/manifest.json`, { cache: 'no-cache' });
      if (res.ok && isJsonResponse(res)) {
        const manifest = await res.json();
        atlasEntries = extractAtlasFilenames(manifest);
      }
    } catch {
      // Manifest absent during early dev; fall back gracefully.
    }

    if (atlasEntries.length === 0) {
      atlasEntries = DEFAULT_ATLAS_FILES;
    }

    await Promise.all(atlasEntries.map((entry) => this.loadSingleAtlas(normalizeAtlasUrl(entry))));
    // Clear cached 4-frame arrays so any newly loaded real frames take priority over fallbacks
    this.frameCache.clear();
    this.loaded = true;
  }

  private async loadSingleAtlas(jsonUrl: string): Promise<void> {
    try {
      const res = await fetch(jsonUrl);
      if (!res.ok || !isJsonResponse(res)) return;
      const data = (await res.json()) as SpritesheetData;
      if (!data || !data.frames || !data.meta?.image) return;

      const baseDir = jsonUrl.slice(0, jsonUrl.lastIndexOf('/'));
      const imgFile = data.meta.image;
      const imgUrl =
        imgFile.startsWith('http://') || imgFile.startsWith('https://') || imgFile.startsWith('/')
          ? imgFile
          : `${baseDir}/${imgFile}`;

      const imageTex = await Assets.load<Texture>(imgUrl);
      const sheet = new Spritesheet(imageTex, data);
      await sheet.parse();
      this.loadedSheets.push(sheet);

      for (const [key, tex] of Object.entries(sheet.textures)) {
        const normalized = key.replace(/\.(png|webp|jpg)$/i, '');
        this.realTextures.set(normalized, tex);
        this.realTextures.set(key, tex);
      }
    } catch {
      // Gracefully fall back to procedural textures if an atlas is missing or still packing.
    }
  }

  public getTexture(key: string): Texture {
    const real = this.realTextures.get(key);
    if (real) return real;

    const cached = this.fallbackTextures.get(key);
    if (cached) return cached;

    if (!this.renderer) {
      return Texture.WHITE;
    }
    const generated = this.generateProceduralTexture(this.renderer, key);
    this.fallbackTextures.set(key, generated);
    return generated;
  }

  private getFourFrames(keys: [string, string, string, string]): [Texture, Texture, Texture, Texture] {
    const cacheKey = keys[0];
    const cached = this.frameCache.get(cacheKey);
    if (cached) return cached;

    const frames: [Texture, Texture, Texture, Texture] = [
      this.getTexture(keys[0]),
      this.getTexture(keys[1]),
      this.getTexture(keys[2]),
      this.getTexture(keys[3]),
    ];
    this.frameCache.set(cacheKey, frames);
    return frames;
  }

  public getCharacterFrames(id: CharacterId): [Texture, Texture, Texture, Texture] {
    return this.getFourFrames([
      SPRITE_KEYS.charFrame(id, 0),
      SPRITE_KEYS.charFrame(id, 1),
      SPRITE_KEYS.charFrame(id, 2),
      SPRITE_KEYS.charFrame(id, 3),
    ]);
  }

  public getEliteFrames(id: EliteId): [Texture, Texture, Texture, Texture] {
    return this.getFourFrames([
      SPRITE_KEYS.eliteFrame(id, 0),
      SPRITE_KEYS.eliteFrame(id, 1),
      SPRITE_KEYS.eliteFrame(id, 2),
      SPRITE_KEYS.eliteFrame(id, 3),
    ]);
  }

  public getBossMoveFrames(id: BossId): [Texture, Texture, Texture, Texture] {
    return this.getFourFrames([
      SPRITE_KEYS.bossMoveFrame(id, 0),
      SPRITE_KEYS.bossMoveFrame(id, 1),
      SPRITE_KEYS.bossMoveFrame(id, 2),
      SPRITE_KEYS.bossMoveFrame(id, 3),
    ]);
  }

  public getBossAtkFrames(id: BossId): [Texture, Texture, Texture, Texture] {
    return this.getFourFrames([
      SPRITE_KEYS.bossAtkFrame(id, 0),
      SPRITE_KEYS.bossAtkFrame(id, 1),
      SPRITE_KEYS.bossAtkFrame(id, 2),
      SPRITE_KEYS.bossAtkFrame(id, 3),
    ]);
  }

  public getEnemyTexture(id: EnemyId): Texture {
    return this.getTexture(SPRITE_KEYS.enemy(id));
  }

  public getWeaponTexture(id: WeaponId): Texture {
    return this.getTexture(SPRITE_KEYS.weapon(id));
  }

  public getCosmeticTexture(id: CosmeticId): Texture {
    return this.getTexture(SPRITE_KEYS.cosmetic(id));
  }

  public getItemTexture(id: NonCosmeticItemId): Texture {
    return this.getTexture(SPRITE_KEYS.item(id));
  }

  public getPropTexture(id: PropId): Texture {
    return this.getTexture(SPRITE_KEYS.prop(id));
  }

  public preloadAllFallbacks(renderer: Renderer): void {
    this.renderer = renderer;
    for (const id of CHARACTER_IDS) {
      this.getCharacterFrames(id);
    }
    for (const id of ELITE_IDS) {
      this.getEliteFrames(id);
    }
    for (const id of BOSS_IDS) {
      this.getBossMoveFrames(id);
      this.getBossAtkFrames(id);
    }
    for (const id of ENEMY_IDS) {
      this.getEnemyTexture(id);
    }
    for (const id of WEAPON_IDS) {
      this.getWeaponTexture(id);
    }
    for (const id of COSMETIC_IDS) {
      this.getCosmeticTexture(id);
    }
    for (const id of NON_COSMETIC_ITEM_IDS) {
      this.getItemTexture(id);
    }
    for (const id of PROP_IDS) {
      this.getPropTexture(id);
    }
  }

  private bake(renderer: Renderer, g: Graphics, size: number): Texture {
    // Transparent bounding spacer ensures uniform texture dimensions across animation frames
    g.rect(0, 0, size, size).fill({ color: 0x000000, alpha: 0.001 });
    const tex = renderer.generateTexture({
      target: g,
      resolution: 1,
      antialias: true,
    });
    g.destroy();
    return tex;
  }

  private generateProceduralTexture(renderer: Renderer, key: string): Texture {
    if (key.startsWith('char_')) {
      return this.drawCharacterFallback(renderer, key);
    }
    if (key.startsWith('elite_')) {
      return this.drawEliteFallback(renderer, key);
    }
    if (key.startsWith('boss_')) {
      return this.drawBossFallback(renderer, key);
    }
    if (key.startsWith('enemy_')) {
      return this.drawEnemyFallback(renderer, key.slice(6));
    }
    if (key.startsWith('wpn_')) {
      return this.drawWeaponFallback(renderer, key.slice(4));
    }
    if (key.startsWith('cos_')) {
      return this.drawCosmeticFallback(renderer, key.slice(4));
    }
    if (key.startsWith('prop_')) {
      return this.drawPropFallback(renderer, key.slice(5));
    }
    return this.drawItemFallback(renderer, key);
  }

  private drawCharacterFallback(renderer: Renderer, key: string): Texture {
    const match = key.match(/^char_(.+)_f([0-3])$/);
    const id = (match?.[1] ?? 'well_rounded') as CharacterId;
    const frame = Number(match?.[2] ?? 0);
    const palette = CHARACTER_COLORS[id] ?? CHARACTER_COLORS.well_rounded;

    const g = new Graphics();
    const s = 128;
    const cx = 64;
    const cy = 68;
    const stride = frame === 1 ? -6 : frame === 3 ? 6 : 0;
    const hop = frame === 2 ? -5 : frame === 0 ? 0 : 2;
    const rx = frame === 2 ? 28 : frame === 0 ? 31 : 33;
    const ry = frame === 2 ? 36 : frame === 0 ? 33 : 30;

    // Stubby dark-inked feet
    g.ellipse(cx - 12 + stride * 0.8, 102 + (frame === 1 ? -3 : 0), 9, 6)
      .fill({ color: palette.belly })
      .stroke({ width: 5, color: INK });
    g.ellipse(cx + 12 - stride * 0.8, 102 + (frame === 3 ? -3 : 0), 9, 6)
      .fill({ color: palette.belly })
      .stroke({ width: 5, color: INK });

    // Potato body with thick black cartoon outline
    g.ellipse(cx, cy + hop, rx, ry)
      .fill({ color: palette.body })
      .stroke({ width: 7, color: INK });

    // Inner cel shading crescent
    g.ellipse(cx + 5, cy + hop + 10, rx * 0.68, ry * 0.56).fill({ color: palette.belly, alpha: 0.45 });
    g.ellipse(cx - 10, cy + hop - 14, rx * 0.36, ry * 0.24).fill({ color: 0xffffff, alpha: 0.24 });

    // Signature spots / character marks
    g.circle(cx - 16, cy + hop + 12, 3.2).fill({ color: palette.belly, alpha: 0.7 });
    g.circle(cx + 18, cy + hop - 4, 2.8).fill({ color: palette.belly, alpha: 0.65 });

    // Expressive quirky accent per class
    if (id === 'demon') {
      g.poly([cx - 18, cy + hop - 24, cx - 28, cy + hop - 42, cx - 7, cy + hop - 29])
        .fill({ color: 0x2a0f18 }).stroke({ width: 4, color: INK });
      g.poly([cx + 18, cy + hop - 24, cx + 28, cy + hop - 42, cx + 7, cy + hop - 29])
        .fill({ color: 0x2a0f18 }).stroke({ width: 4, color: INK });
    } else if (id === 'bull') {
      g.poly([cx - 24, cy + hop - 16, cx - 40, cy + hop - 32, cx - 18, cy + hop - 26])
        .fill({ color: 0xfef3c7 }).stroke({ width: 4, color: INK });
      g.poly([cx + 24, cy + hop - 16, cx + 40, cy + hop - 32, cx + 18, cy + hop - 26])
        .fill({ color: 0xfef3c7 }).stroke({ width: 4, color: INK });
    } else if (id === 'creature') {
      g.circle(cx, cy + hop - 22, 6).fill({ color: 0xe879f9 }).stroke({ width: 3, color: INK });
    } else if (id === 'ghost') {
      g.circle(cx - 10, cy + hop + 10, 4).fill({ color: 0x60a5fa, alpha: 0.65 });
      g.circle(cx + 14, cy + hop + 12, 5).fill({ color: 0x60a5fa, alpha: 0.55 });
    } else if (id === 'mage' || id === 'ranger' || id === 'brawler') {
      g.roundRect(cx - 24, cy + hop - 20, 48, 8, 4).fill({ color: palette.accent }).stroke({ width: 3, color: INK });
    }

    // Eyes facing right slightly
    g.circle(cx - 8, cy + hop - 2, 5.5).fill({ color: id === 'creature' ? 0xe879f9 : 0xffffff }).stroke({ width: 3.5, color: INK });
    g.circle(cx + 12, cy + hop - 2, 5.5).fill({ color: id === 'creature' ? 0xe879f9 : 0xffffff }).stroke({ width: 3.5, color: INK });
    g.circle(cx - 6, cy + hop - 1, 2.3).fill({ color: INK });
    g.circle(cx + 14, cy + hop - 1, 2.3).fill({ color: INK });

    // Determined grimace
    if (id === 'loud') {
      g.ellipse(cx + 2, cy + hop + 12, 10, 8).fill({ color: 0x3b0d14 }).stroke({ width: 3.5, color: INK });
    } else {
      g.moveTo(cx - 6, cy + hop + 11)
        .quadraticCurveTo(cx + 3, cy + hop + (id === 'crazy' ? 18 : 7), cx + 11, cy + hop + 11)
        .stroke({ width: 4, color: INK, cap: 'round' });
    }

    return this.bake(renderer, g, s);
  }

  private drawEliteFallback(renderer: Renderer, key: string): Texture {
    const match = key.match(/^elite_(.+)_f([0-3])$/);
    const id = match?.[1] ?? 'rhino';
    const frame = Number(match?.[2] ?? 0);
    const colors = ENEMY_COLORS[id] ?? { body: 0x881337, accent: 0xfb7185 };
    const s = 160;
    const cx = 80;
    const cy = 84;
    const bob = frame === 2 ? -6 : frame === 0 ? 0 : 3;

    const g = new Graphics();
    // Heavy legs
    const step = frame === 1 ? -7 : frame === 3 ? 7 : 0;
    g.roundRect(cx - 28 + step, 114, 18, 22, 6).fill({ color: colors.body }).stroke({ width: 6, color: INK });
    g.roundRect(cx + 10 - step, 114, 18, 22, 6).fill({ color: colors.body }).stroke({ width: 6, color: INK });

    // Hulking spiky torso
    g.poly([
      cx - 46, cy + bob + 14,
      cx - 38, cy + bob - 32,
      cx, cy + bob - 48,
      cx + 38, cy + bob - 32,
      cx + 46, cy + bob + 14,
      cx + 28, cy + bob + 40,
      cx - 28, cy + bob + 40,
    ])
      .fill({ color: colors.body })
      .stroke({ width: 7, color: INK });

    // Shoulder spikes / horn
    g.poly([cx - 10, cy + bob - 44, cx + 6, cy + bob - 68, cx + 18, cy + bob - 40])
      .fill({ color: colors.accent })
      .stroke({ width: 5, color: INK });

    // Glowing angry eyes
    g.poly([cx - 20, cy + bob - 10, cx - 4, cy + bob - 2, cx - 18, cy + bob + 6]).fill({ color: 0xfef08a }).stroke({ width: 3, color: INK });
    g.poly([cx + 24, cy + bob - 10, cx + 8, cy + bob - 2, cx + 22, cy + bob + 6]).fill({ color: 0xfef08a }).stroke({ width: 3, color: INK });
    g.roundRect(cx - 20, cy + bob + 14, 42, 10, 4).fill({ color: 0x1c0811 }).stroke({ width: 4, color: INK });

    return this.bake(renderer, g, s);
  }

  private drawBossFallback(renderer: Renderer, key: string): Texture {
    const isAtk = key.includes('_atk_');
    const isLeviathan = key.includes('abyssal_leviathan');
    const match = key.match(/_f([0-3])$/);
    const frame = Number(match?.[1] ?? 0);
    const colors = isLeviathan ? ENEMY_COLORS.abyssal_leviathan : ENEMY_COLORS.hive_overlord;
    const s = 192;
    const cx = 96;
    const cy = 96;
    const pulse = (isAtk ? 10 : 5) * (frame % 2 === 0 ? 1 : -1);

    const g = new Graphics();
    // Tentacles / wings around boss
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + frame * 0.25;
      const tipR = 76 + (isAtk ? 8 : 0);
      const tx = cx + Math.cos(a) * tipR;
      const ty = cy + Math.sin(a) * tipR;
      g.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34)
        .lineTo(tx, ty)
        .stroke({ width: 14, color: INK, cap: 'round' });
      g.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34)
        .lineTo(tx, ty)
        .stroke({ width: 7, color: colors.accent, cap: 'round' });
    }

    // Colossal core carapace
    g.circle(cx, cy + pulse * 0.3, 52 + (isAtk ? 4 : 0))
      .fill({ color: colors.body })
      .stroke({ width: 9, color: INK });

    // Inner crown / glowing organ
    g.ellipse(cx, cy - 12, 34, 22).fill({ color: colors.accent, alpha: 0.36 });
    // Triad boss eyes
    g.circle(cx - 20, cy - 6, 10).fill({ color: isAtk ? 0xff4466 : 0xfef08a }).stroke({ width: 4, color: INK });
    g.circle(cx + 20, cy - 6, 10).fill({ color: isAtk ? 0xff4466 : 0xfef08a }).stroke({ width: 4, color: INK });
    g.circle(cx, cy - 22, 8).fill({ color: 0xe879f9 }).stroke({ width: 4, color: INK });
    // Jaws
    g.ellipse(cx, cy + 20, isAtk ? 28 : 22, isAtk ? 16 : 9).fill({ color: 0x16030a }).stroke({ width: 5, color: INK });

    return this.bake(renderer, g, s);
  }

  private drawEnemyFallback(renderer: Renderer, id: string): Texture {
    const colors = ENEMY_COLORS[id] ?? { body: 0xb9428c, accent: 0xf472b6 };
    const s = 96;
    const cx = 48;
    const cy = 50;
    const g = new Graphics();

    if (id === 'tree') {
      g.roundRect(cx - 10, cy + 6, 20, 32, 4).fill({ color: 0x6b4423 }).stroke({ width: 6, color: INK });
      g.circle(cx, cy - 8, 26).fill({ color: 0x4b7733 }).stroke({ width: 6, color: INK });
      g.circle(cx - 14, cy + 2, 16).fill({ color: 0x5c8f3d }).stroke({ width: 5, color: INK });
      g.circle(cx + 14, cy + 2, 16).fill({ color: 0x3b6127 }).stroke({ width: 5, color: INK });
      g.circle(cx - 6, cy - 16, 4).fill({ color: 0xf87171 });
      g.circle(cx + 9, cy - 6, 4).fill({ color: 0xf87171 });
      return this.bake(renderer, g, s);
    }

    if (id === 'charger' || id === 'horned_tank') {
      g.roundRect(cx - 28, cy - 20, 56, 42, 12).fill({ color: colors.body }).stroke({ width: 6, color: INK });
      g.poly([cx + 18, cy - 12, cx + 38, cy - 2, cx + 18, cy + 8]).fill({ color: colors.accent }).stroke({ width: 4, color: INK });
      g.poly([cx - 18, cy - 12, cx - 34, cy - 24, cx - 10, cy - 20]).fill({ color: colors.accent }).stroke({ width: 4, color: INK });
    } else if (id === 'buffer_fly') {
      g.ellipse(cx - 18, cy - 8, 16, 9).fill({ color: 0xe0f2fe, alpha: 0.78 }).stroke({ width: 4, color: INK });
      g.ellipse(cx + 18, cy - 8, 16, 9).fill({ color: 0xe0f2fe, alpha: 0.78 }).stroke({ width: 4, color: INK });
      g.circle(cx, cy, 17).fill({ color: colors.body }).stroke({ width: 5, color: INK });
    } else if (id === 'tentacle_lurker') {
      for (let i = -1; i <= 1; i++) {
        g.roundRect(cx + i * 14 - 5, cy + 8, 10, 26, 4).fill({ color: colors.accent }).stroke({ width: 4, color: INK });
      }
      g.circle(cx, cy - 4, 24).fill({ color: colors.body }).stroke({ width: 6, color: INK });
    } else if (id === 'loot_alien') {
      g.ellipse(cx, cy, 22, 26).fill({ color: colors.body }).stroke({ width: 6, color: INK });
      g.circle(cx, cy - 10, 9).fill({ color: 0xfef9c3 });
    } else {
      g.ellipse(cx, cy, 26, 23).fill({ color: colors.body }).stroke({ width: 6, color: INK });
      g.ellipse(cx, cy - 8, 16, 10).fill({ color: colors.accent, alpha: 0.35 });
    }

    // Menacing eyes
    g.circle(cx - 8, cy - 3, 5).fill({ color: 0xfef08a }).stroke({ width: 3, color: INK });
    g.circle(cx + 8, cy - 3, 5).fill({ color: 0xfef08a }).stroke({ width: 3, color: INK });
    g.circle(cx - 7, cy - 3, 2).fill({ color: INK });
    g.circle(cx + 9, cy - 3, 2).fill({ color: INK });
    return this.bake(renderer, g, s);
  }

  private drawWeaponFallback(renderer: Renderer, id: string): Texture {
    const s = 96;
    const g = new Graphics();
    const cy = 48;

    const isMelee = [
      'fist', 'knife', 'stick', 'wrench', 'screwdriver', 'scissors',
      'ghost_flint', 'ghost_axe', 'torch', 'spiky_shield', 'lightning_shiv',
      'circular_saw', 'sword', 'hammer',
    ].includes(id);

    if (id === 'fist') {
      g.roundRect(22, 26, 48, 42, 14).fill({ color: 0xf3c39b }).stroke({ width: 6, color: INK });
      g.moveTo(46, 28).lineTo(46, 52).stroke({ width: 4, color: INK });
      g.moveTo(58, 28).lineTo(58, 52).stroke({ width: 4, color: INK });
    } else if (id === 'spiky_shield') {
      g.roundRect(24, 16, 40, 64, 10).fill({ color: 0x64748b }).stroke({ width: 6, color: INK });
      g.poly([62, 26, 84, 34, 62, 42]).fill({ color: 0xe2e8f0 }).stroke({ width: 4, color: INK });
      g.poly([62, 54, 84, 62, 62, 70]).fill({ color: 0xe2e8f0 }).stroke({ width: 4, color: INK });
    } else if (id === 'circular_saw') {
      g.roundRect(10, 40, 40, 16, 5).fill({ color: 0xd97706 }).stroke({ width: 5, color: INK });
      g.circle(64, 48, 22).fill({ color: 0xcbd5e1 }).stroke({ width: 5, color: INK });
      g.circle(64, 48, 7).fill({ color: 0x475569 }).stroke({ width: 3, color: INK });
    } else if (id === 'shuriken') {
      g.poly([48, 12, 58, 38, 84, 48, 58, 58, 48, 84, 38, 58, 12, 48, 38, 38])
        .fill({ color: 0xcbd5e1 }).stroke({ width: 5, color: INK });
      g.circle(48, 48, 7).fill({ color: 0x1e293b });
    } else if (isMelee) {
      const bladeColor =
        id.includes('ghost') ? 0x67e8f9 :
        id.includes('lightning') ? 0x38bdf8 :
        id === 'torch' ? 0xf97316 :
        id === 'stick' ? 0x92400e :
        id === 'wrench' ? 0x94a3b8 : 0xe2e8f0;
      // Handle on left, business end pointing RIGHT (+X)
      g.roundRect(10, cy - 6, 30, 12, 4).fill({ color: 0x7c4a21 }).stroke({ width: 5, color: INK });
      if (id === 'hammer') {
        g.roundRect(54, 18, 28, 60, 6).fill({ color: 0x64748b }).stroke({ width: 6, color: INK });
      } else if (id === 'ghost_axe') {
        g.poly([40, cy - 4, 80, 16, 82, 48, 42, cy + 4]).fill({ color: bladeColor }).stroke({ width: 5, color: INK });
      } else if (id === 'torch') {
        g.circle(62, cy, 18).fill({ color: 0xf97316 }).stroke({ width: 5, color: INK });
        g.circle(66, cy, 10).fill({ color: 0xfef08a });
      } else {
        g.poly([38, cy - 10, 88, cy, 38, cy + 10]).fill({ color: bladeColor }).stroke({ width: 5, color: INK });
      }
    } else {
      // Ranged gun/staff pointing RIGHT (+X)
      const bodyColor =
        id === 'laser_gun' ? 0x38bdf8 :
        id === 'medical_gun' ? 0x22c55e :
        id === 'ghost_scepter' ? 0x67e8f9 :
        id === 'wand' ? 0xa855f7 :
        id === 'rocket_launcher' ? 0x4d7c0f :
        id === 'minigun' ? 0x475569 :
        id === 'taser' ? 0xfacc15 :
        id === 'slingshot' ? 0x92400e :
        id === 'crossbow' ? 0x78350f : 0x334155;
      const barrelLen = id === 'shotgun' || id === 'double_barrel' || id === 'rocket_launcher' || id === 'minigun' ? 54 : 38;
      g.roundRect(22, cy + 4, 16, 22, 4).fill({ color: 0x6b4423 }).stroke({ width: 5, color: INK });
      g.roundRect(18, cy - 14, barrelLen + 14, 22, 6).fill({ color: bodyColor }).stroke({ width: 6, color: INK });
      g.rect(18 + barrelLen + 8, cy - 10, 12, 14).fill({ color: 0x94a3b8 }).stroke({ width: 4, color: INK });
      if (id === 'laser_gun' || id === 'ghost_scepter' || id === 'wand') {
        g.circle(26 + barrelLen, cy - 3, 7).fill({ color: 0xe0f2fe });
      }
    }

    return this.bake(renderer, g, s);
  }

  private drawCosmeticFallback(renderer: Renderer, id: string): Texture {
    const s = 96;
    const cx = 48;
    const cy = 48;
    const g = new Graphics();

    switch (id) {
      case 'sunglasses':
        g.roundRect(16, 36, 28, 18, 5).fill({ color: 0x0f172a }).stroke({ width: 5, color: INK });
        g.roundRect(52, 36, 28, 18, 5).fill({ color: 0x0f172a }).stroke({ width: 5, color: INK });
        g.moveTo(44, 42).lineTo(52, 42).stroke({ width: 5, color: INK });
        g.moveTo(22, 40).lineTo(30, 48).stroke({ width: 3, color: 0x38bdf8, alpha: 0.7 });
        break;
      case 'glasses':
        g.circle(31, 48, 14).fill({ color: 0xbae6fd, alpha: 0.45 }).stroke({ width: 5, color: 0x1e293b });
        g.circle(65, 48, 14).fill({ color: 0xbae6fd, alpha: 0.45 }).stroke({ width: 5, color: 0x1e293b });
        g.moveTo(45, 48).lineTo(51, 48).stroke({ width: 5, color: 0x1e293b });
        break;
      case 'laser_visor':
        g.roundRect(14, 38, 68, 18, 7).fill({ color: 0xef4444 }).stroke({ width: 5, color: INK });
        g.roundRect(22, 42, 52, 6, 3).fill({ color: 0xfef08a });
        break;
      case 'royal_crown':
      case 'cursed_aura_crown': {
        const crownCol = id === 'cursed_aura_crown' ? 0xa855f7 : 0xfacc15;
        g.poly([18, 66, 20, 28, 36, 46, 48, 20, 60, 46, 76, 28, 78, 66])
          .fill({ color: crownCol }).stroke({ width: 6, color: INK });
        g.circle(48, 52, 6).fill({ color: id === 'cursed_aura_crown' ? 0xf0abfc : 0xef4444 }).stroke({ width: 3, color: INK });
        break;
      }
      case 'angel_halo':
        g.ellipse(cx, cy, 30, 11).stroke({ width: 11, color: INK });
        g.ellipse(cx, cy, 30, 11).stroke({ width: 6, color: 0xfef08a });
        break;
      case 'demon_horns':
        g.poly([26, 60, 12, 20, 38, 46]).fill({ color: 0x991b1b }).stroke({ width: 5, color: INK });
        g.poly([70, 60, 84, 20, 58, 46]).fill({ color: 0x991b1b }).stroke({ width: 5, color: INK });
        break;
      case 'wizard_hat':
        g.ellipse(cx, 66, 36, 10).fill({ color: 0x5b21b6 }).stroke({ width: 5, color: INK });
        g.poly([26, 64, 48, 12, 70, 64]).fill({ color: 0x6d28d9 }).stroke({ width: 5, color: INK });
        g.circle(48, 44, 5).fill({ color: 0xfacc15 });
        break;
      case 'pirate_hat':
        g.poly([12, 62, 48, 24, 84, 62, 70, 68, 26, 68]).fill({ color: 0x1e293b }).stroke({ width: 5, color: INK });
        g.circle(48, 50, 7).fill({ color: 0xf8fafc });
        break;
      case 'chef_hat':
        g.roundRect(24, 48, 48, 22, 6).fill({ color: 0xf8fafc }).stroke({ width: 5, color: INK });
        g.circle(32, 38, 16).fill({ color: 0xf8fafc }).stroke({ width: 5, color: INK });
        g.circle(48, 30, 18).fill({ color: 0xf8fafc }).stroke({ width: 5, color: INK });
        g.circle(64, 38, 16).fill({ color: 0xf8fafc }).stroke({ width: 5, color: INK });
        break;
      case 'hard_hat':
      case 'steel_helmet':
        g.arc(cx, 58, 30, Math.PI, 0).fill({ color: id === 'hard_hat' ? 0xfacc15 : 0x64748b }).stroke({ width: 6, color: INK });
        g.roundRect(14, 54, 68, 10, 4).fill({ color: id === 'hard_hat' ? 0xeab308 : 0x475569 }).stroke({ width: 5, color: INK });
        break;
      case 'beanie':
        g.arc(cx, 60, 28, Math.PI, 0).fill({ color: 0xe11d48 }).stroke({ width: 6, color: INK });
        g.circle(cx, 26, 8).fill({ color: 0xfef2f2 }).stroke({ width: 4, color: INK });
        g.roundRect(18, 54, 60, 12, 5).fill({ color: 0xbe123c }).stroke({ width: 5, color: INK });
        break;
      case 'bandana':
        g.roundRect(16, 40, 64, 14, 5).fill({ color: 0xef4444 }).stroke({ width: 5, color: INK });
        break;
      case 'headphones':
        g.arc(cx, 52, 30, Math.PI, 0).stroke({ width: 9, color: INK });
        g.roundRect(12, 42, 14, 26, 6).fill({ color: 0x3b82f6 }).stroke({ width: 5, color: INK });
        g.roundRect(70, 42, 14, 26, 6).fill({ color: 0x3b82f6 }).stroke({ width: 5, color: INK });
        break;
      case 'clown_nose':
        g.circle(cx, cy, 14).fill({ color: 0xef4444 }).stroke({ width: 5, color: INK });
        g.circle(cx - 4, cy - 4, 4).fill({ color: 0xffffff, alpha: 0.7 });
        break;
      case 'gentle_mustache':
        g.ellipse(cx - 14, cy, 18, 9).fill({ color: 0x451a03 }).stroke({ width: 4, color: INK });
        g.ellipse(cx + 14, cy, 18, 9).fill({ color: 0x451a03 }).stroke({ width: 4, color: INK });
        break;
      case 'bow_tie':
        g.poly([cx, cy, 20, cy - 16, 20, cy + 16]).fill({ color: 0xef4444 }).stroke({ width: 5, color: INK });
        g.poly([cx, cy, 76, cy - 16, 76, cy + 16]).fill({ color: 0xef4444 }).stroke({ width: 5, color: INK });
        g.circle(cx, cy, 8).fill({ color: 0xb91c1c }).stroke({ width: 4, color: INK });
        break;
      case 'cyberball':
      case 'fairy_pet':
      case 'baby_elephant': {
        const col = id === 'cyberball' ? 0x22d3ee : id === 'fairy_pet' ? 0xf9a8d4 : 0x94a3b8;
        g.circle(cx, cy, 20).fill({ color: col }).stroke({ width: 6, color: INK });
        g.circle(cx - 6, cy - 3, 4).fill({ color: INK });
        g.circle(cx + 6, cy - 3, 4).fill({ color: INK });
        break;
      }
      case 'abyssal_tentacles':
        g.moveTo(24, 24).quadraticCurveTo(8, 56, 28, 82).stroke({ width: 10, color: INK, cap: 'round' });
        g.moveTo(24, 24).quadraticCurveTo(8, 56, 28, 82).stroke({ width: 5, color: 0xa855f7, cap: 'round' });
        g.moveTo(72, 24).quadraticCurveTo(88, 56, 68, 82).stroke({ width: 10, color: INK, cap: 'round' });
        g.moveTo(72, 24).quadraticCurveTo(88, 56, 68, 82).stroke({ width: 5, color: 0xa855f7, cap: 'round' });
        break;
      case 'evil_eye':
        g.ellipse(cx, cy, 24, 16).fill({ color: 0x9333ea }).stroke({ width: 5, color: INK });
        g.circle(cx, cy, 9).fill({ color: 0xfef08a }).stroke({ width: 3, color: INK });
        g.circle(cx, cy, 4).fill({ color: INK });
        break;
      default:
        g.roundRect(22, 28, 52, 40, 14).fill({ color: 0xa855f7 }).stroke({ width: 6, color: INK });
        g.circle(cx, cy, 10).fill({ color: 0xfde047 });
        break;
    }

    return this.bake(renderer, g, s);
  }

  private drawPropFallback(renderer: Renderer, id: string): Texture {
    if (id === 'ground_tile') {
      const s = 256;
      const g = new Graphics();
      g.rect(0, 0, s, s).fill({ color: 0x262328 });
      // Subtle warm-muted dark alien soil patches & pebbles
      const patches = [
        [44, 62, 34, 24, 0x2d2930],
        [180, 90, 42, 26, 0x201d22],
        [110, 198, 48, 30, 0x2e2a31],
        [204, 210, 28, 18, 0x332e36],
        [34, 212, 24, 18, 0x1e1b20],
      ] as const;
      for (const [x, y, rx, ry, col] of patches) {
        g.ellipse(x, y, rx, ry).fill({ color: col, alpha: 0.72 });
      }
      const pebbles = [
        [26, 30, 5], [90, 42, 4], [150, 28, 6], [222, 44, 4],
        [68, 128, 5], [136, 118, 4], [206, 152, 6], [42, 166, 4],
        [176, 190, 5], [92, 232, 4], [228, 224, 5],
      ] as const;
      for (const [x, y, r] of pebbles) {
        g.circle(x, y, r).fill({ color: 0x3b353e }).stroke({ width: 1.5, color: 0x171419 });
      }
      // Subtle hand-drawn grid seams
      g.rect(0, 0, s, s).stroke({ width: 1, color: 0x1a171d, alpha: 0.35 });
      const tex = renderer.generateTexture({ target: g, resolution: 1, antialias: false });
      g.destroy();
      return tex;
    }

    if (id === 'wall_tile') {
      const s = 128;
      const g = new Graphics();
      g.rect(0, 0, s, s).fill({ color: 0x19171e });
      g.roundRect(6, 6, s - 12, s - 12, 10).fill({ color: 0x2c2834 }).stroke({ width: 5, color: INK });
      g.roundRect(14, 14, s - 28, 22, 5).fill({ color: 0x3f3a49, alpha: 0.65 });
      g.circle(22, s - 22, 5).fill({ color: 0x4b4456 });
      g.circle(s - 22, s - 22, 5).fill({ color: 0x4b4456 });
      const tex = renderer.generateTexture({ target: g, resolution: 1, antialias: false });
      g.destroy();
      return tex;
    }

    const s = 96;
    const cx = 48;
    const cy = 48;
    const g = new Graphics();

    if (id === 'material_green' || id === 'material_cursed') {
      const isCursed = id === 'material_cursed';
      g.poly([cx, 16, 74, 38, 66, 74, 30, 74, 22, 38])
        .fill({ color: isCursed ? 0xa855f7 : 0x22c55e })
        .stroke({ width: 6, color: INK });
      g.poly([cx, 24, 62, 40, cx, 56, 34, 40]).fill({ color: isCursed ? 0xf0abfc : 0x86efac, alpha: 0.72 });
    } else if (id === 'fruit_consumable') {
      g.circle(cx, cy + 4, 24).fill({ color: 0x84cc16 }).stroke({ width: 6, color: INK });
      g.circle(cx - 8, cy - 4, 6).fill({ color: 0xd9f99d });
      g.roundRect(cx - 3, 14, 6, 16, 3).fill({ color: 0x713f12 }).stroke({ width: 3, color: INK });
      g.ellipse(cx + 10, 22, 10, 5).fill({ color: 0x22c55e }).stroke({ width: 3, color: INK });
    } else if (id === 'loot_crate') {
      g.roundRect(16, 20, 64, 56, 8).fill({ color: 0xb45309 }).stroke({ width: 6, color: INK });
      g.rect(16, 42, 64, 12).fill({ color: 0xfacc15 }).stroke({ width: 4, color: INK });
      g.circle(cx, 48, 8).fill({ color: 0xfef08a }).stroke({ width: 3, color: INK });
    } else if (id === 'turret_entity') {
      g.roundRect(22, 54, 52, 22, 8).fill({ color: 0x475569 }).stroke({ width: 5, color: INK });
      g.circle(cx, 42, 20).fill({ color: 0x64748b }).stroke({ width: 6, color: INK });
      g.roundRect(48, 34, 34, 14, 4).fill({ color: 0x94a3b8 }).stroke({ width: 4, color: INK });
      g.circle(cx, 42, 7).fill({ color: 0x38bdf8 });
    } else if (id === 'landmine_entity') {
      g.ellipse(cx, 54, 30, 18).fill({ color: 0x374151 }).stroke({ width: 6, color: INK });
      g.circle(cx, 48, 10).fill({ color: 0xef4444 }).stroke({ width: 4, color: INK });
    } else if (id === 'cursed_tree') {
      g.roundRect(cx - 10, 52, 20, 32, 5).fill({ color: 0x2e1065 }).stroke({ width: 6, color: INK });
      g.circle(cx, 38, 28).fill({ color: 0x6b21a8 }).stroke({ width: 6, color: INK });
      g.circle(cx - 12, 34, 10).fill({ color: 0xe879f9, alpha: 0.6 });
    } else {
      g.circle(cx, cy, 22).fill({ color: 0x94a3b8 }).stroke({ width: 5, color: INK });
    }

    return this.bake(renderer, g, s);
  }

  private drawItemFallback(renderer: Renderer, key: string): Texture {
    const s = 96;
    const cx = 48;
    const cy = 48;
    const g = new Graphics();
    const hash = Array.from(key).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const palette = [0x38bdf8, 0x22c55e, 0xa855f7, 0xf59e0b, 0xf43f5e, 0x14b8a6];
    const color = palette[hash % palette.length];
    g.roundRect(18, 18, 60, 60, 14).fill({ color }).stroke({ width: 6, color: INK });
    g.circle(cx, cy, 14).fill({ color: 0xffffff, alpha: 0.35 });
    return this.bake(renderer, g, s);
  }

  public destroy(): void {
    for (const tex of this.fallbackTextures.values()) {
      tex.destroy(true);
    }
    this.fallbackTextures.clear();
    this.frameCache.clear();
    for (const sheet of this.loadedSheets) {
      sheet.destroy(false);
    }
    this.loadedSheets.length = 0;
    this.realTextures.clear();
    this.loaded = false;
  }
}

let sharedLoader: AssetLoader | null = null;

export function getSharedAssetLoader(): AssetLoader {
  if (!sharedLoader) {
    sharedLoader = new AssetLoader();
  }
  return sharedLoader;
}

import {
  Application,
  BitmapFont,
  BitmapText,
  Container,
  Graphics,
  Sprite,
  Text,
  Texture,
  TilingSprite,
} from 'pixi.js';
import type {
  BossId,
  CosmeticId,
  CosmeticSpec,
  DamageNumberEvent,
  EliteId,
  EnemyId,
  ParticleEvent,
  SimState,
} from '../sim/types';
import { AssetLoader } from './assetLoader';
import { PotatoRenderer } from './potatoRenderer';
import {
  ScreenVignetteOverlay,
  createCursedHaloTexture,
  createDropShadowTexture,
  createSoftGlowTexture,
} from './shaders';

const DAMAGE_FONT_NAME = 'BrotatoDamageFont';
let damageFontInstalled = false;

function ensureDamageFont(): void {
  if (damageFontInstalled) return;
  damageFontInstalled = true;
  try {
    BitmapFont.install({
      name: DAMAGE_FONT_NAME,
      style: {
        fontFamily: 'Impact, "Arial Black", "Trebuchet MS", sans-serif',
        fontSize: 28,
        fontWeight: '900',
        fill: '#ffffff',
        stroke: { color: '#111116', width: 5, join: 'round' },
      },
      chars: [
        ['0', '9'],
        ['A', 'Z'],
        ['a', 'z'],
        '+-!?.%,$: ',
      ],
    });
  } catch {
    damageFontInstalled = false;
  }
}

interface PooledParticle {
  active: boolean;
  sprite: Sprite;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  sizeStart: number;
  sizeEnd: number;
  color: number;
  drag: number;
  gravity: number;
}

interface PooledDamageText {
  active: boolean;
  text: BitmapText;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface DecalStamp {
  active: boolean;
  sprite: Sprite;
  age: number;
}

interface EnemyVisual {
  group: Container;
  aura: Sprite;
  sprite: Sprite;
  hpBg: Graphics;
  hpFill: Graphics;
  burnRing: Graphics;
}

export interface ArenaRendererSettings {
  screenShake: boolean;
  showFps: boolean;
}

const MAX_PARTICLES = 420;
const MAX_DAMAGE_TEXTS = 140;
const MAX_DECALS = 200;
const WALL_THICKNESS = 56;
const MICRO_HITSTOP_SEC = 0.025;

/**
 * 13-layer PixiJS v8 WebGL2 arena renderer for Brotato HD Remastered:
 * 1. Floor tiles  2. Outer walls  3. Persistent blood/slime decals  4. Ground drop shadows
 * 5. Spawn red-X & boss telegraphs/hazards  6. Pickups  7. Structures (turrets/mines)
 * 8. Enemies/Elites/Bosses (4-frame anim + batched cursed halos + HP bars)
 * 9. Player potato (cosmetics/pets/weapons/shield)  10. Projectiles & trails
 * 11. Explosions/lightning/slash VFX/particles  12. Pooled BitmapText damage numbers
 * 13. Screen-space low-HP vignette, boss warning flash, optional FPS/entity overlay.
 */
export class ArenaRenderer {
  private app: Application | null = null;
  private host: HTMLElement | null = null;
  private canvasEl: HTMLCanvasElement | null = null;
  private loader: AssetLoader | null = null;
  private destroyed = false;
  private readonly handleContextLost = (e: Event): void => {
    e.preventDefault();
  };
  private readonly handleContextRestored = (): void => {
    if (this.app && !this.destroyed) {
      this.app.renderer.resetState?.();
    }
  };

  // World root transformed by camera + shake
  private readonly world = new Container();

  // 13 ordered rendering layers
  private readonly layerFloor = new Container();
  private readonly layerWalls = new Container();
  private readonly layerDecals = new Container();
  private readonly layerShadows = new Container();
  private readonly layerTelegraphs = new Container();
  private readonly layerPickups = new Container();
  private readonly layerStructures = new Container();
  private readonly layerEnemyAuras = new Container();
  private readonly layerEnemies = new Container();
  private readonly layerPlayer = new Container();
  private readonly layerProjectiles = new Container();
  private readonly layerVfx = new Container();
  private readonly layerDamageText = new Container();
  private readonly layerScreenOverlay = new Container();

  // Floor & wall tiling sprites
  private floorTile: TilingSprite | null = null;
  private wallTop: TilingSprite | null = null;
  private wallBottom: TilingSprite | null = null;
  private wallLeft: TilingSprite | null = null;
  private wallRight: TilingSprite | null = null;
  private wallBorderGfx = new Graphics();

  // Dynamic Graphics layers cleared & rebuilt each frame (ultra-fast in PixiJS v8)
  private telegraphsGfx = new Graphics();
  private projectilesGfx = new Graphics();
  private vfxGfx = new Graphics();

  // Shared GPU textures generated once
  private haloTex: Texture = Texture.WHITE;
  private shadowTex: Texture = Texture.WHITE;
  private particleTex: Texture = Texture.WHITE;
  private decalTex: Texture = Texture.WHITE;

  // Pools
  private readonly shadowPool: Sprite[] = [];
  private readonly pickupPool: Array<{ aura: Sprite; sprite: Sprite }> = [];
  private readonly structurePool: Array<{ aura: Sprite; sprite: Sprite; pulse: Graphics }> = [];
  private readonly enemyPool: EnemyVisual[] = [];
  private readonly particles: PooledParticle[] = [];
  private readonly damageTexts: PooledDamageText[] = [];
  private readonly decals: DecalStamp[] = [];
  private decalCursor = 0;

  // Hero renderer & overlay
  private potato: PotatoRenderer | null = null;
  private vignette: ScreenVignetteOverlay | null = null;
  private fpsText: Text | null = null;
  private fpsBg: Graphics | null = null;

  // Camera & smoothing state
  private viewW = 1280;
  private viewH = 720;
  private camX = 1200;
  private camY = 800;
  private camInitialized = false;
  private screenPlayerX = 640;
  private screenPlayerY = 360;

  // Shake & micro-hitstop state
  private shakeMag = 0;
  private shakeVelX = 0;
  private shakeVelY = 0;
  private shakeOffX = 0;
  private shakeOffY = 0;
  private hitstopVisualTimer = 0;

  // Interpolation cache (entity uid -> previous tick position)
  private lastTickCount = -1;
  private lastWaveSeen = -1;
  private lastBossCount = 0;
  private lastRealTexCount = 0;
  private readonly prevPos = new Map<number, { x: number; y: number }>();
  private readonly currPos = new Map<number, { x: number; y: number }>();
  private prevPlayerX = 1200;
  private prevPlayerY = 800;
  private currPlayerX = 1200;
  private currPlayerY = 800;

  // Settings & telemetry
  private settings: ArenaRendererSettings = { screenShake: true, showFps: false };
  private cosmeticSpecs: Partial<Record<CosmeticId, CosmeticSpec>> = {};
  private fpsSmooth = 60;
  private fpsRefreshTimer = 0;
  private lastEntityCount = 0;
  private animTime = 0;

  public setCosmeticSpecs(specs?: Partial<Record<CosmeticId, CosmeticSpec>>): void {
    this.cosmeticSpecs = specs ?? {};
    this.potato?.setCosmeticSpecs(this.cosmeticSpecs);
  }

  public async mount(container: HTMLElement): Promise<void> {
    if (this.app) return;
    this.host = container;
    this.destroyed = false;

    const width = Math.max(320, container.clientWidth || window.innerWidth || 1280);
    const height = Math.max(240, container.clientHeight || window.innerHeight || 720);
    this.viewW = width;
    this.viewH = height;

    const app = new Application();
    await app.init({
      width,
      height,
      backgroundColor: 0x0b0d12,
      antialias: true,
      preference: 'webgl',
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });

    if (this.destroyed) {
      app.destroy(true, { children: true });
      return;
    }

    this.app = app;
    const canvas = app.canvas as HTMLCanvasElement;
    this.canvasEl = canvas;
    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(canvas);

    ensureDamageFont();

    // Build shared procedural textures on this WebGL context
    this.haloTex = createCursedHaloTexture(app.renderer, 128);
    this.shadowTex = createDropShadowTexture(app.renderer, 96, 44);
    this.particleTex = createSoftGlowTexture(app.renderer, 32, 0xffffff);
    this.decalTex = this.createDecalTexture(app.renderer);

    this.loader = new AssetLoader();
    await this.loader.load(app.renderer);
    if (this.destroyed) return;
    this.lastRealTexCount = this.loader.getRealTextureCount();

    // Wire 13-layer hierarchy
    this.layerTelegraphs.addChild(this.telegraphsGfx);
    this.layerProjectiles.addChild(this.projectilesGfx);
    this.layerVfx.addChild(this.vfxGfx);

    this.world.addChild(
      this.layerFloor,
      this.layerWalls,
      this.layerDecals,
      this.layerShadows,
      this.layerTelegraphs,
      this.layerPickups,
      this.layerStructures,
      this.layerEnemyAuras,
      this.layerEnemies,
      this.layerPlayer,
      this.layerProjectiles,
      this.layerVfx,
      this.layerDamageText
    );

    this.vignette = new ScreenVignetteOverlay(app.renderer);
    this.vignette.resize(width, height);
    this.layerScreenOverlay.addChild(this.vignette.container);

    // Optional FPS / entity overlay chip
    this.fpsBg = new Graphics();
    this.fpsBg.visible = this.settings.showFps;
    this.fpsText = new Text({
      text: 'FPS: 60 | ENT: 0',
      style: {
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: 12,
        fontWeight: '700',
        fill: '#e2e8f0',
      },
    });
    this.fpsText.position.set(16, 12);
    this.fpsText.visible = this.settings.showFps;
    this.layerScreenOverlay.addChild(this.fpsBg, this.fpsText);

    app.stage.addChild(this.world, this.layerScreenOverlay);

    // Initialize floor & walls at default Brotato arena size (updated dynamically from sim)
    this.buildArenaGeometry(2400, 1600);

    // Initialize player potato renderer
    this.potato = new PotatoRenderer(app.renderer, this.cosmeticSpecs);
    this.layerPlayer.addChild(this.potato.container);

    // Pre-allocate object pools (zero GC during intense late waves!)
    this.initPools();
  }

  private createDecalTexture(renderer: Application['renderer']): Texture {
    const g = new Graphics();
    g.circle(24, 24, 18).fill({ color: 0xffffff, alpha: 0.72 });
    g.circle(14, 18, 7).fill({ color: 0xffffff, alpha: 0.55 });
    g.circle(35, 29, 6).fill({ color: 0xffffff, alpha: 0.5 });
    g.circle(27, 11, 5).fill({ color: 0xffffff, alpha: 0.42 });
    const tex = renderer.generateTexture({ target: g, resolution: 1, antialias: true });
    g.destroy();
    return tex;
  }

  private buildArenaGeometry(arenaW: number, arenaH: number): void {
    if (!this.loader) return;
    const groundTex = this.loader.getPropTexture('ground_tile');
    const wallTex = this.loader.getPropTexture('wall_tile');

    this.layerFloor.removeChildren();
    this.layerWalls.removeChildren();

    this.floorTile = new TilingSprite({
      texture: groundTex,
      width: arenaW,
      height: arenaH,
    });
    // Scale slightly so 512px 4K tiles look lush and rich across 2400x1600
    const groundScale = groundTex.width >= 384 ? 0.5 : 1;
    this.floorTile.tileScale.set(groundScale, groundScale);
    this.layerFloor.addChild(this.floorTile);

    // Outer metallic/alien border walls
    this.wallTop = new TilingSprite({
      texture: wallTex,
      width: arenaW + WALL_THICKNESS * 2,
      height: WALL_THICKNESS,
    });
    this.wallTop.position.set(-WALL_THICKNESS, -WALL_THICKNESS);

    this.wallBottom = new TilingSprite({
      texture: wallTex,
      width: arenaW + WALL_THICKNESS * 2,
      height: WALL_THICKNESS,
    });
    this.wallBottom.position.set(-WALL_THICKNESS, arenaH);

    this.wallLeft = new TilingSprite({
      texture: wallTex,
      width: WALL_THICKNESS,
      height: arenaH,
    });
    this.wallLeft.position.set(-WALL_THICKNESS, 0);

    this.wallRight = new TilingSprite({
      texture: wallTex,
      width: WALL_THICKNESS,
      height: arenaH,
    });
    this.wallRight.position.set(arenaW, 0);

    const wallScale = wallTex.width >= 256 ? 0.25 : wallTex.width >= 128 ? 0.5 : 1;
    for (const w of [this.wallTop, this.wallBottom, this.wallLeft, this.wallRight]) {
      w.tileScale.set(wallScale, wallScale);
      w.tint = 0x8f8899;
    }

    // Thick hand-inked inner border rim for crystal-clear arena readability
    this.wallBorderGfx.clear();
    this.wallBorderGfx
      .rect(0, 0, arenaW, arenaH)
      .stroke({ width: 10, color: 0x111116, alpha: 0.95 });
    this.wallBorderGfx
      .rect(5, 5, arenaW - 10, arenaH - 10)
      .stroke({ width: 3, color: 0x4c4456, alpha: 0.55 });

    this.layerWalls.addChild(
      this.wallTop,
      this.wallBottom,
      this.wallLeft,
      this.wallRight,
      this.wallBorderGfx
    );
  }

  private initPools(): void {
    for (let i = 0; i < MAX_DECALS; i++) {
      const sprite = new Sprite(this.decalTex);
      sprite.anchor.set(0.5);
      sprite.visible = false;
      this.layerDecals.addChild(sprite);
      this.decals.push({ active: false, sprite, age: 0 });
    }

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const sprite = new Sprite(this.particleTex);
      sprite.anchor.set(0.5);
      sprite.visible = false;
      this.layerVfx.addChild(sprite);
      this.particles.push({
        active: false,
        sprite,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        sizeStart: 8,
        sizeEnd: 2,
        color: 0xffffff,
        drag: 0.92,
        gravity: 0,
      });
    }

    for (let i = 0; i < MAX_DAMAGE_TEXTS; i++) {
      const text = new BitmapText({
        text: '',
        style: {
          fontFamily: damageFontInstalled ? DAMAGE_FONT_NAME : 'Arial Black, sans-serif',
          fontSize: 28,
        },
      });
      text.anchor.set(0.5);
      text.visible = false;
      this.layerDamageText.addChild(text);
      this.damageTexts.push({
        active: false,
        text,
        x: 0,
        y: 0,
        vx: 0,
        vy: -60,
        life: 0,
        maxLife: 0.6,
        baseScale: 1,
      });
    }
  }

  public resize(w: number, h: number): void {
    const nw = Math.max(1, Math.floor(w));
    const nh = Math.max(1, Math.floor(h));
    this.viewW = nw;
    this.viewH = nh;
    if (this.app) {
      this.app.renderer.resize(nw, nh);
    }
    this.vignette?.resize(nw, nh);
  }

  public setSettings(opts: Partial<ArenaRendererSettings>): void {
    this.settings = { ...this.settings, ...opts };
    if (this.fpsText) this.fpsText.visible = this.settings.showFps;
    if (this.fpsBg) this.fpsBg.visible = this.settings.showFps;
    if (!this.settings.screenShake) {
      this.shakeMag = 0;
      this.shakeOffX = 0;
      this.shakeOffY = 0;
    }
  }

  public getScreenPlayerPos(): { x: number; y: number } {
    return { x: this.screenPlayerX, y: this.screenPlayerY };
  }

  public getStats(): { fps: number; entities: number } {
    return { fps: Math.round(this.fpsSmooth), entities: this.lastEntityCount };
  }

  public ingestParticles(events: ParticleEvent[]): void {
    for (let i = 0; i < events.length; i++) {
      this.spawnParticleEvent(events[i]);
    }
  }

  public ingestDamageNumbers(events: DamageNumberEvent[]): void {
    for (let i = 0; i < events.length; i++) {
      this.spawnDamageNumber(events[i]);
    }
  }

  private getShadow(idx: number): Sprite {
    while (this.shadowPool.length <= idx) {
      const s = new Sprite(this.shadowTex);
      s.anchor.set(0.5);
      s.visible = false;
      this.layerShadows.addChild(s);
      this.shadowPool.push(s);
    }
    return this.shadowPool[idx];
  }

  private getPickupVisual(idx: number): { aura: Sprite; sprite: Sprite } {
    while (this.pickupPool.length <= idx) {
      const aura = new Sprite(this.haloTex);
      aura.anchor.set(0.5);
      aura.blendMode = 'add';
      aura.visible = false;

      const sprite = new Sprite();
      sprite.anchor.set(0.5);
      sprite.visible = false;

      this.layerPickups.addChild(aura, sprite);
      this.pickupPool.push({ aura, sprite });
    }
    return this.pickupPool[idx];
  }

  private getStructureVisual(idx: number): { aura: Sprite; sprite: Sprite; pulse: Graphics } {
    while (this.structurePool.length <= idx) {
      const aura = new Sprite(this.haloTex);
      aura.anchor.set(0.5);
      aura.blendMode = 'add';
      aura.visible = false;

      const pulse = new Graphics();
      pulse.visible = false;

      const sprite = new Sprite();
      sprite.anchor.set(0.5);
      sprite.visible = false;

      this.layerStructures.addChild(aura, pulse, sprite);
      this.structurePool.push({ aura, sprite, pulse });
    }
    return this.structurePool[idx];
  }

  private getEnemyVisual(idx: number): EnemyVisual {
    while (this.enemyPool.length <= idx) {
      const aura = new Sprite(this.haloTex);
      aura.anchor.set(0.5);
      aura.blendMode = 'add';
      aura.visible = false;
      this.layerEnemyAuras.addChild(aura);

      const group = new Container();
      group.visible = false;

      const burnRing = new Graphics();
      const sprite = new Sprite();
      sprite.anchor.set(0.5, 0.6);

      const hpBg = new Graphics();
      hpBg.visible = false;
      const hpFill = new Graphics();
      hpFill.visible = false;

      group.addChild(burnRing, sprite, hpBg, hpFill);
      this.layerEnemies.addChild(group);
      this.enemyPool.push({ group, aura, sprite, hpBg, hpFill, burnRing });
    }
    return this.enemyPool[idx];
  }

  private stampDecal(x: number, y: number, color: number, scale: number, alpha: number): void {
    const decal = this.decals[this.decalCursor];
    this.decalCursor = (this.decalCursor + 1) % MAX_DECALS;
    decal.active = true;
    decal.age = 0;
    decal.sprite.visible = true;
    decal.sprite.position.set(x, y);
    decal.sprite.rotation = Math.random() * Math.PI * 2;
    decal.sprite.scale.set(scale * (0.75 + Math.random() * 0.55));
    decal.sprite.tint = color;
    decal.sprite.alpha = alpha;
  }

  private clearDecals(): void {
    for (let i = 0; i < this.decals.length; i++) {
      this.decals[i].active = false;
      this.decals[i].sprite.visible = false;
    }
    this.decalCursor = 0;
  }

  private spawnParticleEvent(ev: ParticleEvent): void {
    if (ev.kind === 'blood') {
      this.stampDecal(ev.x, ev.y, ev.color || 0x4c1028, (ev.size ?? 14) / 22, 0.42);
    } else if (ev.kind === 'explosion') {
      this.stampDecal(ev.x, ev.y, 0x161217, (ev.size ?? 44) / 30, 0.45);
      if (this.settings.screenShake) {
        this.shakeMag = Math.min(22, Math.max(this.shakeMag, 9));
      }
    } else if (ev.kind === 'curse' && Math.random() < 0.35) {
      this.stampDecal(ev.x, ev.y, 0x581c87, 0.7, 0.25);
    }

    const count = Math.min(18, ev.count ?? (ev.kind === 'explosion' ? 14 : ev.kind === 'crit' ? 7 : 4));
    let spawned = 0;

    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;

      const baseAngle = ev.angle ?? Math.random() * Math.PI * 2;
      const spread = ev.spread ?? Math.PI * 2;
      const angle = baseAngle + (Math.random() - 0.5) * spread;
      const speedBase =
        ev.kind === 'explosion' ? 140 + Math.random() * 240 :
        ev.kind === 'crit' ? 110 + Math.random() * 190 :
        ev.kind === 'heal' || ev.kind === 'curse' ? 40 + Math.random() * 75 :
        ev.kind === 'dust' ? 25 + Math.random() * 55 :
        70 + Math.random() * 140;

      p.x = ev.x + (Math.random() - 0.5) * 6;
      p.y = ev.y + (Math.random() - 0.5) * 6;
      p.vx = (ev.vx ?? 0) * 0.4 + Math.cos(angle) * speedBase;
      p.vy = (ev.vy ?? 0) * 0.4 + Math.sin(angle) * speedBase - (ev.kind === 'heal' ? 50 : 0);
      p.maxLife = (ev.life ?? (ev.kind === 'explosion' ? 0.48 : ev.kind === 'smoke' ? 0.65 : 0.32)) * (0.7 + Math.random() * 0.5);
      p.life = p.maxLife;
      p.color = ev.color;
      p.sizeStart = (ev.size ?? (ev.kind === 'explosion' ? 16 : ev.kind === 'smoke' ? 14 : 7)) * (0.75 + Math.random() * 0.5);
      p.sizeEnd = ev.kind === 'smoke' ? p.sizeStart * 1.9 : 1;
      p.drag = ev.kind === 'dust' || ev.kind === 'smoke' ? 0.94 : 0.89;
      p.gravity = ev.kind === 'blood' || ev.kind === 'coin' ? 280 : ev.kind === 'heal' ? -70 : 0;

      p.sprite.tint = p.color;
      p.sprite.blendMode =
        ev.kind === 'explosion' || ev.kind === 'crit' || ev.kind === 'lightning' || ev.kind === 'curse' || ev.kind === 'muzzle'
          ? 'add'
          : 'normal';
      p.sprite.visible = true;
      p.sprite.position.set(p.x, p.y);
      p.sprite.alpha = 1;
      p.sprite.scale.set(p.sizeStart / 16);
      spawned++;
    }
  }

  private spawnDamageNumber(ev: DamageNumberEvent): void {
    let slot: PooledDamageText | null = null;
    for (let i = 0; i < this.damageTexts.length; i++) {
      if (!this.damageTexts[i].active) {
        slot = this.damageTexts[i];
        break;
      }
    }
    if (!slot) {
      // Recycle oldest shortest-remaining slot
      let bestLife = Infinity;
      for (let i = 0; i < this.damageTexts.length; i++) {
        if (this.damageTexts[i].life < bestLife) {
          bestLife = this.damageTexts[i].life;
          slot = this.damageTexts[i];
        }
      }
    }
    if (!slot) return;

    const label =
      ev.text ??
      (ev.kind === 'dodge' ? 'DODGE' :
       ev.kind === 'heal' ? `+${Math.round(ev.value)}` :
       ev.kind === 'gold' ? `+${Math.round(ev.value)}` :
       ev.kind === 'crit' ? `${Math.round(ev.value)}!` :
       `${Math.round(ev.value)}`);

    let tint = 0xffffff;
    let baseScale = 0.78;
    if (ev.kind === 'crit') {
      tint = 0xfef08a;
      baseScale = 1.18;
    } else if (ev.kind === 'heal') {
      tint = 0x4ade80;
      baseScale = 0.85;
    } else if (ev.kind === 'dodge') {
      tint = 0x38bdf8;
      baseScale = 0.92;
    } else if (ev.kind === 'burn') {
      tint = 0xf97316;
      baseScale = 0.74;
    } else if (ev.kind === 'curse') {
      tint = 0xd8b4fe;
      baseScale = 0.95;
    } else if (ev.kind === 'gold') {
      tint = 0xfacc15;
      baseScale = 0.8;
    } else if (ev.kind === 'player_hit') {
      tint = 0xf43f5e;
      baseScale = 1.08;
    }

    slot.active = true;
    slot.x = ev.x + (Math.random() - 0.5) * 18;
    slot.y = ev.y - 16 + (Math.random() - 0.5) * 8;
    slot.vx = (Math.random() - 0.5) * 42;
    slot.vy = ev.kind === 'crit' ? -105 : -76;
    slot.maxLife = ev.life ?? (ev.kind === 'crit' ? 0.72 : 0.54);
    slot.life = slot.maxLife;
    slot.baseScale = baseScale;

    slot.text.text = label;
    slot.text.tint = tint;
    slot.text.alpha = 1;
    slot.text.scale.set(baseScale * 1.25);
    slot.text.position.set(slot.x, slot.y);
    slot.text.visible = true;
  }

  private captureTickPositions(sim: SimState): void {
    this.prevPlayerX = this.currPlayerX;
    this.prevPlayerY = this.currPlayerY;
    this.currPlayerX = sim.player.x;
    this.currPlayerY = sim.player.y;

    this.prevPos.clear();
    for (const [uid, p] of this.currPos) {
      this.prevPos.set(uid, p);
    }
    this.currPos.clear();
    for (let i = 0; i < sim.enemies.length; i++) {
      const e = sim.enemies[i];
      this.currPos.set(e.uid, { x: e.x, y: e.y });
    }
    for (let i = 0; i < sim.pickups.length; i++) {
      const pk = sim.pickups[i];
      this.currPos.set(pk.uid, { x: pk.x, y: pk.y });
    }
  }

  public render(sim: SimState, alpha: number, dtRaw: number): void {
    if (!this.app || !this.loader || this.destroyed) return;
    const dt = Math.min(0.05, Math.max(0.001, dtRaw));
    this.animTime += dt;

    // Hot-swap floor/wall textures if real 4K atlases finished loading mid-startup
    const realCount = this.loader.getRealTextureCount();
    if (realCount !== this.lastRealTexCount) {
      this.lastRealTexCount = realCount;
      this.buildArenaGeometry(sim.arenaWidth, sim.arenaHeight);
    }

    // Clear persistent decals cleanly on new wave / restart
    if (sim.wave !== this.lastWaveSeen) {
      this.lastWaveSeen = sim.wave;
      this.clearDecals();
      this.prevPos.clear();
      this.currPos.clear();
      this.currPlayerX = sim.player.x;
      this.currPlayerY = sim.player.y;
      this.prevPlayerX = sim.player.x;
      this.prevPlayerY = sim.player.y;
    }

    // Track boss arrivals for dramatic purple warning flash
    let bossCount = 0;
    for (let i = 0; i < sim.enemies.length; i++) {
      if (sim.enemies[i].kind === 'boss') bossCount++;
    }
    if (bossCount > this.lastBossCount) {
      this.vignette?.triggerBossWarning(1.7);
      if (this.settings.screenShake) {
        this.shakeMag = Math.max(this.shakeMag, 14);
      }
    }
    this.lastBossCount = bossCount;

    // Snapshot entity positions whenever sim advances a tick (enables silky alpha interpolation)
    if (sim.tickCount !== this.lastTickCount) {
      this.lastTickCount = sim.tickCount;
      this.captureTickPositions(sim);
    }

    // Drain any queued particle / damage events directly if caller hasn't drained them
    if (sim.particleQueue.length > 0) {
      for (let i = 0; i < sim.particleQueue.length; i++) {
        this.spawnParticleEvent(sim.particleQueue[i]);
      }
      sim.particleQueue.length = 0;
    }
    if (sim.damageNumberQueue.length > 0) {
      for (let i = 0; i < sim.damageNumberQueue.length; i++) {
        const d = sim.damageNumberQueue[i];
        this.spawnDamageNumber(d);
        // 25ms visual micro-hitstop on elite/boss crits
        if (d.kind === 'crit' && bossCount > 0 && d.value >= 40) {
          this.hitstopVisualTimer = MICRO_HITSTOP_SEC;
        }
      }
      sim.damageNumberQueue.length = 0;
    }

    // Check if simulation is visually frozen for 25ms micro-hitstop
    let renderDt = dt;
    if (this.hitstopVisualTimer > 0) {
      this.hitstopVisualTimer = Math.max(0, this.hitstopVisualTimer - dt);
      renderDt = dt * 0.12;
    }

    const t = Math.max(0, Math.min(1, alpha));
    const px = this.prevPlayerX + (sim.player.x - this.prevPlayerX) * t;
    const py = this.prevPlayerY + (sim.player.y - this.prevPlayerY) * t;

    // Clamped smooth camera follow
    this.updateCamera(px, py, sim.arenaWidth, sim.arenaHeight, sim.screenShake, renderDt);

    // Shadow pool cursor
    let shadowIdx = 0;

    // Player shadow
    const pShadow = this.getShadow(shadowIdx++);
    pShadow.visible = true;
    pShadow.position.set(px, py + sim.player.radius * 0.95);
    pShadow.scale.set((sim.player.radius * 2.5) / 96, (sim.player.radius * 1.1) / 44);
    pShadow.alpha = 0.72;

    // Layer 5: Telegraphs & ground hazards
    this.renderTelegraphsAndHazards(sim);

    // Layer 6: Pickups
    this.renderPickups(sim, t, shadowIdx);
    shadowIdx += sim.pickups.length;

    // Layer 7: Structures (turrets & landmines)
    this.renderStructures(sim, shadowIdx);
    shadowIdx += sim.structures.length;

    // Layer 8: Enemies / Elites / Bosses / Trees
    shadowIdx = this.renderEnemies(sim, t, shadowIdx);

    // Hide remaining shadows
    for (let i = shadowIdx; i < this.shadowPool.length; i++) {
      this.shadowPool[i].visible = false;
    }

    // Layer 9: Player potato hero
    this.potato?.updateFromPlayer(sim.player, this.loader, this.animTime, renderDt, px, py);

    // Layer 10: Projectiles & trails
    this.renderProjectiles(sim);

    // Layer 11: Dynamic VFX (explosions/shockwaves/lightning arcs) + particle pool
    this.renderVfxAndParticles(sim, renderDt);

    // Layer 12: Pooled floating damage numbers
    this.updateDamageTexts(renderDt);

    // Layer 13: Low-HP pulsing red vignette + Boss warning flash + FPS overlay
    const hpRatio = sim.player.maxHp > 0 ? sim.player.hp / sim.player.maxHp : 1;
    this.vignette?.update(hpRatio, this.animTime, dt);

    // Record player screen coordinates for InputManager manual aim
    this.screenPlayerX = this.world.position.x + px;
    this.screenPlayerY = this.world.position.y + py;

    // Optional FPS / entity overlay readout
    this.lastEntityCount =
      1 + sim.enemies.length + sim.projectiles.length + sim.pickups.length + sim.structures.length;
    const instFps = 1 / Math.max(0.001, dt);
    this.fpsSmooth = this.fpsSmooth * 0.9 + instFps * 0.1;
    this.fpsRefreshTimer += dt;
    if (this.settings.showFps && this.fpsRefreshTimer >= 0.15 && this.fpsText && this.fpsBg) {
      this.fpsRefreshTimer = 0;
      const msg = `FPS ${Math.round(this.fpsSmooth)} | ENT ${this.lastEntityCount} | E:${sim.enemies.length} P:${sim.projectiles.length}`;
      this.fpsText.text = msg;
      this.fpsBg.clear();
      this.fpsBg
        .roundRect(10, 8, this.fpsText.width + 14, 24, 6)
        .fill({ color: 0x0b0d12, alpha: 0.72 })
        .stroke({ width: 2, color: 0x334155 });
    }
  }

  private updateCamera(
    px: number,
    py: number,
    arenaW: number,
    arenaH: number,
    simShake: number,
    dt: number
  ): void {
    const padX = WALL_THICKNESS + 24;
    const padY = WALL_THICKNESS + 24;
    const totalW = arenaW + padX * 2;
    const totalH = arenaH + padY * 2;

    let targetX = px;
    let targetY = py;

    if (this.viewW >= totalW) {
      targetX = arenaW / 2;
    } else {
      const halfW = this.viewW / 2;
      targetX = Math.max(halfW - padX, Math.min(arenaW + padX - halfW, targetX));
    }

    if (this.viewH >= totalH) {
      targetY = arenaH / 2;
    } else {
      const halfH = this.viewH / 2;
      targetY = Math.max(halfH - padY, Math.min(arenaH + padY - halfH, targetY));
    }

    if (!this.camInitialized) {
      this.camX = targetX;
      this.camY = targetY;
      this.camInitialized = true;
    } else {
      const smooth = 1 - Math.exp(-dt * 9.5);
      this.camX += (targetX - this.camX) * smooth;
      this.camY += (targetY - this.camY) * smooth;
    }

    // Damped spring screen shake
    if (this.settings.screenShake) {
      this.shakeMag = Math.max(this.shakeMag, simShake * 11);
      if (this.shakeMag > 0.15) {
        const kickX = (Math.random() * 2 - 1) * this.shakeMag;
        const kickY = (Math.random() * 2 - 1) * this.shakeMag;
        this.shakeVelX += (kickX - this.shakeOffX) * 42 * dt;
        this.shakeVelY += (kickY - this.shakeOffY) * 42 * dt;
        this.shakeVelX *= Math.pow(0.08, dt);
        this.shakeVelY *= Math.pow(0.08, dt);
        this.shakeOffX += this.shakeVelX * dt * 28;
        this.shakeOffY += this.shakeVelY * dt * 28;
        this.shakeMag *= Math.pow(0.015, dt);
      } else {
        this.shakeMag = 0;
        this.shakeOffX *= 0.6;
        this.shakeOffY *= 0.6;
      }
    } else {
      this.shakeOffX = 0;
      this.shakeOffY = 0;
    }

    this.world.position.set(
      Math.round(this.viewW / 2 - this.camX + this.shakeOffX),
      Math.round(this.viewH / 2 - this.camY + this.shakeOffY)
    );
  }

  private renderTelegraphsAndHazards(sim: SimState): void {
    const g = this.telegraphsGfx;
    g.clear();

    // Red X pulsing spawn indicators
    for (let i = 0; i < sim.spawnIndicators.length; i++) {
      const s = sim.spawnIndicators[i];
      const pct = 1 - Math.max(0, s.timer / Math.max(0.05, s.maxTimer));
      const pulse = 0.72 + 0.28 * Math.sin(this.animTime * 22 + s.uid);
      const half = Math.max(12, s.radius * (0.85 + pct * 0.25));
      const col = s.cursed ? 0xc084fc : s.kind === 'boss' || s.kind === 'elite' ? 0xfb7185 : 0xef4444;
      const w = s.kind === 'boss' ? 9 : s.kind === 'elite' ? 7 : 5;

      // Ground ring under X
      g.circle(s.x, s.y, half * 1.15).stroke({ width: 2.5, color: col, alpha: 0.35 + pct * 0.4 });
      // Crisp black-inked red X
      g.moveTo(s.x - half, s.y - half).lineTo(s.x + half, s.y + half).stroke({ width: w + 4, color: 0x111116, alpha: 0.7 * pulse, cap: 'round' });
      g.moveTo(s.x + half, s.y - half).lineTo(s.x - half, s.y + half).stroke({ width: w + 4, color: 0x111116, alpha: 0.7 * pulse, cap: 'round' });
      g.moveTo(s.x - half, s.y - half).lineTo(s.x + half, s.y + half).stroke({ width: w, color: col, alpha: (0.65 + pct * 0.35) * pulse, cap: 'round' });
      g.moveTo(s.x + half, s.y - half).lineTo(s.x - half, s.y + half).stroke({ width: w, color: col, alpha: (0.65 + pct * 0.35) * pulse, cap: 'round' });
    }

    // Hazards: boss telegraphs, acid pools, fire pools, tentacle slams
    for (let i = 0; i < sim.hazards.length; i++) {
      const h = sim.hazards[i];
      const pct = 1 - Math.max(0, h.timer / Math.max(0.05, h.maxTimer));

      if (h.kind === 'telegraph_circle') {
        const col = h.color ?? 0xef4444;
        g.circle(h.x, h.y, h.radius).fill({ color: col, alpha: 0.14 + pct * 0.2 }).stroke({ width: 4, color: col, alpha: 0.85 });
        g.circle(h.x, h.y, h.radius * pct).fill({ color: col, alpha: 0.2 });
      } else if (h.kind === 'telegraph_line') {
        const ang = h.angle ?? 0;
        const len = h.radius;
        const halfW = (h.width ?? 36) / 2;
        const nx = -Math.sin(ang) * halfW;
        const ny = Math.cos(ang) * halfW;
        const ex = h.targetX ?? h.x + Math.cos(ang) * len;
        const ey = h.targetY ?? h.y + Math.sin(ang) * len;
        const col = h.color ?? 0xef4444;
        g.poly([
          h.x + nx, h.y + ny,
          ex + nx, ey + ny,
          ex - nx, ey - ny,
          h.x - nx, h.y - ny,
        ]).fill({ color: col, alpha: 0.2 + pct * 0.22 }).stroke({ width: 3, color: col, alpha: 0.85 });
      } else if (h.kind === 'acid_pool') {
        const alpha = Math.min(1, h.timer * 1.4) * 0.55;
        g.circle(h.x, h.y, h.radius).fill({ color: 0x65a30d, alpha }).stroke({ width: 4, color: 0xbef264, alpha: alpha * 0.9 });
      } else if (h.kind === 'fire_pool') {
        const alpha = Math.min(1, h.timer * 1.4) * 0.55;
        g.circle(h.x, h.y, h.radius).fill({ color: 0xea580c, alpha }).stroke({ width: 4, color: 0xfde047, alpha: alpha * 0.9 });
      } else if (h.kind === 'tentacle_slam') {
        const col = h.color ?? 0xa855f7;
        g.circle(h.x, h.y, h.radius).fill({ color: col, alpha: 0.28 * (1 - pct * 0.5) }).stroke({ width: 5, color: 0xf0abfc, alpha: 0.85 * (1 - pct) });
      }
    }
  }

  private renderPickups(sim: SimState, t: number, shadowStart: number): void {
    const loader = this.loader!;
    const pickups = sim.pickups;

    for (let i = 0; i < pickups.length; i++) {
      const pk = pickups[i];
      const prev = this.prevPos.get(pk.uid);
      const px = prev ? prev.x + (pk.x - prev.x) * t : pk.x;
      const py = prev ? prev.y + (pk.y - prev.y) * t : pk.y;
      const bob = Math.sin(this.animTime * 4.5 + pk.bobPhase) * 3;

      const vis = this.getPickupVisual(i);
      let tex = loader.getPropTexture('material_green');
      let size = 22;
      let isCursed = Boolean(pk.cursed || pk.kind === 'material_cursed');

      if (pk.kind === 'material_cursed') {
        tex = loader.getPropTexture('material_cursed');
        size = 26;
        isCursed = true;
      } else if (pk.kind === 'fruit') {
        tex = loader.getPropTexture('fruit_consumable');
        size = 30;
      } else if (pk.kind === 'crate' || pk.kind === 'elite_crate') {
        tex = loader.getPropTexture('loot_crate');
        size = pk.kind === 'elite_crate' ? 40 : 34;
      } else if (pk.kind === 'gold_bag') {
        tex = loader.getPropTexture('material_green');
        size = 28;
      }

      const scale = size / Math.max(1, tex.width);
      vis.sprite.texture = tex;
      vis.sprite.position.set(px, py + bob);
      vis.sprite.scale.set(scale);
      vis.sprite.tint =
        pk.kind === 'elite_crate' ? 0xfda4af :
        pk.kind === 'gold_bag' ? 0xfacc15 : 0xffffff;
      vis.sprite.visible = true;

      if (isCursed || pk.kind === 'elite_crate' || pk.kind === 'crate') {
        vis.aura.position.set(px, py + bob);
        vis.aura.scale.set(isCursed ? 0.36 + Math.sin(this.animTime * 7 + i) * 0.05 : 0.44);
        vis.aura.tint = isCursed ? 0xc084fc : pk.kind === 'elite_crate' ? 0xf43f5e : 0xfacc15;
        vis.aura.alpha = isCursed ? 0.62 : 0.42;
        vis.aura.visible = true;
      } else {
        vis.aura.visible = false;
      }

      const sh = this.getShadow(shadowStart + i);
      sh.visible = true;
      sh.position.set(px, py + size * 0.38);
      sh.scale.set((size * 0.9) / 96, (size * 0.42) / 44);
      sh.alpha = 0.5;
    }

    for (let i = pickups.length; i < this.pickupPool.length; i++) {
      this.pickupPool[i].sprite.visible = false;
      this.pickupPool[i].aura.visible = false;
    }
  }

  private renderStructures(sim: SimState, shadowStart: number): void {
    const loader = this.loader!;
    const structs = sim.structures;

    for (let i = 0; i < structs.length; i++) {
      const st = structs[i];
      const vis = this.getStructureVisual(i);
      const isMine = st.kind === 'landmine';
      const tex = loader.getPropTexture(isMine ? 'landmine_entity' : 'turret_entity');
      const size = isMine ? 34 : 46;
      const scale = size / Math.max(1, tex.width);

      vis.sprite.texture = tex;
      vis.sprite.position.set(st.x, st.y);
      vis.sprite.scale.set(scale, !isMine && Math.cos(st.aimAngle) < 0 ? -scale : scale);
      vis.sprite.rotation = isMine ? 0 : st.aimAngle;
      vis.sprite.tint =
        st.kind === 'incendiary_turret' ? 0xfdba74 :
        st.kind === 'laser_turret' ? 0x7dd3fc :
        st.kind === 'med_turret' ? 0x86efac : 0xffffff;
      vis.sprite.visible = true;

      vis.pulse.clear();
      if (isMine) {
        const blink = Math.sin(this.animTime * 10 + st.uid) > 0;
        vis.pulse.circle(st.x, st.y - 3, 5).fill({ color: blink ? 0xef4444 : 0x7f1d1d });
        vis.pulse.visible = true;
      } else {
        vis.pulse.visible = false;
      }

      if (st.cursed) {
        vis.aura.position.set(st.x, st.y);
        vis.aura.scale.set(0.6);
        vis.aura.tint = 0xc084fc;
        vis.aura.alpha = 0.5;
        vis.aura.visible = true;
      } else {
        vis.aura.visible = false;
      }

      const sh = this.getShadow(shadowStart + i);
      sh.visible = true;
      sh.position.set(st.x, st.y + 14);
      sh.scale.set(size / 96, (size * 0.45) / 44);
      sh.alpha = 0.65;
    }

    for (let i = structs.length; i < this.structurePool.length; i++) {
      this.structurePool[i].sprite.visible = false;
      this.structurePool[i].aura.visible = false;
      this.structurePool[i].pulse.visible = false;
    }
  }

  private renderEnemies(sim: SimState, t: number, shadowStart: number): number {
    const loader = this.loader!;
    const enemies = sim.enemies;
    let shadowIdx = shadowStart;

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      const prev = this.prevPos.get(e.uid);
      const ex = prev ? prev.x + (e.x - prev.x) * t : e.x;
      const ey = prev ? prev.y + (e.y - prev.y) * t : e.y;

      const vis = this.getEnemyVisual(i);
      const animFrame = Math.max(0, Math.min(3, e.animFrame)) as 0 | 1 | 2 | 3;

      let tex: Texture;
      if (e.kind === 'boss') {
        const frames =
          e.state === 'attack' || e.state === 'telegraph'
            ? loader.getBossAtkFrames(e.defId as BossId)
            : loader.getBossMoveFrames(e.defId as BossId);
        tex = frames[animFrame];
      } else if (e.kind === 'elite') {
        tex = loader.getEliteFrames(e.defId as EliteId)[animFrame];
      } else if (e.kind === 'tree' && e.cursed) {
        tex = loader.getPropTexture('cursed_tree');
      } else {
        tex = loader.getEnemyTexture(e.defId as EnemyId);
      }

      const targetSize =
        e.kind === 'boss' ? e.radius * 3.1 :
        e.kind === 'elite' ? e.radius * 2.95 :
        e.kind === 'tree' ? e.radius * 3.1 :
        e.radius * 2.8;
      const baseScale = targetSize / Math.max(1, tex.width);
      const faceSign = e.facing < 0 ? -1 : 1;

      // Subtle squash/bob animation for single-sprite regular enemies
      const bobScale =
        e.kind === 'enemy' ? 1 + Math.sin(this.animTime * 9 + e.uid) * 0.06 : 1;
      const wobble =
        e.state === 'telegraph' ? Math.sin(this.animTime * 48) * 0.09 : 0;

      vis.group.visible = true;
      vis.group.position.set(ex, ey);
      vis.sprite.texture = tex;
      vis.sprite.scale.set(faceSign * baseScale * bobScale, baseScale / bobScale);
      vis.sprite.rotation = wobble;

      // Hit flash (pure white tint flash!), burn orange, slow cyan, cursed subtle violet
      if (e.hitFlashTimer > 0) {
        // High-contrast bright flash pop (in PixiJS, tint multiplies; brightening scale + light tint + flash aura pops crisply)
        vis.sprite.tint = 0xffffff;
        vis.sprite.alpha = 0.85;
        vis.sprite.scale.set(faceSign * baseScale * 1.12, baseScale * 1.12);
      } else if (e.state === 'telegraph') {
        vis.sprite.tint = 0xfca5a5;
        vis.sprite.alpha = 1;
      } else if (e.burnTimer > 0) {
        vis.sprite.tint = 0xfdba74;
        vis.sprite.alpha = 1;
      } else if (e.slowTimer > 0) {
        vis.sprite.tint = 0x7dd3fc;
        vis.sprite.alpha = 1;
      } else if (e.cursed) {
        vis.sprite.tint = 0xf5d0fe;
        vis.sprite.alpha = 1;
      } else {
        vis.sprite.tint = 0xffffff;
        vis.sprite.alpha = 1;
      }

      // Batched additive halo behind 100+ cursed enemies, buffed foes, and hit flashes
      if (e.cursed || e.hitFlashTimer > 0 || e.buffedByTimer > 0) {
        vis.aura.visible = true;
        vis.aura.position.set(ex, ey);
        const haloPulse = 1 + Math.sin(this.animTime * 6.5 + e.uid) * 0.1;
        vis.aura.scale.set((targetSize / 82) * haloPulse);
        if (e.hitFlashTimer > 0) {
          vis.aura.tint = 0xffffff;
          vis.aura.alpha = 0.72;
        } else if (e.cursed) {
          vis.aura.tint = 0xc084fc;
          vis.aura.alpha = e.kind === 'boss' || e.kind === 'elite' ? 0.82 : 0.62;
        } else {
          vis.aura.tint = 0xfacc15;
          vis.aura.alpha = 0.45;
        }
      } else {
        vis.aura.visible = false;
      }

      // Burn flame ring indicator
      vis.burnRing.clear();
      if (e.burnTimer > 0) {
        vis.burnRing.circle(0, 0, e.radius * 0.92).stroke({ width: 3, color: 0xf97316, alpha: 0.75 });
      }

      // Crisp HP bars on damaged elites & bosses
      if ((e.kind === 'elite' || e.kind === 'boss') && e.hp < e.maxHp) {
        const bw = e.kind === 'boss' ? 104 : 68;
        const bh = e.kind === 'boss' ? 10 : 8;
        const by = -targetSize * 0.64;
        const ratio = Math.max(0, Math.min(1, e.hp / Math.max(1, e.maxHp)));

        vis.hpBg.visible = true;
        vis.hpBg.clear();
        vis.hpBg.roundRect(-bw / 2 - 2, by - 2, bw + 4, bh + 4, 4).fill({ color: 0x111116 });

        vis.hpFill.visible = true;
        vis.hpFill.clear();
        vis.hpFill
          .roundRect(-bw / 2, by, Math.max(2, bw * ratio), bh, 3)
          .fill({ color: e.cursed ? 0xa855f7 : e.kind === 'boss' ? 0xe11d48 : 0xf97316 });
      } else {
        vis.hpBg.visible = false;
        vis.hpFill.visible = false;
      }

      // Ground shadow
      const sh = this.getShadow(shadowIdx++);
      sh.visible = true;
      sh.position.set(ex, ey + e.radius * 0.85);
      sh.scale.set((e.radius * 2.3) / 96, (e.radius * 1.0) / 44);
      sh.alpha = e.kind === 'boss' ? 0.85 : 0.58;
    }

    for (let i = enemies.length; i < this.enemyPool.length; i++) {
      this.enemyPool[i].group.visible = false;
      this.enemyPool[i].aura.visible = false;
    }

    return shadowIdx;
  }

  private renderProjectiles(sim: SimState): void {
    const g = this.projectilesGfx;
    g.clear();

    const list = sim.projectiles;
    for (let i = 0; i < list.length; i++) {
      const pr = list[i];
      const ang = pr.rotation || Math.atan2(pr.vy, pr.vx);
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const r = Math.max(4, pr.radius);
      const col = pr.cursed ? 0xc084fc : pr.color;

      // Velocity motion trail
      const trailLen =
        pr.style === 'laser' ? 32 :
        pr.style === 'rocket' ? 24 :
        pr.style === 'enemy_orb' || pr.style === 'boss_wave' ? 12 : 18;
      g.moveTo(pr.x - cos * trailLen, pr.y - sin * trailLen)
        .lineTo(pr.x, pr.y)
        .stroke({ width: Math.max(2.5, r * 0.9), color: col, alpha: 0.42, cap: 'round' });

      if (pr.style === 'laser') {
        g.moveTo(pr.x - cos * 22, pr.y - sin * 22)
          .lineTo(pr.x + cos * 12, pr.y + sin * 12)
          .stroke({ width: r * 1.4 + 4, color: 0x111116, cap: 'round' });
        g.moveTo(pr.x - cos * 22, pr.y - sin * 22)
          .lineTo(pr.x + cos * 12, pr.y + sin * 12)
          .stroke({ width: r * 1.1, color: col, cap: 'round' });
        g.moveTo(pr.x - cos * 16, pr.y - sin * 16)
          .lineTo(pr.x + cos * 8, pr.y + sin * 8)
          .stroke({ width: Math.max(2, r * 0.45), color: 0xffffff, cap: 'round' });
      } else if (pr.style === 'shuriken') {
        g.circle(pr.x, pr.y, r + 2).fill({ color: 0x111116 });
        g.circle(pr.x, pr.y, r).fill({ color: col });
        g.circle(pr.x, pr.y, r * 0.4).fill({ color: 0xffffff });
      } else if (pr.style === 'rocket') {
        g.ellipse(pr.x, pr.y, r * 1.6, r * 0.9).fill({ color: 0x111116 });
        g.circle(pr.x, pr.y, r * 0.95).fill({ color: col }).stroke({ width: 2.5, color: 0x111116 });
        g.circle(pr.x - cos * r, pr.y - sin * r, r * 0.7).fill({ color: 0xfef08a, alpha: 0.9 });
      } else if (pr.fromPlayer) {
        g.circle(pr.x, pr.y, r).fill({ color: col }).stroke({ width: 2.8, color: 0x111116 });
        g.circle(pr.x + cos * r * 0.25, pr.y + sin * r * 0.25, r * 0.38).fill({ color: 0xffffff, alpha: 0.85 });
      } else {
        // High-contrast enemy bullets with glowing white core for fair bullet-hell dodging
        g.circle(pr.x, pr.y, r + 1.5).fill({ color: 0x111116 });
        g.circle(pr.x, pr.y, r).fill({ color: pr.cursed ? 0xa855f7 : 0xf43f5e });
        g.circle(pr.x, pr.y, r * 0.46).fill({ color: pr.cursed ? 0xf5d0fe : 0xfef2f2 });
      }
    }
  }

  private renderVfxAndParticles(sim: SimState, dt: number): void {
    const g = this.vfxGfx;
    g.clear();

    // Explosions, shockwaves & lightning arcs from HazardEntity
    for (let i = 0; i < sim.hazards.length; i++) {
      const h = sim.hazards[i];
      const pct = 1 - Math.max(0, h.timer / Math.max(0.04, h.maxTimer));

      if (h.kind === 'explosion') {
        const alpha = Math.max(0, 1 - pct);
        const r = h.radius * (0.45 + pct * 0.72);
        g.circle(h.x, h.y, r).fill({ color: h.color ?? 0xf97316, alpha: alpha * 0.6 });
        g.circle(h.x, h.y, r * 0.62).fill({ color: 0xfef08a, alpha: alpha * 0.85 });
        g.circle(h.x, h.y, r).stroke({ width: 5 * alpha + 1, color: 0xffffff, alpha: alpha * 0.9 });
      } else if (h.kind === 'shockwave') {
        const alpha = Math.max(0, 1 - pct);
        const r = h.radius * (0.25 + pct * 0.9);
        g.circle(h.x, h.y, r).stroke({ width: 8 * alpha + 2, color: h.color ?? 0xe879f9, alpha });
      } else if (h.kind === 'lightning_arc' && typeof h.targetX === 'number' && typeof h.targetY === 'number') {
        const alpha = Math.max(0, 1 - pct);
        const mx = (h.x + h.targetX) / 2 + (Math.random() - 0.5) * 18;
        const my = (h.y + h.targetY) / 2 + (Math.random() - 0.5) * 18;
        g.moveTo(h.x, h.y).lineTo(mx, my).lineTo(h.targetX, h.targetY)
          .stroke({ width: 6 * alpha + 2, color: 0x38bdf8, alpha, cap: 'round' });
        g.moveTo(h.x, h.y).lineTo(mx, my).lineTo(h.targetX, h.targetY)
          .stroke({ width: 2.5 * alpha + 1, color: 0xffffff, alpha, cap: 'round' });
      }
    }

    // Update particle pool
    const dragPow = Math.pow(0.9, dt * 60);
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }
      p.vx *= dragPow;
      p.vy = p.vy * dragPow + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const u = 1 - p.life / p.maxLife;
      const size = p.sizeStart + (p.sizeEnd - p.sizeStart) * u;
      p.sprite.position.set(p.x, p.y);
      p.sprite.scale.set(Math.max(0.08, size / 16));
      p.sprite.alpha = Math.max(0, 1 - u * u);
    }
  }

  private updateDamageTexts(dt: number): void {
    for (let i = 0; i < this.damageTexts.length; i++) {
      const d = this.damageTexts[i];
      if (!d.active) continue;
      d.life -= dt;
      if (d.life <= 0) {
        d.active = false;
        d.text.visible = false;
        continue;
      }
      const u = 1 - d.life / d.maxLife;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 120 * dt;
      const pop = u < 0.16 ? 1 + (0.16 - u) * 2.5 : 1;
      d.text.position.set(d.x, d.y);
      d.text.scale.set(d.baseScale * pop);
      d.text.alpha = u > 0.55 ? Math.max(0, (1 - u) / 0.45) : 1;
    }
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;

    this.potato?.destroy();
    this.potato = null;
    this.vignette?.destroy();
    this.vignette = null;

    this.haloTex.destroy(true);
    this.shadowTex.destroy(true);
    this.particleTex.destroy(true);
    this.decalTex.destroy(true);

    this.loader?.destroy();
    this.loader = null;

    if (this.canvasEl) {
      this.canvasEl.removeEventListener('webglcontextlost', this.handleContextLost, false);
      this.canvasEl.removeEventListener('webglcontextrestored', this.handleContextRestored, false);
      this.canvasEl = null;
    }

    if (this.app) {
      this.app.destroy({ removeView: true }, { children: true });
      this.app = null;
    }
    this.host = null;
  }
}

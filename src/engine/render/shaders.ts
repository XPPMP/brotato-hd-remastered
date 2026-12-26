import { ColorMatrixFilter, Container, Filter, GlProgram, Graphics, Sprite, Texture, UniformGroup } from 'pixi.js';
import type { Renderer } from 'pixi.js';

const DEFAULT_FILTER_VERT = /* glsl */ `
in vec2 aPosition;
out vec2 vTextureCoord;

uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;

vec4 filterVertexPosition( void )
{
    vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
    position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
    position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
    return vec4(position, 0.0, 1.0);
}

vec2 filterTextureCoord( void )
{
    return aPosition * (uOutputFrame.zw * uInputSize.zw);
}

void main(void)
{
    gl_Position = filterVertexPosition();
    vTextureCoord = filterTextureCoord();
}
`;

const HIT_FLASH_FRAG = /* glsl */ `
in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform float uFlash;

void main(void)
{
    vec4 color = texture(uTexture, vTextureCoord);
    vec3 white = vec3(color.a);
    finalColor = vec4(mix(color.rgb, white, clamp(uFlash, 0.0, 1.0)), color.a);
}
`;

const CURSED_AURA_FRAG = /* glsl */ `
in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform vec4 uInputSize;
uniform float uTime;
uniform float uIntensity;

void main(void)
{
    vec4 base = texture(uTexture, vTextureCoord);
    vec2 px = uInputSize.zw * (2.2 + 0.8 * sin(uTime * 5.0));

    float n = texture(uTexture, vTextureCoord + vec2(0.0, -px.y)).a;
    float s = texture(uTexture, vTextureCoord + vec2(0.0,  px.y)).a;
    float e = texture(uTexture, vTextureCoord + vec2( px.x, 0.0)).a;
    float w = texture(uTexture, vTextureCoord + vec2(-px.x, 0.0)).a;
    float ne = texture(uTexture, vTextureCoord + vec2( px.x, -px.y) * 0.72).a;
    float nw = texture(uTexture, vTextureCoord + vec2(-px.x, -px.y) * 0.72).a;
    float se = texture(uTexture, vTextureCoord + vec2( px.x,  px.y) * 0.72).a;
    float sw = texture(uTexture, vTextureCoord + vec2(-px.x,  px.y) * 0.72).a;

    float ring = max(max(max(n, s), max(e, w)), max(max(ne, nw), max(se, sw)));
    float pulse = 0.72 + 0.28 * sin(uTime * 6.4 + vTextureCoord.y * 8.0);
    float shimmer = 0.5 + 0.5 * sin(uTime * 9.0 + vTextureCoord.x * 18.0 - vTextureCoord.y * 14.0);

    vec3 auraColor = mix(vec3(0.56, 0.14, 0.96), vec3(0.95, 0.36, 1.0), shimmer * 0.55);
    float outerAlpha = max(0.0, ring - base.a) * uIntensity * pulse * 0.92;

    // Inner violet rim tint when pixel is near sprite edge
    float edgeMask = base.a * (1.0 - min(min(n, s), min(e, w)));
    vec3 tintedRgb = mix(base.rgb, base.rgb * vec3(1.12, 0.76, 1.28) + auraColor * 0.35 * base.a, edgeMask * 0.7 * uIntensity);

    vec3 outRgb = tintedRgb + auraColor * outerAlpha;
    float outAlpha = max(base.a, outerAlpha);
    finalColor = vec4(outRgb, outAlpha);
}
`;

export const HIT_FLASH_DURATION_SEC = 0.08;

/**
 * Pure white hit-flash GLSL filter (0.08s flash on impact).
 * Keep usage to player/hero/boss sprites; for large enemy crowds use tint/color-matrix overlay.
 */
export function createHitFlashFilter(): { filter: Filter; setAmount: (v: number) => void } {
  const uniforms = new UniformGroup({
    uFlash: { value: 0, type: 'f32' },
  });
  const glProgram = GlProgram.from({
    vertex: DEFAULT_FILTER_VERT,
    fragment: HIT_FLASH_FRAG,
    name: 'brotato-hit-flash',
  });
  const filter = new Filter({
    glProgram,
    resources: { flashUniforms: uniforms },
  });
  return {
    filter,
    setAmount: (v: number) => {
      uniforms.uniforms.uFlash = Math.max(0, Math.min(1, v));
    },
  };
}

/**
 * Animated cursed purple rim-glow GLSL filter for hero weapons/previews/bosses.
 * For 100+ cursed enemies, use `createCursedAuraTexture` + additive sprite halos instead
 * so WebGL never has to allocate per-enemy filter framebuffers.
 */
export function createCursedAuraFilter(): {
  filter: Filter;
  update: (timeSec: number, intensity?: number) => void;
} {
  const uniforms = new UniformGroup({
    uTime: { value: 0, type: 'f32' },
    uIntensity: { value: 1, type: 'f32' },
  });
  const glProgram = GlProgram.from({
    vertex: DEFAULT_FILTER_VERT,
    fragment: CURSED_AURA_FRAG,
    name: 'brotato-cursed-aura',
  });
  const filter = new Filter({
    glProgram,
    padding: 10,
    resources: { cursedUniforms: uniforms },
  });
  return {
    filter,
    update: (timeSec: number, intensity = 1) => {
      uniforms.uniforms.uTime = timeSec;
      uniforms.uniforms.uIntensity = intensity;
    },
  };
}

/**
 * Shared lightweight ColorMatrixFilter for subtle cursed hue push on hero/bosses.
 */
export function createCursedColorMatrix(): ColorMatrixFilter {
  const cm = new ColorMatrixFilter();
  // Push mids toward deep magenta-violet while preserving punchy contrast
  cm.matrix = [
    1.12, 0.0, 0.2, 0, 0.04,
    0.0, 0.72, 0.08, 0, -0.02,
    0.22, 0.0, 1.28, 0, 0.08,
    0, 0, 0, 1, 0,
  ];
  return cm;
}

/**
 * Pre-renders a soft pulsing purple additive halo texture used behind 100+ cursed
 * enemies/pickups/weapons in a single batched draw call (zero per-entity filter overhead).
 */
export function createCursedHaloTexture(renderer: Renderer, size = 128): Texture {
  const g = new Graphics();
  const c = size / 2;
  const rings = 7;
  for (let i = rings; i >= 1; i--) {
    const t = i / rings;
    const r = c * (0.28 + t * 0.68);
    const alpha = (1 - t) * (1 - t) * 0.24 + 0.03;
    const color = i <= 2 ? 0xe879f9 : i <= 4 ? 0xa855f7 : 0x6b21a8;
    g.circle(c, c, r).fill({ color, alpha });
  }
  const tex = renderer.generateTexture({
    target: g,
    resolution: 1,
    antialias: true,
  });
  g.destroy();
  return tex;
}

/**
 * Pre-renders a crisp white silhouette-free flash disc / muzzle glow texture.
 */
export function createSoftGlowTexture(renderer: Renderer, size = 96, color = 0xffffff): Texture {
  const g = new Graphics();
  const c = size / 2;
  for (let i = 6; i >= 1; i--) {
    const t = i / 6;
    g.circle(c, c, c * t).fill({ color, alpha: (1 - t * 0.72) * 0.26 });
  }
  const tex = renderer.generateTexture({
    target: g,
    resolution: 1,
    antialias: true,
  });
  g.destroy();
  return tex;
}

/**
 * Pre-renders a ground oval drop shadow texture.
 */
export function createDropShadowTexture(renderer: Renderer, w = 96, h = 44): Texture {
  const g = new Graphics();
  g.ellipse(w / 2, h / 2, w * 0.44, h * 0.36).fill({ color: 0x05060a, alpha: 0.42 });
  g.ellipse(w / 2, h / 2, w * 0.32, h * 0.25).fill({ color: 0x05060a, alpha: 0.28 });
  const tex = renderer.generateTexture({
    target: g,
    resolution: 1,
    antialias: true,
  });
  g.destroy();
  return tex;
}

/**
 * Screen-space overlay controller providing Low-HP red pulsing vignette and
 * Boss incoming warning flash using lightweight GPU edge sprites (no full-screen readback).
 */
export class ScreenVignetteOverlay {
  public readonly container: Container;
  private width = 1280;
  private height = 720;
  private redIntensity = 0;
  private bossFlashTimer = 0;
  private sprite: Sprite | null = null;
  private bossSprite: Sprite | null = null;
  private vignetteTex: Texture | null = null;

  constructor(renderer: Renderer) {
    this.container = new Container();
    this.container.eventMode = 'none';
    this.vignetteTex = this.buildVignetteTexture(renderer);
    this.sprite = new Sprite(this.vignetteTex);
    this.sprite.tint = 0xe11d48;
    this.sprite.alpha = 0;

    this.bossSprite = new Sprite(this.vignetteTex);
    this.bossSprite.tint = 0xa855f7;
    this.bossSprite.alpha = 0;

    this.container.addChild(this.sprite, this.bossSprite);
  }

  private buildVignetteTexture(renderer: Renderer): Texture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(128, 128, 56, 128, 128, 168);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.55, 'rgba(255,255,255,0.12)');
      grad.addColorStop(0.82, 'rgba(255,255,255,0.52)');
      grad.addColorStop(1, 'rgba(255,255,255,0.92)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
    }
    void renderer;
    return Texture.from(canvas);
  }

  public triggerBossWarning(durationSec = 1.6): void {
    this.bossFlashTimer = Math.max(this.bossFlashTimer, durationSec);
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    if (this.sprite) {
      this.sprite.width = this.width;
      this.sprite.height = this.height;
    }
    if (this.bossSprite) {
      this.bossSprite.width = this.width;
      this.bossSprite.height = this.height;
    }
  }

  public update(hpRatio: number, timeSec: number, dt: number): void {
    const targetLowHp = hpRatio <= 0.35 ? Math.min(1, (0.35 - hpRatio) / 0.25) : 0;
    this.redIntensity += (targetLowHp - this.redIntensity) * Math.min(1, dt * 6);
    if (this.sprite) {
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * (5.2 + this.redIntensity * 4.5));
      this.sprite.alpha = this.redIntensity * pulse * 0.72;
    }

    if (this.bossFlashTimer > 0) {
      this.bossFlashTimer = Math.max(0, this.bossFlashTimer - dt);
      if (this.bossSprite) {
        const flash = Math.abs(Math.sin(this.bossFlashTimer * 8.5));
        this.bossSprite.alpha = Math.min(0.65, this.bossFlashTimer * 0.45) * (0.45 + 0.55 * flash);
      }
    } else if (this.bossSprite) {
      this.bossSprite.alpha = 0;
    }
  }

  public destroy(): void {
    this.sprite?.destroy();
    this.bossSprite?.destroy();
    this.vignetteTex?.destroy(true);
    this.container.destroy({ children: true });
  }
}

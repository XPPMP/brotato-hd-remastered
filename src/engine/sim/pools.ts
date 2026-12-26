import type {
  AudioEvent,
  DamageNumberEvent,
  EnemyEntity,
  HazardEntity,
  ParticleEvent,
  PickupEntity,
  ProjectileEntity,
  SpawnIndicator,
  StructureEntity,
} from './types';

export const POOL_CAPS = {
  enemies: 600,
  projectiles: 1200,
  pickups: 1500,
  structures: 120,
  hazards: 120,
  spawnIndicators: 200,
  particles: 800,
  damageNumbers: 400,
  audioEvents: 128,
} as const;

/**
 * Zero-allocation dense object pool.
 * `active` holds only live entities and is mutated via push / swap-with-last pop.
 */
export class ObjectPool<T extends object> {
  readonly capacity: number;
  readonly active: T[] = [];
  private readonly free: T[] = [];
  private readonly resetFn: (obj: T) => void;

  constructor(capacity: number, factory: () => T, resetFn: (obj: T) => void) {
    this.capacity = capacity;
    this.resetFn = resetFn;
    for (let i = 0; i < capacity; i++) {
      this.free.push(factory());
    }
  }

  acquire(): T | null {
    const obj = this.free.pop();
    if (!obj) return null;
    this.resetFn(obj);
    this.active.push(obj);
    return obj;
  }

  releaseAt(activeIndex: number): void {
    const lastIdx = this.active.length - 1;
    if (activeIndex < 0 || activeIndex > lastIdx) return;
    const obj = this.active[activeIndex];
    if (activeIndex !== lastIdx) {
      this.active[activeIndex] = this.active[lastIdx];
    }
    this.active.pop();
    this.resetFn(obj);
    this.free.push(obj);
  }

  clear(): void {
    while (this.active.length > 0) {
      const obj = this.active.pop()!;
      this.resetFn(obj);
      this.free.push(obj);
    }
  }

  get available(): number {
    return this.free.length;
  }
}

/**
 * Zero-allocation event ring pool used for ParticleEvent, DamageNumberEvent, and AudioEvent queues.
 */
export class EventPool<T extends object> {
  readonly capacity: number;
  readonly queue: T[] = [];
  private readonly storage: T[];
  private cursor = 0;

  constructor(capacity: number, factory: () => T) {
    this.capacity = capacity;
    this.storage = new Array<T>(capacity);
    for (let i = 0; i < capacity; i++) {
      this.storage[i] = factory();
    }
  }

  alloc(): T {
    const obj = this.storage[this.cursor];
    this.cursor = (this.cursor + 1) % this.capacity;
    if (this.queue.length < this.capacity) {
      this.queue.push(obj);
    }
    return obj;
  }

  drainInto(out: T[]): T[] {
    out.length = 0;
    for (let i = 0; i < this.queue.length; i++) {
      out.push(this.queue[i]);
    }
    this.queue.length = 0;
    return out;
  }

  clear(): void {
    this.queue.length = 0;
    this.cursor = 0;
  }
}

function createEnemy(): EnemyEntity {
  return {
    uid: 0,
    defId: 'baby_alien',
    kind: 'enemy',
    behavior: 'chase',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 20,
    hp: 1,
    maxHp: 1,
    damage: 1,
    speed: 100,
    cursed: false,
    curseMult: 1,
    facing: 1,
    hitFlashTimer: 0,
    knockbackX: 0,
    knockbackY: 0,
    burnTimer: 0,
    burnDps: 0,
    burnTickAccum: 0,
    slowTimer: 0,
    slowFactor: 1,
    state: 'move',
    stateTimer: 0,
    attackCooldown: 0,
    aimAngle: 0,
    targetX: 0,
    targetY: 0,
    buffedByTimer: 0,
    animTime: 0,
    animFrame: 0,
    xpValue: 1,
    materialDrop: 1,
    scoreValue: 10,
    phase: 1,
    patternIndex: 0,
    isSummoned: false,
  };
}

function resetEnemy(e: EnemyEntity): void {
  e.uid = 0;
  e.vx = 0;
  e.vy = 0;
  e.cursed = false;
  e.curseMult = 1;
  e.facing = 1;
  e.hitFlashTimer = 0;
  e.knockbackX = 0;
  e.knockbackY = 0;
  e.burnTimer = 0;
  e.burnDps = 0;
  e.burnTickAccum = 0;
  e.slowTimer = 0;
  e.slowFactor = 1;
  e.state = 'move';
  e.stateTimer = 0;
  e.attackCooldown = 0;
  e.aimAngle = 0;
  e.targetX = 0;
  e.targetY = 0;
  e.buffedByTimer = 0;
  e.animTime = 0;
  e.animFrame = 0;
  e.phase = 1;
  e.patternIndex = 0;
  e.isSummoned = false;
}

function createProjectile(): ProjectileEntity {
  return {
    uid: 0,
    fromPlayer: true,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 6,
    damage: 1,
    crit: false,
    knockback: 0,
    life: 0,
    maxLife: 1,
    pierceLeft: 0,
    pierceDamageFalloff: 0.75,
    bounceLeft: 0,
    chainLeft: 0,
    hitEnemyIds: [],
    color: 0xffffff,
    style: 'bullet',
    rotation: 0,
    isElemental: false,
    burnDamage: 0,
    burnDuration: 0,
    explosionRadius: 0,
    explosionDamageMult: 1,
    lifeStealBonus: 0,
    weaponUid: 0,
    weaponDefId: undefined,
    cursed: false,
  };
}

function resetProjectile(p: ProjectileEntity): void {
  p.uid = 0;
  p.fromPlayer = true;
  p.vx = 0;
  p.vy = 0;
  p.crit = false;
  p.knockback = 0;
  p.life = 0;
  p.maxLife = 1;
  p.pierceLeft = 0;
  p.pierceDamageFalloff = 0.75;
  p.bounceLeft = 0;
  p.chainLeft = 0;
  p.hitEnemyIds.length = 0;
  p.isElemental = false;
  p.burnDamage = 0;
  p.burnDuration = 0;
  p.explosionRadius = 0;
  p.explosionDamageMult = 1;
  p.lifeStealBonus = 0;
  p.weaponUid = 0;
  p.weaponDefId = undefined;
  p.cursed = false;
}

function createPickup(): PickupEntity {
  return {
    uid: 0,
    kind: 'material',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 10,
    value: 1,
    magnetized: false,
    cursed: false,
    life: 60,
    bobPhase: 0,
  };
}

function resetPickup(p: PickupEntity): void {
  p.uid = 0;
  p.kind = 'material';
  p.vx = 0;
  p.vy = 0;
  p.value = 1;
  p.magnetized = false;
  p.cursed = false;
  p.life = 60;
  p.bobPhase = 0;
}

function createStructure(): StructureEntity {
  return {
    uid: 0,
    kind: 'turret',
    x: 0,
    y: 0,
    radius: 20,
    cooldown: 0,
    aimAngle: 0,
    range: 320,
    damage: 10,
    life: 60,
    maxLife: 60,
    triggered: false,
    pulseTimer: 0,
    cursed: false,
  };
}

function resetStructure(s: StructureEntity): void {
  s.uid = 0;
  s.cooldown = 0;
  s.aimAngle = 0;
  s.triggered = false;
  s.pulseTimer = 0;
  s.cursed = false;
}

function createHazard(): HazardEntity {
  return {
    uid: 0,
    kind: 'telegraph_circle',
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    radius: 60,
    width: 0,
    angle: 0,
    timer: 0,
    maxTimer: 1,
    damage: 0,
    fromPlayer: false,
    triggered: false,
    tickAccum: 0,
    color: 0xff3333,
  };
}

function resetHazard(h: HazardEntity): void {
  h.uid = 0;
  h.targetX = 0;
  h.targetY = 0;
  h.width = 0;
  h.angle = 0;
  h.timer = 0;
  h.maxTimer = 1;
  h.damage = 0;
  h.fromPlayer = false;
  h.triggered = false;
  h.tickAccum = 0;
  h.color = 0xff3333;
}

function createSpawnIndicator(): SpawnIndicator {
  return {
    uid: 0,
    defId: 'baby_alien',
    kind: 'enemy',
    x: 0,
    y: 0,
    timer: 1,
    maxTimer: 1,
    radius: 22,
    cursed: false,
  };
}

function resetSpawnIndicator(s: SpawnIndicator): void {
  s.uid = 0;
  s.timer = 1;
  s.maxTimer = 1;
  s.cursed = false;
}

function createParticleEvent(): ParticleEvent {
  return {
    kind: 'hit',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    color: 0xffffff,
    size: 4,
    count: 4,
    angle: 0,
    spread: 1,
    life: 0.25,
  };
}

function createDamageNumberEvent(): DamageNumberEvent {
  return {
    x: 0,
    y: 0,
    value: 0,
    kind: 'normal',
    life: 0.65,
    text: undefined,
  };
}

function createAudioEvent(): AudioEvent {
  return {
    type: 'sfx',
    id: 'hit',
    volume: 1,
    pitch: 1,
    pan: 0,
  };
}

export class SimPools {
  readonly enemies = new ObjectPool<EnemyEntity>(POOL_CAPS.enemies, createEnemy, resetEnemy);
  readonly projectiles = new ObjectPool<ProjectileEntity>(
    POOL_CAPS.projectiles,
    createProjectile,
    resetProjectile
  );
  readonly pickups = new ObjectPool<PickupEntity>(POOL_CAPS.pickups, createPickup, resetPickup);
  readonly structures = new ObjectPool<StructureEntity>(
    POOL_CAPS.structures,
    createStructure,
    resetStructure
  );
  readonly hazards = new ObjectPool<HazardEntity>(POOL_CAPS.hazards, createHazard, resetHazard);
  readonly spawnIndicators = new ObjectPool<SpawnIndicator>(
    POOL_CAPS.spawnIndicators,
    createSpawnIndicator,
    resetSpawnIndicator
  );

  readonly particles = new EventPool<ParticleEvent>(POOL_CAPS.particles, createParticleEvent);
  readonly damageNumbers = new EventPool<DamageNumberEvent>(
    POOL_CAPS.damageNumbers,
    createDamageNumberEvent
  );
  readonly audio = new EventPool<AudioEvent>(POOL_CAPS.audioEvents, createAudioEvent);

  private readonly drainedParticles: ParticleEvent[] = [];
  private readonly drainedDamageNumbers: DamageNumberEvent[] = [];
  private readonly drainedAudio: AudioEvent[] = [];

  clearAll(): void {
    this.enemies.clear();
    this.projectiles.clear();
    this.pickups.clear();
    this.structures.clear();
    this.hazards.clear();
    this.spawnIndicators.clear();
    this.particles.clear();
    this.damageNumbers.clear();
    this.audio.clear();
  }

  clearWaveEntities(): void {
    this.enemies.clear();
    this.projectiles.clear();
    this.structures.clear();
    this.hazards.clear();
    this.spawnIndicators.clear();
  }

  emitParticle(
    kind: ParticleEvent['kind'],
    x: number,
    y: number,
    color: number,
    count = 5,
    size = 5,
    vx = 0,
    vy = 0,
    angle = 0,
    spread = Math.PI * 2,
    life = 0.28
  ): void {
    const p = this.particles.alloc();
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.color = color;
    p.count = count;
    p.size = size;
    p.vx = vx;
    p.vy = vy;
    p.angle = angle;
    p.spread = spread;
    p.life = life;
  }

  emitDamageNumber(
    x: number,
    y: number,
    value: number,
    kind: DamageNumberEvent['kind'],
    life = 0.65,
    text?: string
  ): void {
    const d = this.damageNumbers.alloc();
    d.x = x;
    d.y = y;
    d.value = value;
    d.kind = kind;
    d.life = life;
    d.text = text;
  }

  emitAudio(
    id: string,
    volume = 1,
    pitch = 1,
    pan = 0,
    type: AudioEvent['type'] = 'sfx'
  ): void {
    const a = this.audio.alloc();
    a.type = type;
    a.id = id;
    a.volume = volume;
    a.pitch = pitch;
    a.pan = pan;
  }

  drainParticles(): ParticleEvent[] {
    return this.particles.drainInto(this.drainedParticles);
  }

  drainDamageNumbers(): DamageNumberEvent[] {
    return this.damageNumbers.drainInto(this.drainedDamageNumbers);
  }

  drainAudio(): AudioEvent[] {
    return this.audio.drainInto(this.drainedAudio);
  }
}

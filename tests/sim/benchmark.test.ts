import { describe, expect, it } from 'vitest';
import { GameSim } from '../../src/engine/sim/gameSim';
import { spawnEnemyImmediate, spawnPickup } from '../../src/engine/sim/enemies';
import { ARENA_HEIGHT, ARENA_WIDTH, FIXED_DT, WALL_MARGIN } from '../../src/engine/sim/stats';
import { getDangerConfig } from '../../src/engine/sim/waves';

describe('simulation stress benchmark', () => {
  it('runs 10,000 fixed ticks with 400 enemies, 500 projectiles, 800 pickups & structures under 4.0ms/tick', () => {
    const sim = new GameSim(2026);
    sim.startRun('well_rounded', 'smg', 5);
    const state = sim.getState();
    const dangerCfg = getDangerConfig(state, sim.catalog);

    // Give player high HP so player survives full stress run without switching phase
    state.player.baseStats.maxHp = 1_000_000;
    state.player.baseStats.armor = 500;
    state.player.baseStats.attackSpeed = 100;
    sim.recomputeStats();
    state.player.hp = state.player.maxHp;

    // Extend wave duration far past 10,000 ticks (~167s)
    state.waveDuration = 9999;
    state.waveTimer = 9999;

    // Spawn 16 structures
    for (let i = 0; i < 16; i++) {
      sim.combat.spawnStructure(state, sim.pools, i % 3 === 0 ? 'laser_turret' : 'turret', 20, false);
    }

    const populateLoad = () => {
      // Keep 400 active enemies
      while (sim.pools.enemies.active.length < 400) {
        const x = WALL_MARGIN + 80 + ((sim.pools.enemies.active.length * 97) % (ARENA_WIDTH - 240));
        const y = WALL_MARGIN + 80 + ((sim.pools.enemies.active.length * 131) % (ARENA_HEIGHT - 240));
        const e = spawnEnemyImmediate(state, sim.pools, sim.catalog, 'baby_alien', x, y, dangerCfg, false);
        if (!e) break;
        e.hp = 5000;
        e.maxHp = 5000;
      }

      // Keep 500 active projectiles
      while (sim.pools.projectiles.active.length < 500) {
        const p = sim.pools.projectiles.acquire();
        if (!p) break;
        const idx = sim.pools.projectiles.active.length;
        const ang = (idx * 0.618) % (Math.PI * 2);
        p.uid = state.nextUid++;
        p.fromPlayer = idx % 2 === 0;
        p.x = ARENA_WIDTH * 0.5 + Math.cos(ang) * 200;
        p.y = ARENA_HEIGHT * 0.5 + Math.sin(ang) * 200;
        p.vx = Math.cos(ang) * 520;
        p.vy = Math.sin(ang) * 520;
        p.radius = 6;
        p.damage = 5;
        p.life = 3.0;
        p.maxLife = 3.0;
        p.pierceLeft = 2;
        p.bounceLeft = 1;
        p.color = 0xffe45e;
        p.style = 'bullet';
      }

      // Keep 800 active pickups
      while (sim.pools.pickups.active.length < 800) {
        const idx = sim.pools.pickups.active.length;
        const x = WALL_MARGIN + 80 + ((idx * 173) % (ARENA_WIDTH - 240));
        const y = WALL_MARGIN + 80 + ((idx * 227) % (ARENA_HEIGHT - 240));
        spawnPickup(state, sim.pools, 'material', x, y, 1, false);
      }
    };

    populateLoad();
    sim.setInput({
      moveX: 0.7,
      moveY: 0.2,
      aimX: 1,
      aimY: 0,
      aimMode: 'auto',
      aimActive: false,
    });

    const totalTicks = 10_000;
    const t0 = performance.now();
    for (let t = 0; t < totalTicks; t++) {
      // Top up periodically so load stays at max pressure (400/500/800)
      if ((t & 63) === 0) {
        populateLoad();
        state.player.invulnTimer = 10; // Keep running pure sim load continuously
        state.hitstopTimer = 0;
      }
      sim.step(FIXED_DT);
      if ((t & 15) === 0) {
        sim.drainParticleEvents();
        sim.drainDamageNumbers();
        sim.drainAudioEvents();
      }
    }
    const elapsedMs = performance.now() - t0;
    const avgTickMs = elapsedMs / totalTicks;

    console.log(
      `[BENCHMARK] ${totalTicks} ticks | total=${elapsedMs.toFixed(1)}ms | avg=${avgTickMs.toFixed(4)}ms/tick | enemies=${state.enemies.length} proj=${state.projectiles.length} pickups=${state.pickups.length} structs=${state.structures.length}`
    );

    expect(avgTickMs).toBeLessThan(4.0);
  }, 60_000);
});

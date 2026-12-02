// The game's rules and state, with no drawing and no browser in it: the
// harvester ship on its ring, the pool of drifting motes, shards and comets,
// spawning, catches, hits, score, combo, lives and waves. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react
// without the world knowing about screens or sound. Nothing here allocates
// after createWorld returns.
import {
  CENTRE,
  COMBO_MAX,
  COMET,
  FIELD,
  LIVES,
  MOTE,
  PARTICLE_POOL,
  POOL_SIZE,
  RING,
  SHARD,
  SHIP,
  STAR_COUNT,
  WAVE,
} from './config.js';
import { angleDelta, clamp } from './random.js';

export const KIND_MOTE = 0;
export const KIND_SHARD = 1;
export const KIND_COMET = 2;

export const EVENT_CATCH = 1;
export const EVENT_MISS = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE = 16;
export const EVENT_COMET = 32;
export const EVENT_DASH = 64;

/** A drifter crosses the ring from outside (direction -1) or inside (+1). */
function spawnAt(item, random, kind, wave) {
  item.active = true;
  item.kind = kind;
  item.angle = random() * Math.PI * 2;
  item.fromOutside = random() < 0.5;
  item.radius = item.fromOutside ? RING.outer + 110 : RING.inner - 60;
  item.spin = (random() - 0.5) * 3;
  if (kind === KIND_MOTE) {
    item.speed = MOTE.speed + MOTE.speedPerWave * (wave - 1) + random() * MOTE.speedJitter;
    item.size = 13;
  } else if (kind === KIND_SHARD) {
    item.speed = SHARD.speed + SHARD.speedPerWave * (wave - 1) + random() * SHARD.speedJitter;
    item.size = 16;
  } else {
    item.speed = COMET.speed;
    item.size = 15;
  }
}

export function createWorld(random) {
  const ship = {
    angle: -Math.PI / 2,
    dashTime: 0,
    dashCooldown: 0,
    invulnerable: 0,
  };
  const drifters = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    drifters.push({ active: false, kind: KIND_MOTE, angle: 0, radius: 0, speed: 0, size: 0, fromOutside: true, spin: 0 });
  }
  const particles = [];
  for (let i = 0; i < PARTICLE_POOL; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, gold: true });
  }
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      size: 0.6 + random() * 1.8,
      twinkle: random() * Math.PI * 2,
      speed: 0.4 + random() * 1.6,
    });
  }
  const state = {
    ship,
    drifters,
    particles,
    stars,
    score: 0,
    combo: 0,
    maxCombo: 0,
    lives: LIVES,
    wave: 1,
    elapsed: 0,
    moteTimer: 0.6,
    shardTimer: 1.6,
    cometTimer: COMET.interval * 0.6,
    shake: 0,
    hitFlash: 0,
    waveFlash: 0,
    centrePulse: 0,
  };

  function reset() {
    ship.angle = -Math.PI / 2;
    ship.dashTime = 0;
    ship.dashCooldown = 0;
    ship.invulnerable = 0;
    for (const item of drifters) item.active = false;
    for (const spark of particles) spark.active = false;
    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.elapsed = 0;
    state.moteTimer = 0.6;
    state.shardTimer = 1.8;
    state.cometTimer = COMET.interval * 0.6;
    state.shake = 0;
    state.hitFlash = 0;
    state.waveFlash = 0;
    state.centrePulse = 0;
  }

  function freeDrifter() {
    for (let i = 0; i < drifters.length; i += 1) if (!drifters[i].active) return drifters[i];
    return null;
  }

  function burst(x, y, gold, count) {
    let made = 0;
    for (let i = 0; i < particles.length && made < count; i += 1) {
      const spark = particles[i];
      if (spark.active) continue;
      const a = random() * Math.PI * 2;
      const speed = 60 + random() * 180;
      spark.active = true;
      spark.x = x;
      spark.y = y;
      spark.vx = Math.cos(a) * speed;
      spark.vy = Math.sin(a) * speed;
      spark.maxLife = 0.4 + random() * 0.5;
      spark.life = spark.maxLife;
      spark.size = 2 + random() * 3;
      spark.gold = gold;
      made += 1;
    }
  }

  function moteInterval() {
    return Math.max(MOTE.minInterval, MOTE.interval * MOTE.intervalScale ** (state.wave - 1));
  }

  function shardInterval() {
    return Math.max(SHARD.minInterval, SHARD.interval * SHARD.intervalScale ** (state.wave - 1));
  }

  /**
   * One fixed step. `steer` is -1, 0 or 1 from the keys; `aim` is the pointer's
   * angle around the star, or null. With `harmless` set (the title screen's
   * backdrop) things drift but nothing is caught, missed or hit and nothing scores.
   */
  function step(dt, steer, aim, dash, harmless) {
    let events = 0;
    state.elapsed += dt;
    const wave = Math.min(WAVE.max, 1 + Math.floor(state.elapsed / WAVE.seconds));
    if (wave !== state.wave) {
      state.wave = wave;
      state.waveFlash = 1.6;
      events |= EVENT_WAVE;
    }
    state.centrePulse += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.2);
    if (state.hitFlash > 0) state.hitFlash = Math.max(0, state.hitFlash - dt * 1.4);
    if (state.waveFlash > 0) state.waveFlash = Math.max(0, state.waveFlash - dt);
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);
    if (ship.dashCooldown > 0) ship.dashCooldown = Math.max(0, ship.dashCooldown - dt);
    if (ship.dashTime > 0) ship.dashTime = Math.max(0, ship.dashTime - dt);

    // Steering: the pointer aims the ship at an angle; the keys turn it.
    let turn = SHIP.turnSpeed * (ship.dashTime > 0 ? SHIP.dashMultiplier : 1);
    if (aim !== null && aim !== undefined) {
      const delta = angleDelta(ship.angle, aim);
      const maxTurn = turn * dt;
      ship.angle += clamp(delta, -maxTurn, maxTurn);
    } else if (steer !== 0) {
      ship.angle += steer * turn * dt;
    }
    if (dash && ship.dashCooldown === 0 && !harmless) {
      ship.dashTime = SHIP.dashSeconds;
      ship.dashCooldown = SHIP.dashCooldown;
      events |= EVENT_DASH;
    }

    // Spawning: more, faster drifters as the waves climb.
    state.moteTimer -= dt;
    if (state.moteTimer <= 0) {
      const item = freeDrifter();
      if (item !== null) spawnAt(item, random, KIND_MOTE, state.wave);
      state.moteTimer += moteInterval();
    }
    state.shardTimer -= dt;
    if (state.shardTimer <= 0) {
      const item = freeDrifter();
      if (item !== null) spawnAt(item, random, KIND_SHARD, state.wave);
      state.shardTimer += shardInterval();
    }
    state.cometTimer -= dt;
    if (state.cometTimer <= 0) {
      const item = freeDrifter();
      if (item !== null) spawnAt(item, random, KIND_COMET, state.wave);
      state.cometTimer += COMET.interval;
    }

    // Drifters cross the ring; the ship catches motes and dodges shards there.
    for (let i = 0; i < drifters.length; i += 1) {
      const item = drifters[i];
      if (!item.active) continue;
      item.radius += (item.fromOutside ? -1 : 1) * item.speed * dt;
      item.spin += dt;
      const onRing = Math.abs(item.radius - RING.radius);
      const arc = Math.abs(angleDelta(ship.angle, item.angle));
      if (!harmless && onRing <= SHIP.catchBand && arc <= SHIP.catchArc && item.kind !== KIND_SHARD) {
        item.active = false;
        const x = CENTRE.x + Math.cos(item.angle) * item.radius;
        const y = CENTRE.y + Math.sin(item.angle) * item.radius;
        if (item.kind === KIND_COMET) {
          state.score += COMET.points;
          burst(x, y, true, 22);
          events |= EVENT_COMET;
        } else {
          state.combo = Math.min(COMBO_MAX, state.combo + 1);
          state.maxCombo = Math.max(state.maxCombo, state.combo);
          state.score += MOTE.points * state.combo;
          burst(x, y, true, 12);
          events |= EVENT_CATCH;
        }
        continue;
      }
      if (!harmless && item.kind === KIND_SHARD && onRing <= SHIP.hitBand && arc <= SHIP.hitArc && ship.invulnerable === 0) {
        item.active = false;
        const x = CENTRE.x + Math.cos(item.angle) * item.radius;
        const y = CENTRE.y + Math.sin(item.angle) * item.radius;
        burst(x, y, false, 20);
        state.lives -= 1;
        state.combo = 0;
        state.shake = 1;
        state.hitFlash = 1;
        ship.invulnerable = SHIP.invulnerable;
        events |= EVENT_HIT;
        if (state.lives === 0) {
          events |= EVENT_OVER;
          break;
        }
        continue;
      }
      const past = item.fromOutside ? item.radius < RING.radius - 70 : item.radius > RING.radius + 70;
      if (past) {
        item.active = false;
        if (!harmless && item.kind === KIND_MOTE) {
          state.combo = 0;
          events |= EVENT_MISS;
        }
      }
    }

    for (let i = 0; i < particles.length; i += 1) {
      const spark = particles[i];
      if (!spark.active) continue;
      spark.life -= dt;
      if (spark.life <= 0) {
        spark.active = false;
        continue;
      }
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vx *= 1 - 2.4 * dt;
      spark.vy *= 1 - 2.4 * dt;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}

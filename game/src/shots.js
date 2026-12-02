// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot, so the frame is what a short game really looks like
// and the same seed always gives the same frame.
import { RING, STEP } from './config.js';
import { angleDelta } from './random.js';
import { EVENT_OVER, KIND_MOTE, KIND_SHARD } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const WAVE_SECONDS = 48;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
/** How far ahead, in seconds, the careful pilot checks each way it could move. */
const HORIZON = 0.7;

/** Seconds until steering `direction` (-1, 0, 1) runs the ship into a shard; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const angle = state.ship.angle + direction * 2.7 * t;
    for (let i = 0; i < state.drifters.length; i += 1) {
      const item = state.drifters[i];
      if (!item.active || item.kind !== KIND_SHARD) continue;
      const radius = item.radius + (item.fromOutside ? -1 : 1) * item.speed * t;
      if (Math.abs(radius - RING.radius) <= 24 && Math.abs(angleDelta(angle, item.angle)) <= 0.21) return t;
    }
  }
  return Infinity;
}

/**
 * Steer toward the nearest mote crossing the ring; when careful, refuse any
 * move a shard would punish soon. The reckless pilot chases motes and never
 * looks at shards, so it is caught out once the shards speed up, as a hurried
 * player is.
 */
function autopilot(state, careful) {
  let mote = null;
  for (let i = 0; i < state.drifters.length; i += 1) {
    const item = state.drifters[i];
    if (!item.active || item.kind !== KIND_MOTE) continue;
    if (mote === null || Math.abs(item.radius - RING.radius) < Math.abs(mote.radius - RING.radius)) mote = item;
  }
  const target = mote === null ? state.ship.angle : mote.angle;
  const delta = angleDelta(state.ship.angle, target);
  const wanted = delta > 0.06 ? 1 : delta < -0.06 ? -1 : 0;
  if (!careful) return wanted;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, HORIZON);
  for (const direction of [0, -1, 1]) {
    if (bestTime === Infinity) break;
    const time = timeToHit(state, direction, HORIZON);
    if (time > bestTime) {
      bestTime = time;
      best = direction;
    }
  }
  return best;
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, 0, null, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'wave' ? WAVE_SECONDS : name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const careful = name !== 'end';
  for (let i = 0; i < seconds / STEP; i += 1) {
    const steer = autopilot(world.state, careful);
    const dash = Math.abs(angleDelta(world.state.ship.angle, nearestMoteAngle(world.state))) > 1.2 && world.state.ship.dashCooldown === 0;
    if (world.step(STEP, steer, null, dash, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}

function nearestMoteAngle(state) {
  let mote = null;
  for (let i = 0; i < state.drifters.length; i += 1) {
    const item = state.drifters[i];
    if (!item.active || item.kind !== KIND_MOTE) continue;
    if (mote === null || Math.abs(item.radius - RING.radius) < Math.abs(mote.radius - RING.radius)) mote = item;
  }
  return mote === null ? state.ship.angle : mote.angle;
}

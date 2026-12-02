// Lumen Orbit — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };
export const CENTRE = { x: 640, y: 360 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The ring the harvester rides: motes and shards drift across it. */
export const RING = { radius: 232, inner: 140, outer: 330 };

export const SHIP = {
  /** Radians per second the ship turns at full steer. */
  turnSpeed: 2.7,
  /** Dash multiplies turn speed while it lasts. */
  dashMultiplier: 2.3,
  dashSeconds: 0.35,
  dashCooldown: 2.0,
  /** Seconds of mercy after a shard hit. */
  invulnerable: 1.6,
  /** How close, in radians, the ship must be to catch or be hit. */
  catchArc: 0.17,
  hitArc: 0.21,
  /** How close, in pixels, a drifter must be to the ring to count. */
  catchBand: 20,
  hitBand: 24,
};

export const LIVES = 3;

/** A golden sun-mote: catch it on the ring. */
export const MOTE = {
  points: 10,
  /** Drift speed across the ring, pixels per second, plus per wave. */
  speed: 62,
  speedPerWave: 7,
  speedJitter: 26,
  /** Seconds between spawns at wave 1; shrinks every wave. */
  interval: 0.8,
  intervalScale: 0.9,
  minInterval: 0.38,
};

/** A red void shard: let it cross the ring anywhere but at your ship. */
export const SHARD = {
  speed: 84,
  speedPerWave: 10,
  speedJitter: 34,
  interval: 2.4,
  intervalScale: 0.86,
  minInterval: 0.85,
};

/** A golden comet: rare, fast, worth a bundle. */
export const COMET = {
  points: 50,
  speed: 210,
  /** Seconds between comets. */
  interval: 26,
};

/** Seconds of play per wave; difficulty stops growing at the last wave. */
export const WAVE = { seconds: 20, max: 10 };

/** Combo: each catch without a miss raises the multiplier, up to this. */
export const COMBO_MAX = 5;

/** How many drifters and sparks can exist at once; the pools are allocated once, at boot. */
export const POOL_SIZE = 56;
export const PARTICLE_POOL = 120;
export const STAR_COUNT = 130;

export const PALETTE = {
  backdrop: '#070a18',
  deep: '#0d1330',
  star: '#e8f4ff',
  ring: '#2a3a6e',
  ringGlow: '#4d6fd1',
  ship: '#5fe8ff',
  shipDark: '#1b8fb0',
  mote: '#ffd75e',
  moteCore: '#fff3c4',
  shard: '#ff4d6d',
  shardCore: '#ff8fa3',
  comet: '#ffe9a8',
  panel: '#121a38',
  panelEdge: '#3a4f92',
  text: '#f2f5ff',
  muted: '#93a1c9',
  gold: '#ffd75e',
  danger: '#ff4d6d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lumen-orbit.best';

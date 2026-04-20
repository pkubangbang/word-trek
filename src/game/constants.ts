/**
 * Game Constants
 * 
 * Central location for all game-related magic numbers and constants.
 */

// ============================================================================
// Physics & Movement
// ============================================================================

/** Spaceship movement speed (units per second) */
export const SPACESHIP_SPEED = 10;

/** Spaceship maximum X position */
export const SPACESHIP_MAX_X = 10;

/** Spaceship maximum Y position */
export const SPACESHIP_MAX_Y = 6;

/** Token approach speed (units per second) */
export const TOKEN_APPROACH_SPEED = 5;

/** Distance at which tokens become collectible */
export const TOKEN_COLLECTIBLE_DISTANCE = 5;

/** Distance at which tokens are considered missed */
export const TOKEN_MISS_DISTANCE = -2;

// ============================================================================
// Token System
// ============================================================================

/** Number of token options shown at once */
export const TOKEN_OPTIONS_COUNT = 5;

/** Distance tokens spawn from player */
export const TOKEN_SPAWN_DISTANCE = 50;

/** Vertical spacing between token lanes */
export const TOKEN_LANE_SPACING = 2;

/** Token visual size */
export const TOKEN_SIZE = 0.5;

/** Token collision radius */
export const TOKEN_COLLISION_RADIUS = 0.8;

// ============================================================================
// Temperature
// ============================================================================

/** Default temperature value */
export const TEMPERATURE_DEFAULT = 0.7;

/** Minimum temperature */
export const TEMPERATURE_MIN = 0.1;

/** Maximum temperature */
export const TEMPERATURE_MAX = 2.0;

/** Temperature adjustment step */
export const TEMPERATURE_STEP = 0.1;

// ============================================================================
// Bullet Time
// ============================================================================

/** Bullet time duration in milliseconds */
export const BULLET_TIME_DURATION = 5000;

/** Bullet time cooldown in milliseconds */
export const BULLET_TIME_COOLDOWN = 30000;

/** Time scale during bullet time (0.1 = 10% speed) */
export const BULLET_TIME_SCALE = 0.1;

/** Real-time duration of bullet time effect in ms */
export const BULLET_TIME_REAL_DURATION = 500;

// ============================================================================
// Wormhole
// ============================================================================

/** Wormhole spawn probability per token */
export const WORMHOLE_SPAWN_CHANCE = 0.02;

/** Maximum wormholes in a session */
export const WORMHOLE_MAX_COUNT = 5;

/** Wormhole collection radius */
export const WORMHOLE_COLLECTION_RADIUS = 1.5;

/** Number of divergence options per wormhole */
export const WORMHOLE_OPTIONS_COUNT = 3;

// ============================================================================
// Scoring
// ============================================================================

/** Base score per token collected */
export const SCORE_PER_TOKEN = 10;

/** Bonus multiplier for high-probability tokens */
export const SCORE_PROBABILITY_MULTIPLIER = 2;

/** Bonus for collecting a wormhole */
export const SCORE_WORMHOLE_BONUS = 100;

/** Penalty for missing a token */
export const SCORE_MISS_PENALTY = 5;

// ============================================================================
// Camera Constants
// ============================================================================

export const CAMERA = {
  FOV: 75,
  NEAR: 0.1,
  FAR: 1000,
  POSITION: { x: 0, y: 0, z: 5 },
  TARGET: { x: 0, y: 0, z: -100 },
} as const;

// ============================================================================
// Starfield Constants
// ============================================================================

export const STARFIELD = {
  COUNT: 1000,
  SPREAD: 200,
  MAX_DISTANCE: 200,
  MIN_DISTANCE: 10,
  SIZE_MIN: 0.1,
  SIZE_MAX: 0.5,
  SPEED: 20,
  COLORS: [0xffffff, 0xaaaaff, 0xffaaaa, 0xaaffaa],
} as const;

// ============================================================================
// Lighting Constants
// ============================================================================

export const LIGHTING = {
  AMBIENT: {
    color: 0x404080,
    intensity: 0.5,
  },
  DIRECTIONAL: {
    color: 0xffffff,
    intensity: 0.8,
    position: { x: 10, y: 10, z: 10 },
  },
  RIM: {
    color: 0x4060ff,
    intensity: 0.3,
    position: { x: -10, y: 0, z: -5 },
  },
} as const;

// ============================================================================
// Bloom Constants
// ============================================================================

export const BLOOM = {
  STRENGTH: 0.5,
  RADIUS: 0.4,
  THRESHOLD: 0.6,
} as const;

// ============================================================================
// Spaceship Constants
// ============================================================================

export const SPACESHIP = {
  POSITION: { x: 0, y: 0, z: 0 },
  SPEED: 10,
  SMOOTHING: 8,
  WIDTH: 1,
  LENGTH: 2,
  COLLISION_RADIUS: 1,
  BOUNDS: { LEFT: -10, RIGHT: 10, TOP: 6, BOTTOM: -6 },
} as const;

// ============================================================================
// Token Constants
// ============================================================================

export const TOKEN = {
  POOL_SIZE: 50,
  SIZE: 1,
  BASE_SPEED: 10,
  SPEED_VARIATION: 2,
  HORIZONTAL_SPREAD: 4,
  VERTICAL_SPREAD: 3,
  SPAWN_DISTANCE: 100,
  DESPAWN_DISTANCE: 5,
  COLLISION_RADIUS: 0.8,
  FONT: {
    SIZE: 48,
    FAMILY: 'Arial, sans-serif',
    COLOR: '#ffffff',
    STROKE_COLOR: '#000000',
    STROKE_WIDTH: 4,
  },
  GLOW_INTENSITY: 0.5,
} as const;

// ============================================================================
// Colors
// ============================================================================

export const COLORS = {
  BACKGROUND: 0x0a0a1a,
  TOKEN: 0x6366f1,
  TOKEN_GLOW: {
    HIGH: 0x22c55e,
    MEDIUM: 0x6366f1,
    LOW: 0xef4444,
    RARE: 0xf59e0b,
  },
  SPACESHIP: {
    BODY: 0x3b82f6,
    ACCENT: 0x22d3ee,
    ENGINE: 0x22d3ee,
  },
} as const;
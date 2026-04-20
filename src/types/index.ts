/**
 * Word-Trek: Core Type Definitions
 * 
 * Defines all interfaces and types for the game architecture.
 */

// ============================================================================
// Token System
// ============================================================================

/**
 * Represents a token/word flying toward the player
 */
export interface Token {
  /** Unique identifier */
  id: string;
  /** The token text/word */
  text: string;
  /** Probability score from LLM (0-1) */
  probability: number;
  /** 3D position in space */
  position: Vector3D;
  /** 3D velocity (movement direction) */
  velocity: Vector3D;
  /** Whether this token has been collected */
  collected: boolean;
  /** Visual state */
  state: TokenState;
  /** Optional: Token type for special handling */
  type?: TokenType;
}

export type TokenState = 'approaching' | 'collectible' | 'collected' | 'missed';

export type TokenType = 'word' | 'punctuation' | 'eof' | 'special';

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

/**
 * Token options shown to player at a decision point
 */
export interface TokenOptions {
  /** Context before this decision point */
  context: string;
  /** Available token choices */
  tokens: Token[];
  /** Timestamp when options were generated */
  timestamp: number;
}

// ============================================================================
// Spaceship & Player
// ============================================================================

/**
 * Player's spaceship state
 */
export interface Spaceship {
  /** Current position */
  position: Vector3D;
  /** Current rotation (Euler angles) */
  rotation: Vector3D;
  /** Current velocity */
  velocity: Vector3D;
  /** Current movement input state */
  input: MovementInput;
}

export interface MovementInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

// ============================================================================
// Temperature System
// ============================================================================

/**
 * Temperature controls LLM creativity/predictability
 */
export interface Temperature {
  /** Current temperature value (0.1 - 2.0) */
  value: number;
  /** Minimum allowed */
  min: number;
  /** Maximum allowed */
  max: number;
  /** Step size for adjustments */
  step: number;
}

// ============================================================================
// Wormhole System (Divergence Points)
// ============================================================================

/**
 * Wormhole allows player to branch/diverge the generation
 */
export interface Wormhole {
  /** Unique identifier */
  id: string;
  /** 3D position */
  position: Vector3D;
  /** Whether collected */
  collected: boolean;
  /** Available divergence options */
  destinations: WormholeDestination[];
  /** Position in the generated text where divergence occurs */
  textPosition: number;
}

export interface WormholeDestination {
  /** Destination identifier */
  id: string;
  /** Display label */
  label: string;
  /** Description of the branch */
  description: string;
  /** Prompt hint for generating this branch */
  promptHint: string;
}

// ============================================================================
// Game State
// ============================================================================

/**
 * Main game state container
 */
export interface GameState {
  /** Current game phase */
  phase: GamePhase;
  /** Player's spaceship */
  spaceship: Spaceship;
  /** Current temperature setting */
  temperature: Temperature;
  /** Currently visible tokens */
  tokens: Token[];
  /** Collected tokens forming the generated text */
  collectedTokens: Token[];
  /** Generated text string */
  generatedText: string;
  /** Current score */
  score: number;
  /** Active wormholes */
  wormholes: Wormhole[];
  /** Current options being presented (if any) */
  currentOptions: TokenOptions | null;
  /** Time scale (1.0 = normal, < 1.0 = slow motion) */
  timeScale: number;
  /** Bullet time remaining (ms) */
  bulletTimeRemaining: number;
  /** Generation history for wormhole navigation */
  divergenceHistory: DivergencePoint[];
}

export type GamePhase = 
  | 'loading'
  | 'ready'
  | 'playing'
  | 'paused'
  | 'wormhole-map'
  | 'game-over';

export interface DivergencePoint {
  id: string;
  textPosition: number;
  text: string;
  timestamp: number;
}

// ============================================================================
// Configuration
// ============================================================================

/**
 * Game configuration options
 */
export interface GameConfig {
  /** LLM model to use */
  modelId: string;
  /** Initial prompt/context */
  initialPrompt: string;
  /** Token spawn settings */
  tokenSpawn: TokenSpawnConfig;
  /** Spaceship movement settings */
  spaceship: SpaceshipConfig;
  /** Visual settings */
  visuals: VisualConfig;
  /** Bullet time duration in ms */
  bulletTimeDuration: number;
  /** Bullet time cooldown in ms */
  bulletTimeCooldown: number;
}

export interface TokenSpawnConfig {
  /** Distance tokens spawn from player */
  spawnDistance: number;
  /** Token approach speed */
  approachSpeed: number;
  /** Number of token options shown */
  optionsCount: number;
  /** Spacing between token lanes */
  laneSpacing: number;
}

export interface SpaceshipConfig {
  /** Movement speed */
  speed: number;
  /** Maximum X position */
  maxX: number;
  /** Maximum Y position */
  maxY: number;
}

export interface VisualConfig {
  /** Background star field density */
  starDensity: number;
  /** Enable particle effects */
  particles: boolean;
  /** Field of view */
  fov: number;
}

// ============================================================================
// Events
// ============================================================================

/**
 * Game event types
 */
export type GameEvent =
  | { type: 'token-collected'; token: Token }
  | { type: 'token-missed'; token: Token }
  | { type: 'wormhole-collected'; wormhole: Wormhole }
  | { type: 'temperature-changed'; value: number }
  | { type: 'phase-changed'; phase: GamePhase }
  | { type: 'score-updated'; score: number }
  | { type: 'bullet-time-activated' }
  | { type: 'bullet-time-ended' }
  | { type: 'generation-complete' };

export type GameEventHandler = (event: GameEvent) => void;

// ============================================================================
// Default Values
// ============================================================================

export const defaultGameConfig: GameConfig = {
  modelId: 'gemma-2-2b-it-q4f16_1-MLC',
  initialPrompt: 'Once upon a time',
  tokenSpawn: {
    spawnDistance: 50,
    approachSpeed: 5,
    optionsCount: 5,
    laneSpacing: 2,
  },
  spaceship: {
    speed: 10,
    maxX: 10,
    maxY: 6,
  },
  visuals: {
    starDensity: 200,
    particles: true,
    fov: 75,
  },
  bulletTimeDuration: 5000,
  bulletTimeCooldown: 30000,
};

export const defaultTemperature: Temperature = {
  value: 0.7,
  min: 0.1,
  max: 2.0,
  step: 0.1,
};

export const defaultSpaceship: Spaceship = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  velocity: { x: 0, y: 0, z: 0 },
  input: { up: false, down: false, left: false, right: false },
};

export const defaultGameState: GameState = {
  phase: 'loading',
  spaceship: { ...defaultSpaceship },
  temperature: { ...defaultTemperature },
  tokens: [],
  collectedTokens: [],
  generatedText: '',
  score: 0,
  wormholes: [],
  currentOptions: null,
  timeScale: 1.0,
  bulletTimeRemaining: 0,
  divergenceHistory: [],
};
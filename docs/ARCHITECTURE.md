# Word-Trek Architecture Documentation

This document provides technical details about Word-Trek's architecture, modules, and data flow for developers and contributors.

---

## Project Structure

```
word-trek/
├── src/
│   ├── main.ts                 # Application entry point
│   ├── types/
│   │   └── index.ts            # Core type definitions
│   ├── game/
│   │   ├── GameEngine.ts       # Main game loop and state
│   │   ├── World.ts            # Three.js scene management
│   │   ├── constants.ts        # Game constants and config
│   │   └── types.ts            # Game-specific types
│   ├── llm/
│   │   ├── LLMEngine.ts        # WebLLM wrapper
│   │   └── TokenSampler.ts     # Token sampling logic
│   ├── ui/
│   │   ├── UIManager.ts        # UI management
│   │   └── GameUI.ts           # HUD components
│   └── utils/
│       └── webgpu.ts           # WebGPU detection
├── assets/
│   └── svg/                    # SVG game assets
├── docs/
│   ├── ARCHITECTURE.md         # This file
│   └── CONTROLS.md             # Control reference
└── public/                     # Static assets
```

---

## Module Descriptions

### Core Types (`src/types/index.ts`)

Central type definitions used throughout the application:

- **Token** - Represents a word/token flying toward the player
- **Spaceship** - Player state including position, velocity, input
- **GameState** - Main state container for all game data
- **Temperature** - LLM sampling temperature configuration
- **Wormhole** - Divergence point for branching narratives
- **GameEvent** - Union type for all game events

### Game Engine (`src/game/GameEngine.ts`)

The `GameEngine` class is the heart of the game:

```
┌─────────────────────────────────────────────────────────────┐
│                      GameEngine                              │
├─────────────────────────────────────────────────────────────┤
│  • Owns Three.js renderer, scene, camera                    │
│  • Manages game state (GameState)                            │
│  • Runs main game loop via requestAnimationFrame            │
│  • Handles input processing                                  │
│  • Emits events for UI updates                               │
│  • Coordinates between World, LLM, and UI                    │
└─────────────────────────────────────────────────────────────┘
```

**Key Methods:**

| Method | Purpose |
|--------|---------|
| `start()` | Begin game loop |
| `stop()` | Stop game loop |
| `handleInput(key, pressed)` | Process keyboard input |
| `adjustTemperature(delta)` | Modify temperature setting |
| `activateBulletTime()` | Trigger slow-motion mode |
| `subscribe(handler)` | Listen for game events |
| `spawnTokens(tokens)` | Add new token options |

### World (`src/game/World.ts`)

Manages the 3D scene environment:

```
┌─────────────────────────────────────────────────────────────┐
│                        World                                 │
├─────────────────────────────────────────────────────────────┤
│  • Creates Three.js scene, camera, renderer                 │
│  • Generates starfield particle system                       │
│  • Sets up lighting for space atmosphere                     │
│  • Animates starfield for flight effect                      │
│  • Manages time scale for bullet time                        │
└─────────────────────────────────────────────────────────────┘
```

**Scene Composition:**

```
Scene
├── Camera (PerspectiveCamera, cockpit view)
├── AmbientLight
├── DirectionalLight (sun)
├── DirectionalLight (rim)
├── PointLight (cockpit)
├── Starfield (Points, particle system)
└── [Dynamic objects added at runtime]
    ├── Tokens (Groups with sprites)
    ├── Wormholes (Groups)
    └── Spaceship (Group)
```

### LLM Engine (`src/llm/LLMEngine.ts`)

WebLLM wrapper for browser-based LLM inference:

```
┌─────────────────────────────────────────────────────────────┐
│                       LLMEngine                               │
├─────────────────────────────────────────────────────────────┤
│  • Loads WebLLM model into GPU memory                         │
│  • Provides token probability predictions                     │
│  • Handles streaming generation                               │
│  • Manages temperature and top-k settings                    │
│  • Reports initialization progress                            │
└─────────────────────────────────────────────────────────────┘
```

**Initialization Flow:**

```
┌─────────┐     ┌──────────────┐     ┌───────────────┐
│ check   │────▶│  initialize  │────▶│  Model ready  │
│ WebGPU  │     │  (download)   │     │  for inference│
└─────────┘     └──────────────┘     └───────────────┘
     │                │
     ▼                ▼
  [Error]       [Progress callbacks]
```

**Key Methods:**

| Method | Returns | Purpose |
|--------|---------|---------|
| `initialize()` | Promise<void> | Load model into memory |
| `getTokenProbabilities(messages, k)` | Promise<TokenPrediction> | Get top-k token options |
| `generateStream(messages, callback)` | Promise<string> | Stream generated tokens |
| `setTemperature(t)` | void | Adjust sampling temperature |

### Token Sampler (`src/llm/TokenSampler.ts`)

Implements token selection algorithms:

- **Softmax** - Convert logits to probabilities
- **Temperature scaling** - Control randomness
- **Top-k sampling** - Select from top k options
- **Top-p sampling** - Nucleus sampling

```
Token Options (logits)
        │
        ▼
┌────────────────────┐
│ Apply Temperature  │  logits / temperature
└────────────────────┘
        │
        ▼
┌────────────────────┐
│    Softmax         │  exp(x) / sum(exp(x))
└────────────────────┘
        │
        ▼
┌────────────────────┐
│  Sample from       │
│  distribution      │
└────────────────────┘
        │
        ▼
   Selected Token
```

### UI Manager (`src/ui/UIManager.ts`)

Coordinates all UI elements:

- Creates HUD overlay
- Sets up keyboard controls
- Updates temperature display
- Updates generated text display
- Updates score display

### Game UI (`src/ui/GameUI.ts`)

Detailed HUD component management:

- Temperature bar with color gradient
- Score breakdown (points, words, distance)
- Generated text with auto-scroll
- FPS counter with color coding
- Event system for UI updates

---

## Data Flow Diagrams

### Game Initialization

```
┌───────────────────────────────────────────────────────────────────────┐
│                        INITIALIZATION SEQUENCE                         │
└───────────────────────────────────────────────────────────────────────┘

main.ts
    │
    ├──▶ checkWebGPUSupport()
    │        │
    │        ├─▶ [supported] ──▶ Continue
    │        └─▶ [not supported] ──▶ Show error, STOP
    │
    ├──▶ LLMEngine.initialize()
    │        │
    │        └─▶ WebLLM.CreateMLCEngine()
    │             │
    │             └─▶ Progress callbacks ──▶ Update loading UI
    │
    ├──▶ GameEngine(container, config, llmEngine)
    │        │
    │        ├──▶ createRenderer()
    │        ├──▶ createCamera()
    │        ├──▶ createSpaceship()
    │        └──▶ createStarField()
    │
    ├──▶ UIManager(container, gameEngine, llmEngine)
    │        │
    │        ├──▶ setupUI() ──▶ Create HUD elements
    │        └──▶ setupControls() ──▶ Add keyboard listeners
    │
    └──▶ GameEngine.start()
             │
             └─▶ Begin game loop
```

### Main Game Loop

```
┌───────────────────────────────────────────────────────────────────────┐
│                           GAME LOOP                                    │
└───────────────────────────────────────────────────────────────────────┘

                    ┌──────────────────┐
                    │  requestAnimation │
                    │      Frame        │
                    └────────┬─────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         UPDATE PHASE                                 │
├─────────────────────────────────────────────────────────────────────┤
│  delta = clock.getDelta() * timeScale                                │
│                                                                      │
│  ├── updateSpaceship(delta)                                          │
│  │   └── Apply input → velocity → position → bounds check            │
│  │                                                                   │
│  ├── updateTokens(delta)                                             │
│  │   └── Move tokens toward player → check collision → collect/miss  │
│  │                                                                   │
│  ├── updateBulletTime(delta)                                         │
│  │   └── Track duration → reset when expired                         │
│  │                                                                   │
│  └── updateStars(delta)                                              │
│      └── Parallax movement → recycle passed stars                     │
└─────────────────────────────────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         RENDER PHASE                                 │
├─────────────────────────────────────────────────────────────────────┤
│  renderer.render(scene, camera)                                      │
└─────────────────────────────────────────────────────────────────────┘
                             │
                             ▼
                    ┌──────────────────┐
                    │  Loop continues  │
                    └──────────────────┘
```

### Token Generation Flow

```
┌───────────────────────────────────────────────────────────────────────┐
│                    TOKEN GENERATION FLOW                               │
└───────────────────────────────────────────────────────────────────────┘

GameEngine                    LLMEngine                 TokenSampler
    │                             │                          │
    │  "Need new tokens"          │                          │
    ├────────────────────────────▶│                          │
    │                             │                          │
    │                  getTokenProbabilities(messages)       │
    │                             │                          │
    │                             ├─────────────────────────▶│
    │                             │                          │
    │                             │    applyTemperature()    │
    │                             │         softmax()        │
    │                             │    sample()             │
    │                             │◀─────────────────────────┤
    │                             │                          │
    │  TokenPrediction {          │                          │
    │    tokens: [...]            │                          │
    │    selected: {...}          │                          │
    │  }                          │                          │
    │◀────────────────────────────┤                          │
    │                             │                          │
    │  spawnTokens(tokens)        │                          │
    │  Create 3D meshes           │                          │
    │  Position in lanes          │                          │
```

### Input Processing Flow

```
┌───────────────────────────────────────────────────────────────────────┐
│                      INPUT PROCESSING                                  │
└───────────────────────────────────────────────────────────────────────┘

                          Keyboard Event
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        UIManager.handleKeyDown()                     │
├─────────────────────────────────────────────────────────────────────┤
│  WASD? ──▶ gameEngine.handleInput(key, true)                         │
│  J?    ──▶ gameEngine.adjustTemperature(+0.1)                        │
│  K?    ──▶ gameEngine.adjustTemperature(-0.1)                        │
│  Space?─▶▶ gameEngine.activateBulletTime()                          │
└─────────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        GameEngine State Update                       │
├─────────────────────────────────────────────────────────────────────┤
│  spaceship.input = { up/down/left/right }                           │
│  temperature.value = newTemperature                                  │
│  timeScale = 0.1 (bullet time)                                       │
└─────────────────────────────────────────────────────────────────────┘
                                │
                                ▼
                         Next frame update
                    (spaceship moves, tokens slow)
```

---

## Key Classes and Responsibilities

### GameEngine

**Responsibilities:**
- Own and manage game state
- Run game loop with delta time
- Process and route input
- Emit events for state changes
- Coordinate between subsystems

**State Managed:**
- `GameState` - Full game state snapshot
- `Spaceship` - Player position/input
- `Temperature` - Current LLM settings
- `Token[]` - Active tokens in scene
- `Wormhole[]` - Available divergence points

### World

**Responsibilities:**
- Create and manage Three.js scene
- Handle camera and renderer
- Animate starfield background
- Manage time scale for effects
- Provide scene modification API

**Public API:**
- `start()` / `stop()` - Control render loop
- `pause()` / `resume()` - Pause animations
- `setTimeScale(scale)` - For bullet time
- `addToScene(obj)` / `removeFromScene(obj)` - Scene management

### LLMEngine

**Responsibilities:**
- Load and initialize WebLLM model
- Provide token predictions with probabilities
- Handle streaming generation
- Manage temperature/top-k settings

**Configuration:**
- `modelId` - Which model to load
- `temperature` - Sampling temperature
- `topK` - Number of options to generate

### TokenSampler

**Responsibilities:**
- Implement sampling algorithms
- Apply temperature scaling
- Provide top-k and top-p sampling

**Algorithms:**
- `softmax()` - Probability normalization
- `applyTemperature()` - Scale logits
- `sample()` - Random selection
- `greedy()` - Always pick highest probability
- `sampleTopK()` / `sampleTopP()` - Constrained sampling

---

## Event System

The game uses an event-driven architecture for decoupling:

```typescript
type GameEvent =
  | { type: 'token-collected'; token: Token }
  | { type: 'token-missed'; token: Token }
  | { type: 'wormhole-collected'; wormhole: Wormhole }
  | { type: 'temperature-changed'; value: number }
  | { type: 'phase-changed'; phase: GamePhase }
  | { type: 'score-updated'; score: number }
  | { type: 'bullet-time-activated' }
  | { type: 'bullet-time-ended' }
  | { type: 'generation-complete' };
```

**Usage:**

```typescript
// Subscribe to events
const unsubscribe = gameEngine.subscribe((event) => {
  switch (event.type) {
    case 'token-collected':
      updateScore(event.token);
      break;
    case 'temperature-changed':
      updateTemperatureDisplay(event.value);
      break;
  }
});

// Later, unsubscribe
unsubscribe();
```

---

## Constants and Configuration

Game constants are centralized in `src/game/constants.ts`:

| Category | Constants |
|----------|-----------|
| **Physics** | `SPACESHIP_SPEED`, `SPACESHIP_MAX_X/Y`, `TOKEN_APPROACH_SPEED` |
| **Tokens** | `TOKEN_OPTIONS_COUNT`, `TOKEN_SPAWN_DISTANCE`, `TOKEN_LANE_SPACING` |
| **Temperature** | `TEMPERATURE_DEFAULT/MIN/MAX/STEP` |
| **Bullet Time** | `BULLET_TIME_DURATION`, `BULLET_TIME_SCALE`, `BULLET_TIME_COOLDOWN` |
| **Wormholes** | `WORMHOLE_SPAWN_CHANCE`, `WORMHOLE_MAX_COUNT`, `WORMHOLE_OPTIONS_COUNT` |
| **Scoring** | `SCORE_PER_TOKEN`, `SCORE_PROBABILITY_MULTIPLIER`, `SCORE_MISS_PENALTY` |
| **Visuals** | `CAMERA_FOV`, `STAR_DENSITY`, `COLORS` |

---

## WebGPU Requirements

Word-Trek requires WebGPU for LLM inference:

```
Browser WebGPU Stack:
┌──────────────────────┐
│  WebLLM.js           │
│  (Model loading,     │
│   inference API)    │
├──────────────────────┤
│  WebGPU API          │
│  (GPU compute        │
│   shaders)           │
├──────────────────────┤
│  Browser GPU Driver  │
│  (Chrome/Edge 113+)  │
├──────────────────────┤
│  GPU Hardware        │
│  (Vulkan/Metal/DX12) │
└──────────────────────┘
```

**Supported GPUs:**
- NVIDIA GTX 900 series and newer
- AMD Radeon RX 500 series and newer
- Intel Arc GPUs
- Apple M1/M2/M3 chips

---

## Extending the Codebase

### Adding a New Token Type

1. Update `TokenType` in `src/types/index.ts`
2. Add visual styling in token creation code
3. Update collision logic if needed

### Adding a New Game Phase

1. Add phase to `GamePhase` type
2. Update phase change logic in `GameEngine`
3. Add UI handling in `UIManager`

### Adding New Controls

1. Add key handler in `UIManager.handleKeyDown()`
2. Add corresponding method to `GameEngine`
3. Emit event if state change is needed

---

*"Build with understanding. Extend with purpose."*
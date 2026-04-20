/**
 * Game Engine
 * 
 * Main game loop and state management for Word-Trek.
 * Orchestrates rendering, physics, input, and game logic.
 */

import * as THREE from 'three';
import type { MLCEngine } from '@mlc-ai/web-llm';
import {
  GameState,
  GameConfig,
  Token,
  MovementInput,
  defaultGameState,
  GameEvent,
  GameEventHandler,
} from '../types/index';
import {
  SPACESHIP_SPEED,
  SPACESHIP_MAX_X,
  SPACESHIP_MAX_Y,
  BULLET_TIME_SCALE,
  BULLET_TIME_DURATION,
  SCORE_PER_TOKEN,
  TOKEN_APPROACH_SPEED,
} from './constants';

export class GameEngine {
  // Core systems
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private llmEngine: MLCEngine;
  
  // Game state
  private state: GameState;
  private config: GameConfig;
  
  // Animation
  private clock: THREE.Clock;
  private animationId: number | null = null;
  
  // 3D objects
  private spaceship: THREE.Group;
  private tokenMeshes: Map<string, THREE.Mesh>;
  private stars: THREE.Points;
  
  // Input state
  private keys: MovementInput;
  
  // Event handling
  private eventHandlers: Set<GameEventHandler>;
  
  // Bullet time tracking
  private bulletTimeActive = false;
  private bulletTimeCooldownEnd = 0;

  constructor(
    container: HTMLElement,
    config: GameConfig,
    llmEngine: MLCEngine
  ) {
    this.config = config;
    this.llmEngine = llmEngine;
    
    // Initialize state
    this.state = { ...defaultGameState };
    this.keys = { up: false, down: false, left: false, right: false };
    this.eventHandlers = new Set();
    
    // Initialize Three.js
    this.renderer = this.createRenderer(container);
    this.scene = new THREE.Scene();
    this.camera = this.createCamera();
    
    // Initialize 3D objects
    this.spaceship = this.createSpaceship();
    this.tokenMeshes = new Map();
    this.stars = this.createStarField();
    
    // Clock for delta time
    this.clock = new THREE.Clock();
    
    // Setup scene
    this.scene.add(this.spaceship);
    this.scene.add(this.stars);
    
    // Handle window resize
    window.addEventListener('resize', () => this.handleResize(container));
  }

  // ============================================================================
  // Initialization
  // ============================================================================

  private createRenderer(container: HTMLElement): THREE.WebGLRenderer {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x0a0a1a);
    container.appendChild(renderer.domElement);
    return renderer;
  }

  private createCamera(): THREE.PerspectiveCamera {
    const camera = new THREE.PerspectiveCamera(
      this.config.visuals.fov,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, 10);
    camera.lookAt(0, 0, 0);
    return camera;
  }

  private createSpaceship(): THREE.Group {
    const group = new THREE.Group();
    
    // Simple spaceship shape (placeholder - will be replaced with proper model)
    const bodyGeometry = new THREE.ConeGeometry(0.3, 1, 8);
    const bodyMaterial = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.rotation.x = Math.PI / 2;
    group.add(body);
    
    // Wings
    const wingGeometry = new THREE.BoxGeometry(1.5, 0.05, 0.3);
    const wingMaterial = new THREE.MeshBasicMaterial({ color: 0x2563eb });
    const wings = new THREE.Mesh(wingGeometry, wingMaterial);
    wings.position.z = -0.3;
    group.add(wings);
    
    return group;
  }

  private createStarField(): THREE.Points {
    const geometry = new THREE.BufferGeometry();
    const vertices: number[] = [];
    
    for (let i = 0; i < this.config.visuals.starDensity * 50; i++) {
      vertices.push(
        (Math.random() - 0.5) * 200,
        (Math.random() - 0.5) * 200,
        -Math.random() * 100
      );
    }
    
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    
    const material = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.1,
      transparent: true,
      opacity: 0.8,
    });
    
    return new THREE.Points(geometry, material);
  }

  private handleResize(container: HTMLElement): void {
    const width = container.clientWidth;
    const height = container.clientHeight;
    
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  // ============================================================================
  // Game Loop
  // ============================================================================

  /**
   * Start the game loop
   */
  start(): void {
    if (this.animationId !== null) return;
    
    this.state.phase = 'playing';
    this.clock.start();
    this.loop();
    this.emit({ type: 'phase-changed', phase: 'playing' });
  }

  /**
   * Stop the game loop
   */
  stop(): void {
    if (this.animationId === null) return;
    
    cancelAnimationFrame(this.animationId);
    this.animationId = null;
    this.clock.stop();
  }

  /**
   * Main game loop
   */
  private loop = (): void => {
    this.animationId = requestAnimationFrame(this.loop);
    
    const delta = this.clock.getDelta();
    const timeScale = this.state.timeScale;
    
    this.update(delta, timeScale);
    this.render();
  };

  /**
   * Update game state
   */
  private update(delta: number, timeScale: number): void {
    const scaledDelta = delta * timeScale;
    
    // Update spaceship
    this.updateSpaceship(scaledDelta);
    
    // Update tokens
    this.updateTokens(scaledDelta);
    
    // Update bullet time
    this.updateBulletTime(delta);
    
    // Update star field
    this.updateStars(scaledDelta);
  }

  /**
   * Render scene
   */
  private render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  // ============================================================================
  // Spaceship Control
  // ============================================================================

  private updateSpaceship(delta: number): void {
    const { input } = this.state.spaceship;
    const speed = SPACESHIP_SPEED * delta;
    
    // Calculate movement
    let dx = 0;
    let dy = 0;
    
    if (input.left) dx -= speed;
    if (input.right) dx += speed;
    if (input.up) dy += speed;
    if (input.down) dy -= speed;
    
    // Apply movement with bounds
    const newX = Math.max(-SPACESHIP_MAX_X, Math.min(SPACESHIP_MAX_X, this.state.spaceship.position.x + dx));
    const newY = Math.max(-SPACESHIP_MAX_Y, Math.min(SPACESHIP_MAX_Y, this.state.spaceship.position.y + dy));
    
    this.state.spaceship.position.x = newX;
    this.state.spaceship.position.y = newY;
    
    // Update 3D model
    this.spaceship.position.x = newX;
    this.spaceship.position.y = newY;
    
    // Add slight tilt based on movement
    this.spaceship.rotation.z = -dx * 0.1;
    this.spaceship.rotation.x = dy * 0.05;
  }

  // ============================================================================
  // Token System
  // ============================================================================

  private updateTokens(delta: number): void {
    // Move tokens toward player
    for (const token of this.state.tokens) {
      if (token.state === 'collected') continue;
      
      token.position.z -= TOKEN_APPROACH_SPEED * delta;
      
      // Update mesh position
      const mesh = this.tokenMeshes.get(token.id);
      if (mesh) {
        mesh.position.z = token.position.z;
      }
      
      // Check for collection
      if (token.position.z <= 0 && !token.collected) {
        this.checkTokenCollision(token);
      }
    }
  }

  private checkTokenCollision(token: Token): void {
    const { position } = this.state.spaceship;
    const dx = Math.abs(position.x - token.position.x);
    const dy = Math.abs(position.y - token.position.y);
    
    if (dx < 1 && dy < 1) {
      this.collectToken(token);
    } else {
      this.missToken(token);
    }
  }

  private collectToken(token: Token): void {
    token.collected = true;
    token.state = 'collected';
    this.state.collectedTokens.push(token);
    this.state.generatedText += token.text;
    this.state.score += SCORE_PER_TOKEN;
    
    this.emit({ type: 'token-collected', token });
    this.emit({ type: 'score-updated', score: this.state.score });
  }

  private missToken(token: Token): void {
    token.state = 'missed';
    this.emit({ type: 'token-missed', token });
  }

  // ============================================================================
  // Input Handling
  // ============================================================================

  /**
   * Handle input from UI layer
   */
  handleInput(key: string, pressed: boolean): void {
    switch (key) {
      case 'w':
        this.state.spaceship.input.up = pressed;
        break;
      case 'a':
        this.state.spaceship.input.left = pressed;
        break;
      case 's':
        this.state.spaceship.input.down = pressed;
        break;
      case 'd':
        this.state.spaceship.input.right = pressed;
        break;
    }
  }

  /**
   * Adjust temperature
   */
  adjustTemperature(delta: number): void {
    const temp = this.state.temperature;
    temp.value = Math.max(
      temp.min,
      Math.min(temp.max, temp.value + delta)
    );
    this.emit({ type: 'temperature-changed', value: temp.value });
  }

  /**
   * Activate bullet time
   */
  activateBulletTime(): void {
    const now = Date.now();
    
    if (this.bulletTimeActive || now < this.bulletTimeCooldownEnd) {
      return;
    }
    
    this.bulletTimeActive = true;
    this.state.timeScale = BULLET_TIME_SCALE;
    this.bulletTimeCooldownEnd = now + BULLET_TIME_DURATION;
    this.state.bulletTimeRemaining = BULLET_TIME_DURATION;
    
    this.emit({ type: 'bullet-time-activated' });
  }

  private updateBulletTime(delta: number): void {
    if (!this.bulletTimeActive) return;
    
    this.state.bulletTimeRemaining -= delta * 1000;
    
    if (this.state.bulletTimeRemaining <= 0) {
      this.bulletTimeActive = false;
      this.state.timeScale = 1.0;
      this.state.bulletTimeRemaining = 0;
      this.emit({ type: 'bullet-time-ended' });
    }
  }

  // ============================================================================
  // Star Field
  // ============================================================================

  private updateStars(delta: number): void {
    const positions = this.stars.geometry.attributes.position.array as Float32Array;
    
    for (let i = 0; i < positions.length; i += 3) {
      positions[i + 2] += delta * 10; // Move stars toward camera
      
      // Reset stars that passed the camera
      if (positions[i + 2] > 10) {
        positions[i + 2] = -100;
      }
    }
    
    this.stars.geometry.attributes.position.needsUpdate = true;
  }

  // ============================================================================
  // Event System
  // ============================================================================

  subscribe(handler: GameEventHandler): () => void {
    this.eventHandlers.add(handler);
    return () => this.eventHandlers.delete(handler);
  }

  private emit(event: GameEvent): void {
    for (const handler of this.eventHandlers) {
      handler(event);
    }
  }

  // ============================================================================
  // Public API
  // ============================================================================

  /**
   * Get current game state (read-only)
   */
  getState(): Readonly<GameState> {
    return this.state;
  }

  /**
   * Spawn new token options
   */
  spawnTokens(tokens: Token[]): void {
    for (const token of tokens) {
      this.state.tokens.push(token);
      // TODO: Create 3D mesh for token
    }
  }

  /**
   * Pause the game
   */
  pause(): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.stop();
    this.emit({ type: 'phase-changed', phase: 'paused' });
  }

  /**
   * Resume the game
   */
  resume(): void {
    if (this.state.phase !== 'paused') return;
    this.state.phase = 'playing';
    this.start();
    this.emit({ type: 'phase-changed', phase: 'playing' });
  }

  /**
   * Cleanup resources
   */
  dispose(): void {
    this.stop();
    this.renderer.dispose();
    this.scene.clear();
  }
}
/**
 * Controls.ts - Keyboard Input Handling
 * Manages all keyboard input for Word-Trek game
 * 
 * Features:
 * - WASD for spaceship movement
 * - J/K for temperature control (+/- 0.1)
 * - Space for bullet time (5s slow-mo)
 * - Event system for game actions
 */

import type { MovementInput, GamePhase } from '../types/index';

// Game action types
export type GameAction = 
  | 'move-start'
  | 'move-end'
  | 'temperature-up'
  | 'temperature-down'
  | 'bullet-time-activate'
  | 'pause'
  | 'resume'
  | 'wormhole-select'
  | 'confirm'
  | 'cancel';

// Action event detail
export interface ActionEvent {
  action: GameAction;
  key: string;
  direction?: 'up' | 'down' | 'left' | 'right';
  data?: unknown;
}

// Controls configuration
export interface ControlsConfig {
  /** Enable movement smoothing */
  smoothMovement?: boolean;
  /** Movement key repeat rate (ms) */
  keyRepeatRate?: number;
  /** Enable keyboard hints */
  showHints?: boolean;
}

const DEFAULT_CONFIG: Required<ControlsConfig> = {
  smoothMovement: true,
  keyRepeatRate: 16, // ~60fps
  showHints: true
};

// Key mapping
const KEY_MAP: Record<string, { action: GameAction; direction?: 'up' | 'down' | 'left' | 'right' }> = {
  'w': { action: 'move-start', direction: 'up' },
  'W': { action: 'move-start', direction: 'up' },
  's': { action: 'move-start', direction: 'down' },
  'S': { action: 'move-start', direction: 'down' },
  'a': { action: 'move-start', direction: 'left' },
  'A': { action: 'move-start', direction: 'left' },
  'd': { action: 'move-start', direction: 'right' },
  'D': { action: 'move-start', direction: 'right' },
  'ArrowUp': { action: 'move-start', direction: 'up' },
  'ArrowDown': { action: 'move-start', direction: 'down' },
  'ArrowLeft': { action: 'move-start', direction: 'left' },
  'ArrowRight': { action: 'move-start', direction: 'right' },
  'j': { action: 'temperature-up' },
  'J': { action: 'temperature-up' },
  'k': { action: 'temperature-down' },
  'K': { action: 'temperature-down' },
  ' ': { action: 'bullet-time-activate' },
  'p': { action: 'pause' },
  'P': { action: 'pause' },
  'Escape': { action: 'cancel' },
  'Enter': { action: 'confirm' },
};

/**
 * Controls class manages keyboard input and emits game actions
 */
export class Controls {
  private config: Required<ControlsConfig>;
  private eventTarget: EventTarget;
  
  // Key state tracking
  private keysDown: Set<string>;
  private movementKeys: Set<string>;
  private currentMovement: MovementInput;
  
  // Event listeners for cleanup
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;
  
  // Game state reference (for conditional input handling)
  private gamePhase: GamePhase = 'loading';
  private enabled: boolean = true;

  constructor(config: ControlsConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.eventTarget = new EventTarget();
    
    this.keysDown = new Set();
    this.movementKeys = new Set(['w', 'W', 'a', 'A', 's', 'S', 'd', 'D', 
                                 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
    
    this.currentMovement = { up: false, down: false, left: false, right: false };
    
    // Bind event handlers
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundBlur = this.handleBlur.bind(this);
    
    this.attach();
  }

  /**
   * Attach event listeners to window
   */
  attach(): void {
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
  }

  /**
   * Detach event listeners
   */
  detach(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
  }

  /**
   * Enable/disable input handling
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.resetMovement();
    }
  }

  /**
   * Update game phase for context-aware input
   */
  setGamePhase(phase: GamePhase): void {
    this.gamePhase = phase;
    
    // Reset movement when phase changes to non-playing
    if (phase !== 'playing') {
      this.resetMovement();
    }
  }

  /**
   * Handle key down events
   */
  private handleKeyDown(event: KeyboardEvent): void {
    if (!this.enabled) return;
    
    const key = event.key;
    
    // Prevent default for game keys
    if (key === ' ' || this.movementKeys.has(key)) {
      event.preventDefault();
    }
    
    // Skip if already pressed (key repeat)
    if (this.keysDown.has(key)) return;
    
    this.keysDown.add(key);
    
    const mapping = KEY_MAP[key];
    if (!mapping) return;
    
    // Handle movement keys
    if (mapping.direction) {
      this.currentMovement[mapping.direction] = true;
      this.emit('move-start', { key, direction: mapping.direction, data: this.currentMovement });
      return;
    }
    
    // Handle other actions
    this.emit(mapping.action, { key, data: undefined });
  }

  /**
   * Handle key up events
   */
  private handleKeyUp(event: KeyboardEvent): void {
    const key = event.key;
    this.keysDown.delete(key);
    
    const mapping = KEY_MAP[key];
    if (!mapping) return;
    
    // Handle movement key release
    if (mapping.direction) {
      this.currentMovement[mapping.direction] = false;
      this.emit('move-end', { key, direction: mapping.direction, data: this.currentMovement });
      return;
    }
  }

  /**
   * Handle window blur (reset all keys)
   */
  private handleBlur(): void {
    this.keysDown.clear();
    this.resetMovement();
  }

  /**
   * Reset movement state
   */
  private resetMovement(): void {
    const wasMoving = this.currentMovement.up || this.currentMovement.down || 
                      this.currentMovement.left || this.currentMovement.right;
    
    this.currentMovement = { up: false, down: false, left: false, right: false };
    
    if (wasMoving) {
      this.emit('move-end', { key: 'all', data: this.currentMovement });
    }
  }

  /**
   * Get current movement input state
   */
  getMovement(): MovementInput {
    return { ...this.currentMovement };
  }

  /**
   * Check if specific key is down
   */
  isKeyDown(key: string): boolean {
    return this.keysDown.has(key);
  }

  /**
   * Check if any movement key is pressed
   */
  isMoving(): boolean {
    return this.currentMovement.up || this.currentMovement.down || 
           this.currentMovement.left || this.currentMovement.right;
  }

  /**
   * Emit an action event
   */
  private emit(action: GameAction, detail: Omit<ActionEvent, 'action'>): void {
    const event: ActionEvent = { action, ...detail };
    this.eventTarget.dispatchEvent(new CustomEvent(action, { detail: event }));
    // Also emit generic 'action' event
    this.eventTarget.dispatchEvent(new CustomEvent('action', { detail: event }));
  }

  /**
   * Subscribe to specific action
   */
  on(action: GameAction | 'action', handler: (event: ActionEvent) => void): void {
    this.eventTarget.addEventListener(action, ((e: Event) => {
      const customEvent = e as CustomEvent<ActionEvent>;
      handler(customEvent.detail);
    }) as unknown as EventListener);
  }

  /**
   * Unsubscribe from action
   */
  off(action: GameAction | 'action', handler: (event: ActionEvent) => void): void {
    this.eventTarget.removeEventListener(action, handler as unknown as EventListener);
  }

  /**
   * Subscribe to movement changes
   */
  onMovement(handler: (movement: MovementInput) => void): void {
    this.on('move-start', (e) => handler(e.data as MovementInput));
    this.on('move-end', (e) => handler(e.data as MovementInput));
  }

  /**
   * Subscribe to bullet time activation
   */
  onBulletTime(handler: () => void): void {
    this.on('bullet-time-activate', () => handler());
  }

  /**
   * Subscribe to temperature changes
   */
  onTemperatureChange(handler: (direction: 'up' | 'down') => void): void {
    this.on('temperature-up', () => handler('up'));
    this.on('temperature-down', () => handler('down'));
  }

  /**
   * Subscribe to pause
   */
  onPause(handler: () => void): void {
    this.on('pause', () => handler());
  }

  /**
   * Subscribe to confirm (Enter key)
   */
  onConfirm(handler: () => void): void {
    this.on('confirm', () => handler());
  }

  /**
   * Subscribe to cancel (Escape key)
   */
  onCancel(handler: () => void): void {
    this.on('cancel', () => handler());
  }

  /**
   * Get keyboard hints for display
   */
  static getHints(): { key: string; action: string }[] {
    return [
      { key: 'W/A/S/D', action: 'Navigate spaceship' },
      { key: 'J', action: 'Increase temperature (+0.1)' },
      { key: 'K', action: 'Decrease temperature (-0.1)' },
      { key: 'Space', action: 'Bullet Time (5s slow-mo)' },
      { key: 'P', action: 'Pause game' },
      { key: 'Esc', action: 'Cancel / Close modal' },
    ];
  }

  /**
   * Cleanup and remove all listeners
   */
  destroy(): void {
    this.detach();
    this.keysDown.clear();
    this.resetMovement();
  }
}

export default Controls;
/**
 * GameUI.ts - HUD Overlay Management
 * Handles all heads-up display elements for Word-Trek game
 * 
 * Integrates with game types from @types/index
 */

import type { 
  GameState, 
  Temperature, 
  GameEvent,
  defaultTemperature 
} from '../types/index';

// UI Event Types
export interface UIEventMap {
  'temperature-change': { temperature: number };
  'text-update': { text: string; newWord: string };
  'score-update': { score: number; wordsCollected: number; distance: number };
  'fps-update': { fps: number };
}

// UI Configuration
export interface UIConfig {
  maxGeneratedTextLines?: number;
  showFPS?: boolean;
  temperatureRange?: { min: number; max: number; step: number };
}

const DEFAULT_CONFIG: Required<UIConfig> = {
  maxGeneratedTextLines: 3,
  showFPS: true,
  temperatureRange: { min: 0.1, max: 2.0, step: 0.1 }
};

/**
 * GameUI - Main HUD overlay manager
 * Manages temperature display, generated text, score, and FPS counter
 */
export class GameUI {
  private container: HTMLElement;
  private temperatureDisplay!: HTMLElement;
  private textDisplay!: HTMLElement;
  private scoreDisplay!: HTMLElement;
  private fpsDisplay!: HTMLElement;
  private config: Required<UIConfig>;
  private currentTemperature: number = 1.0;
  private generatedText: string = '';
  private currentFPS: number = 0;
  
  // Event system
  private eventTarget: EventTarget;

  constructor(container: HTMLElement, config: UIConfig = {}) {
    this.container = container;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.eventTarget = new EventTarget();
    
    this.initUI();
  }

  /**
   * Initialize all UI elements
   */
  private initUI(): void {
    // Create main HUD container
    const hud = document.createElement('div');
    hud.className = 'game-hud';
    hud.innerHTML = `
      <!-- Temperature Display -->
      <div class="hud-temperature">
        <div class="temp-label">TEMPERATURE</div>
        <div class="temp-value-container">
          <div class="temp-bar">
            <div class="temp-fill"></div>
          </div>
          <span class="temp-value">1.0</span>
        </div>
        <div class="temp-indicator">
          <span class="temp-hot">🔥</span>
          <span class="temp-cold">❄️</span>
        </div>
      </div>

      <!-- Score/Progress Display -->
      <div class="hud-score">
        <div class="score-item">
          <span class="score-label">SCORE</span>
          <span class="score-value" id="score-points">0</span>
        </div>
        <div class="score-item">
          <span class="score-label">WORDS</span>
          <span class="score-value" id="score-words">0</span>
        </div>
        <div class="score-item">
          <span class="score-label">DISTANCE</span>
          <span class="score-value" id="score-distance">0</span>
        </div>
      </div>

      <!-- Generated Text Display -->
      <div class="hud-text">
        <div class="text-container">
          <span class="text-label">GENERATED TEXT</span>
          <p class="text-content" id="generated-text">""</p>
        </div>
      </div>

      <!-- FPS Counter -->
      <div class="hud-fps">
        <span id="fps-value">60</span> FPS
      </div>
    `;

    this.container.appendChild(hud);

    // Cache element references
    this.temperatureDisplay = hud.querySelector('.hud-temperature')!;
    this.textDisplay = hud.querySelector('#generated-text')!;
    this.scoreDisplay = hud.querySelector('.hud-score')!;
    this.fpsDisplay = hud.querySelector('.hud-fps')! as HTMLElement;

    // Hide FPS if configured
    if (!this.config.showFPS) {
      (this.fpsDisplay as HTMLElement).style.display = 'none';
    }

    // Initial temperature update
    this.updateTemperature(this.currentTemperature);
  }

  /**
   * Update temperature display with visual feedback
   */
  updateTemperature(temp: number): void {
    this.currentTemperature = Math.max(
      this.config.temperatureRange.min,
      Math.min(this.config.temperatureRange.max, temp)
    );

    const valueEl = this.temperatureDisplay.querySelector('.temp-value');
    const fillEl = this.temperatureDisplay.querySelector('.temp-fill') as HTMLElement;
    
    if (valueEl) {
      valueEl.textContent = this.currentTemperature.toFixed(1);
    }

    if (fillEl) {
      // Calculate fill percentage (0-100%)
      const range = this.config.temperatureRange.max - this.config.temperatureRange.min;
      const percentage = ((this.currentTemperature - this.config.temperatureRange.min) / range) * 100;
      fillEl.style.width = `${percentage}%`;

      // Update color based on temperature
      // Blue (cold) -> Green (balanced) -> Red (hot)
      const hue = 240 - (percentage * 2.4); // 240 (blue) to 0 (red)
      fillEl.style.backgroundColor = `hsl(${hue}, 80%, 50%)`;
    }

    // Add pulse animation for significant changes
    this.temperatureDisplay.classList.add('temp-pulse');
    setTimeout(() => this.temperatureDisplay.classList.remove('temp-pulse'), 300);

    // Emit event
    this.emit('temperature-change', { temperature: this.currentTemperature });
  }

  /**
   * Get current temperature
   */
  getTemperature(): number {
    return this.currentTemperature;
  }

  /**
   * Increase temperature by step
   */
  increaseTemperature(): void {
    this.updateTemperature(this.currentTemperature + this.config.temperatureRange.step);
  }

  /**
   * Decrease temperature by step
   */
  decreaseTemperature(): void {
    this.updateTemperature(this.currentTemperature - this.config.temperatureRange.step);
  }

  /**
   * Update generated text display
   */
  updateGeneratedText(text: string, newWord?: string): void {
    this.generatedText = text;
    
    // Truncate if too long, showing recent words
    const words = text.split(' ');
    let displayText = text;
    if (words.length > 50) {
      displayText = '...' + words.slice(-50).join(' ');
    }
    
    this.textDisplay.textContent = `"${displayText}"`;

    // Highlight animation for new word
    if (newWord) {
      this.textDisplay.classList.add('text-highlight');
      setTimeout(() => this.textDisplay.classList.remove('text-highlight'), 500);
    }

    // Auto-scroll to show latest
    const container = this.textDisplay.parentElement;
    if (container) {
      container.scrollLeft = container.scrollWidth;
    }

    this.emit('text-update', { text, newWord: newWord || '' });
  }

  /**
   * Append a word to generated text
   */
  appendWord(word: string): void {
    const newText = this.generatedText ? `${this.generatedText} ${word}` : word;
    this.updateGeneratedText(newText, word);
  }

  /**
   * Get current generated text
   */
  getGeneratedText(): string {
    return this.generatedText;
  }

  /**
   * Update score display
   */
  updateScore(score: number, wordsCollected: number, distance: number): void {
    const pointsEl = this.scoreDisplay.querySelector('#score-points');
    const wordsEl = this.scoreDisplay.querySelector('#score-words');
    const distanceEl = this.scoreDisplay.querySelector('#score-distance');

    if (pointsEl) pointsEl.textContent = score.toString();
    if (wordsEl) wordsEl.textContent = wordsCollected.toString();
    if (distanceEl) distanceEl.textContent = distance.toFixed(0);

    // Add pop animation
    this.scoreDisplay.classList.add('score-pop');
    setTimeout(() => this.scoreDisplay.classList.remove('score-pop'), 200);

    this.emit('score-update', { score, wordsCollected, distance });
  }

  /**
   * Update FPS counter
   */
  updateFPS(fps: number): void {
    this.currentFPS = fps;
    const fpsEl = this.fpsDisplay.querySelector('#fps-value') as HTMLElement | null;
    if (fpsEl) {
      fpsEl.textContent = Math.round(fps).toString();
      
      // Color code FPS (green = good, yellow = ok, red = bad)
      if (fps >= 55) {
        fpsEl.style.color = '#4ade80';
      } else if (fps >= 30) {
        fpsEl.style.color = '#fbbf24';
      } else {
        fpsEl.style.color = '#ef4444';
      }
    }

    this.emit('fps-update', { fps });
  }

  /**
   * Show/hide FPS counter
   */
  toggleFPS(visible: boolean): void {
    this.fpsDisplay.style.display = visible ? 'block' : 'none';
  }

  /**
   * Event system - emit event
   */
  private emit<K extends keyof UIEventMap>(type: K, detail: UIEventMap[K]): void {
    this.eventTarget.dispatchEvent(new CustomEvent(type, { detail }));
  }

  /**
   * Event system - subscribe to event
   */
  on<K extends keyof UIEventMap>(type: K, handler: (detail: UIEventMap[K]) => void): void {
    this.eventTarget.addEventListener(type, ((e: CustomEvent<UIEventMap[K]>) => handler(e.detail)) as EventListener);
  }

  /**
   * Event system - unsubscribe from event
   */
  off<K extends keyof UIEventMap>(type: K, handler: (detail: UIEventMap[K]) => void): void {
    this.eventTarget.removeEventListener(type, ((e: CustomEvent<UIEventMap[K]>) => handler(e.detail)) as EventListener);
  }

  /**
   * Cleanup and destroy UI
   */
  destroy(): void {
    const hud = this.container.querySelector('.game-hud');
    if (hud) {
      hud.remove();
    }
  }
}

export default GameUI;
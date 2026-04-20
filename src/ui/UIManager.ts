/**
 * UI Manager
 * 
 * Manages all UI components, controls, and overlays.
 * Handles keyboard input and game state display.
 */

import type { GameEngine } from '@game/GameEngine';
import type { LLMEngine } from '@llm/LLMEngine';

export class UIManager {
  private container: HTMLElement;
  private gameEngine: GameEngine;
  private llmEngine: LLMEngine;
  private uiOverlay: HTMLDivElement | null = null;

  constructor(
    container: HTMLElement,
    gameEngine: GameEngine,
    llmEngine: LLMEngine
  ) {
    this.container = container;
    this.gameEngine = gameEngine;
    this.llmEngine = llmEngine;
    this.setupUI();
    this.setupControls();
  }

  /**
   * Create UI overlay structure
   */
  private setupUI(): void {
    this.uiOverlay = document.createElement('div');
    this.uiOverlay.id = 'ui-overlay';
    this.uiOverlay.innerHTML = `
      <div class="hud">
        <div class="temperature-display">Temperature: 0.7</div>
        <div class="score-display">Score: 0</div>
      </div>
      <div class="generated-text">
        <p class="text-content"></p>
      </div>
      <div class="controls-hint">
        WASD: Navigate | J/K: Temperature | Space: Bullet Time
      </div>
    `;
    this.container.appendChild(this.uiOverlay);
  }

  /**
   * Setup keyboard controls
   */
  private setupControls(): void {
    window.addEventListener('keydown', (e) => this.handleKeyDown(e));
    window.addEventListener('keyup', (e) => this.handleKeyUp(e));
  }

  private handleKeyDown(event: KeyboardEvent): void {
    switch (event.key.toLowerCase()) {
      case 'w':
      case 'a':
      case 's':
      case 'd':
        // Navigation
        this.gameEngine.handleInput(event.key.toLowerCase(), true);
        break;
      case 'j':
        // Increase temperature
        this.gameEngine.adjustTemperature(0.1);
        break;
      case 'k':
        // Decrease temperature
        this.gameEngine.adjustTemperature(-0.1);
        break;
      case ' ':
        // Bullet time
        event.preventDefault();
        this.gameEngine.activateBulletTime();
        break;
    }
  }

  private handleKeyUp(event: KeyboardEvent): void {
    switch (event.key.toLowerCase()) {
      case 'w':
      case 'a':
      case 's':
      case 'd':
        this.gameEngine.handleInput(event.key.toLowerCase(), false);
        break;
    }
  }

  /**
   * Update UI displays
   */
  updateTemperature(temperature: number): void {
    const display = this.uiOverlay?.querySelector('.temperature-display');
    if (display) {
      display.textContent = `Temperature: ${temperature.toFixed(1)}`;
    }
  }

  updateGeneratedText(text: string): void {
    const content = this.uiOverlay?.querySelector('.text-content');
    if (content) {
      content.textContent = text;
    }
  }

  updateScore(score: number): void {
    const display = this.uiOverlay?.querySelector('.score-display');
    if (display) {
      display.textContent = `Score: ${score}`;
    }
  }
}
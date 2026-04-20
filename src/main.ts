/**
 * Word-Trek: Main Entry Point
 * 
 * Initializes the game engine, LLM, and UI systems.
 * Handles WebGPU compatibility check and loading sequence.
 * 
 * @module main
 * @description Bootstrap file that orchestrates all game systems
 * @author Word-Trek Team
 * @version 0.1.0
 */

import { World } from '@game/World';
import { LLMEngine } from '@llm/LLMEngine';
import { GameUI } from '@ui/GameUI';
import { checkWebGPUSupport } from '@utils/webgpu';

// DOM Elements
/** Loading screen overlay element */
const loadingScreen = document.getElementById('loading');
/** WebGPU not supported warning element */
const webgpuWarning = document.getElementById('webgpu-warning');
/** Main application container element */
const appContainer = document.getElementById('app');

// Check for dev mode (bypass WebGPU check)
const urlParams = new URLSearchParams(window.location.search);
const isDevMode = urlParams.has('devmode') || urlParams.has('dev');

/**
 * Initialize the game
 * 
 * Performs the complete game initialization sequence:
 * 1. Check WebGPU support (required for LLM inference)
 * 2. Initialize World (Three.js scene, starfield)
 * 3. Create GameUI (HUD overlays, controls)
 * 4. Initialize LLM Engine (downloads model if needed)
 * 5. Start the render loop
 * 
 * @returns Promise that resolves when game is fully initialized
 * @throws Error if WebGPU is not supported or initialization fails
 * 
 * @example
 * // Called automatically on DOMContentLoaded
 * // No manual invocation needed
 */
async function init(): Promise<void> {
  console.log('🚀 Word-Trek initializing...');
  console.log('🔧 Dev mode:', isDevMode ? 'ENABLED' : 'disabled');
  
  // Check WebGPU support (skip in dev mode)
  if (!isDevMode) {
    const webgpuSupported = await checkWebGPUSupport();
    
    if (!webgpuSupported) {
      console.error('WebGPU not supported');
      webgpuWarning?.classList.add('show');
      loadingScreen?.classList.add('hidden');
      return;
    }
    
    console.log('✓ WebGPU supported');
  } else {
    console.log('⚠️ Dev mode: Skipping WebGPU check');
  }
  
  try {
    // Initialize World (3D scene)
    console.log('Initializing 3D world...');
    const world = new World();
    appContainer?.appendChild(world.getCanvas());
    
    // Initialize UI
    console.log('Setting up UI...');
    const ui = new GameUI(appContainer!);
    
    // Initialize LLM Engine (or skip in dev mode)
    let llmEngine: LLMEngine | null = null;
    
    if (isDevMode) {
      console.log('⚠️ Dev mode: Skipping LLM initialization');
      console.log('📝 Note: Token prediction will not work without LLM');
    } else {
      console.log('Loading LLM engine...');
      llmEngine = new LLMEngine({
        modelId: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC',
        temperature: 1.0,
        topK: 5,
        onProgress: (progress) => {
          updateLoadingProgress(`Loading model: ${(progress.progress * 100).toFixed(0)}%`);
        },
      });
      
      await llmEngine.initialize();
    }
    
    // Hide loading screen
    loadingScreen?.classList.add('hidden');
    
    // Start the render loop
    console.log('🎮 Starting game loop...');
    world.start();
    
    // Store references for debugging
    (window as unknown as Record<string, unknown>).__wordTrek = {
      world,
      llmEngine,
      ui,
    };
    
    console.log('✅ Word-Trek ready!');
    
  } catch (error) {
    console.error('Failed to initialize Word-Trek:', error);
    updateLoadingProgress('Failed to load. Please refresh.');
  }
}

/**
 * Update loading progress text
 */
function updateLoadingProgress(message: string): void {
  const subtext = loadingScreen?.querySelector('.loader-subtext');
  if (subtext) {
    subtext.textContent = message;
  }
}

// Start initialization when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Handle errors
window.addEventListener('error', (event) => {
  console.error('Global error:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
});
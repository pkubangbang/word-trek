/**
 * UI Module Index
 * 
 * Exports all UI components for Word-Trek game:
 * - GameUI: HUD overlay with temperature, text, score displays
 * - WormholeMap: Divergence selection modal
 * - Controls: Keyboard input handling
 * - UIManager: Main UI coordinator
 */

export { GameUI } from './GameUI';
export type { UIEventMap, UIConfig } from './GameUI';

export { WormholeMap } from './WormholeMap';
export type { ConversationBranch, WormholeMapConfig } from './WormholeMap';
// Note: WormholeDestination type is re-exported from @types/index

export { Controls } from './Controls';
export type { GameAction, ActionEvent, ControlsConfig } from './Controls';

export { UIManager } from './UIManager';

// Re-export types from core for convenience
export type { 
  MovementInput, 
  GamePhase,
  WormholeDestination 
} from '../types/index';

// Re-export styles path for convenience
export const UI_STYLES_PATH = './ui/styles.css';
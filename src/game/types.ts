/**
 * Game Module Types
 * 
 * Type definitions for game mechanics and 3D rendering.
 */

import * as THREE from 'three';

// ============================================================================
// Vector Types
// ============================================================================

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

// ============================================================================
// Token Types
// ============================================================================

export type TokenTier = 'high' | 'medium' | 'low' | 'rare';

export interface TokenData {
  text: string;
  probability: number;
  tier: TokenTier;
  tokenId?: number;
  isWormhole?: boolean;
}

export interface Token3D {
  group: THREE.Group;
  textSprite: THREE.Sprite;
  glowMesh?: THREE.Mesh;
  data: TokenData;
  position: Vec3;
  velocity: Vec3;
  active: boolean;
  collided: boolean;
}

export interface TokenPool {
  tokens: Token3D[];
  nextIndex: number;
  size: number;
}

// ============================================================================
// Spaceship Types
// ============================================================================

export interface SpaceshipState {
  position: Vec3;
  targetPosition: Vec3;
  velocity: Vec3;
  rotation: Vec3;
  bulletTime: boolean;
  bulletTimeRemaining: number;
}

export interface MovementInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

// ============================================================================
// World Types
// ============================================================================

export interface WorldState {
  initialized: boolean;
  paused: boolean;
  timeScale: number;
  elapsedTime: number;
}

// ============================================================================
// Render Config
// ============================================================================

export type QualityLevel = 'low' | 'medium' | 'high';

export interface RenderConfig {
  targetFPS: number;
  quality: QualityLevel;
  postProcessing: boolean;
  bloom: boolean;
  starDensity: number;
}
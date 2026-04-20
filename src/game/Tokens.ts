/**
 * Word-Trek: Tokens Module
 * 
 * Manages flying token/word objects in the 3D scene.
 * Implements object pooling for performance and text sprites for words.
 */

import * as THREE from 'three';
import { TOKEN, COLORS } from './constants';
import type { TokenData, Token3D, TokenPool, TokenTier } from './types';

/**
 * Tokens - Manages flying word tokens in the 3D scene
 * 
 * Responsibilities:
 * - Create and manage token objects with text sprites
 * - Object pooling for performance (reuse tokens)
 * - Token movement and collision detection
 * - Glow effects for tokens
 */
export class Tokens {
  /** Parent scene to add tokens to */
  private scene: THREE.Scene;
  
  /** Token pool for reuse */
  private pool: TokenPool;
  
  /** Canvas for generating text textures */
  private textCanvas: HTMLCanvasElement;
  
  /** Canvas context for text rendering */
  private textContext: CanvasRenderingContext2D;
  
  /** Camera reference for distance calculations */
  private camera: THREE.Camera;
  
  /** Callback when token is collected */
  private onTokenCollected: ((token: TokenData) => void) | null = null;
  
  /** Active tokens in scene */
  private activeTokens: Set<Token3D> = new Set();

  constructor(scene: THREE.Scene, camera: THREE.Camera) {
    this.scene = scene;
    this.camera = camera;
    
    // Create canvas for text rendering
    this.textCanvas = document.createElement('canvas');
    this.textCanvas.width = 512;
    this.textCanvas.height = 128;
    this.textContext = this.textCanvas.getContext('2d')!;
    
    // Initialize token pool
    this.pool = {
      tokens: [],
      nextIndex: 0,
      size: TOKEN.POOL_SIZE,
    };
    
    // Pre-populate pool
    this.initializePool();
  }

  /**
   * Initialize token pool with reusable objects
   */
  private initializePool(): void {
    for (let i = 0; i < this.pool.size; i++) {
      const token = this.createToken();
      token.active = false;
      this.pool.tokens.push(token);
    }
  }

  /**
   * Create a single token object
   */
  private createToken(): Token3D {
    const group = new THREE.Group();
    
    // Create text sprite
    const textSprite = this.createTextSprite('');
    
    // Create glow mesh
    const glowMesh = this.createGlowMesh();
    
    group.add(textSprite);
    group.add(glowMesh);
    
    // Initially hidden
    group.visible = false;
    
    return {
      group,
      textSprite,
      glowMesh,
      data: { text: '', probability: 0, tier: 'medium' },
      position: { x: 0, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: TOKEN.BASE_SPEED },
      active: false,
      collided: false,
    };
  }

  /**
   * Create text sprite for token
   */
  private createTextSprite(text: string): THREE.Sprite {
    const texture = this.createTextTexture(text);
    
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      blending: THREE.AdditiveBlending,
    });
    
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(TOKEN.SIZE * 2, TOKEN.SIZE * 0.5, 1);
    
    return sprite;
  }

  /**
   * Create text texture from canvas
   */
  private createTextTexture(text: string): THREE.CanvasTexture {
    const ctx = this.textContext;
    const canvas = this.textCanvas;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Setup text style
    ctx.font = `bold ${TOKEN.FONT.SIZE}px ${TOKEN.FONT.FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Draw stroke (outline)
    ctx.strokeStyle = TOKEN.FONT.STROKE_COLOR;
    ctx.lineWidth = TOKEN.FONT.STROKE_WIDTH;
    ctx.strokeText(text, canvas.width / 2, canvas.height / 2);
    
    // Draw fill
    ctx.fillStyle = TOKEN.FONT.COLOR;
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    
    return texture;
  }

  /**
   * Create glow effect mesh for token
   */
  private createGlowMesh(): THREE.Mesh {
    // Create a circular glow geometry
    const geometry = new THREE.CircleGeometry(TOKEN.SIZE * 0.8, 32);
    
    // Glow material with additive blending
    const material = new THREE.MeshBasicMaterial({
      color: COLORS.TOKEN_GLOW.MEDIUM,
      transparent: true,
      opacity: TOKEN.GLOW_INTENSITY,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.z = -0.1; // Behind the text
    
    return mesh;
  }

  /**
   * Get glow color based on token tier
   */
  private getGlowColor(tier: TokenTier): number {
    switch (tier) {
      case 'high':
        return COLORS.TOKEN_GLOW.HIGH;
      case 'medium':
        return COLORS.TOKEN_GLOW.MEDIUM;
      case 'low':
        return COLORS.TOKEN_GLOW.LOW;
      case 'rare':
        return COLORS.TOKEN_GLOW.RARE;
      default:
        return COLORS.TOKEN_GLOW.MEDIUM;
    }
  }

  /**
   * Get a token from the pool (or recycle)
   */
  private getTokenFromPool(): Token3D {
    // Try to find inactive token
    for (let i = 0; i < this.pool.tokens.length; i++) {
      const index = (this.pool.nextIndex + i) % this.pool.tokens.length;
      const token = this.pool.tokens[index];
      if (!token.active) {
        this.pool.nextIndex = (index + 1) % this.pool.tokens.length;
        return token;
      }
    }
    
    // Pool exhausted, create new token (will grow pool)
    const newToken = this.createToken();
    this.pool.tokens.push(newToken);
    this.pool.size++;
    return newToken;
  }

  /**
   * Spawn tokens in the scene
   */
  public spawnTokens(tokens: TokenData[]): void {
    // Calculate positions for multiple tokens
    const count = tokens.length;
    const totalWidth = (count - 1) * TOKEN.HORIZONTAL_SPREAD;
    const startX = -totalWidth / 2;
    
    tokens.forEach((tokenData, index) => {
      const token = this.getTokenFromPool();
      
      // Reset token state
      token.active = true;
      token.collided = false;
      token.data = tokenData;
      
      // Set position
      token.position = {
        x: startX + index * TOKEN.HORIZONTAL_SPREAD + (Math.random() - 0.5) * 2,
        y: (Math.random() - 0.5) * TOKEN.VERTICAL_SPREAD,
        z: -TOKEN.SPAWN_DISTANCE,
      };
      
      // Set velocity (flying toward player)
      token.velocity = {
        x: 0,
        y: 0,
        z: TOKEN.BASE_SPEED + (Math.random() - 0.5) * TOKEN.SPEED_VARIATION,
      };
      
      // Update visual position
      token.group.position.set(
        token.position.x,
        token.position.y,
        token.position.z
      );
      
      // Update text
      this.updateTokenText(token);
      
      // Update glow color
      this.updateTokenGlow(token);
      
      // Show token
      token.group.visible = true;
      this.scene.add(token.group);
      this.activeTokens.add(token);
    });
  }

  /**
   * Update token text sprite
   */
  private updateTokenText(token: Token3D): void {
    const texture = this.createTextTexture(token.data.text);
    (token.textSprite.material as THREE.SpriteMaterial).map = texture;
    token.textSprite.material.needsUpdate = true;
  }

  /**
   * Update token glow based on tier
   */
  private updateTokenGlow(token: Token3D): void {
    if (token.glowMesh) {
      const material = token.glowMesh.material as THREE.MeshBasicMaterial;
      material.color.setHex(this.getGlowColor(token.data.tier));
      
      // Rare tokens get pulsing glow
      if (token.data.tier === 'rare' || token.data.isWormhole) {
        material.opacity = TOKEN.GLOW_INTENSITY * 1.5;
      }
    }
  }

  /**
   * Update all active tokens
   */
  public update(deltaTime: number): void {
    for (const token of this.activeTokens) {
      if (!token.active) continue;
      
      // Update position based on velocity
      token.position.x += token.velocity.x * deltaTime;
      token.position.y += token.velocity.y * deltaTime;
      token.position.z += token.velocity.z * deltaTime;
      
      // Update mesh position
      token.group.position.set(
        token.position.x,
        token.position.y,
        token.position.z
      );
      
      // Make token face camera (billboard effect)
      token.group.lookAt(this.camera.position);
      
      // Check if token passed behind camera
      if (token.position.z > TOKEN.DESPAWN_DISTANCE) {
        this.deactivateToken(token);
      }
    }
  }

  /**
   * Check collision between player position and tokens
   */
  public checkCollisions(playerPosition: THREE.Vector3, collisionRadius: number): TokenData[] {
    const collidedTokens: TokenData[] = [];
    
    for (const token of this.activeTokens) {
      if (!token.active || token.collided) continue;
      
      // Calculate distance
      const dx = token.position.x - playerPosition.x;
      const dy = token.position.y - playerPosition.y;
      const dz = token.position.z - playerPosition.z;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      
      // Check collision
      if (distance < collisionRadius + TOKEN.COLLISION_RADIUS) {
        token.collided = true;
        collidedTokens.push(token.data);
        
        // Trigger callback
        if (this.onTokenCollected) {
          this.onTokenCollected(token.data);
        }
      }
    }
    
    return collidedTokens;
  }

  /**
   * Deactivate a token (return to pool)
   */
  private deactivateToken(token: Token3D): void {
    token.active = false;
    token.group.visible = false;
    this.scene.remove(token.group);
    this.activeTokens.delete(token);
  }

  /**
   * Set callback for token collection
   */
  public setOnTokenCollected(callback: (token: TokenData) => void): void {
    this.onTokenCollected = callback;
  }

  /**
   * Get all active tokens
   */
  public getActiveTokens(): Token3D[] {
    return Array.from(this.activeTokens);
  }

  /**
   * Clear all active tokens
   */
  public clearAll(): void {
    for (const token of this.activeTokens) {
      this.deactivateToken(token);
    }
  }

  /**
   * Dispose of all resources
   */
  public dispose(): void {
    this.clearAll();
    
    for (const token of this.pool.tokens) {
      token.group.traverse((child) => {
        if (child instanceof THREE.Mesh || child instanceof THREE.Sprite) {
          child.geometry?.dispose();
          if (child.material instanceof THREE.Material) {
            child.material.dispose();
          } else if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          }
        }
      });
    }
    
    this.pool.tokens = [];
    this.pool.size = 0;
  }
}

export default Tokens;
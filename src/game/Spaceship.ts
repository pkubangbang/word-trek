/**
 * Word-Trek: Spaceship Module
 * 
 * Player spaceship with smooth movement and collision detection.
 * Simple geometric shape positioned at the bottom center of the screen.
 */

import * as THREE from 'three';
import { SPACESHIP, COLORS } from './constants';
import type { SpaceshipState, MovementInput, Vec3 } from './types';

/**
 * Spaceship - Player controlled spaceship
 * 
 * Responsibilities:
 * - Create and manage spaceship 3D mesh
 * - Handle smooth movement interpolation
 * - Detect collisions with tokens
 * - Manage bullet time ability
 */
export class Spaceship {
  /** Three.js group containing spaceship */
  public group: THREE.Group;
  
  /** Spaceship mesh */
  private mesh: THREE.Group;
  
  /** Engine glow mesh */
  private engineGlow: THREE.Mesh;
  
  /** Current state */
  public state: SpaceshipState;
  
  /** Movement input state */
  private input: MovementInput;
  
  /** Collision bounding sphere */
  private boundingSphere: THREE.Sphere;
  
  /** Event listeners for input */
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;

  constructor() {
    // Initialize state
    this.state = {
      position: { ...SPACESHIP.POSITION },
      targetPosition: { ...SPACESHIP.POSITION },
      velocity: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      bulletTime: false,
      bulletTimeRemaining: 0,
    };
    
    // Initialize input
    this.input = {
      up: false,
      down: false,
      left: false,
      right: false,
    };
    
    // Create collision sphere
    this.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(0, 0, 0),
      SPACESHIP.COLLISION_RADIUS
    );
    
    // Create spaceship
    this.group = new THREE.Group();
    this.mesh = this.createSpaceship();
    this.engineGlow = this.createEngineGlow();
    
    this.group.add(this.mesh);
    this.group.add(this.engineGlow);
    
    // Set initial position
    this.group.position.set(
      SPACESHIP.POSITION.x,
      SPACESHIP.POSITION.y,
      SPACESHIP.POSITION.z
    );
    
    // Bind event handlers
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    
    // Setup input listeners
    this.setupInput();
  }

  /**
   * Create spaceship geometry
   * Simple geometric shape: cone body + wing details
   */
  private createSpaceship(): THREE.Group {
    const ship = new THREE.Group();
    
    // Main body (elongated cone pointing forward)
    const bodyGeometry = new THREE.ConeGeometry(
      SPACESHIP.WIDTH / 2,
      SPACESHIP.LENGTH,
      8
    );
    bodyGeometry.rotateX(Math.PI / 2); // Point forward
    
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: COLORS.SPACESHIP.BODY,
      metalness: 0.6,
      roughness: 0.3,
    });
    
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.z = -SPACESHIP.LENGTH / 4; // Shift back so nose is at origin
    ship.add(body);
    
    // Cockpit (small sphere on top)
    const cockpitGeometry = new THREE.SphereGeometry(0.3, 16, 16);
    const cockpitMaterial = new THREE.MeshStandardMaterial({
      color: COLORS.SPACESHIP.ACCENT,
      metalness: 0.8,
      roughness: 0.2,
      emissive: COLORS.SPACESHIP.ACCENT,
      emissiveIntensity: 0.3,
    });
    
    const cockpit = new THREE.Mesh(cockpitGeometry, cockpitMaterial);
    cockpit.position.set(0, 0.4, -SPACESHIP.LENGTH / 4);
    ship.add(cockpit);
    
    // Wings (flat cones on sides)
    const wingGeometry = new THREE.ConeGeometry(0.8, 1.5, 4);
    wingGeometry.rotateZ(Math.PI / 2);
    
    const wingMaterial = new THREE.MeshStandardMaterial({
      color: COLORS.SPACESHIP.BODY,
      metalness: 0.5,
      roughness: 0.4,
    });
    
    // Left wing
    const leftWing = new THREE.Mesh(wingGeometry, wingMaterial);
    leftWing.position.set(-0.8, 0, -0.2);
    leftWing.rotation.y = -Math.PI / 6;
    ship.add(leftWing);
    
    // Right wing
    const rightWing = new THREE.Mesh(wingGeometry, wingMaterial.clone());
    rightWing.position.set(0.8, 0, -0.2);
    rightWing.rotation.y = Math.PI / 6;
    ship.add(rightWing);
    
    // Accent stripes (thin boxes)
    const stripeGeometry = new THREE.BoxGeometry(0.1, 0.02, 1.5);
    const stripeMaterial = new THREE.MeshStandardMaterial({
      color: COLORS.SPACESHIP.ACCENT,
      emissive: COLORS.SPACESHIP.ACCENT,
      emissiveIntensity: 0.5,
    });
    
    const leftStripe = new THREE.Mesh(stripeGeometry, stripeMaterial);
    leftStripe.position.set(-0.4, 0.35, -0.3);
    ship.add(leftStripe);
    
    const rightStripe = new THREE.Mesh(stripeGeometry, stripeMaterial);
    rightStripe.position.set(0.4, 0.35, -0.3);
    ship.add(rightStripe);
    
    return ship;
  }

  /**
   * Create engine glow effect
   */
  private createEngineGlow(): THREE.Mesh {
    // Engine exhaust glow
    const geometry = new THREE.ConeGeometry(0.4, 1.5, 8);
    geometry.rotateX(-Math.PI / 2);
    
    const material = new THREE.MeshBasicMaterial({
      color: COLORS.SPACESHIP.ENGINE,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
    });
    
    const glow = new THREE.Mesh(geometry, material);
    glow.position.set(0, 0, SPACESHIP.LENGTH / 2 + 0.5);
    
    return glow;
  }

  /**
   * Setup keyboard input listeners
   */
  private setupInput(): void {
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
  }

  /**
   * Handle key down events
   */
  private handleKeyDown(event: KeyboardEvent): void {
    switch (event.key.toLowerCase()) {
      case 'w':
      case 'arrowup':
        this.input.up = true;
        break;
      case 's':
      case 'arrowdown':
        this.input.down = true;
        break;
      case 'a':
      case 'arrowleft':
        this.input.left = true;
        break;
      case 'd':
      case 'arrowright':
        this.input.right = true;
        break;
    }
  }

  /**
   * Handle key up events
   */
  private handleKeyUp(event: KeyboardEvent): void {
    switch (event.key.toLowerCase()) {
      case 'w':
      case 'arrowup':
        this.input.up = false;
        break;
      case 's':
      case 'arrowdown':
        this.input.down = false;
        break;
      case 'a':
      case 'arrowleft':
        this.input.left = false;
        break;
      case 'd':
      case 'arrowright':
        this.input.right = false;
        break;
    }
  }

  /**
   * Update spaceship position and state
   */
  public update(deltaTime: number): void {
    // Calculate target position based on input
    if (this.input.up) this.state.targetPosition.y += SPACESHIP.SPEED * deltaTime;
    if (this.input.down) this.state.targetPosition.y -= SPACESHIP.SPEED * deltaTime;
    if (this.input.left) this.state.targetPosition.x -= SPACESHIP.SPEED * deltaTime;
    if (this.input.right) this.state.targetPosition.x += SPACESHIP.SPEED * deltaTime;
    
    // Clamp target position to bounds
    this.state.targetPosition.x = Math.max(
      SPACESHIP.BOUNDS.LEFT,
      Math.min(SPACESHIP.BOUNDS.RIGHT, this.state.targetPosition.x)
    );
    this.state.targetPosition.y = Math.max(
      SPACESHIP.BOUNDS.BOTTOM,
      Math.min(SPACESHIP.BOUNDS.TOP, this.state.targetPosition.y)
    );
    
    // Smooth movement (lerp)
    const lerpFactor = 1 - Math.pow(1 - SPACESHIP.SMOOTHING * deltaTime, 1);
    
    this.state.position.x += (this.state.targetPosition.x - this.state.position.x) * lerpFactor;
    this.state.position.y += (this.state.targetPosition.y - this.state.position.y) * lerpFactor;
    
    // Update velocity for visual effects
    this.state.velocity.x = (this.state.targetPosition.x - this.state.position.x) * 5;
    this.state.velocity.y = (this.state.targetPosition.y - this.state.position.y) * 5;
    
    // Calculate rotation based on velocity (tilt in movement direction)
    this.state.rotation.z = -this.state.velocity.x * 0.1;
    this.state.rotation.x = this.state.velocity.y * 0.05;
    
    // Update mesh position and rotation
    this.group.position.set(
      this.state.position.x,
      this.state.position.y,
      this.state.position.z
    );
    
    this.group.rotation.set(
      this.state.rotation.x,
      this.state.rotation.y,
      this.state.rotation.z
    );
    
    // Animate engine glow
    this.animateEngine(deltaTime);
    
    // Handle bullet time
    if (this.state.bulletTime) {
      this.state.bulletTimeRemaining -= deltaTime;
      if (this.state.bulletTimeRemaining <= 0) {
        this.state.bulletTime = false;
      }
    }
    
    // Update collision sphere
    this.boundingSphere.center.set(
      this.state.position.x,
      this.state.position.y,
      this.state.position.z
    );
  }

  /**
   * Animate engine glow effect
   */
  private animateEngine(deltaTime: number): void {
    // Pulsing glow effect
    const pulse = 0.7 + Math.sin(Date.now() * 0.01) * 0.3;
    const material = this.engineGlow.material as THREE.MeshBasicMaterial;
    material.opacity = pulse * 0.8;
    
    // Scale based on movement speed
    const speedFactor = 1 + Math.abs(this.state.velocity.x) * 0.05 + Math.abs(this.state.velocity.y) * 0.05;
    this.engineGlow.scale.set(speedFactor, 1, speedFactor);
  }

  /**
   * Activate bullet time ability
   */
  public activateBulletTime(duration: number = 5): void {
    this.state.bulletTime = true;
    this.state.bulletTimeRemaining = duration;
  }

  /**
   * Get current position
   */
  public getPosition(): Vec3 {
    return { ...this.state.position };
  }

  /**
   * Get current velocity
   */
  public getVelocity(): Vec3 {
    return { ...this.state.velocity };
  }

  /**
   * Get collision sphere for detection
   */
  public getCollisionSphere(): THREE.Sphere {
    return this.boundingSphere;
  }

  /**
   * Set position directly (for external control)
   */
  public setPosition(x: number, y: number, z?: number): void {
    this.state.position.x = x;
    this.state.position.y = y;
    if (z !== undefined) this.state.position.z = z;
    
    this.state.targetPosition.x = x;
    this.state.targetPosition.y = y;
  }

  /**
   * Reset to initial position
   */
  public reset(): void {
    this.state.position = { ...SPACESHIP.POSITION };
    this.state.targetPosition = { ...SPACESHIP.POSITION };
    this.state.velocity = { x: 0, y: 0, z: 0 };
    this.state.rotation = { x: 0, y: 0, z: 0 };
    this.state.bulletTime = false;
    this.state.bulletTimeRemaining = 0;
    
    // Reset input
    this.input = {
      up: false,
      down: false,
      left: false,
      right: false,
    };
    
    // Update mesh
    this.group.position.set(
      SPACESHIP.POSITION.x,
      SPACESHIP.POSITION.y,
      SPACESHIP.POSITION.z
    );
    this.group.rotation.set(0, 0, 0);
  }

  /**
   * Dispose of spaceship resources
   */
  public dispose(): void {
    // Remove event listeners
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    
    // Dispose geometries and materials
    this.group.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (child.material instanceof THREE.Material) {
          child.material.dispose();
        } else if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose());
        }
      }
    });
  }
}

export default Spaceship;
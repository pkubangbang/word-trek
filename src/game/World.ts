/**
 * Word-Trek: World Module
 * 
 * Three.js scene setup for the 3D space environment.
 * Handles scene, camera, renderer, lighting, and starfield background.
 */

import * as THREE from 'three';
import {
  CAMERA,
  STARFIELD,
  LIGHTING,
  COLORS,
  BLOOM,
} from './constants';

/**
 * Simple 3D vector interface
 */
interface Vector3D {
  x: number;
  y: number;
  z: number;
}

/**
 * World state for tracking
 */
interface WorldState {
  initialized: boolean;
  paused: boolean;
  timeScale: number;
  elapsedTime: number;
}

/**
 * World - Manages the 3D scene environment
 * 
 * Responsibilities:
 * - Initialize Three.js scene, camera, renderer
 * - Create and animate starfield background
 * - Set up cockpit view camera
 * - Manage lighting for space atmosphere
 * - Handle render loop
 */
export class World {
  /** Three.js scene */
  public scene: THREE.Scene;
  
  /** Three.js camera (cockpit view) */
  public camera: THREE.PerspectiveCamera;
  
  /** WebGL renderer */
  public renderer: THREE.WebGLRenderer;
  
  /** Starfield particle system */
  private starfield: THREE.Points | null = null;
  
  /** Star velocities for animation */
  private starVelocities: Float32Array;
  
  /** World state */
  public state: WorldState;
  
  /** Animation frame ID */
  private animationId: number | null = null;
  
  /** Last frame timestamp */
  private lastTime: number = 0;
  
  /** Callback for animation frame */
  private animationCallback: ((deltaTime: number) => void) | null = null;

  constructor(container?: HTMLElement) {
    // Initialize state
    this.state = {
      initialized: false,
      paused: false,
      timeScale: 1,
      elapsedTime: 0,
    };
    
    // Create scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(COLORS.BACKGROUND);
    
    // Create camera
    this.camera = new THREE.PerspectiveCamera(
      CAMERA.FOV,
      window.innerWidth / window.innerHeight,
      CAMERA.NEAR,
      CAMERA.FAR
    );
    this.camera.position.set(CAMERA.POSITION.x, CAMERA.POSITION.y, CAMERA.POSITION.z);
    this.camera.lookAt(CAMERA.TARGET.x, CAMERA.TARGET.y, CAMERA.TARGET.z);
    
    // Create renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    // Initialize star velocities array
    this.starVelocities = new Float32Array(STARFIELD.COUNT);
    
    // Setup scene components
    this.setupLighting();
    this.createStarfield();
    
    // Add to container if provided
    if (container) {
      container.appendChild(this.renderer.domElement);
    }
    
    // Handle window resize
    window.addEventListener('resize', this.handleResize.bind(this));
    
    this.state.initialized = true;
  }

  /**
   * Set up lighting for space atmosphere
   */
  private setupLighting(): void {
    // Ambient light for base visibility
    const ambientLight = new THREE.AmbientLight(
      LIGHTING.AMBIENT.color,
      LIGHTING.AMBIENT.intensity
    );
    this.scene.add(ambientLight);
    
    // Main directional light (sun)
    const directionalLight = new THREE.DirectionalLight(
      LIGHTING.DIRECTIONAL.color,
      LIGHTING.DIRECTIONAL.intensity
    );
    directionalLight.position.set(
      LIGHTING.DIRECTIONAL.position.x,
      LIGHTING.DIRECTIONAL.position.y,
      LIGHTING.DIRECTIONAL.position.z
    );
    this.scene.add(directionalLight);
    
    // Rim light for depth
    const rimLight = new THREE.DirectionalLight(
      LIGHTING.RIM.color,
      LIGHTING.RIM.intensity
    );
    rimLight.position.set(
      LIGHTING.RIM.position.x,
      LIGHTING.RIM.position.y,
      LIGHTING.RIM.position.z
    );
    this.scene.add(rimLight);
    
    // Add subtle point light at camera for cockpit visibility
    const cockpitLight = new THREE.PointLight(0xffffff, 0.2, 10);
    cockpitLight.position.copy(this.camera.position);
    this.scene.add(cockpitLight);
  }

  /**
   * Create starfield particle system
   * Uses BufferGeometry and Points for efficient rendering
   */
  private createStarfield(): void {
    const positions = new Float32Array(STARFIELD.COUNT * 3);
    const colors = new Float32Array(STARFIELD.COUNT * 3);
    const sizes = new Float32Array(STARFIELD.COUNT);
    
    const color = new THREE.Color();
    
    for (let i = 0; i < STARFIELD.COUNT; i++) {
      const i3 = i * 3;
      
      // Random position in a box around the camera
      // Stars are distributed in front and around the player
      positions[i3] = (Math.random() - 0.5) * STARFIELD.SPREAD;
      positions[i3 + 1] = (Math.random() - 0.5) * STARFIELD.SPREAD;
      positions[i3 + 2] = -Math.random() * STARFIELD.MAX_DISTANCE;
      
      // Random color from palette
      const colorIndex = Math.floor(Math.random() * STARFIELD.COLORS.length);
      color.setHex(STARFIELD.COLORS[colorIndex]);
      colors[i3] = color.r;
      colors[i3 + 1] = color.g;
      colors[i3 + 2] = color.b;
      
      // Random size
      sizes[i] = STARFIELD.SIZE_MIN + Math.random() * (STARFIELD.SIZE_MAX - STARFIELD.SIZE_MIN);
      
      // Random velocity for parallax effect
      this.starVelocities[i] = STARFIELD.SPEED * (0.5 + Math.random() * 0.5);
    }
    
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    // Custom shader material for better star appearance
    const material = new THREE.PointsMaterial({
      size: 0.3,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
    });
    
    this.starfield = new THREE.Points(geometry, material);
    this.scene.add(this.starfield);
  }

  /**
   * Update starfield animation
   * Stars move toward camera for flying-through-space effect
   */
  private updateStarfield(deltaTime: number): void {
    if (!this.starfield) return;
    
    const positions = this.starfield.geometry.attributes.position.array as Float32Array;
    
    for (let i = 0; i < STARFIELD.COUNT; i++) {
      const i3 = i * 3;
      
      // Move star toward camera (positive Z direction)
      positions[i3 + 2] += this.starVelocities[i] * deltaTime * this.state.timeScale;
      
      // Reset star if it passes behind camera
      if (positions[i3 + 2] > CAMERA.POSITION.z + STARFIELD.MIN_DISTANCE) {
        // Reset to far distance
        positions[i3 + 2] = -STARFIELD.MAX_DISTANCE + Math.random() * 50;
        // Randomize X and Y
        positions[i3] = (Math.random() - 0.5) * STARFIELD.SPREAD;
        positions[i3 + 1] = (Math.random() - 0.5) * STARFIELD.SPREAD;
      }
    }
    
    this.starfield.geometry.attributes.position.needsUpdate = true;
  }

  /**
   * Handle window resize
   */
  private handleResize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    
    this.renderer.setSize(width, height);
  }

  /**
   * Set the animation callback for custom updates
   */
  public setAnimationCallback(callback: (deltaTime: number) => void): void {
    this.animationCallback = callback;
  }

  /**
   * Main animation loop
   */
  private animate(timestamp: number): void {
    if (this.state.paused) {
      this.animationId = requestAnimationFrame(this.animate.bind(this));
      return;
    }
    
    // Calculate delta time
    const deltaTime = Math.min((timestamp - this.lastTime) / 1000, 0.1);
    this.lastTime = timestamp;
    
    // Update elapsed time
    this.state.elapsedTime += deltaTime * this.state.timeScale;
    
    // Update starfield
    this.updateStarfield(deltaTime);
    
    // Call custom animation callback
    if (this.animationCallback) {
      this.animationCallback(deltaTime * this.state.timeScale);
    }
    
    // Render scene
    this.renderer.render(this.scene, this.camera);
    
    // Continue loop
    this.animationId = requestAnimationFrame(this.animate.bind(this));
  }

  /**
   * Start the render loop
   */
  public start(): void {
    if (this.animationId !== null) return;
    
    this.lastTime = performance.now();
    this.state.paused = false;
    this.animationId = requestAnimationFrame(this.animate.bind(this));
  }

  /**
   * Stop the render loop
   */
  public stop(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  /**
   * Pause the world (stops animations but keeps render loop)
   */
  public pause(): void {
    this.state.paused = true;
  }

  /**
   * Resume the world
   */
  public resume(): void {
    this.state.paused = false;
  }

  /**
   * Set time scale for bullet time effect
   */
  public setTimeScale(scale: number): void {
    this.state.timeScale = Math.max(0.1, Math.min(1, scale));
  }

  /**
   * Get the canvas element
   */
  public getCanvas(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  /**
   * Add object to scene
   */
  public addToScene(object: THREE.Object3D): void {
    this.scene.add(object);
  }

  /**
   * Remove object from scene
   */
  public removeFromScene(object: THREE.Object3D): void {
    this.scene.remove(object);
  }

  /**
   * Dispose of all resources
   */
  public dispose(): void {
    this.stop();
    
    // Dispose starfield
    if (this.starfield) {
      this.starfield.geometry.dispose();
      (this.starfield.material as THREE.Material).dispose();
    }
    
    // Dispose renderer
    this.renderer.dispose();
    
    // Remove event listeners
    window.removeEventListener('resize', this.handleResize.bind(this));
  }
}

export default World;
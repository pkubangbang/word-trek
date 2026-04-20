/**
 * WormholeMap.ts - Divergence Selection UI
 * Modal overlay for selecting conversation branches when wormhole is collected
 * 
 * Integrates with game types from @types/index
 */

import type { 
  WormholeDestination, 
  DivergencePoint,
  GamePhase 
} from '../types/index';

// Branch visualization types (local to UI)
export interface ConversationBranch {
  id: string;
  text: string;
  preview: string;
  position: { x: number; y: number };
  connections: string[];
  isCurrent?: boolean;
  isDestination?: boolean;
}

// Map Configuration
export interface WormholeMapConfig {
  animationDuration?: number;
  enableKeyboardNav?: boolean;
}

const DEFAULT_CONFIG: Required<WormholeMapConfig> = {
  animationDuration: 300,
  enableKeyboardNav: true
};

/**
 * WormholeMap - Modal for selecting conversation divergence points
 * Displays a tree visualization of branches and allows selection
 */
export class WormholeMap {
  private container: HTMLElement;
  private modal: HTMLElement | null = null;
  private branches: Map<string, ConversationBranch> = new Map();
  private destinations: WormholeDestination[] = [];
  private selectedDestination: string | null = null;
  private currentIndex: number = 0;
  private config: Required<WormholeMapConfig>;
  private isOpen: boolean = false;
  
  // Event system
  private eventTarget: EventTarget;
  
  // Keyboard listener reference for cleanup
  private keyboardHandler: ((e: KeyboardEvent) => void) | null = null;

  constructor(container: HTMLElement, config: WormholeMapConfig = {}) {
    this.container = container;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.eventTarget = new EventTarget();
  }

  /**
   * Set available branches for the map
   */
  setBranches(branches: ConversationBranch[]): void {
    this.branches.clear();
    branches.forEach(branch => {
      this.branches.set(branch.id, branch);
    });
  }

  /**
   * Set available destinations for current wormhole
   */
  setDestinations(destinations: WormholeDestination[]): void {
    this.destinations = destinations;
    this.currentIndex = 0;
    this.selectedDestination = destinations[0]?.id || null;
  }

  /**
   * Open the wormhole map modal
   */
  open(): void {
    if (this.isOpen) return;
    
    this.isOpen = true;
    this.createModal();
    
    // Pause game (emit event)
    this.emit('wormhole-open', { timestamp: Date.now() });
    
    // Add keyboard navigation
    if (this.config.enableKeyboardNav) {
      this.keyboardHandler = this.handleKeyboard.bind(this);
      document.addEventListener('keydown', this.keyboardHandler);
    }
    
    // Animate in
    requestAnimationFrame(() => {
      this.modal?.classList.add('wormhole-modal-visible');
    });
  }

  /**
   * Close the wormhole map modal
   */
  close(): void {
    if (!this.isOpen) return;
    
    // Animate out
    this.modal?.classList.remove('wormhole-modal-visible');
    
    setTimeout(() => {
      this.destroyModal();
      this.isOpen = false;
      
      // Resume game (emit event)
      this.emit('wormhole-close', { timestamp: Date.now() });
      
      // Remove keyboard listener
      if (this.keyboardHandler) {
        document.removeEventListener('keydown', this.keyboardHandler);
        this.keyboardHandler = null;
      }
    }, this.config.animationDuration);
  }

  /**
   * Select a destination and navigate
   */
  selectDestination(destinationId: string): void {
    const destination = this.destinations.find(d => d.id === destinationId);
    if (!destination) return;
    
    this.selectedDestination = destinationId;
    this.emit('destination-selected', { 
      destinationId,
      destination
    });
    
    // Close after selection
    setTimeout(() => this.close(), 200);
  }

  /**
   * Create modal DOM structure
   */
  private createModal(): void {
    this.modal = document.createElement('div');
    this.modal.className = 'wormhole-modal';
    this.modal.innerHTML = `
      <div class="wormhole-backdrop"></div>
      <div class="wormhole-content">
        <div class="wormhole-header">
          <h2 class="wormhole-title">🌀 WORMHOLE</h2>
          <p class="wormhole-subtitle">Choose your path through the conversation</p>
        </div>
        
        <div class="wormhole-map-container">
          <svg class="wormhole-map-svg" viewBox="0 0 400 300">
            <!-- Branch tree visualization -->
            <g class="branch-connections" id="wormhole-connections"></g>
            <g class="branch-nodes" id="wormhole-nodes"></g>
          </svg>
        </div>
        
        <div class="wormhole-destinations" id="wormhole-destinations">
          <!-- Destination buttons rendered here -->
        </div>
        
        <div class="wormhole-footer">
          <span class="wormhole-hint">Click a destination or use arrow keys + Enter</span>
          <button class="wormhole-cancel" id="wormhole-cancel">Cancel (Esc)</button>
        </div>
      </div>
    `;

    this.container.appendChild(this.modal);

    // Render destinations
    this.renderDestinations();
    
    // Render branch tree
    this.renderBranchTree();

    // Add event listeners
    const cancelBtn = this.modal.querySelector('#wormhole-cancel');
    cancelBtn?.addEventListener('click', () => this.close());
    
    const backdrop = this.modal.querySelector('.wormhole-backdrop');
    backdrop?.addEventListener('click', () => this.close());
  }

  /**
   * Render destination selection buttons
   */
  private renderDestinations(): void {
    const container = this.modal?.querySelector('#wormhole-destinations');
    if (!container) return;

    container.innerHTML = this.destinations.map((dest, index) => `
      <button class="wormhole-destination ${index === this.currentIndex ? 'selected' : ''}" 
              data-id="${dest.id}">
        <span class="destination-icon">📍</span>
        <span class="destination-label">${dest.label}</span>
        <span class="destination-preview">${dest.description}</span>
      </button>
    `).join('');

    // Add click handlers
    container.querySelectorAll('.wormhole-destination').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = (e.currentTarget as HTMLElement).dataset.id;
        if (id) this.selectDestination(id);
      });
    });
  }

  /**
   * Render branch tree visualization in SVG
   */
  private renderBranchTree(): void {
    const connectionsGroup = this.modal?.querySelector('#wormhole-connections');
    const nodesGroup = this.modal?.querySelector('#wormhole-nodes');
    if (!connectionsGroup || !nodesGroup) return;

    // Clear existing
    connectionsGroup.innerHTML = '';
    nodesGroup.innerHTML = '';

    // Build tree from branches
    const branchArray = Array.from(this.branches.values());
    
    // Simple tree layout algorithm
    const nodeWidth = 80;
    const nodeHeight = 40;
    const levelHeight = 60;
    
    // Group by depth (simplified)
    branchArray.forEach((branch, index) => {
      const level = this.calculateBranchDepth(branch, branchArray);
      const siblingsAtLevel = branchArray.filter(b => this.calculateBranchDepth(b, branchArray) === level);
      const siblingIndex = siblingsAtLevel.indexOf(branch);
      
      const x = 200 + (siblingIndex - siblingsAtLevel.length / 2) * nodeWidth;
      const y = level * levelHeight + 40;

      // Draw node
      const node = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      node.classList.add('branch-node');
      node.setAttribute('transform', `translate(${x}, ${y})`);
      
      const isCurrent = branch.isCurrent;
      const isDest = this.destinations.some(d => d.id === branch.id);
      
      node.innerHTML = `
        <rect class="node-rect ${isCurrent ? 'current' : ''} ${isDest ? 'destination' : ''}"
              x="-35" y="-15" width="70" height="30" rx="5"/>
        <text class="node-text" text-anchor="middle" dy="5">${branch.preview}</text>
      `;
      
      nodesGroup.appendChild(node);

      // Draw connections
      branch.connections.forEach(connId => {
        const connectedBranch = this.branches.get(connId);
        if (connectedBranch) {
          const connLevel = this.calculateBranchDepth(connectedBranch, branchArray);
          const connSiblings = branchArray.filter(b => this.calculateBranchDepth(b, branchArray) === connLevel);
          const connSiblingIndex = connSiblings.indexOf(connectedBranch);
          
          const connX = 200 + (connSiblingIndex - connSiblings.length / 2) * nodeWidth;
          const connY = connLevel * levelHeight + 40;

          const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
          line.classList.add('branch-line');
          line.setAttribute('x1', String(x));
          line.setAttribute('y1', String(y + 15));
          line.setAttribute('x2', String(connX));
          line.setAttribute('y2', String(connY - 15));
          
          connectionsGroup.appendChild(line);
        }
      });
    });
  }

  /**
   * Calculate branch depth in tree (simplified heuristic)
   */
  private calculateBranchDepth(branch: ConversationBranch, allBranches: ConversationBranch[]): number {
    if (branch.isCurrent) return 0;
    // Simple depth based on connections
    const parentBranch = allBranches.find(b => b.connections.includes(branch.id));
    if (!parentBranch) return 1;
    return this.calculateBranchDepth(parentBranch, allBranches) + 1;
  }

  /**
   * Handle keyboard navigation
   */
  private handleKeyboard(e: KeyboardEvent): void {
    if (!this.isOpen) return;

    switch (e.key) {
      case 'ArrowLeft':
      case 'ArrowUp':
        e.preventDefault();
        this.navigateDestinations(-1);
        break;
      case 'ArrowRight':
      case 'ArrowDown':
        e.preventDefault();
        this.navigateDestinations(1);
        break;
      case 'Enter':
        e.preventDefault();
        if (this.selectedDestination) {
          this.selectDestination(this.selectedDestination);
        }
        break;
      case 'Escape':
        e.preventDefault();
        this.close();
        break;
    }
  }

  /**
   * Navigate through destinations
   */
  private navigateDestinations(direction: number): void {
    const count = this.destinations.length;
    this.currentIndex = (this.currentIndex + direction + count) % count;
    this.selectedDestination = this.destinations[this.currentIndex].id;
    
    // Update visual selection
    const buttons = this.modal?.querySelectorAll('.wormhole-destination');
    buttons?.forEach((btn, index) => {
      btn.classList.toggle('selected', index === this.currentIndex);
    });
  }

  /**
   * Remove modal from DOM
   */
  private destroyModal(): void {
    this.modal?.remove();
    this.modal = null;
  }

  /**
   * Event system - emit
   */
  private emit(type: string, detail: unknown): void {
    this.eventTarget.dispatchEvent(new CustomEvent(type, { detail }));
  }

  /**
   * Event system - subscribe
   */
  on(type: 'wormhole-open' | 'wormhole-close' | 'destination-selected', 
     handler: (detail: unknown) => void): void {
    this.eventTarget.addEventListener(type, ((e: CustomEvent) => handler(e.detail)) as EventListener);
  }

  /**
   * Event system - unsubscribe
   */
  off(type: string, handler: (detail: unknown) => void): void {
    this.eventTarget.removeEventListener(type, handler as EventListener);
  }

  /**
   * Check if modal is open
   */
  isOpenState(): boolean {
    return this.isOpen;
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.close();
    if (this.keyboardHandler) {
      document.removeEventListener('keydown', this.keyboardHandler);
    }
  }
}

export default WormholeMap;
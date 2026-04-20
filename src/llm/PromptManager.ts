/**
 * PromptManager.ts - Prompt and conversation handling for Word-Trek
 * 
 * Manages conversation history, wormhole branching (save/restore states),
 * tracks generated text, and supports different prompt templates.
 */

export interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ConversationState {
  id: string;
  messages: Message[];
  generatedText: string;
  selectedTokens: string[];
  timestamp: number;
  parentId: string | undefined;
  children: string[];
}

export interface PromptTemplate {
  name: string;
  systemPrompt: string;
  userPrefix?: string;
  userSuffix?: string;
  assistantPrefix?: string;
  assistantSuffix?: string;
}

export interface PromptManagerConfig {
  maxHistoryLength?: number;
  defaultTemplate?: PromptTemplate;
}

// Predefined prompt templates
export const PROMPT_TEMPLATES: Record<string, PromptTemplate> = {
  default: {
    name: "default",
    systemPrompt: "You are a creative storyteller. Continue the story naturally, one word at a time.",
  },
  creative: {
    name: "creative",
    systemPrompt: "You are an imaginative writer. Create vivid, engaging prose with unexpected turns.",
  },
  adventure: {
    name: "adventure",
    systemPrompt: "You are narrating an exciting adventure story. Keep the action moving with descriptive language.",
  },
  romance: {
    name: "romance",
    systemPrompt: "You are writing a romantic story. Focus on emotions and character interactions.",
  },
  thriller: {
    name: "thriller",
    systemPrompt: "You are crafting a suspenseful thriller. Build tension and mystery with each word.",
  },
  educational: {
    name: "educational",
    systemPrompt: "You are teaching through storytelling. Weave educational content naturally into the narrative.",
  },
  language: {
    name: "language",
    systemPrompt: "You are helping the user learn language patterns. Use varied vocabulary and clear grammar.",
  },
};

/**
 * PromptManager - Handles conversation state and wormhole branching
 */
export class PromptManager {
  private currentConversationId: string;
  private conversations: Map<string, ConversationState> = new Map();
  private maxHistoryLength: number;
  private currentTemplate: PromptTemplate;
  private generatedText: string = "";
  private selectedTokens: string[] = [];

  constructor(config: PromptManagerConfig = {}) {
    this.maxHistoryLength = config.maxHistoryLength ?? 100;
    this.currentTemplate = config.defaultTemplate ?? PROMPT_TEMPLATES.default;
    
    // Create initial conversation
    this.currentConversationId = this.generateId();
    this.createConversation(this.currentConversationId);
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  /**
   * Create a new conversation state
   */
  private createConversation(id: string, parentId?: string): ConversationState {
    const state: ConversationState = {
      id,
      messages: [
        {
          role: "system",
          content: this.currentTemplate.systemPrompt,
        },
      ],
      generatedText: "",
      selectedTokens: [],
      timestamp: Date.now(),
      parentId,
      children: [],
    };
    
    this.conversations.set(id, state);
    
    // Link to parent
    if (parentId) {
      const parent = this.conversations.get(parentId);
      if (parent) {
        parent.children.push(id);
      }
    }
    
    return state;
  }

  /**
   * Get current conversation state
   */
  getCurrentState(): ConversationState | undefined {
    return this.conversations.get(this.currentConversationId);
  }

  /**
   * Get conversation by ID
   */
  getConversation(id: string): ConversationState | undefined {
    return this.conversations.get(id);
  }

  /**
   * Get all conversation IDs
   */
  getAllConversationIds(): string[] {
    return Array.from(this.conversations.keys());
  }

  /**
   * Get conversation tree starting from root
   */
  getConversationTree(): Map<string, string[]> {
    const tree = new Map<string, string[]>();
    
    for (const [id, state] of this.conversations) {
      if (state.parentId) {
        const siblings = tree.get(state.parentId) || [];
        siblings.push(id);
        tree.set(state.parentId, siblings);
      }
    }
    
    return tree;
  }

  /**
   * Get root conversations (those without parents)
   */
  getRootConversations(): ConversationState[] {
    return Array.from(this.conversations.values()).filter(
      (state) => !state.parentId
    );
  }

  /**
   * Set the prompt template
   */
  setTemplate(template: PromptTemplate): void {
    this.currentTemplate = template;
    // Update system prompt in current conversation
    const state = this.getCurrentState();
    if (state && state.messages.length > 0) {
      state.messages[0] = {
        role: "system",
        content: template.systemPrompt,
      };
    }
  }

  /**
   * Get current template
   */
  getTemplate(): PromptTemplate {
    return this.currentTemplate;
  }

  /**
   * Set initial prompt (user input to start generation)
   */
  setInitialPrompt(prompt: string): void {
    const state = this.getCurrentState();
    if (!state) return;

    // Add user message
    state.messages.push({
      role: "user",
      content: prompt,
    });
    
    this.generatedText = "";
    this.selectedTokens = [];
  }

  /**
   * Get messages for LLM API call
   */
  getMessages(): Message[] {
    const state = this.getCurrentState();
    if (!state) return [];

    // Build messages including the current generated text
    const messages: Message[] = [...state.messages];
    
    // If there's generated text, add it as partial assistant message
    if (this.generatedText.length > 0) {
      messages.push({
        role: "assistant",
        content: this.generatedText,
      });
    }

    return messages;
  }

  /**
   * Add a selected token to the generated text
   */
  addToken(token: string): void {
    this.selectedTokens.push(token);
    this.generatedText += token;
    
    // Update conversation state
    const state = this.getCurrentState();
    if (state) {
      state.generatedText = this.generatedText;
      state.selectedTokens = [...this.selectedTokens];
    }
  }

  /**
   * Remove last token (undo)
   */
  removeLastToken(): string | null {
    if (this.selectedTokens.length === 0) return null;
    
    const lastToken = this.selectedTokens.pop()!;
    this.generatedText = this.generatedText.slice(0, -lastToken.length);
    
    // Update conversation state
    const state = this.getCurrentState();
    if (state) {
      state.generatedText = this.generatedText;
      state.selectedTokens = [...this.selectedTokens];
    }
    
    return lastToken;
  }

  /**
   * Get generated text
   */
  getGeneratedText(): string {
    return this.generatedText;
  }

  /**
   * Get selected tokens
   */
  getSelectedTokens(): string[] {
    return [...this.selectedTokens];
  }

  /**
   * Create a wormhole branch (save current state and create new branch)
   */
  createWormhole(): string {
    const state = this.getCurrentState();
    if (!state) return "";

    // Create a snapshot of current state
    const wormholeId = this.generateId();
    const newState: ConversationState = {
      id: wormholeId,
      messages: JSON.parse(JSON.stringify(state.messages)),
      generatedText: this.generatedText,
      selectedTokens: [...this.selectedTokens],
      timestamp: Date.now(),
      parentId: this.currentConversationId,
      children: [],
    };

    this.conversations.set(wormholeId, newState);
    state.children.push(wormholeId);

    return wormholeId;
  }

  /**
   * Jump to a wormhole (restore state)
   */
  jumpToWormhole(wormholeId: string): boolean {
    const state = this.conversations.get(wormholeId);
    if (!state) return false;

    this.currentConversationId = wormholeId;
    this.generatedText = state.generatedText;
    this.selectedTokens = [...state.selectedTokens];

    return true;
  }

  /**
   * Get all wormholes (branch points) from current conversation
   */
  getWormholes(): ConversationState[] {
    const wormholes: ConversationState[] = [];
    
    for (const state of this.conversations.values()) {
      if (state.children.length > 0 || state.selectedTokens.length > 0) {
        wormholes.push(state);
      }
    }
    
    return wormholes;
  }

  /**
   * Get path from root to current state
   */
  getCurrentPath(): ConversationState[] {
    const path: ConversationState[] = [];
    let currentId: string | undefined = this.currentConversationId;

    while (currentId) {
      const state = this.conversations.get(currentId);
      if (state) {
        path.unshift(state);
        currentId = state.parentId;
      } else {
        break;
      }
    }

    return path;
  }

  /**
   * Reset conversation (start fresh)
   */
  reset(): void {
    this.currentConversationId = this.generateId();
    this.createConversation(this.currentConversationId);
    this.generatedText = "";
    this.selectedTokens = [];
  }

  /**
   * Clear all conversations
   */
  clearAll(): void {
    this.conversations.clear();
    this.currentConversationId = this.generateId();
    this.createConversation(this.currentConversationId);
    this.generatedText = "";
    this.selectedTokens = [];
  }

  /**
   * Export conversation history for persistence
   */
  export(): string {
    const data = {
      currentConversationId: this.currentConversationId,
      conversations: Array.from(this.conversations.entries()),
      template: this.currentTemplate,
      generatedText: this.generatedText,
      selectedTokens: this.selectedTokens,
    };
    return JSON.stringify(data);
  }

  /**
   * Import conversation history from persistence
   */
  import(data: string): void {
    try {
      const parsed = JSON.parse(data);
      
      this.conversations = new Map(parsed.conversations);
      this.currentConversationId = parsed.currentConversationId;
      this.currentTemplate = parsed.template;
      this.generatedText = parsed.generatedText;
      this.selectedTokens = parsed.selectedTokens;
    } catch (error) {
      console.error("Failed to import conversation history:", error);
      throw new Error("Invalid conversation history data");
    }
  }

  /**
   * Get conversation statistics
   */
  getStats(): {
    totalConversations: number;
    totalTokens: number;
    currentPathLength: number;
    wormholeCount: number;
  } {
    return {
      totalConversations: this.conversations.size,
      totalTokens: this.selectedTokens.length,
      currentPathLength: this.getCurrentPath().length,
      wormholeCount: this.getWormholes().length,
    };
  }
}

export default PromptManager;
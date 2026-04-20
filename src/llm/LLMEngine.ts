/**
 * LLMEngine.ts - WebLLM wrapper class for Word-Trek
 * 
 * Handles model initialization, token prediction with probabilities,
 * and streaming generation using @webllm/web-llm package.
 * 
 * @module llm/LLMEngine
 * @description Core LLM integration layer for browser-based inference
 * 
 * @example
 * // Create and initialize the engine
 * const engine = new LLMEngine({ modelId: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC' });
 * await engine.initialize();
 * 
 * // Get token predictions
 * const prediction = await engine.getTokenProbabilities(messages, 5);
 * console.log(prediction.tokens); // Top 5 tokens with probabilities
 */

import type { InitProgressReport, MLCEngine } from "@mlc-ai/web-llm";
import { CreateMLCEngine } from "@mlc-ai/web-llm";

// Type definitions
export interface ModelProgress {
  progress: number;
  timeElapsed: number;
  text: string;
}

export interface TokenProbability {
  token: string;
  tokenId: number;
  logprob: number;
  prob: number;
}

export interface TokenPrediction {
  tokens: TokenProbability[];
  selectedToken: TokenProbability;
}

export interface GenerationResult {
  text: string;
  tokenPredictions: TokenPrediction[];
}

export interface LLMEngineConfig {
  modelId?: string;
  temperature?: number;
  topK?: number;
  onProgress?: (progress: ModelProgress) => void;
  onError?: (error: Error) => void;
}

export type WebGPUStatus = 
  | "supported" 
  | "not-supported" 
  | "checking" 
  | "error";

// Default model - Qwen2.5-0.5B is small and fast
const DEFAULT_MODEL = "Qwen2.5-0.5B-Instruct-q4f16_1-MLC";

/**
 * LLMEngine - Manages WebLLM model initialization and inference
 */
export class LLMEngine {
  private engine: MLCEngine | null = null;
  private modelId: string;
  private temperature: number;
  private topK: number;
  private onProgressCallback?: (progress: ModelProgress) => void;
  private onErrorCallback?: (error: Error) => void;
  private isInitialized: boolean = false;
  private isInitializing: boolean = false;

  constructor(config: LLMEngineConfig = {}) {
    this.modelId = config.modelId || DEFAULT_MODEL;
    this.temperature = config.temperature ?? 1.0;
    this.topK = config.topK ?? 5;
    this.onProgressCallback = config.onProgress;
    this.onErrorCallback = config.onError;
  }

  /**
   * Check if WebGPU is supported in the browser
   */
  static async checkWebGPUSupport(): Promise<WebGPUStatus> {
    // Check if navigator.gpu exists (WebGPU API)
    if (!('gpu' in navigator)) {
      return "not-supported";
    }
    
    try {
      const gpu = (navigator as unknown as { gpu: { requestAdapter: () => Promise<unknown> } }).gpu;
      const adapter = await gpu.requestAdapter();
      if (!adapter) {
        return "not-supported";
      }
      return "supported";
    } catch {
      return "error";
    }
  }

  /**
   * Get user-friendly WebGPU status message
   */
  static getWebGPUStatusMessage(status: WebGPUStatus): string {
    switch (status) {
      case "supported":
        return "WebGPU is supported and ready to use.";
      case "not-supported":
        return "WebGPU is not supported in this browser. Please use Chrome 113+, Edge 113+, or enable WebGPU flags in Firefox.";
      case "checking":
        return "Checking WebGPU support...";
      case "error":
        return "An error occurred while checking WebGPU support.";
      default:
        return "Unknown WebGPU status.";
    }
  }

  /**
   * Initialize the model with progress callback
   */
  async initialize(): Promise<void> {
    if (this.isInitialized || this.isInitializing) {
      return;
    }

    this.isInitializing = true;

    try {
      // Create engine with progress callback
      const initProgressCallback = (report: InitProgressReport): void => {
        if (this.onProgressCallback) {
          this.onProgressCallback({
            progress: report.progress,
            timeElapsed: report.timeElapsed,
            text: report.text,
          });
        }
      };

      // Initialize engine
      this.engine = await CreateMLCEngine(this.modelId, {
        initProgressCallback,
      });

      this.isInitialized = true;
      this.isInitializing = false;
    } catch (error) {
      this.isInitializing = false;
      const err = error instanceof Error ? error : new Error(String(error));
      if (this.onErrorCallback) {
        this.onErrorCallback(err);
      }
      throw err;
    }
  }

  /**
   * Get the current model ID
   */
  getModelId(): string {
    return this.modelId;
  }

  /**
   * Check if the engine is ready
   */
  isReady(): boolean {
    return this.isInitialized && this.engine !== null;
  }

  /**
   * Set temperature for token sampling
   */
  setTemperature(temperature: number): void {
    this.temperature = Math.max(0.1, Math.min(2.0, temperature));
  }

  /**
   * Get current temperature
   */
  getTemperature(): number {
    return this.temperature;
  }

  /**
   * Set top-k for token sampling
   */
  setTopK(topK: number): void {
    this.topK = Math.max(1, topK);
  }

  /**
   * Get current top-k
   */
  getTopK(): number {
    return this.topK;
  }

  /**
   * Get token probabilities for the next token given a prompt
   * 
   * @param messages - Conversation messages
   * @param topLogprobs - Number of top tokens to return (default: uses this.topK)
   * @returns Token prediction with probabilities
   */
  async getTokenProbabilities(
    messages: Array<{ role: string; content: string }>,
    topLogprobs?: number
  ): Promise<TokenPrediction | null> {
    if (!this.isReady() || !this.engine) {
      throw new Error("Engine not initialized. Call initialize() first.");
    }

    const k = topLogprobs ?? this.topK;

    try {
      // Request completion with logprobs
      const response = await this.engine.chat.completions.create({
        messages: messages as Array<{ role: "system" | "user" | "assistant"; content: string }>,
        max_tokens: 1,
        temperature: this.temperature,
        logprobs: true,
        top_logprobs: k,
      });

      // Extract token probabilities
      const choice = response.choices[0];
      if (!choice.logprobs?.content?.[0]) {
        return null;
      }

      const logprobsContent = choice.logprobs.content[0];
      const tokenInfos = logprobsContent.top_logprobs || [];

      const tokens: TokenProbability[] = tokenInfos.map((info) => ({
        token: info.token,
        tokenId: 0, // Token ID not directly available from logprobs
        logprob: info.logprob,
        prob: Math.exp(info.logprob),
      }));

      // Sort by probability descending
      tokens.sort((a, b) => b.prob - a.prob);

      return {
        tokens,
        selectedToken: {
          token: logprobsContent.token,
          tokenId: 0,
          logprob: logprobsContent.logprob,
          prob: Math.exp(logprobsContent.logprob),
        },
      };
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      if (this.onErrorCallback) {
        this.onErrorCallback(err);
      }
      throw err;
    }
  }

  /**
   * Generate text with streaming
   * 
   * @param messages - Conversation messages
   * @param onToken - Callback for each token
   * @param maxTokens - Maximum tokens to generate
   * @returns Full generated text
   */
  async generateStream(
    messages: Array<{ role: string; content: string }>,
    onToken?: (token: string) => void,
    maxTokens: number = 100
  ): Promise<string> {
    if (!this.isReady() || !this.engine) {
      throw new Error("Engine not initialized. Call initialize() first.");
    }

    try {
      const chunks = await this.engine.chat.completions.create({
        messages: messages as Array<{ role: "system" | "user" | "assistant"; content: string }>,
        temperature: this.temperature,
        max_tokens: maxTokens,
        stream: true,
      });

      let fullText = "";
      for await (const chunk of chunks) {
        const delta = chunk.choices[0]?.delta?.content || "";
        fullText += delta;
        if (onToken) {
          onToken(delta);
        }
      }

      return fullText;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      if (this.onErrorCallback) {
        this.onErrorCallback(err);
      }
      throw err;
    }
  }

  /**
   * Generate text without streaming
   * 
   * @param messages - Conversation messages
   * @param maxTokens - Maximum tokens to generate
   * @returns Generated text
   */
  async generate(
    messages: Array<{ role: string; content: string }>,
    maxTokens: number = 100
  ): Promise<string> {
    if (!this.isReady() || !this.engine) {
      throw new Error("Engine not initialized. Call initialize() first.");
    }

    try {
      const response = await this.engine.chat.completions.create({
        messages: messages as Array<{ role: "system" | "user" | "assistant"; content: string }>,
        temperature: this.temperature,
        max_tokens: maxTokens,
        stream: false,
      });

      return response.choices[0]?.message?.content || "";
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      if (this.onErrorCallback) {
        this.onErrorCallback(err);
      }
      throw err;
    }
  }

  /**
   * Reset the chat history
   */
  async resetChat(): Promise<void> {
    if (this.isReady() && this.engine) {
      await this.engine.resetChat();
    }
  }

  /**
   * Get GPU vendor information
   */
  async getGPUVendor(): Promise<string> {
    if (!this.isReady() || !this.engine) {
      throw new Error("Engine not initialized. Call initialize() first.");
    }
    return await this.engine.getGPUVendor();
  }

  /**
   * Unload the model and release resources
   */
  async unload(): Promise<void> {
    if (this.engine) {
      await this.engine.unload();
      this.engine = null;
      this.isInitialized = false;
    }
  }
}

export default LLMEngine;
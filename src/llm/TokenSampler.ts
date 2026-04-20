/**
 * TokenSampler.ts - Token selection logic with temperature scaling
 * 
 * Provides softmax implementation, temperature scaling, and
 * probability-based token sampling for Word-Trek game.
 */

export interface TokenOption {
  token: string;
  tokenId: number;
  prob: number;
}

export interface SamplerConfig {
  temperature: number;
  topK: number;
  seed?: number;
}

/**
 * TokenSampler - Handles token selection with temperature and probability
 */
export class TokenSampler {
  private temperature: number;
  private topK: number;
  private rng: () => number;

  constructor(config: Partial<SamplerConfig> = {}) {
    this.temperature = Math.max(0.1, Math.min(2.0, config.temperature ?? 1.0));
    this.topK = Math.max(1, config.topK ?? 5);
    
    // Use seeded random if provided, otherwise use Math.random
    if (config.seed !== undefined) {
      let seed = config.seed;
      this.rng = () => {
        // Simple seeded random (Mulberry32)
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
        t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ 0;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    } else {
      this.rng = Math.random;
    }
  }

  /**
   * Compute softmax: exp(x_i) / sum(exp(x_j))
   * Converts logits to probabilities
   */
  static softmax(logits: number[]): number[] {
    // Numerical stability: subtract max
    const maxLogit = Math.max(...logits);
    const expValues = logits.map((l) => Math.exp(l - maxLogit));
    const sumExp = expValues.reduce((a, b) => a + b, 0);
    return expValues.map((e) => e / sumExp);
  }

  /**
   * Apply temperature scaling to logits
   * Higher temperature = more random, lower = more deterministic
   * 
   * Formula: scaled_logits = logits / temperature
   * Then apply softmax to get probabilities
   */
  applyTemperature(logits: number[]): number[] {
    if (this.temperature <= 0) {
      throw new Error("Temperature must be positive");
    }

    // Scale logits by temperature
    const scaledLogits = logits.map((l) => l / this.temperature);
    
    // Apply softmax
    return TokenSampler.softmax(scaledLogits);
  }

  /**
   * Convert log probabilities to probabilities
   */
  static logprobsToProbs(logprobs: number[]): number[] {
    // Numerical stability: subtract max
    const maxLogprob = Math.max(...logprobs);
    const expValues = logprobs.map((l) => Math.exp(l - maxLogprob));
    const sumExp = expValues.reduce((a, b) => a + b, 0);
    return expValues.map((e) => e / sumExp);
  }

  /**
   * Sample a token from probability distribution
   * Returns the index of the sampled token
   */
  sampleFromDistribution(probabilities: number[]): number {
    const rand = this.rng();
    let cumulative = 0;
    
    for (let i = 0; i < probabilities.length; i++) {
      cumulative += probabilities[i];
      if (rand < cumulative) {
        return i;
      }
    }
    
    // Fallback to last token (shouldn't happen with proper probs)
    return probabilities.length - 1;
  }

  /**
   * Get top-k tokens sorted by probability
   */
  getTopK(tokens: TokenOption[], k?: number): TokenOption[] {
    const targetK = k ?? this.topK;
    return [...tokens]
      .sort((a, b) => b.prob - a.prob)
      .slice(0, targetK);
  }

  /**
   * Sample a token from the given options using temperature
   * 
   * @param tokens - Array of token options with log probabilities
   * @param logprobs - Whether input tokens have log probabilities (default: false)
   * @returns Selected token and all tokens with adjusted probabilities
   */
  sample(
    tokens: TokenOption[],
    logprobs: boolean = false
  ): { selected: TokenOption; tokens: TokenOption[] } {
    if (tokens.length === 0) {
      throw new Error("No tokens to sample from");
    }

    // Convert to probabilities if needed
    let probabilities: number[];
    if (logprobs) {
      // Apply temperature then convert
      const logits = tokens.map((t) => t.prob); // prob field contains logprob when logprobs=true
      probabilities = this.applyTemperature(logits);
    } else {
      // Already probabilities, apply temperature by converting to log space first
      // Convert to logits (inverse of softmax)
      const logits = tokens.map((t) => Math.log(t.prob + 1e-10));
      probabilities = this.applyTemperature(logits);
    }

    // Sample from distribution
    const selectedIndex = this.sampleFromDistribution(probabilities);
    const selected = {
      ...tokens[selectedIndex],
      prob: probabilities[selectedIndex],
    };

    // Update all tokens with new probabilities
    const updatedTokens = tokens.map((t, i) => ({
      ...t,
      prob: probabilities[i],
    }));

    return { selected, tokens: updatedTokens };
  }

  /**
   * Greedy selection - always pick the highest probability token
   */
  static greedy(tokens: TokenOption[]): TokenOption {
    if (tokens.length === 0) {
      throw new Error("No tokens to select from");
    }
    return tokens.reduce((best, current) =>
      current.prob > best.prob ? current : best
    );
  }

  /**
   * Top-k sampling - sample from the k most probable tokens
   */
  sampleTopK(tokens: TokenOption[], k?: number): TokenOption {
    const targetK = k ?? this.topK;
    const topKTokens = this.getTopK(tokens, targetK);
    const { selected } = this.sample(topKTokens);
    return selected;
  }

  /**
   * Top-p (nucleus) sampling - sample from tokens whose cumulative probability >= p
   */
  sampleTopP(tokens: TokenOption[], p: number = 0.9): TokenOption {
    // Sort by probability descending
    const sorted = [...tokens].sort((a, b) => b.prob - a.prob);
    
    // Select tokens until cumulative probability >= p
    let cumulative = 0;
    const nucleusTokens: TokenOption[] = [];
    
    for (const token of sorted) {
      nucleusTokens.push(token);
      cumulative += token.prob;
      if (cumulative >= p) {
        break;
      }
    }

    const { selected } = this.sample(nucleusTokens);
    return selected;
  }

  /**
   * Set temperature
   */
  setTemperature(temperature: number): void {
    this.temperature = Math.max(0.1, Math.min(2.0, temperature));
  }

  /**
   * Get temperature
   */
  getTemperature(): number {
    return this.temperature;
  }

  /**
   * Set top-k
   */
  setTopK(topK: number): void {
    this.topK = Math.max(1, topK);
  }

  /**
   * Get current top-k setting
   */
  getTopKSetting(): number {
    return this.topK;
  }

  /**
   * Calculate entropy of a probability distribution
   * Higher entropy = more uncertainty
   */
  static calculateEntropy(probabilities: number[]): number {
    return probabilities.reduce((entropy, p) => {
      if (p > 0) {
        return entropy - p * Math.log2(p);
      }
      return entropy;
    }, 0);
  }

  /**
   * Calculate perplexity from log probabilities
   */
  static calculatePerplexity(logprobs: number[]): number {
    const avgLogProb = logprobs.reduce((a, b) => a + b, 0) / logprobs.length;
    return Math.exp(-avgLogProb);
  }
}

export default TokenSampler;
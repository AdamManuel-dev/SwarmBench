/**
 * @fileoverview LLM client abstraction layer for the adversarial swarm system.
 * @lastmodified 2026-04-03T00:00:00Z
 * @anchor LLMClientModule
 *
 * Provides a unified interface for LLM completion calls, an Anthropic
 * implementation using the official SDK, and a mock implementation
 * for deterministic testing with canned responses.
 */

import Anthropic from '@anthropic-ai/sdk';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** Cumulative token usage across all calls on a client instance. */
export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  totalCalls: number;
}

/** @anchor LLMClient */
export interface LLMClient {
  complete(params: {
    systemPrompt: string;
    userPrompt: string;
    temperature: number;
    maxTokens: number;
    stopSequences?: string[];
  }): Promise<string>;
  /** Returns cumulative token usage. Returns zeroed struct if not supported. */
  getUsage(): TokenUsage;
}

// ---------------------------------------------------------------------------
// Anthropic Implementation
// ---------------------------------------------------------------------------

/** @anchor AnthropicLLMClient */
export class AnthropicLLMClient implements LLMClient {
  private readonly client: Anthropic;
  private readonly defaultModel: string;
  private usage: TokenUsage = {
    inputTokens: 0,
    outputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    totalCalls: 0,
  };

  constructor(options: { apiKey?: string; defaultModel?: string } = {}) {
    const apiKey = options.apiKey ?? process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error(
        'Anthropic API key required. Pass apiKey or set ANTHROPIC_API_KEY env var.',
      );
    }

    this.client = new Anthropic({ apiKey });
    this.defaultModel = options.defaultModel ?? 'claude-sonnet-4-5-20250929';
  }

  async complete(params: {
    systemPrompt: string;
    userPrompt: string;
    temperature: number;
    maxTokens: number;
    stopSequences?: string[];
  }): Promise<string> {
    try {
      const response = await this.client.messages.create({
        model: this.defaultModel,
        max_tokens: params.maxTokens,
        temperature: params.temperature,
        system: params.systemPrompt,
        stop_sequences: params.stopSequences,
        messages: [{ role: 'user', content: params.userPrompt }],
      });

      // Accumulate usage from every successful call
      const u = response.usage;
      this.usage.inputTokens += u.input_tokens;
      this.usage.outputTokens += u.output_tokens;
      const uAny = u as unknown as Record<string, number>;
      this.usage.cacheReadTokens += uAny['cache_read_input_tokens'] ?? 0;
      this.usage.cacheWriteTokens += uAny['cache_creation_input_tokens'] ?? 0;
      this.usage.totalCalls += 1;

      const textBlock = response.content.find((block) => block.type === 'text');
      if (!textBlock || textBlock.type !== 'text') {
        throw new Error('No text content in Anthropic response');
      }

      return textBlock.text;
    } catch (error) {
      if (error instanceof Anthropic.APIError) {
        throw new Error(
          `Anthropic API error (${error.status}): ${error.message}`,
        );
      }
      throw error;
    }
  }

  getUsage(): TokenUsage {
    return { ...this.usage };
  }
}

// ---------------------------------------------------------------------------
// Mock Implementation
// ---------------------------------------------------------------------------

interface MockCall {
  systemPrompt: string;
  userPrompt: string;
}

/** @anchor MockLLMClient */
export class MockLLMClient implements LLMClient {
  readonly calls: MockCall[] = [];
  private readonly responses: Map<string, string>;
  private readonly defaultResponse: string;

  constructor(
    options:
      | { responses: Map<string, string> }
      | { defaultResponse: string },
  ) {
    if ('responses' in options) {
      this.responses = options.responses;
      this.defaultResponse = '{"error": "no matching mock response"}';
    } else {
      this.responses = new Map();
      this.defaultResponse = options.defaultResponse;
    }
  }

  async complete(params: {
    systemPrompt: string;
    userPrompt: string;
    temperature: number;
    maxTokens: number;
    stopSequences?: string[];
  }): Promise<string> {
    this.calls.push({
      systemPrompt: params.systemPrompt,
      userPrompt: params.userPrompt,
    });

    // Match by substring in userPrompt
    for (const [pattern, response] of this.responses) {
      if (params.userPrompt.includes(pattern)) {
        return response;
      }
    }

    return this.defaultResponse;
  }

  addResponse(pattern: string, response: string): void {
    this.responses.set(pattern, response);
  }

  getUsage(): TokenUsage {
    return { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, totalCalls: this.calls.length };
  }
}

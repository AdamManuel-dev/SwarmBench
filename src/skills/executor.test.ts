/**
 * @fileoverview Tests for extractJSON and SkillExecutor.
 *
 * Validates JSON extraction from various LLM response formats (plain, fenced,
 * surrounded, nested) and skill execution with mock LLM responses.
 */

import { describe, it, expect } from 'vitest';
import { extractJSON, SkillExecutor } from './executor.js';
import { MockLLMClient } from '../llm/client.js';

// ---------------------------------------------------------------------------
// extractJSON
// ---------------------------------------------------------------------------

describe('extractJSON', () => {
  it('extracts JSON from plain text', () => {
    const input = '{"claims": ["a", "b"]}';
    const result = extractJSON(input);
    expect(JSON.parse(result)).toEqual({ claims: ['a', 'b'] });
  });

  it('extracts JSON from markdown code fence', () => {
    const input = '```json\n{"claims": ["a"]}\n```';
    const result = extractJSON(input);
    expect(JSON.parse(result)).toEqual({ claims: ['a'] });
  });

  it('extracts JSON from code fence without json language tag', () => {
    const input = '```\n{"claims": ["a"]}\n```';
    const result = extractJSON(input);
    expect(JSON.parse(result)).toEqual({ claims: ['a'] });
  });

  it('extracts JSON with surrounding text', () => {
    const input = 'Here is my response: {"claims": ["a"]} end';
    const result = extractJSON(input);
    expect(JSON.parse(result)).toEqual({ claims: ['a'] });
  });

  it('throws on no JSON found', () => {
    expect(() => extractJSON('No JSON here at all')).toThrow(
      'No JSON found in response',
    );
  });

  it('handles nested objects', () => {
    const nested = {
      data: {
        attacks: [{ targetId: 0, text: 'Fails under load' }],
      },
    };
    const input = JSON.stringify(nested);
    const result = extractJSON(input);
    expect(JSON.parse(result)).toEqual(nested);
  });

  it('handles arrays at top level', () => {
    const input = '[{"id": 1}, {"id": 2}]';
    const result = extractJSON(input);
    expect(JSON.parse(result)).toEqual([{ id: 1 }, { id: 2 }]);
  });

  it('handles JSON with escaped quotes in strings', () => {
    const input = '{"text": "He said \\"hello\\""}';
    const result = extractJSON(input);
    expect(JSON.parse(result)).toEqual({ text: 'He said "hello"' });
  });
});

// ---------------------------------------------------------------------------
// SkillExecutor
// ---------------------------------------------------------------------------

describe('SkillExecutor', () => {
  it('executes generate_claims skill and validates output', async () => {
    const mockClient = new MockLLMClient({
      defaultResponse: JSON.stringify({
        claims: ['Injection breaks validation', 'Sandboxing limits scope'],
      }),
    });

    const executor = new SkillExecutor(mockClient);

    const result = await executor.execute({
      skillName: 'generate_claims',
      agentSystemPrompt: 'You are a test agent.',
      input: { problem: 'LLM security' },
      temperature: 0.7,
      maxTokens: 100,
    });

    const output = result.output as { claims: string[] };
    expect(output.claims).toHaveLength(2);
    expect(output.claims[0]).toBe('Injection breaks validation');
    expect(output.claims[1]).toBe('Sandboxing limits scope');
  });

  it('executes attack_claims skill and validates output', async () => {
    const mockClient = new MockLLMClient({
      defaultResponse: JSON.stringify({
        attacks: [
          { targetId: 0, text: 'Validation fails on novel encodings' },
          { targetId: 1, text: 'Sandbox escapes exist' },
        ],
      }),
    });

    const executor = new SkillExecutor(mockClient);

    const result = await executor.execute({
      skillName: 'attack_claims',
      agentSystemPrompt: 'You are a test agent.',
      input: {
        claims: [
          { id: 0, text: 'Injection breaks validation' },
          { id: 1, text: 'Sandboxing limits scope' },
        ],
      },
      temperature: 0.7,
      maxTokens: 100,
    });

    const output = result.output as {
      attacks: { targetId: number; text: string }[];
    };
    expect(output.attacks).toHaveLength(2);
    expect(output.attacks[0].targetId).toBe(0);
    expect(output.attacks[1].targetId).toBe(1);
  });

  it('executes refine_claim skill and validates output', async () => {
    const mockClient = new MockLLMClient({
      defaultResponse: JSON.stringify({
        revised: 'Multi-layer input validation prevents known injection',
      }),
    });

    const executor = new SkillExecutor(mockClient);

    const result = await executor.execute({
      skillName: 'refine_claim',
      agentSystemPrompt: 'You are a test agent.',
      input: {
        claim: 'Input validation prevents injection',
        attacks: ['Validation fails on novel encodings'],
      },
      temperature: 0.7,
      maxTokens: 100,
    });

    const output = result.output as { revised: string };
    expect(output.revised).toBe(
      'Multi-layer input validation prevents known injection',
    );
  });

  it('throws on invalid schema (missing required field)', async () => {
    const mockClient = new MockLLMClient({
      // Missing "claims" key -- should fail generate_claims schema validation
      defaultResponse: JSON.stringify({ wrong_key: ['a'] }),
    });

    const executor = new SkillExecutor(mockClient);

    await expect(
      executor.execute({
        skillName: 'generate_claims',
        agentSystemPrompt: 'You are a test agent.',
        input: { problem: 'LLM security' },
        temperature: 0.7,
        maxTokens: 100,
      }),
    ).rejects.toThrow();
  });

  it('throws when attacks array has fewer than 2 items', async () => {
    const mockClient = new MockLLMClient({
      defaultResponse: JSON.stringify({
        attacks: [{ targetId: 0, text: 'Only one attack' }],
      }),
    });

    const executor = new SkillExecutor(mockClient);

    await expect(
      executor.execute({
        skillName: 'attack_claims',
        agentSystemPrompt: 'You are a test agent.',
        input: { claims: [{ id: 0, text: 'A claim' }] },
        temperature: 0.7,
        maxTokens: 100,
      }),
    ).rejects.toThrow();
  });

  it('records LLM call with correct system and user prompts', async () => {
    const mockClient = new MockLLMClient({
      defaultResponse: JSON.stringify({ claims: ['Test claim'] }),
    });

    const executor = new SkillExecutor(mockClient);

    await executor.execute({
      skillName: 'generate_claims',
      agentSystemPrompt: 'Custom system prompt here',
      input: { problem: 'Test problem' },
      temperature: 0.5,
      maxTokens: 50,
    });

    expect(mockClient.calls).toHaveLength(1);
    expect(mockClient.calls[0].systemPrompt).toBe('Custom system prompt here');
    expect(mockClient.calls[0].userPrompt).toContain('Generate claims');
    expect(mockClient.calls[0].userPrompt).toContain('Test problem');
  });
});

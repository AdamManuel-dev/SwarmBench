/**
 * @fileoverview Tests for agent prompt configurations and the system prompt builder.
 *
 * Validates that all 7 agent roles are defined with correct tiers,
 * that buildAgentSystemPrompt composes global constraints + agent block + emotions,
 * and that emotion overrides work correctly.
 */

import { describe, it, expect } from 'vitest';
import { AGENT_PROMPTS, buildAgentSystemPrompt } from './index.js';

// ---------------------------------------------------------------------------
// AGENT_PROMPTS structure
// ---------------------------------------------------------------------------

describe('AGENT_PROMPTS', () => {
  const expectedRoles = [
    'reductionist',
    'realist',
    'optimizer',
    'adversary',
    'auditor',
    'minimalist',
    'arbiter',
  ] as const;

  it('defines all 7 core agent roles', () => {
    const definedRoles = Object.keys(AGENT_PROMPTS);
    for (const role of expectedRoles) {
      expect(definedRoles).toContain(role);
    }
    expect(definedRoles.length).toBeGreaterThanOrEqual(7);
  });

  it('reductionist is tier "core"', () => {
    expect(AGENT_PROMPTS.reductionist.tier).toBe('core');
  });

  it('realist is tier "core"', () => {
    expect(AGENT_PROMPTS.realist.tier).toBe('core');
  });

  it('optimizer is tier "core"', () => {
    expect(AGENT_PROMPTS.optimizer.tier).toBe('core');
  });

  it('adversary is tier "core"', () => {
    expect(AGENT_PROMPTS.adversary.tier).toBe('core');
  });

  it('auditor is tier "constraint"', () => {
    expect(AGENT_PROMPTS.auditor.tier).toBe('constraint');
  });

  it('minimalist is tier "constraint"', () => {
    expect(AGENT_PROMPTS.minimalist.tier).toBe('constraint');
  });

  it('arbiter is tier "synthesis"', () => {
    expect(AGENT_PROMPTS.arbiter.tier).toBe('synthesis');
  });

  it('adversary has temperature 0.9', () => {
    expect(AGENT_PROMPTS.adversary.temperature).toBe(0.9);
  });

  it('arbiter has temperature 0.2', () => {
    expect(AGENT_PROMPTS.arbiter.temperature).toBe(0.2);
  });

  it('every agent has at least 3 beliefs', () => {
    for (const [role, config] of Object.entries(AGENT_PROMPTS)) {
      expect(
        config.beliefs.length,
        `${role} should have >= 3 beliefs`,
      ).toBeGreaterThanOrEqual(3);
    }
  });

  it('every agent has rules defined', () => {
    for (const [role, config] of Object.entries(AGENT_PROMPTS)) {
      expect(
        config.rules.length,
        `${role} should have rules`,
      ).toBeGreaterThan(0);
    }
  });
});

// ---------------------------------------------------------------------------
// buildAgentSystemPrompt
// ---------------------------------------------------------------------------

describe('buildAgentSystemPrompt', () => {
  it('includes global constraint prompt text', () => {
    const prompt = buildAgentSystemPrompt('reductionist');
    expect(prompt).toContain('No hedging');
  });

  it('includes the GLOBAL RULES header', () => {
    const prompt = buildAgentSystemPrompt('realist');
    expect(prompt).toContain('GLOBAL RULES:');
  });

  it('includes agent beliefs', () => {
    const prompt = buildAgentSystemPrompt('reductionist');
    expect(prompt).toContain('All systems reduce to primitives.');
    expect(prompt).toContain('Vagueness is failure.');
  });

  it('includes agent role and tier', () => {
    const prompt = buildAgentSystemPrompt('adversary');
    expect(prompt).toContain('AGENT: adversary');
    expect(prompt).toContain('TIER: core');
  });

  it('includes optimization target', () => {
    const prompt = buildAgentSystemPrompt('optimizer');
    expect(prompt).toContain('OPTIMIZATION TARGET:');
    expect(prompt).toContain('Maximum efficiency');
  });

  it('includes agent rules', () => {
    const prompt = buildAgentSystemPrompt('arbiter');
    expect(prompt).toContain('RULES:');
    expect(prompt).toContain('Remove contradictions');
  });

  it('includes emotion directives from default emotions', () => {
    const prompt = buildAgentSystemPrompt('adversary');
    // adversary's default emotion is 'hostile'
    expect(prompt).toContain('EMOTION DIRECTIVES:');
    expect(prompt).toContain('Attack aggressively');
  });

  it('applies emotion overrides instead of defaults', () => {
    const prompt = buildAgentSystemPrompt('adversary', ['calm']);
    // calm emotion should replace hostile
    expect(prompt).toContain('surgically calm');
    expect(prompt).not.toContain('Attack aggressively and specifically');
  });

  it('includes multiple emotion directives when provided', () => {
    const prompt = buildAgentSystemPrompt('auditor');
    // auditor defaults: ['paranoid', 'calm']
    expect(prompt).toContain('failure mode that nobody has named');
    expect(prompt).toContain('surgically calm');
  });

  it('includes FAIL CONDITIONS from global constraints', () => {
    const prompt = buildAgentSystemPrompt('realist');
    expect(prompt).toContain('FAIL CONDITIONS:');
    expect(prompt).toContain('Any hedging -> invalid');
  });

  it('includes the failure mode for the agent', () => {
    const prompt = buildAgentSystemPrompt('reductionist');
    expect(prompt).toContain('FAILURE MODE:');
    expect(prompt).toContain('Over-simplification');
  });
});

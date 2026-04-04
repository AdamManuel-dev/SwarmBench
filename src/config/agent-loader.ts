/**
 * @fileoverview Agent configuration loader for the adversarial swarm system.
 * @lastmodified 2026-04-03T00:00:00Z
 * @anchor AgentLoader
 *
 * Loads agent instances from the prompt configuration layer, composing
 * system prompts with optional emotion overrides. Provides a default
 * swarm configuration for quick startup.
 */

import { AGENT_PROMPTS, buildAgentSystemPrompt } from '../prompts/agents/index.js';
import type { EmotionModifier } from '../prompts/emotions.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** A fully configured agent ready for orchestration. @anchor AgentInstance */
export interface AgentInstance {
  role: string;
  tier: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  emotionModifiers: string[];
}

// ---------------------------------------------------------------------------
// Loader
// ---------------------------------------------------------------------------

type AgentRole = keyof typeof AGENT_PROMPTS;

/**
 * Loads and configures agent instances from the prompt definition layer.
 *
 * Builds the full system prompt for each agent, applying emotion overrides
 * when provided. Unknown roles are skipped with a console warning.
 * @anchor loadAgents
 */
export function loadAgents(
  roles: string[],
  emotionOverrides?: Record<string, string[]>,
): AgentInstance[] {
  const agents: AgentInstance[] = [];

  for (const role of roles) {
    const config = AGENT_PROMPTS[role as AgentRole];
    if (!config) {
      console.warn(`Unknown agent role "${role}", skipping`);
      continue;
    }

    const overrides = emotionOverrides?.[role] as EmotionModifier[] | undefined;
    const emotions = overrides ?? config.defaultEmotions;

    const systemPrompt = buildAgentSystemPrompt(
      role as AgentRole,
      overrides,
    );

    agents.push({
      role: config.role,
      tier: config.tier,
      systemPrompt,
      temperature: config.temperature,
      maxTokens: config.maxTokens,
      emotionModifiers: emotions,
    });
  }

  return agents;
}

/**
 * Loads the minimal working swarm: reductionist, realist, adversary,
 * minimalist, and arbiter.
 * @anchor loadDefaultSwarm
 */
export function loadDefaultSwarm(): AgentInstance[] {
  return loadAgents([
    'reductionist',
    'realist',
    'adversary',
    'minimalist',
    'arbiter',
  ]);
}

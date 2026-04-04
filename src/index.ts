/**
 * @fileoverview Public API barrel exports for the adversarial-swarm package.
 * @lastmodified 2026-04-03T00:00:00Z
 * @anchor SwarmBenchAPI
 *
 * Re-exports the orchestrator, LLM clients, skill executor, validator,
 * agent loader, utilities, prompts, and all shared types.
 */

export { SwarmOrchestrator } from './orchestrator/swarm.js';
export { AnthropicLLMClient, MockLLMClient, type LLMClient } from './llm/client.js';
export { SkillExecutor } from './skills/executor.js';
export { OutputValidator } from './validation/output-validator.js';
export { loadAgents, loadDefaultSwarm } from './config/agent-loader.js';
export { anonymizeClaims, shuffleArray } from './utils/anonymize.js';
export { GLOBAL_CONSTRAINT_PROMPT } from './prompts/global-constraint.js';
export { EMOTION_MODIFIERS, buildEmotionBlock } from './prompts/emotions.js';
export { AGENT_PROMPTS, buildAgentSystemPrompt } from './prompts/agents/index.js';
export { SKILL_PROMPTS } from './skills/definitions.js';
export * from './types/index.js';

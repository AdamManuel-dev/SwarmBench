/**
 * @fileoverview Barrel exports for the prompt engineering layer.
 * @lastmodified 2026-04-03T00:00:00Z
 * @anchor PromptLayer
 *
 * Re-exports global constraints, emotion modifiers, and agent prompt
 * configs/builders as a single public surface.
 */

export { GLOBAL_CONSTRAINT_PROMPT } from './global-constraint.js';
export {
  EMOTION_MODIFIERS,
  buildEmotionBlock,
  type EmotionModifier,
} from './emotions.js';
export {
  AGENT_PROMPTS,
  buildAgentSystemPrompt,
} from './agents/index.js';

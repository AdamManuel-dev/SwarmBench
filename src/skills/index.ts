/**
 * @fileoverview Barrel exports for the skills layer.
 * @lastmodified 2026-04-03T00:00:00Z
 */

export { SKILL_PROMPTS } from './definitions.js';
export { SkillExecutor, extractJSON } from './executor.js';
export type { LLMClient, SkillExecuteParams, SkillExecuteResult } from './executor.js';

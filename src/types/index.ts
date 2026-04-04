/**
 * @fileoverview Data model types for the SwarmBench adversarial multi-agent debate system.
 * @lastmodified 2026-04-03T00:00:00Z
 * @anchor SwarmBenchTypes
 *
 * Defines Zod schemas and inferred TypeScript types for agents, claims,
 * attacks, revisions, scenarios, skills, and orchestration results.
 */

import { z } from 'zod/v4';

// ---------------------------------------------------------------------------
// Enums / Unions
// ---------------------------------------------------------------------------

export const EmotionModifierSchema = z.enum([
  'hostile',
  'paranoid',
  'calm',
  'pride',
  'minimalist',
]);
export type EmotionModifier = z.infer<typeof EmotionModifierSchema>;

export const AgentTierSchema = z.enum(['core', 'constraint', 'synthesis']);
export type AgentTier = z.infer<typeof AgentTierSchema>;

export const AgentRoleSchema = z.enum([
  'reductionist',
  'realist',
  'optimizer',
  'adversary',
  'auditor',
  'minimalist',
  'arbiter',
]);
export type AgentRole = z.infer<typeof AgentRoleSchema>;

export const SkillNameSchema = z.enum([
  'generate_claims',
  'attack_claims',
  'refine_claim',
  'arbitrate',
  'compress',
  'synthesize',
]);
export type SkillName = z.infer<typeof SkillNameSchema>;

// ---------------------------------------------------------------------------
// Agent Configuration
// ---------------------------------------------------------------------------

export const AgentConfigSchema = z.object({
  role: AgentRoleSchema,
  tier: AgentTierSchema,
  beliefs: z.array(z.string()).min(3).max(7),
  optimizationTarget: z.string(),
  failureMode: z.string(),
  emotionBias: z.array(EmotionModifierSchema),
  allowedMoves: z.array(z.string()),
  model: z.string().default('claude-sonnet-4-5-20250929'),
  temperature: z.number(),
  maxTokens: z.number().default(100),
});
export type AgentConfig = z.infer<typeof AgentConfigSchema>;

// ---------------------------------------------------------------------------
// Claims, Attacks & Revisions
// ---------------------------------------------------------------------------

export const ClaimSchema = z.object({
  id: z.string().uuid(),
  text: z.string(),
  agentRole: AgentRoleSchema,
  iteration: z.number(),
  timestamp: z.number(),
});
export type Claim = z.infer<typeof ClaimSchema>;

export const AttackSchema = z.object({
  id: z.string().uuid(),
  targetClaimId: z.string(),
  text: z.string(),
  agentRole: AgentRoleSchema,
  iteration: z.number(),
  timestamp: z.number(),
});
export type Attack = z.infer<typeof AttackSchema>;

export const RevisionSchema = z.object({
  id: z.string().uuid(),
  originalClaimId: z.string(),
  attackIds: z.array(z.string()),
  text: z.string(),
  agentRole: AgentRoleSchema,
  iteration: z.number(),
  timestamp: z.number(),
});
export type Revision = z.infer<typeof RevisionSchema>;

/** Claim stripped of agent identity for blind evaluation. */
export const AnonymizedClaimSchema = z.object({
  id: z.number(),
  text: z.string(),
});
export type AnonymizedClaim = z.infer<typeof AnonymizedClaimSchema>;

// ---------------------------------------------------------------------------
// Iteration & Scenario
// ---------------------------------------------------------------------------

export const IterationResultSchema = z.object({
  iteration: z.number(),
  claims: z.array(ClaimSchema),
  attacks: z.array(AttackSchema),
  revisions: z.array(RevisionSchema),
  finalClaims: z.array(z.string()),
  timestamp: z.number(),
});
export type IterationResult = z.infer<typeof IterationResultSchema>;

export const ScenarioSchema = z.object({
  id: z.string(),
  problem: z.string(),
  constraints: z.array(z.string()).optional(),
  maxIterations: z.number().default(1),
  agents: z.array(AgentRoleSchema),
});
export type Scenario = z.infer<typeof ScenarioSchema>;

// ---------------------------------------------------------------------------
// Skill I/O — discriminated unions keyed by skill name
// ---------------------------------------------------------------------------

export const SkillInputSchema = z.discriminatedUnion('skill', [
  z.object({
    skill: z.literal('generate_claims'),
    problem: z.string(),
  }),
  z.object({
    skill: z.literal('attack_claims'),
    claims: z.array(AnonymizedClaimSchema),
  }),
  z.object({
    skill: z.literal('refine_claim'),
    claim: z.string(),
    attacks: z.array(z.string()),
  }),
  z.object({
    skill: z.literal('arbitrate'),
    claims: z.array(AnonymizedClaimSchema),
    attacks: z.array(z.string()),
  }),
  z.object({
    skill: z.literal('compress'),
    text: z.string(),
  }),
  z.object({
    skill: z.literal('synthesize'),
    problem: z.string(),
    finalClaims: z.array(z.string()),
    attackSummary: z.array(z.string()),
  }),
]);
export type SkillInput = z.infer<typeof SkillInputSchema>;

export const SkillOutputSchema = z.discriminatedUnion('skill', [
  z.object({
    skill: z.literal('generate_claims'),
    claims: z.array(z.string()),
  }),
  z.object({
    skill: z.literal('attack_claims'),
    attacks: z.array(
      z.object({
        targetId: z.number(),
        text: z.string(),
      }),
    ),
  }),
  z.object({
    skill: z.literal('refine_claim'),
    revised: z.string(),
  }),
  z.object({
    skill: z.literal('arbitrate'),
    final: z.array(z.string()),
  }),
  z.object({
    skill: z.literal('compress'),
    text: z.string(),
  }),
  z.object({
    skill: z.literal('synthesize'),
    synthesis: z.string(),
  }),
]);
export type SkillOutput = z.infer<typeof SkillOutputSchema>;

// ---------------------------------------------------------------------------
// Validation & Phase Results
// ---------------------------------------------------------------------------

export const ValidationResultSchema = z.object({
  valid: z.boolean(),
  errors: z.array(z.string()),
});
export type ValidationResult = z.infer<typeof ValidationResultSchema>;

export const PhaseResultSchema = z.object({
  phase: z.enum(['generate', 'attack', 'refine', 'arbitrate']),
  agentOutputs: z.record(z.string(), z.unknown()),
  validationErrors: z.record(z.string(), z.array(z.string())),
});
export type PhaseResult = z.infer<typeof PhaseResultSchema>;

// ---------------------------------------------------------------------------
// Swarm Run Result
// ---------------------------------------------------------------------------

export const SwarmRunResultSchema = z.object({
  scenarioId: z.string(),
  iterations: z.array(IterationResultSchema),
  synthesis: z.string(),
  startTime: z.number(),
  endTime: z.number(),
});
export type SwarmRunResult = z.infer<typeof SwarmRunResultSchema>;

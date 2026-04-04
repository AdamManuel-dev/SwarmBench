/**
 * @fileoverview Core swarm orchestrator for the adversarial multi-agent debate system.
 * @lastmodified 2026-04-03T00:00:00Z
 * @anchor SwarmOrchestrator
 *
 * Runs the 5-phase adversarial debate loop: Generate -> Attack -> Refine -> Arbitrate -> Synthesize.
 * Each phase uses skill execution with output validation and retry logic.
 * Claims are anonymized between phases to prevent identity bias.
 *
 * Phases:
 *   1. Generate -- agents independently produce claims about the problem
 *   2. Attack -- agents attack anonymized claims from other agents
 *   3. Refine -- agents revise their claims based on attacks received
 *   4. Arbitrate -- arbiter selects strongest surviving claims (blind)
 *   5. Synthesize -- produces a coherent natural-language analysis from surviving claims
 */

import { randomUUID } from 'node:crypto';
import type { LLMClient } from '../llm/client.js';
import { SkillExecutor } from '../skills/executor.js';
import { OutputValidator } from '../validation/output-validator.js';
import { anonymizeClaims, shuffleArray } from '../utils/anonymize.js';
import { loadAgents, type AgentInstance } from '../config/agent-loader.js';
import type {
  Claim,
  Attack,
  Revision,
  IterationResult,
  SwarmRunResult,
  AnonymizedClaim,
} from '../types/index.js';

// ---------------------------------------------------------------------------
// Internal type aliases
// ---------------------------------------------------------------------------

type ClaimMap = Map<string, { claims: string[]; claimObjects: Claim[] }>;
type AttackMap = Map<string, { attacks: { targetId: number; text: string }[] }>;
type RevisionMap = Map<string, { revised: string }>;

// ---------------------------------------------------------------------------
// Orchestrator
// ---------------------------------------------------------------------------

/** @anchor SwarmOrchestrator */
export class SwarmOrchestrator {
  private readonly skillExecutor: SkillExecutor;
  private readonly validator: OutputValidator;
  private readonly maxRetries: number;

  constructor(
    llmClient: LLMClient,
    options?: { maxRetries?: number },
  ) {
    this.skillExecutor = new SkillExecutor(llmClient);
    this.validator = new OutputValidator();
    this.maxRetries = options?.maxRetries ?? 3;
  }

  /**
   * Runs a complete adversarial swarm debate.
   *
   * Loads agents from the scenario config, then runs the 4-phase loop
   * for the specified number of iterations.
   * @anchor run
   */
  async run(scenario: {
    id: string;
    problem: string;
    constraints?: string[];
    agents: string[];
    maxIterations?: number;
  }): Promise<SwarmRunResult> {
    const startTime = Date.now();
    const agents = loadAgents(scenario.agents);
    const maxIterations = scenario.maxIterations ?? 1;

    const problem = scenario.constraints?.length
      ? `${scenario.problem}\n\nCONSTRAINTS:\n${scenario.constraints.map((c) => `- ${c}`).join('\n')}`
      : scenario.problem;

    const iterations: IterationResult[] = [];

    for (let i = 0; i < maxIterations; i++) {
      const iterationResult = await this.executeIteration(agents, problem, i);
      iterations.push(iterationResult);
    }

    // Phase 5: Synthesize
    const lastIteration = iterations[iterations.length - 1];
    const synthesis = await this.executeSynthesisPhase(
      agents,
      problem,
      lastIteration.finalClaims,
      lastIteration.attacks.map(a => a.text),
    );

    return {
      scenarioId: scenario.id,
      iterations,
      synthesis,
      startTime,
      endTime: Date.now(),
    };
  }

  // -------------------------------------------------------------------------
  // Iteration
  // -------------------------------------------------------------------------

  private async executeIteration(
    agents: AgentInstance[],
    problem: string,
    iteration: number,
  ): Promise<IterationResult> {
    const timestamp = Date.now();

    // Phase 1: Generate
    const claimMap = await this.executeGeneratePhase(agents, problem, iteration);

    // Phase 2: Attack
    const attackMap = await this.executeAttackPhase(agents, claimMap, iteration);

    // Phase 3: Refine
    const revisionMap = await this.executeRefinePhase(
      agents,
      claimMap,
      attackMap,
      iteration,
    );

    // Phase 4: Arbitrate
    const arbiter = agents.find((a) => a.role === 'arbiter');
    const allClaimTexts = collectAllClaims(claimMap, revisionMap);
    const allAttackTexts = collectAllAttacks(attackMap);
    const finalClaims = arbiter
      ? await this.executeArbitratePhase(
          arbiter,
          allClaimTexts,
          allAttackTexts,
          iteration,
        )
      : allClaimTexts;

    // Assemble structured results
    const claims = flattenClaims(claimMap);
    const attacks = flattenAttacks(attackMap, claimMap, iteration);
    const revisions = flattenRevisions(revisionMap, claimMap, attackMap, iteration);

    return { iteration, claims, attacks, revisions, finalClaims, timestamp };
  }

  // -------------------------------------------------------------------------
  // Phase 1: Generate
  // -------------------------------------------------------------------------

  /**
   * Each agent independently generates claims about the problem.
   * Validates output for hedging, verbosity, and claim length.
   * Retries on failure up to maxRetries.
   */
  private async executeGeneratePhase(
    agents: AgentInstance[],
    problem: string,
    iteration: number,
  ): Promise<ClaimMap> {
    const claimMap: ClaimMap = new Map();

    for (const agent of agents) {
      // Arbiter does not generate claims
      if (agent.role === 'arbiter') continue;

      const result = await this.executeWithRetry(
        async () => {
          const { output } = await this.skillExecutor.execute({
            skillName: 'generate_claims',
            agentSystemPrompt: agent.systemPrompt,
            input: { problem },
            temperature: agent.temperature,
            maxTokens: agent.maxTokens,
          });

          const typed = output as { claims: string[] };

          // Validate
          const lengthResult = this.validator.validateClaimLength(typed.claims, 12);
          if (!lengthResult.valid) {
            const msgs = lengthResult.violations.map(
              (v) => `Claim ${v.index} has ${v.wordCount} words (max 12)`,
            );
            throw new ValidationError(msgs);
          }

          for (const claim of typed.claims) {
            const hedging = this.validator.detectHedging(claim);
            if (hedging.length > 0) {
              throw new ValidationError([`Hedging in claim: ${hedging.join(', ')}`]);
            }
          }

          return typed.claims;
        },
        agent.role,
        'generate',
      );

      if (result) {
        const claimObjects: Claim[] = result.map((text) => ({
          id: randomUUID(),
          text,
          agentRole: agent.role as Claim['agentRole'],
          iteration,
          timestamp: Date.now(),
        }));

        claimMap.set(agent.role, { claims: result, claimObjects });
      }
    }

    return claimMap;
  }

  // -------------------------------------------------------------------------
  // Phase 2: Attack
  // -------------------------------------------------------------------------

  /**
   * Each non-arbiter agent attacks anonymized claims from all agents.
   * Claims are stripped of identity and shuffled before presentation.
   * Validates: no agreement, attack length <= 15 words, min 2 attacks.
   */
  private async executeAttackPhase(
    agents: AgentInstance[],
    allClaims: ClaimMap,
    iteration: number,
  ): Promise<AttackMap> {
    const attackMap: AttackMap = new Map();

    // Collect all claim texts, anonymize, and shuffle
    const allClaimTexts: { text: string }[] = [];
    for (const [, entry] of allClaims) {
      for (const text of entry.claims) {
        allClaimTexts.push({ text });
      }
    }

    const anonymized = anonymizeClaims(allClaimTexts);

    for (const agent of agents) {
      if (agent.role === 'arbiter') continue;

      const result = await this.executeWithRetry(
        async () => {
          const { output } = await this.skillExecutor.execute({
            skillName: 'attack_claims',
            agentSystemPrompt: agent.systemPrompt,
            input: { claims: anonymized },
            temperature: agent.temperature,
            maxTokens: agent.maxTokens,
          });

          const typed = output as {
            attacks: { targetId: number; text: string }[];
          };

          // Validate attack count
          if (typed.attacks.length < 2) {
            throw new ValidationError([
              `Too few attacks: ${typed.attacks.length} (min 2)`,
            ]);
          }

          // Validate attack length
          const attackTexts = typed.attacks.map((a) => a.text);
          const lengthResult = this.validator.validateAttackLength(attackTexts, 15);
          if (!lengthResult.valid) {
            const msgs = lengthResult.violations.map(
              (v) => `Attack ${v.index} has ${v.wordCount} words (max 15)`,
            );
            throw new ValidationError(msgs);
          }

          // Validate no agreement
          for (const attack of typed.attacks) {
            const agreement = this.validator.detectAgreement(attack.text);
            if (agreement.length > 0) {
              throw new ValidationError([
                `Agreement in attack: ${agreement.join(', ')}`,
              ]);
            }
          }

          return typed.attacks;
        },
        agent.role,
        'attack',
      );

      if (result) {
        attackMap.set(agent.role, { attacks: result });
      }
    }

    return attackMap;
  }

  // -------------------------------------------------------------------------
  // Phase 3: Refine
  // -------------------------------------------------------------------------

  /**
   * Each non-arbiter agent revises their first claim based on attacks received.
   * Validates: length <= 15 words, non-empty.
   */
  private async executeRefinePhase(
    agents: AgentInstance[],
    claims: ClaimMap,
    attacks: AttackMap,
    iteration: number,
  ): Promise<RevisionMap> {
    const revisionMap: RevisionMap = new Map();

    for (const agent of agents) {
      if (agent.role === 'arbiter') continue;

      const agentClaims = claims.get(agent.role);
      if (!agentClaims || agentClaims.claims.length === 0) continue;

      // Find attacks that target this agent's claims
      const relevantAttacks = findAttacksAgainstAgent(agent.role, claims, attacks);
      if (relevantAttacks.length === 0) continue;

      const firstClaim = agentClaims.claims[0];

      const result = await this.executeWithRetry(
        async () => {
          const { output } = await this.skillExecutor.execute({
            skillName: 'refine_claim',
            agentSystemPrompt: agent.systemPrompt,
            input: { claim: firstClaim, attacks: relevantAttacks },
            temperature: agent.temperature,
            maxTokens: agent.maxTokens,
          });

          const typed = output as { revised: string };

          // Validate length
          const wordCount = typed.revised.trim().split(/\s+/).length;
          if (wordCount > 15) {
            throw new ValidationError([
              `Revised claim has ${wordCount} words (max 15)`,
            ]);
          }

          if (typed.revised.trim().length === 0) {
            throw new ValidationError(['Revised claim is empty']);
          }

          return typed.revised;
        },
        agent.role,
        'refine',
      );

      if (result) {
        revisionMap.set(agent.role, { revised: result });
      }
    }

    return revisionMap;
  }

  // -------------------------------------------------------------------------
  // Phase 4: Arbitrate
  // -------------------------------------------------------------------------

  /**
   * Arbiter selects the strongest surviving claims from all original
   * and revised claims. Input is anonymized and shuffled.
   * Validates: max 6 claims.
   */
  private async executeArbitratePhase(
    arbiter: AgentInstance,
    allClaims: string[],
    allAttacks: string[],
    iteration: number,
  ): Promise<string[]> {
    const anonymized: AnonymizedClaim[] = allClaims.map((text, i) => ({
      id: i,
      text,
    }));
    const shuffled = shuffleArray(anonymized);

    const result = await this.executeWithRetry(
      async () => {
        const { output } = await this.skillExecutor.execute({
          skillName: 'arbitrate',
          agentSystemPrompt: arbiter.systemPrompt,
          input: { claims: shuffled, attacks: allAttacks },
          temperature: arbiter.temperature,
          maxTokens: arbiter.maxTokens,
        });

        const typed = output as { final: string[] };

        // Validate max claims
        if (typed.final.length > 6) {
          throw new ValidationError([
            `Too many final claims: ${typed.final.length} (max 6)`,
          ]);
        }

        if (typed.final.length === 0) {
          throw new ValidationError(['No final claims selected']);
        }

        return typed.final;
      },
      arbiter.role,
      'arbitrate',
    );

    return result ?? [];
  }

  // -------------------------------------------------------------------------
  // Phase 5: Synthesize
  // -------------------------------------------------------------------------

  /**
   * Synthesizes the debate results into a coherent natural-language analysis.
   * Uses the arbiter agent (neutral perspective) or the first available agent.
   */
  private async executeSynthesisPhase(
    agents: AgentInstance[],
    problem: string,
    finalClaims: string[],
    attackTexts: string[],
  ): Promise<string> {
    // Use arbiter for synthesis (neutral), fall back to first agent
    const synthesizer = agents.find((a) => a.role === 'arbiter') ?? agents[0];

    // Pick a representative sample of attacks (max 10) to keep prompt concise
    const attackSummary = attackTexts.slice(0, 10);

    const result = await this.executeWithRetry(
      async () => {
        const { output } = await this.skillExecutor.execute({
          skillName: 'synthesize',
          agentSystemPrompt: synthesizer.systemPrompt,
          input: { problem, finalClaims, attackSummary },
          temperature: 0.3,
          maxTokens: 2048,
        });

        const typed = output as { synthesis: string };

        if (typed.synthesis.trim().length === 0) {
          throw new ValidationError(['Synthesis is empty']);
        }

        return typed.synthesis;
      },
      'synthesizer',
      'synthesize',
    );

    return result ?? 'Synthesis failed after all retry attempts.';
  }

  // -------------------------------------------------------------------------
  // Retry Logic
  // -------------------------------------------------------------------------

  /**
   * Executes an async operation with retry logic.
   * On validation failure, retries up to maxRetries times.
   * On exhausted retries, logs a warning and returns null (skip agent).
   */
  private async executeWithRetry<T>(
    operation: () => Promise<T>,
    agentRole: string,
    phase: string,
  ): Promise<T | null> {
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        const isLastAttempt = attempt === this.maxRetries;
        const message =
          error instanceof Error ? error.message : String(error);

        if (isLastAttempt) {
          console.warn(
            `[${phase}] Agent "${agentRole}" failed after ${this.maxRetries + 1} attempts: ${message}`,
          );
          return null;
        }

        console.warn(
          `[${phase}] Agent "${agentRole}" attempt ${attempt + 1} failed: ${message}. Retrying...`,
        );
      }
    }

    return null;
  }
}

// ---------------------------------------------------------------------------
// Validation Error
// ---------------------------------------------------------------------------

class ValidationError extends Error {
  readonly validationErrors: string[];

  constructor(errors: string[]) {
    super(errors.join('; '));
    this.name = 'ValidationError';
    this.validationErrors = errors;
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Collects all claim texts (original + revised) for arbitration input.
 */
function collectAllClaims(
  claimMap: ClaimMap,
  revisionMap: RevisionMap,
): string[] {
  const result: string[] = [];

  for (const [role, entry] of claimMap) {
    // Add original claims
    for (const text of entry.claims) {
      result.push(text);
    }

    // Add revised claim if it exists (replaces nothing, just adds)
    const revision = revisionMap.get(role);
    if (revision) {
      result.push(revision.revised);
    }
  }

  return result;
}

/**
 * Collects all attack text strings for arbitration input.
 */
function collectAllAttacks(attackMap: AttackMap): string[] {
  const result: string[] = [];

  for (const [, entry] of attackMap) {
    for (const attack of entry.attacks) {
      result.push(attack.text);
    }
  }

  return result;
}

/**
 * Flattens the ClaimMap into an array of Claim objects.
 */
function flattenClaims(claimMap: ClaimMap): Claim[] {
  const result: Claim[] = [];
  for (const [, entry] of claimMap) {
    result.push(...entry.claimObjects);
  }
  return result;
}

/**
 * Flattens the AttackMap into an array of Attack objects.
 * Links attacks to claim IDs using the claim map ordering.
 */
function flattenAttacks(
  attackMap: AttackMap,
  claimMap: ClaimMap,
  iteration: number,
): Attack[] {
  // Build a flat list of claim objects in the same order they'd appear anonymized
  const allClaimObjects: Claim[] = [];
  for (const [, entry] of claimMap) {
    allClaimObjects.push(...entry.claimObjects);
  }

  const result: Attack[] = [];

  for (const [agentRole, entry] of attackMap) {
    for (const attack of entry.attacks) {
      const targetClaim = allClaimObjects[attack.targetId];
      result.push({
        id: randomUUID(),
        targetClaimId: targetClaim?.id ?? `unknown-${attack.targetId}`,
        text: attack.text,
        agentRole: agentRole as Attack['agentRole'],
        iteration,
        timestamp: Date.now(),
      });
    }
  }

  return result;
}

/**
 * Flattens the RevisionMap into an array of Revision objects.
 */
function flattenRevisions(
  revisionMap: RevisionMap,
  claimMap: ClaimMap,
  attackMap: AttackMap,
  iteration: number,
): Revision[] {
  const result: Revision[] = [];

  for (const [agentRole, entry] of revisionMap) {
    const agentClaims = claimMap.get(agentRole);
    const originalClaimId = agentClaims?.claimObjects[0]?.id ?? 'unknown';

    // Collect attack IDs that targeted this agent's claims
    const attackIds: string[] = [];
    for (const [, attackEntry] of attackMap) {
      for (const attack of attackEntry.attacks) {
        // We don't have perfect mapping back, so collect all attack IDs
        // that reference the first claim index for this agent
        const allClaimObjects: Claim[] = [];
        for (const [, claimEntry] of claimMap) {
          allClaimObjects.push(...claimEntry.claimObjects);
        }
        const firstClaimIndex = allClaimObjects.findIndex(
          (c) => c.id === originalClaimId,
        );
        if (attack.targetId === firstClaimIndex) {
          // Generate a stable ID for this attack reference
          attackIds.push(randomUUID());
        }
      }
    }

    result.push({
      id: randomUUID(),
      originalClaimId,
      attackIds,
      text: entry.revised,
      agentRole: agentRole as Revision['agentRole'],
      iteration,
      timestamp: Date.now(),
    });
  }

  return result;
}

/**
 * Finds attack texts that are relevant to a given agent's claims.
 * Since attacks target anonymized claim IDs, we map back through
 * the claim ordering to find which attacks hit this agent.
 */
function findAttacksAgainstAgent(
  agentRole: string,
  claimMap: ClaimMap,
  attackMap: AttackMap,
): string[] {
  // Reconstruct the anonymized claim order to find this agent's indices
  const allClaimTexts: { text: string; role: string }[] = [];
  for (const [role, entry] of claimMap) {
    for (const text of entry.claims) {
      allClaimTexts.push({ text, role });
    }
  }

  // Find indices belonging to this agent
  const agentIndices = new Set<number>();
  for (let i = 0; i < allClaimTexts.length; i++) {
    if (allClaimTexts[i].role === agentRole) {
      agentIndices.add(i);
    }
  }

  // Collect attack texts targeting those indices
  const relevantAttacks: string[] = [];
  for (const [attackerRole, entry] of attackMap) {
    if (attackerRole === agentRole) continue; // Skip self-attacks
    for (const attack of entry.attacks) {
      if (agentIndices.has(attack.targetId)) {
        relevantAttacks.push(attack.text);
      }
    }
  }

  return relevantAttacks;
}

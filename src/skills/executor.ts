/**
 * @fileoverview Skill execution engine that constructs LLM prompts and validates responses.
 * @lastmodified 2026-04-03T00:00:00Z
 * @anchor SkillExecutor
 *
 * Combines agent system prompt + skill prompt + user input into a single LLM call.
 * Parses JSON from the response, validates against per-skill Zod schemas,
 * and returns the typed output alongside the raw response for debugging.
 */

import { z } from 'zod/v4';
import type { LLMClient } from '../llm/client.js';
import type { SkillName } from '../types/index.js';
import { SKILL_PROMPTS } from './definitions.js';

// ---------------------------------------------------------------------------
// Output Schemas
// ---------------------------------------------------------------------------

const GenerateClaimsOutputSchema = z.object({
  claims: z.array(z.string()).max(5),
});

const AttackClaimsOutputSchema = z.object({
  attacks: z
    .array(
      z.object({
        targetId: z.number(),
        text: z.string(),
      }),
    )
    .min(2),
});

const RefineClaimOutputSchema = z.object({
  revised: z.string(),
});

const ArbitrateOutputSchema = z.object({
  final: z.array(z.string()).max(6),
});

const CompressOutputSchema = z.object({
  text: z.string(),
});

const SynthesizeOutputSchema = z.object({
  synthesis: z.string(),
});

const OUTPUT_SCHEMAS: Record<SkillName, z.ZodType> = {
  generate_claims: GenerateClaimsOutputSchema,
  attack_claims: AttackClaimsOutputSchema,
  refine_claim: RefineClaimOutputSchema,
  arbitrate: ArbitrateOutputSchema,
  compress: CompressOutputSchema,
  synthesize: SynthesizeOutputSchema,
};

export type { LLMClient };

// ---------------------------------------------------------------------------
// JSON Extraction
// ---------------------------------------------------------------------------

/**
 * Strips markdown code fences and extracts the first JSON object or array
 * from an LLM response string.
 * @anchor extractJSON
 */
export function extractJSON(text: string): string {
  // Strip markdown code fences: ```json ... ``` or ``` ... ```
  const fencePattern = /```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/;
  const fenceMatch = fencePattern.exec(text);
  if (fenceMatch) {
    return fenceMatch[1].trim();
  }

  // Find the first { ... } or [ ... ] block
  const start = text.search(/[{[]/);
  if (start === -1) {
    throw new Error('No JSON found in response');
  }

  const openChar = text[start];
  const closeChar = openChar === '{' ? '}' : ']';
  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = start; i < text.length; i++) {
    const ch = text[i];

    if (escape) {
      escape = false;
      continue;
    }
    if (ch === '\\' && inString) {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === openChar) depth++;
    if (ch === closeChar) depth--;

    if (depth === 0) {
      return text.slice(start, i + 1);
    }
  }

  throw new Error('Unterminated JSON in response');
}

// ---------------------------------------------------------------------------
// Skill Executor
// ---------------------------------------------------------------------------

export interface SkillExecuteParams {
  skillName: SkillName;
  agentSystemPrompt: string;
  input: Record<string, unknown>;
  temperature: number;
  maxTokens: number;
}

export interface SkillExecuteResult {
  output: unknown;
  raw: string;
}

/** @anchor SkillExecutor */
export class SkillExecutor {
  private readonly llm: LLMClient;

  constructor(llm: LLMClient) {
    this.llm = llm;
  }

  /**
   * Executes a skill by constructing the full prompt, calling the LLM,
   * parsing JSON from the response, and validating against the skill schema.
   * @anchor executeSkill
   */
  async execute(params: SkillExecuteParams): Promise<SkillExecuteResult> {
    const { skillName, agentSystemPrompt, input, temperature, maxTokens } = params;

    const skillPrompt = SKILL_PROMPTS[skillName];
    const userPrompt = `${skillPrompt}\n\nINPUT:\n${JSON.stringify(input, null, 2)}\n\nRespond with ONLY the JSON object. No preamble, no explanation, no markdown fences.`;

    const raw = await this.llm.complete({
      systemPrompt: agentSystemPrompt,
      userPrompt,
      temperature,
      maxTokens,
    });

    let jsonStr: string;
    try {
      jsonStr = extractJSON(raw);
    } catch (extractError) {
      const preview = raw.length > 200 ? raw.slice(0, 200) + '...' : raw;
      throw new Error(
        `${extractError instanceof Error ? extractError.message : 'JSON extraction failed'}. Raw response (${raw.length} chars): ${preview}`,
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonStr);
    } catch {
      throw new Error(
        `Invalid JSON: ${jsonStr.slice(0, 200)}`,
      );
    }

    const schema = OUTPUT_SCHEMAS[skillName];
    const output = schema.parse(parsed);

    return { output, raw };
  }
}

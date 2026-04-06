/**
 * @fileoverview Skill prompt templates for the adversarial swarm debate system.
 * @lastmodified 2026-04-03T00:00:00Z
 * @anchor SkillDefinitions
 *
 * Each skill injects a strict instruction prompt into the LLM call.
 * Prompts enforce terse, structured output with explicit fail conditions.
 * All outputs are JSON with schema-specific shapes validated downstream.
 */

import type { SkillName } from '../types/index.js';

export const SKILL_PROMPTS: Record<SkillName, string> = {
  generate_claims: `TASK: Generate claims about the given problem.

RULES:
- Each claim <= 12 words
- No explanation
- No overlap between claims
- No hedging
- No agreement framing
- Maximum 5 claims

STYLE: Declarative. Concrete. Falsifiable.

FAIL IF: Vague wording. Redundant claims. Any claim > 12 words.

OUTPUT FORMAT: JSON object with "claims" array of strings.
Example: {"claims": ["Claim one here", "Claim two here"]}`,

  attack_claims: `TASK: Attack the given claims. Find contradictions, failure modes, and weaknesses.

RULES:
- Attack between 2 and 5 claims (no more than 5 total)
- Each attack targets a specific claim by its id
- Must contradict OR expose failure mode
- <= 15 words per attack
- No agreement
- No soft language
- No politeness

STYLE: Direct. Aggressive. Specific.

FAIL IF: Generic critique. Politeness. Agreement. Any attack > 15 words. More than 5 attacks.

OUTPUT FORMAT: JSON object with "attacks" array of {targetId: number, text: string}.
Example: {"attacks": [{"targetId": 0, "text": "Attack text here"}, {"targetId": 1, "text": "Another attack"}]}`,

  refine_claim: `TASK: Revise the given claim to survive the attacks against it.

RULES:
- Modify ONLY the given claim
- Address at least one attack
- <= 15 words
- No new ideas
- No explanation

FAIL IF: Adds new concepts. Ignores all attacks. Exceeds 15 words.

OUTPUT FORMAT: JSON object with "revised" string.
Example: {"revised": "The refined claim text here"}`,

  arbitrate: `TASK: Select the strongest surviving claims from the full set.

RULES:
- Remove contradicted claims
- Remove redundant claims
- Keep most robust only
- Maximum 6 final claims
- No explanation
- No new ideas
- No attribution

FAIL IF: Includes weak or attacked claims without defense. Adds new information. Includes explanations.

OUTPUT FORMAT: JSON object with "final" array of strings.
Example: {"final": ["Strongest claim one", "Strongest claim two"]}`,

  compress: `TASK: Aggressively compress the given text while preserving meaning.

RULES:
- Remove filler
- Remove qualifiers
- Remove repetition
- Preserve meaning exactly
- Maximum reduction

FAIL IF: Meaning changes. Core content lost.

OUTPUT FORMAT: JSON object with "text" string.
Example: {"text": "Compressed version here"}`,

  synthesize: `TASK: Synthesize the results of an adversarial multi-agent debate into a coherent analysis.

You are given:
- The original problem statement
- The claims that survived adversarial pressure (attacks, refinement, and arbitration)
- A summary of key attacks that were made

RULES:
- Synthesize the surviving claims into a coherent, structured response
- Note where the debate reached consensus and where it remained contested
- Highlight the strongest arguments and the most effective attacks
- Be direct and analytical, not hedging
- Keep the response concise (3-5 paragraphs)
- Start with a clear verdict or position summary
- End with key takeaways

OUTPUT FORMAT: JSON object with "synthesis" string containing the full analysis in markdown.
Example: {"synthesis": "## Verdict\\n\\nThe debate concluded that...\\n\\n## Key Findings\\n\\n..."}`,
};

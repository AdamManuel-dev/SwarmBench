/**
 * @fileoverview One-shot runner: debate whether the web recording analysis plan is good.
 * @lastmodified 2026-04-05T00:00:00Z
 *
 * Usage: npx tsx src/run-recording-analysis-debate.ts
 */

import { SwarmOrchestrator } from './orchestrator/swarm.js';
import { AnthropicLLMClient } from './llm/client.js';

const PROBLEM = `
Is this a good plan to analyze web recordings?

---
Recording Analysis System: Complete Architecture & Roadmap
Status: Implemented -- core 6-phase pipeline operational, Risk Hardening Layer not yet implemented
Script target: orchestration-service/scripts/analyze-recording.ts
Last updated: 2026-04-06
Implementation reference: orchestration-service/scripts/analyze-recording/README.md

OVERVIEW:
A single TypeScript script that analyzes browser recording JSONL files using the Anthropic API in a conditional multi-phase pipeline. Designed to surface business logic edge cases while minimizing cost through smart ordering, session deduplication, and conditional execution.

Target outcome: 100 hours of recordings per customer fully analyzed -> automation handles 97-99% of claims without human intervention.
Cost target: ~$98-106 for a full 100-hour customer corpus using tiered depth strategy (vs. $190 naive all-deep approach).

CORE DESIGN PRINCIPLES:
- YAML for input, JSON for output (20-25% fewer tokens for context)
- Cheap work first: local preprocessing determines what LLM work is needed
- One representation per page: pick best DOM representation for depth tier
- Deduplicate before analyzing: cluster near-identical sessions, analyze one representative per cluster
- Conditional phases: later phases run only if earlier phases found something worth analyzing
- Merge related passes: one LLM call per cluster extracts workflow steps, selectors, and business rules simultaneously
- Observation vs. inference: all outputs carry epistemic tiers (observed, inferred, speculative)
- Deterministic guardrails over LLM trust: hard rules override LLM triage decisions
- Constraint persistence: extract verbal constraints once (ALGO-007), inject into every LLM call
- Strategy knowledge is living: strategy docs are machine-written from iterative analysis

PIPELINE ARCHITECTURE: 6 CONDITIONAL PHASES:
Phase 0: Preprocess (No LLM - Free)
  - 0a: Event Extraction (parse JSONL, extract events with semantic content)
  - 0b: Transcript Processing (extract segments, align to events, tag key phrases)
  - 0c: Session Segmentation (group events into sessions by time gaps)
  - 0d: Session Fingerprinting & Clustering (multi-signal: structural + sequence + event-count)
  - 0e: Page Representation (depth-dependent: quick/standard/deep DOM views)
  - 0f: Screenshot Pipeline (ImageMagick optimize -> diff chain -> token-budget selection)
  - 0g: Prior Knowledge Loading (business-rules.json + prior analysis findings)

Phase 1: Triage (Haiku - 1 call, ~$0.004)
  - Complexity assessment with deterministic guardrails post-LLM
  - Compound risk scoring to catch unenumerated skip-pattern combinations
  - Strategy doc lookup based on detected frameworks/page types

Phase 2: Session Analysis (Sonnet - per cluster, $0.15-0.21/cluster)
  - Merged workflow + selector + business rules extraction in single call
  - ALGO-007 constraint injection (verbal constraints extracted in Phase 0b)
  - Phase 2 Degradation Detector: automatic split rerun if sections fall below completeness thresholds
  - Epistemic tiers on all outputs

Phase 3: Cross-Analysis (Sonnet - 1 call, ~$0.12, CONDITIONAL)
  - Runs only if >1 session cluster OR prior analyses exist
  - Cross-session patterns, conditional UI map, prior knowledge delta

Phase 4: Output Synthesis (Sonnet - 1 call, CONDITIONAL)
  - Pre-synthesis contradiction check (4 deterministic patterns)
  - Generates RECORDING_ANALYSIS_*.md, business-rules.json updates, draft state maps

Phase 5: Self-Evaluation (Haiku - 1 call, ~$0.005, CONDITIONAL)
  - Skipped for quick depth
  - Adversarial framing: "find ways this will fail in production"
  - Verdicts: accept / flag / rerun (max 1 rerun cycle)

Total LLM calls: 4-8 per run. Cost per run: $0.03-1.60 depending on depth and session count.

RISK HARDENING LAYER (not yet implemented):
- Analysis Health Tracker: sliding window of last 20 runs, cross-run degradation detection
- Shadow Clustering Validator: entropy-triggered second clustering pass
- Triage Risk Evaluator: compound risk scoring post-guardrails
- Phase 2 Degradation Detector: completeness check + automatic split rerun
- Strategy Guard: suspect detection, multi-run confirmation gate, provisional status
- Business Rule Versioning: temporal versioning with recording anchors
- Replay Recorder: full input+prompt+output bundle for reproducibility

STORAGE:
- Phase 1 (current): Filesystem + Markdown (zero infrastructure)
- Phase 2 (~50 hours, 300+ rules): Cognee retrieval layer for prior knowledge
- Phase 3 (100-hour scale): Cross-portal Cognee learning

SCALE MODEL:
- 200 sessions (~100 hours) per customer
- 400-600 business rules at saturation (~100-200 per portal)
- Tiered depth strategy: Deep (0-20hrs), Standard (20-50hrs), Quick (50-100hrs)
- Total cost: ~$98-106 vs. $190 naive all-deep approach
- Target: 97-99% automation coverage

STRATEGY KNOWLEDGE SYSTEM:
- 24 strategy docs in docs/workflow-strategies/ (machine-written, not hand-crafted)
- Structured markdown front matter + strategy-index.json for context-aware loading
- Feedback loop: Phase 5 self-eval drives coding agent to update strategy docs
- Strategy Guard prevents bad self-eval from reinforcing wrong strategies

KEY RISKS IDENTIFIED:
1. Over-aggressive clustering (HIGH) - mitigated by sequence-aware clustering + resistClustering flags
2. Over-trusting triage (HIGH) - mitigated by deterministic guardrails + compound risk scoring
3. Phase 2 cognitive overload (MEDIUM) - mitigated by section markers + degradation detector
4. Screenshot token explosion (MEDIUM) - mitigated by 3-stage pipeline
5. Hallucinated causality in cross-analysis (MEDIUM) - mitigated by required evidence fields
6. Business rule conflicts (MEDIUM) - mitigated by conflict detection + blended confidence decay
7. Cross-run silent degradation (MEDIUM) - mitigated by health tracker
8. Analysis irreproducibility (LOW-MEDIUM) - mitigated by replay recorder
`.trim();

const CONSTRAINTS = [
  'Evaluate whether the complexity is justified given the stated goals',
  'Consider failure modes not addressed in the plan',
  'Consider whether the cost model and scale projections are realistic',
  'Consider maintainability and operational burden for a small team',
  'Consider whether simpler alternatives could achieve the same outcome',
];

async function main() {
  const client = new AnthropicLLMClient({});
  const swarm = new SwarmOrchestrator(client);

  console.error('[setup] Starting debate on recording analysis plan...');

  const result = await swarm.run({
    id: 'recording-analysis-plan-review',
    problem: PROBLEM,
    constraints: CONSTRAINTS,
    agents: ['reductionist', 'realist', 'adversary', 'minimalist', 'arbiter'],
    maxIterations: 1,
  });

  // Print formatted summary
  const lastIteration = result.iterations[result.iterations.length - 1];
  const finalClaims = lastIteration?.finalClaims ?? [];

  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║        ADVERSARIAL SWARM DEBATE RESULTS          ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  console.log('━━━ Surviving Claims ━━━\n');
  finalClaims.forEach((claim, i) => {
    console.log(`  ${i + 1}. ${claim}`);
  });

  console.log('\n━━━ Synthesis ━━━\n');
  console.log(result.synthesis);

  const duration = ((result.endTime - result.startTime) / 1000).toFixed(1);
  const allClaims = result.iterations.flatMap((i) => i.claims);
  const allAttacks = result.iterations.flatMap((i) => i.attacks);
  const allRevisions = result.iterations.flatMap((i) => i.revisions);

  console.log('\n━━━ Stats ━━━\n');
  console.log(`  Claims:    ${allClaims.length}`);
  console.log(`  Attacks:   ${allAttacks.length}`);
  console.log(`  Revisions: ${allRevisions.length}`);
  console.log(`  Duration:  ${duration}s`);
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});

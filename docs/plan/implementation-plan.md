# Implementation Plan

## Phases

This plan breaks SwarmBench into 7 phases with clear deliverables. Each phase is independently testable.

---

## Phase 0: Agent, Skill & Command Layer

**Goal:** Define all agent personas, constrained skills, and phase commands. This is the prompt engineering foundation that everything else builds on.

**Deliverables:**
- Global constraint prompt (injected everywhere)
- 7 agent system prompts (Reductionist, Realist, Optimizer, Adversary, Auditor, Minimalist, Arbiter)
- 5 skill definitions with strict I/O schemas (generate_claims, attack_claims, refine_claim, arbitrate, compress)
- 4 phase command definitions (Generate, Attack, Refine, Arbitrate)
- Emotion modifier system (hostile, paranoid, calm, pride, minimalist)
- Output validation logic (hedging detection, agreement detection, verbosity check)
- Anonymization utility (strip agent identity from inter-agent communication)

**Exit criteria:** Each agent can call each skill and produce validated output. Emotion modifiers change output behavior. Validation correctly rejects hedging/agreement/verbosity.

---

## Phase 1: Core Data Model & Swarm Orchestrator

**Goal:** Agents can generate claims, attack each other, refine, and arbitrate in a single iteration.

**Deliverables:**
- Data model: Agent, Claim, Attack, Revision, Iteration, Scenario
- Agent configuration loader: (model, prompt, temperature, max_tokens, intensity)
- Swarm orchestrator: manages phase sequencing (Generate --> Attack --> Refine --> Arbitrate)
- Skill chaining: agents invoke skills, never freeform generation
- Single-iteration execution with structured JSON output
- Basic scenario input (problem statement + constraints)

**Dependencies:** Phase 0 (agent/skill/command definitions)

**Exit criteria:** Run a scenario with 3+ agents, produce structured claims/attacks/revisions for 1 iteration. All output passes validation.

---

## Phase 2: Embeddings & Similarity Pipeline

**Goal:** Semantic analysis of all agent outputs for agreement leakage, shallow attacks, and drift.

**Deliverables:**
- Embedding service: convert claims/attacks/revisions to vectors
- Similarity matrix computation (pairwise cosine similarity)
- Agreement leakage detector (threshold: >0.85 similarity)
- Shallow attack detector (low specificity + high similarity)
- Semantic drift detector (embedding shift across iterations)

**Dependencies:** Phase 1 (needs structured claims/attacks)

**Exit criteria:** Given a set of claims, produce similarity matrix and flag leakage/drift conditions.

---

## Phase 3: Evaluator & Retry Controller

**Goal:** Deterministic scoring of every agent output with conflict metrics, flags, and 4-level retry enforcement.

**Deliverables:**
- Primitive extractors: token counts, hedging detection, concrete term detection
- Core metrics: terseness, adversariality, specificity, honesty (exact formulas)
- Conflict metrics: conflict density, attack coverage, resolution pressure, agreement leakage
- Composite quality score (configurable weights)
- Flag system: retry, escalation, discard
- 4-level retry controller: soft correction --> emotion escalation --> constraint tightening --> replacement
- Anti-deception layer: cross-check consistency, hidden agreement detection, attack sincerity check
- Per-agent, per-iteration scoring output
- Data logging: all outputs, scores, retries, flags per run

**Dependencies:** Phase 1 (structured outputs), Phase 2 (similarity scores for honesty/leakage)

**Exit criteria:** Score a complete iteration, produce per-agent metric tables with flags. Retry controller correctly escalates through 4 levels. Anti-deception checks catch simulated agreement.

---

## Phase 4: Multi-Iteration & Self-Improving Loop

**Goal:** Run N iterations with the full 9-step self-improving loop.

**Deliverables:**
- Multi-iteration orchestrator (configurable N)
- 9-step update cycle: aggregate --> detect drift --> assign blame --> adjust --> constrain --> A/B shadow --> adopt/revert --> periodic reset --> audit trail
- Drift detection heuristics (5 conditions)
- Adjustment mapping (drift condition --> parameter change --> phase/cause attribution)
- Stability controls: smoothing (0.7/0.3 blend), step limits (0.05), floor/ceiling (0.6-0.95)
- Dynamic emotion injection (adjust per-phase emotion based on system state)
- A/B shadow run infrastructure
- Audit trail logging (every threshold change with reason + impact)
- Iteration-over-iteration trend tracking

**Dependencies:** Phases 1-3

**Exit criteria:** Run 5+ iterations. Observe threshold adjustments. Verify stability controls prevent oscillation. A/B shadow runs compare deltas vs baseline. Audit trail captures all changes.

---

## Phase 5: Dashboard & Reporting

**Goal:** Real-time visualization and ranked scorecards for decision-making.

**Deliverables:**
- WebSocket event system for real-time streaming
- Top bar: run ID, status, latency, token usage, cost, outcome badge
- Global health tiles: composite QS, conflict density, attack coverage, agreement leakage, convergence index (with sparklines)
- Phase panels (4 columns): Generate, Attack, Refine, Arbiter -- each with avg scores, retry rates, sparklines, threshold band overlay
- Agent heatmap: color-coded metrics grid, hover for outputs/retries/failure modes
- Conflict graph: force-directed, claims=nodes, attacks=edges, specificity-weighted thickness
- Timeline: horizontal per-run timeline showing phase durations, retry counts, threshold failures
- Retry & enforcement panel: retries by phase, escalation counts, drop rate, top rejection reasons
- Threshold tuning controls: sliders, toggles, current vs proposed, A/B shadow mode indicator
- Drift & alerts panel: actionable alerts linked to recommended adjustments
- Run explorer / drill-down: raw claims, attacks, revisions, scores, retries per output
- Historical trends: multi-run charts with filters (input type, agent config, threshold version)
- Composite scorecards: ranked tables with model, prompt, metrics, trend, recommendation
- Real-time chat window: live debate viewer with threading, filtering, metrics overlay

**Dependencies:** Phases 1-4

**Exit criteria:** Dashboard displays live metrics during a multi-iteration run with functional drill-down, threshold controls, and A/B mode.

---

## Phase 6: Multi-Model Benchmarking

**Goal:** Support benchmarking across models AND prompts simultaneously with aggregated scorecards.

**Deliverables:**
- Multi-model agent grid (models x prompts matrix)
- Per-model, per-prompt, per-pair aggregation
- Cross-model comparison scorecards
- Prompt robustness analysis across models
- Pairwise win/loss tracking
- Threshold sensitivity analysis per model-prompt combination

**Dependencies:** Phases 1-5

**Exit criteria:** Run a benchmark with 3+ models x 3+ prompts. Produce ranked scorecards sliced by model, prompt, and pair. Dashboard displays all aggregation dimensions.

---

## Phase Summary

```
Phase 0: Agent, Skill & Command Layer     [Prompt Foundation]
    |
    v
Phase 1: Core Data Model & Orchestrator   [Execution Foundation]
    |
    v
Phase 2: Embeddings & Similarity          [Semantic Layer]
    |
    v
Phase 3: Evaluator & Retry Controller     [Scoring + Enforcement]
    |
    v
Phase 4: Multi-Iteration & Self-Improving  [Adaptation Layer]
    |
    v
Phase 5: Dashboard & Reporting            [Visualization Layer]
    |
    v
Phase 6: Multi-Model Benchmarking         [Scaling Layer]
```

---

## Risk Areas

| Risk | Mitigation |
|------|------------|
| Agents collapse into agreement | Anti-deception layer + forced conflict + emotion escalation |
| Embedding latency at scale | Batch embedding calls, cache per-iteration |
| Threshold oscillation | Stability controls (smoothing, step limits, floor/ceiling) |
| LLM API rate limits | Queue with backoff, parallel agent execution with pooling |
| Dashboard real-time performance | WebSocket updates, virtualized rendering for large datasets |
| Agreement leakage false positives | Tune similarity threshold (0.85 default), allow per-run override |
| Retry loops exploding cost | Max 3 retries per phase, hard token caps per agent |
| Arbiter introducing new ideas | Strict skill constraint + validation + anonymized input |

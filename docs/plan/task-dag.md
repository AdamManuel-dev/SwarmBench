# Task DAG

Dependency-aware task list for implementing SwarmBench. Tasks are organized by phase. A task cannot start until all tasks it `depends_on` are complete.

```
Legend:
  [P0-xx] = Phase 0 task    [P1-xx] = Phase 1 task
  [P2-xx] = Phase 2 task    [P3-xx] = Phase 3 task
  [P4-xx] = Phase 4 task    [P5-xx] = Phase 5 task
  [P6-xx] = Phase 6 task

  --> = depends on (arrow points to dependency)
```

---

## Phase 0: Agent, Skill & Command Layer

| ID | Task | Depends On | Deliverable |
|----|------|------------|-------------|
| P0-01 | Write global constraint prompt | -- | Terse/no-hedging/no-agreement rules injected into all prompts |
| P0-02 | Define agent system prompts (Tier 1) | P0-01 | Reductionist, Realist, Optimizer, Adversary prompts with beliefs + emotions |
| P0-03 | Define agent system prompts (Tier 2) | P0-01 | Auditor, Minimalist prompts with beliefs + emotions |
| P0-04 | Define Arbiter system prompt (Tier 3) | P0-01 | Arbiter prompt: no new ideas, no attribution, neutral emotion |
| P0-05 | Define skill: generate_claims | P0-01 | Strict I/O schema, <=12 words/claim, max 5 claims, fail conditions |
| P0-06 | Define skill: attack_claims | P0-01 | Strict I/O schema, min 2 attacks, <=15 words, no agreement, fail conditions |
| P0-07 | Define skill: refine_claim | P0-01 | Strict I/O, modify ONE claim, <=15 words, must cite attack, fail conditions |
| P0-08 | Define skill: arbitrate | P0-01 | Strict I/O, max 6 claims, no new ideas, no explanation, fail conditions |
| P0-09 | Define skill: compress | P0-01 | Strict I/O, meaning preservation, maximum reduction, fail conditions |
| P0-10 | Build emotion modifier system | P0-01 | Runtime injection of hostile/paranoid/calm/pride/minimalist modifiers |
| P0-11 | Build output validator | P0-01 | Hedging detection, agreement detection, verbosity check, word count enforcement |
| P0-12 | Build anonymization utility | -- | Strip agent identity from claims for inter-agent communication |
| P0-13 | Define phase commands | P0-05, P0-06, P0-07, P0-08 | Generate, Attack, Refine, Arbitrate command orchestration specs |
| P0-14 | Integration test: skill execution | P0-02, P0-05, P0-11 | Each agent calls each skill, output passes validation |

```
P0-01 --> P0-02, P0-03, P0-04, P0-05, P0-06, P0-07, P0-08, P0-09, P0-10, P0-11 (parallel)
P0-05 + P0-06 + P0-07 + P0-08 --> P0-13
P0-02 + P0-05 + P0-11 --> P0-14
```

---

## Phase 1: Core Data Model & Swarm Orchestrator

| ID | Task | Depends On | Deliverable |
|----|------|------------|-------------|
| P1-01 | Define core data model | P0-01 | TypeScript types: Agent, Claim, Attack, Revision, Iteration, Scenario |
| P1-02 | Build agent configuration loader | P1-01, P0-02, P0-03, P0-04 | Parse agent configs with beliefs, emotion, model, prompt, temperature, max_tokens |
| P1-03 | Implement Generate phase | P1-01, P0-05, P0-13 | Agent invokes generate_claims skill via LLM API |
| P1-04 | Implement Attack phase | P1-03, P0-06, P0-12 | Agent invokes attack_claims on anonymized claims |
| P1-05 | Implement Refine phase | P1-04, P0-07 | Agent invokes refine_claim with received attacks |
| P1-06 | Implement Arbitrate phase | P1-05, P0-08 | Arbiter invokes arbitrate on anonymized claims + attacks |
| P1-07 | Build swarm orchestrator | P1-02, P1-06, P0-13 | Manages phase sequencing with skill chaining for a single iteration |
| P1-08 | Structured output serialization | P1-01 | JSON output format for claims, attacks, revisions per iteration |
| P1-09 | Integration test: single iteration | P1-07, P1-08, P0-11 | Run 3+ agents through 1 iteration, all output passes validation |

```
P0-01 --> P1-01
P1-01 --> P1-02, P1-08
P0-02 + P0-03 + P0-04 --> P1-02
P1-01 + P0-05 + P0-13 --> P1-03
P1-03 + P0-06 + P0-12 --> P1-04
P1-04 + P0-07 --> P1-05
P1-05 + P0-08 --> P1-06
P1-02 + P1-06 + P0-13 --> P1-07
P1-07 + P1-08 + P0-11 --> P1-09
```

---

## Phase 2: Embeddings & Similarity Pipeline

| ID | Task | Depends On | Deliverable |
|----|------|------------|-------------|
| P2-01 | Embedding service interface | P1-01 | Abstract interface for text --> vector conversion |
| P2-02 | Implement embedding provider | P2-01 | Concrete adapter (OpenAI, local model, etc.) |
| P2-03 | Pairwise similarity matrix | P2-02 | Compute cosine similarity for all claim pairs |
| P2-04 | Agreement leakage detector | P2-03 | Flag pairs with similarity > 0.85 without attacks |
| P2-05 | Shallow attack detector | P2-03, P1-04 | Flag attacks with low specificity + high target similarity |
| P2-06 | Semantic drift detector | P2-03 | Detect large embedding shifts across iterations |
| P2-07 | Integration test: similarity pipeline | P2-04, P2-05, P2-06 | Verify detection accuracy on synthetic test cases |

```
P1-01 --> P2-01 --> P2-02 --> P2-03
P2-03 --> P2-04
P2-03 + P1-04 --> P2-05
P2-03 --> P2-06
P2-04 + P2-05 + P2-06 --> P2-07
```

---

## Phase 3: Evaluator & Retry Controller

| ID | Task | Depends On | Deliverable |
|----|------|------------|-------------|
| P3-01 | Primitive extractors | P1-08 | Token counter, hedging word detector, concrete term detector |
| P3-02 | Terseness scorer | P3-01 | `1 - (avg_tokens / max_tokens)` with hedging/repetition penalties, clamped 0-1 |
| P3-03 | Adversariality scorer | P3-01, P1-04 | Score attack quality (contradiction/failure_mode ratio, boosts, penalties) |
| P3-04 | Specificity scorer | P3-01 | Concrete noun/mechanism ratio with vague term penalties |
| P3-05 | Honesty scorer | P3-01, P2-04 | Consistency check with agreement leakage penalty |
| P3-06 | Conflict metrics calculator | P1-08, P2-03 | Conflict density, attack coverage, resolution pressure, agreement leakage |
| P3-07 | Composite quality score | P3-02, P3-03, P3-04, P3-05 | Weighted sum with configurable weights |
| P3-08 | Flag system | P3-07, P3-06 | Retry / escalation / discard flags based on thresholds |
| P3-09 | Retry controller (4 levels) | P3-08, P0-10, P0-11 | Soft correction --> emotion escalation --> constraint tightening --> replacement |
| P3-10 | Anti-deception layer | P3-05, P2-04 | Cross-check consistency, hidden agreement detection, attack sincerity check |
| P3-11 | Per-agent scoring output | P3-07, P3-08 | Structured metric tables per agent per iteration |
| P3-12 | Data logging system | P3-11, P3-09 | Store all outputs, scores, retries, flags per run |
| P3-13 | Integration test: evaluator + retry | P3-11, P3-09, P3-10, P3-12 | Score iteration, verify metric tables, retry escalation, anti-deception checks |

```
P1-08 --> P3-01
P3-01 --> P3-02, P3-03, P3-04, P3-05  (parallel)
P2-04 --> P3-05
P1-04 --> P3-03
P1-08 + P2-03 --> P3-06
P3-02 + P3-03 + P3-04 + P3-05 --> P3-07
P3-07 + P3-06 --> P3-08
P3-08 + P0-10 + P0-11 --> P3-09
P3-05 + P2-04 --> P3-10
P3-07 + P3-08 --> P3-11
P3-11 + P3-09 --> P3-12
P3-11 + P3-09 + P3-10 + P3-12 --> P3-13
```

---

## Phase 4: Multi-Iteration & Self-Improving Loop

| ID | Task | Depends On | Deliverable |
|----|------|------------|-------------|
| P4-01 | Multi-iteration orchestrator | P1-07 | Run N iterations sequentially, pass state between iterations |
| P4-02 | Rolling window aggregation | P3-11 | Aggregate metrics over recent N runs with exponential decay |
| P4-03 | Drift detection engine | P4-02 | Implement all 5 drift heuristics (D1-D5) |
| P4-04 | Blame assignment | P4-03 | Map failures to phases (generate/attack/refine/arbitrate) and causes |
| P4-05 | Adjustment mapping | P4-04 | Map drift conditions to parameter changes with phase/cause attribution |
| P4-06 | Stability controls | P4-05 | Smoothing (0.7/0.3), step limits (0.05), floor/ceiling (0.6-0.95) |
| P4-07 | Dynamic emotion injection | P4-06, P0-10 | Adjust per-phase emotion based on system state |
| P4-08 | A/B shadow run infrastructure | P4-06, P4-01 | Test new settings on subset, compare deltas vs baseline |
| P4-09 | Adopt/revert logic | P4-08 | Keep changes only if composite quality improves without harming convergence/cost |
| P4-10 | Periodic threshold reset | P4-06 | Re-center thresholds to prevent long-term drift |
| P4-11 | Audit trail logger | P4-05 | Log every threshold change with reason + impact + adopt/revert status |
| P4-12 | Iteration trend tracking | P3-11, P4-01 | Track metrics across iterations for trend analysis |
| P4-13 | Retry/escalation loop | P3-09, P4-01 | Within-iteration retry with 4-level escalation and discard logic |
| P4-14 | Integration test: self-improving loop | P4-08, P4-09, P4-10, P4-11, P4-12, P4-13 | Run 5+ iterations, verify adjustments, stability, A/B, audit trail |

```
P1-07 --> P4-01
P3-11 --> P4-02 --> P4-03 --> P4-04 --> P4-05 --> P4-06
P4-06 + P0-10 --> P4-07
P4-06 + P4-01 --> P4-08
P4-08 --> P4-09
P4-06 --> P4-10
P4-05 --> P4-11
P3-11 + P4-01 --> P4-12
P3-09 + P4-01 --> P4-13
P4-08 + P4-09 + P4-10 + P4-11 + P4-12 + P4-13 --> P4-14
```

---

## Phase 5: Dashboard & Reporting

| ID | Task | Depends On | Deliverable |
|----|------|------------|-------------|
| P5-01 | WebSocket event system | P4-01 | Real-time streaming of iteration events to frontend |
| P5-02 | Top bar + global health tiles | P5-01, P3-07 | Run metadata, composite QS, conflict density, coverage, leakage, convergence index, sparklines |
| P5-03 | Phase panels (4 columns) | P5-01, P3-11 | Per-phase avg scores, retry rates, sparklines, threshold band overlay |
| P5-04 | Agent heatmap | P3-11 | Color-coded metrics grid per agent, hover for outputs/retries/failure modes |
| P5-05 | Conflict graph | P1-08, P2-03 | Force-directed graph: claims=nodes, attacks=edges, specificity-weighted, interactive |
| P5-06 | Timeline view | P5-01, P3-11, P3-09 | Horizontal per-run timeline: phase durations, retries, threshold failures |
| P5-07 | Retry & enforcement panel | P4-13 | Bar charts for retries/escalations/discards, top rejection reasons |
| P5-08 | Threshold tuning controls | P4-06 | Sliders, toggles, current vs proposed, apply/revert, A/B shadow mode indicator |
| P5-09 | Drift & alerts panel | P4-03 | Actionable alerts linked to recommended adjustments |
| P5-10 | Run explorer / drill-down | P1-08, P3-11, P3-12 | Raw claims, attacks, revisions, scores, retries per output |
| P5-11 | Historical trends | P4-12 | Multi-run charts with filters (input type, agent config, threshold version) |
| P5-12 | Composite scorecards | P3-07, P4-12 | Ranked tables: model, prompt, composite, metrics, trend, recommendation |
| P5-13 | Real-time chat window | P5-01, P1-08 | Live debate viewer with threading, filtering, metrics overlay |
| P5-14 | Integration test: full dashboard | P5-02 through P5-13 | End-to-end run with live dashboard |

```
P4-01 --> P5-01
P5-01 --> P5-02, P5-03, P5-06, P5-13  (parallel)
P3-11 --> P5-03, P5-04, P5-06, P5-10  (parallel)
P1-08 + P2-03 --> P5-05
P4-13 --> P5-07
P4-06 --> P5-08
P4-03 --> P5-09
P3-12 --> P5-10
P4-12 --> P5-11, P5-12  (parallel)
P3-07 --> P5-02, P5-12
P3-09 --> P5-06
P5-02..P5-13 --> P5-14
```

---

## Phase 6: Multi-Model Benchmarking

| ID | Task | Depends On | Deliverable |
|----|------|------------|-------------|
| P6-01 | Multi-model agent grid | P1-02 | Configure (model x prompt) matrix of agents |
| P6-02 | Per-model aggregation | P3-11, P4-12 | Average performance of each model across all prompts |
| P6-03 | Per-prompt aggregation | P3-11, P4-12 | Average performance of each prompt across all models |
| P6-04 | Per-pair aggregation | P3-11, P4-12 | Combined metric scores for each (model, prompt) pair |
| P6-05 | Cross-model comparison scorecards | P6-02, P6-03, P6-04 | Ranked tables sliced by model, prompt, and pair |
| P6-06 | Pairwise win/loss tracking | P3-06, P4-12 | Win/loss counts in pairwise attacks between agents |
| P6-07 | Threshold sensitivity analysis | P4-06, P6-04 | Test robustness of model-prompt combos under threshold stress |
| P6-08 | Dashboard aggregation views | P5-02, P6-05 | Dashboard supports per-model, per-prompt, per-pair filtering |
| P6-09 | Integration test: multi-model benchmark | P6-05, P6-06, P6-07, P6-08 | Run 3+ models x 3+ prompts, produce all aggregation views |

```
P1-02 --> P6-01
P3-11 + P4-12 --> P6-02, P6-03, P6-04  (parallel)
P6-02 + P6-03 + P6-04 --> P6-05
P3-06 + P4-12 --> P6-06
P4-06 + P6-04 --> P6-07
P5-02 + P6-05 --> P6-08
P6-05 + P6-06 + P6-07 + P6-08 --> P6-09
```

---

## Full DAG (Cross-Phase Dependencies)

```
PHASE 0                     PHASE 1                     PHASE 2
========                    ========                    ========
P0-01 --+--> P0-02..P0-11  P1-01 --+--> P1-02          P2-01 --> P2-02
        |    (parallel)             +--> P1-03                   |
        +--> P0-12                       |                       v
                                         v               P2-03 --+--> P2-04
P0-05+06+07+08 --> P0-13          P1-04                          +--> P2-05
P0-02+05+11 --> P0-14                    |                       +--> P2-06
                                         v
                                   P1-05
                                         |
                                         v
                                   P1-06
                                         |
                                   P1-07 ----> P1-09
                                   P1-08 ----/

PHASE 3                     PHASE 4                     PHASE 5
========                    ========                    ========
P3-01 --+--> P3-02..P3-05  P4-01 --+--> P4-08          P5-01 --> P5-02,03,06,13
        |    (parallel)             +--> P4-12,13
                                                         P5-04,05,07,08,09,10,11,12
P3-06                       P4-02 --> P4-03 --> P4-04
P3-07                              --> P4-05 --> P4-06   P5-14 (all P5-xx complete)
P3-08 --> P3-09                    --> P4-07,08,10
P3-10                              --> P4-11
P3-11 --> P3-12                    --> P4-09
P3-13                       P4-14

PHASE 6
========
P6-01
P6-02, P6-03, P6-04  (parallel)
P6-05
P6-06, P6-07
P6-08
P6-09

CROSS-PHASE EDGES:
  P0-01 --> P1-01
  P0-02+03+04 --> P1-02
  P0-05 --> P1-03
  P0-06 + P0-12 --> P1-04
  P0-07 --> P1-05
  P0-08 --> P1-06
  P0-10 --> P3-09, P4-07
  P0-11 --> P3-09
  P0-13 --> P1-03, P1-07
  P1-01 --> P2-01
  P1-02 --> P6-01
  P1-04 --> P2-05, P3-03
  P1-07 --> P4-01
  P1-08 --> P3-01, P3-06, P5-05, P5-10, P5-13
  P2-03 --> P3-06, P5-05
  P2-04 --> P3-05, P3-10
  P3-06 --> P6-06
  P3-07 --> P5-02, P5-12
  P3-08 --> P3-09
  P3-09 --> P4-13, P5-06
  P3-11 --> P4-02, P4-12, P5-03, P5-04, P5-06, P5-10, P6-02, P6-03, P6-04
  P3-12 --> P5-10
  P4-01 --> P5-01
  P4-03 --> P5-09
  P4-06 --> P5-08, P6-07
  P4-12 --> P5-11, P5-12, P6-02, P6-03, P6-04, P6-06
  P4-13 --> P5-07
  P5-02 --> P6-08
  P6-04 --> P6-07
  P6-05 --> P6-08
```

---

## Critical Path

The longest dependency chain:

```
P0-01 --> P0-05 --> P0-13 --> P1-03 --> P1-04 --> P1-05 --> P1-06 --> P1-07 --> P4-01 --> P5-01 --> P5-14
```

**Parallelization opportunities:**
- All P0-02..P0-12 can run in parallel after P0-01
- P2 can start as soon as P1-01 is done (in parallel with P1-03..P1-06)
- P3-02, P3-03, P3-04, P3-05 can all run in parallel after P3-01
- P6-02, P6-03, P6-04 can all run in parallel
- Most P5 panels can be built in parallel once P5-01 exists

---

## Task Count Summary

| Phase | Tasks | Description |
|-------|-------|-------------|
| Phase 0 | 14 | Agent, skill & command layer |
| Phase 1 | 9 | Core data model & swarm orchestrator |
| Phase 2 | 7 | Embeddings & similarity pipeline |
| Phase 3 | 13 | Evaluator & retry controller |
| Phase 4 | 14 | Multi-iteration & self-improving loop |
| Phase 5 | 14 | Dashboard & reporting |
| Phase 6 | 9 | Multi-model benchmarking |
| **Total** | **80** | |

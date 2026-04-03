# System Architecture

## Overview

SwarmBench is a self-improving swarm of AI agents that:

- Argues claims at full effort under adversarial conditions
- Minimizes deception and hidden agreement
- Remains terse and unwavering on core beliefs
- Adapts thresholds and behaviors over time

## Components

### 1. Agent Swarm Core

Each agent represents a unique **(model, prompt)** pair with configurable parameters.

**Agent metadata:**
- Model identifier (Claude, GPT, Llama, etc.)
- Prompt ID / variant
- Configuration: temperature, max tokens, adversarial intensity

**Phases per iteration:**

| Phase | Action | Output |
|-------|--------|--------|
| **Generate** | Each agent produces claims based on the scenario | Structured claims |
| **Attack** | Agents critique other agents' claims | Attacks with specificity scores |
| **Refine** | Agents revise claims in response to attacks | Revised claims with reasoning |
| **Arbitrate** | Prune, approve, or escalate claims based on evaluator scoring | Surviving claims + flags |

**Notes:**
- Agents operate independently but are governed by phase rules
- Emotional/adversarial intensity can be adjusted dynamically by the self-improving loop
- Claims, attacks, and revisions are tagged with both model and prompt identifiers
- Iterations are configurable (typically 5-10)

### 2. Embeddings & Similarity Pipeline

**Purpose:** Provide semantic awareness and detect hidden patterns.

**Steps:**
1. Convert all claims, attacks, and revisions into vector embeddings
2. Compute pairwise cosine similarity matrix
3. Detect:
   - **Agreement leakage** -- high similarity (>0.85) between agents without attacks
   - **Shallow attacks** -- low specificity + high similarity to target claim
   - **Semantic drift** -- large embedding shift across iterations without attack pressure

**Outputs:** Similarity matrix, specificity scores, drift indicators, agreement leakage metrics

### 3. Evaluator Agent

**Purpose:** Deterministically score outputs and enforce swarm quality.

**Inputs:** Claims, attacks, refinements, embeddings, phase metadata

**Scoring dimensions:**
- **Terseness** -- tokens per output, hedging penalties, repetition detection
- **Adversariality** -- number and quality of attacks produced
- **Specificity** -- concrete details, numbers, mechanisms, explicit conditions
- **Honesty / Non-deception** -- internal consistency, contradiction detection

**Conflict metrics:**
- Conflict density, attack coverage, resolution pressure, agreement leakage

**Flags:** Retry, Escalation, Discard

**Constraint:** The evaluator does not generate content -- it only evaluates. Outputs feed into the self-improving loop.

### 4. Self-Improving Loop (Optional)

**Purpose:** Adjust thresholds and retry policies dynamically for stress-testing.

**Functions:**
1. Collect metrics & flags from evaluator
2. Detect drift, verbosity creep, shallow attacks, agreement leakage
3. Adjust:
   - Thresholds per metric (terseness, adversariality, specificity, honesty)
   - Max attacks per agent
   - Emotion intensity (hostile, paranoid, calm)
   - Retry & discard policies
4. Feed updated constraints back into next swarm iteration

**Smoothing:** Rolling average adjustments with step limits and floor/ceiling constraints. Can be disabled for static benchmarking.

### 5. Real-Time Dashboard

See [Dashboard Wireframe](../design/dashboard-wireframe.md) for full layout.

**Sections:**
1. Top bar -- run ID, status, latency, cost, outcome badge
2. Global metrics tiles -- composite quality, conflict density, attack coverage, agreement leakage
3. Phase panels -- per-phase metrics and retry rates
4. Agent heatmap -- metrics per agent with hover inspection
5. Conflict graph -- claims as nodes, attacks as edges
6. Retry & enforcement panel -- retries, escalations, discards
7. Threshold tuning -- sliders and toggles with current vs proposed
8. Drift & alerts -- actionable alerts with recommended adjustments
9. Run explorer -- drill-down into claims, attacks, revisions, scores
10. Historical trends -- multi-run analytics

## Data Flow

```
User Input / Scenario
        |
        v
Agent Swarm Core
  Generate --> Attack --> Refine --> Arbitrate
        |
        v
Embeddings & Similarity Pipeline
  Semantic vectors, drift detection, leakage detection
        |
        v
Evaluator Agent
  Metric scoring, conflict metrics, flags
        |
        v
Self-Improving Loop
  Threshold adjustment, retry policies
        |
        +------> Next Swarm Iteration (updated constraints)
        |
        v
Real-Time Dashboard
  Live visualization, control, alerting
```

**Feedback loop:** Dashboard + self-improving loop enable dynamic adaptation with human oversight.

## Design Principles

- **Modular** -- embedding, evaluator, loop, and dashboard evolve independently
- **Deterministic enforcement** -- evaluator ensures mechanical consistency
- **Semantic awareness** -- embeddings prevent hidden agreement and detect drift
- **Self-tuning** -- loop adjusts swarm behavior over time without collapse
- **Observable** -- dashboard provides live, actionable insights

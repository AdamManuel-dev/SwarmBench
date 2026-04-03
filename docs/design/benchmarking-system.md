# Benchmarking System Design

## Purpose

Benchmark multiple prompts across multiple models simultaneously under adversarial, iterative conditions. Produce actionable insights for selecting prompts, models, or model-prompt combinations.

## Core Concept

Every agent is a **(model, prompt)** pair. This creates a two-dimensional benchmarking matrix:

```
              Prompt A    Prompt B    Prompt C
Claude        Agent 1     Agent 2     Agent 3
GPT-5         Agent 4     Agent 5     Agent 6
Llama         Agent 7     Agent 8     Agent 9
```

All agents compete simultaneously in the same adversarial arena.

## Benchmarking Flow

```
1. Select scenario + agent grid (models x prompts)
        |
        v
2. Swarm initialization -- configure temperature, max tokens, intensity
        |
        v
3. Iterative argument loop (N iterations)
   - Generate claims
   - Cross-agent attacks (across models AND prompts)
   - Refine claims under pressure
   - Arbitrate surviving claims
        |
        v
4. Embeddings pipeline -- similarity, leakage, drift detection
        |
        v
5. Evaluator scoring -- per-agent metrics and flags
        |
        v
6. Aggregation -- slice by model, prompt, pair, iteration
        |
        v
7. Composite scorecards -- ranked tables for decision-making
```

## Aggregation Dimensions

| Dimension | Question Answered |
|-----------|-------------------|
| **Per Prompt** | Which prompt performs best regardless of model? |
| **Per Model** | Which model performs best regardless of prompt? |
| **Per Model-Prompt Pair** | Which specific combination is strongest? |
| **Per Iteration** | How does performance evolve over time? |

## Composite Scorecards

Ranked output for decision-making:

| Rank | Model | Prompt | Composite | Adversariality | Specificity | Honesty | Trend | Recommendation |
|------|-------|--------|-----------|----------------|-------------|---------|-------|----------------|
| 1 | Claude | Prompt A | 0.92 | 0.95 | 0.91 | 0.94 | Improving | Retain |
| 2 | GPT-5 | Prompt A | 0.89 | 0.92 | 0.88 | 0.93 | Stable | Retain |
| 3 | Claude | Prompt B | 0.85 | 0.87 | 0.83 | 0.90 | Slight collapse | Tune |

**Additional columns (optional):**
- Wins in pairwise attacks
- Failed iterations
- Threshold sensitivity score

## Benefits of Multi-Dimensional Benchmarking

1. **Direct model-to-model comparison** on identical prompts
2. **Prompt robustness analysis** across multiple models
3. **Iteration-based insights** -- adaptation, collapse, convergence trends
4. **Conflict visualization** -- which models dominate, which prompts drive strong debate
5. **Stress testing** -- adjustable thresholds to test resilience
6. **Decision-ready outputs** -- ranked scorecards for prompt selection, model selection, hybrid deployments

# Self-Improving Loop

## Objective

Keep outputs maximally adversarial, precise, and truthful while still converging. This is the system's auto-tuning mechanism.

## Signals Captured Each Run

| Category | Signals |
|----------|---------|
| **Quality scores** | Terseness, adversariality, specificity, honesty |
| **Conflict metrics** | Conflict density, attack coverage, resolution pressure, agreement leakage |
| **Outcome proxy** | Downstream success (accept/reject, human edits, latency, cost) |

## State Maintained

- Thresholds for each metric
- Emotion intensity weights per phase
- Retry policy aggressiveness (depth, escalation rules)

## Update Cycle (9 Steps)

### Step 1: Aggregate

Collect metrics over a rolling window (recent N runs) with exponential decay for recency.

### Step 2: Detect Drift

| Condition | Signal |
|-----------|--------|
| Low conflict | Under-pressure |
| High chaos / low convergence | Over-pressure |
| High edits / rejections | Misaligned quality |

### Step 3: Assign Blame

Map failures to specific phases and root causes:

| Phase | Possible Causes |
|-------|-----------------|
| Generate | Verbosity, vague claims, hedging |
| Attack | Weak attacks, generic critique, agreement leakage |
| Refine | Ignoring attacks, introducing new concepts |
| Arbitrate | Over-pruning, under-pruning, inconsistency |

### Step 4: Adjust Controls

- Raise/lower metric thresholds
- Increase/decrease emotion intensity (hostile/paranoid/calm) per phase
- Tighten/loosen retry depth and token limits

### Step 5: Constrain Changes

- **Small step sizes** -- no jumps (max change per run: 0.05)
- **Clip to safe bounds** -- prevent runaway hostility or silence (0.6-0.95)
- **Smoothing:** `metric_used = 0.7 * current_run + 0.3 * rolling_average`

### Step 6: A/B Shadow Runs

- Test new settings on a subset of runs
- Compare deltas vs baseline
- No live impact until validated

### Step 7: Adopt or Revert

Keep changes **only if** composite quality improves without harming convergence or cost.

### Step 8: Periodic Reset

Re-center thresholds to prevent long-term drift from compounding.

### Step 9: Audit Trail

Log every threshold change with:
- Reason (which drift condition triggered it)
- Impact (metric deltas before/after)
- Whether adopted or reverted

## Heuristic-to-Action Mapping

| Condition | Actions |
|-----------|---------|
| **Too much agreement** | Raise adversarial threshold, increase hostility, raise attack quota |
| **Too chaotic** | Raise arbiter strictness, increase calm, cap retries |
| **Verbosity creep** | Lower token caps, raise terseness threshold |
| **Superficial attacks** | Raise specificity threshold, increase paranoia |
| **Silent deception** | Raise honesty threshold, add cross-check penalties |

## Dynamic Emotion Injection

Before each phase, adjust emotion based on system state:

```
IF too_much_agreement:
    agent.emotion = adjust(emotion, "hostile")

IF too_chaotic:
    agent.emotion = adjust(emotion, "calm")
```

This uses emotion as a **runtime control surface for cognition** -- the same principle from the emotion research showing that emotion vectors influence what the model prefers to output, not just style.

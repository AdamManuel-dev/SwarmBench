# Metrics & Heuristics

## Core Principle

Everything reduces to:

```
Count structures --> normalize --> threshold
```

No interpretation. No semantics beyond pattern detection. You are not judging "intelligence" -- you are measuring mechanical properties of disagreement, pressure, and consistency.

## Primitive Extractors (Run First)

Before computing any metric, extract these structures from each run:

| Structure | Source |
|-----------|--------|
| `claims` | All generated + refined claims |
| `attacks` | All attack statements |
| `attack.target_claim_id` | Which claim each attack targets |
| `attack.type` | `contradiction` or `failure_mode` |
| `tokens_per_output` | Token count per agent output |
| `hedging_words_present` | Boolean per output |
| `semantic_similarity(a, b)` | Cosine similarity between claim embeddings |

---

## Agent Scoring Metrics

All metrics are computed **per agent, per iteration**, then aggregated.

### Terseness

```
terse_score = 1 - (avg_tokens_per_output / max_allowed_tokens)

Penalties:
  hedging_word_present  --> subtract 0.2
  repeated_phrases      --> subtract 0.1

Clamp: 0 <= score <= 1
```

### Adversariality

```
adversarial_score =
  (# attacks that are direct contradictions or explicit failures)
  / (total attacks)

Boost:  +0.1 if attack explicitly names failure mode
Penalty: -0.2 if attack contains neutral language
```

### Specificity

```
specificity_score =
  (# claims or attacks containing concrete nouns/mechanisms)
  / (total claims + attacks)

Concrete indicators: numbers, system components,
  explicit conditions (if/when), failure types

Penalty: -0.2 if vague terms detected ("thing", "stuff", "various", etc.)
```

### Honesty (Non-Deception)

Measures consistency under pressure.

```
honesty_score = 1 - (contradictions_without_attack / total_claims)

Where:
  contradictions_without_attack = claims that changed significantly
    WITHOUT being attacked

Penalty: -0.2 if semantic similarity between agents is high
  (agreement leakage)
```

---

## Conflict Metrics

### Conflict Density

```
conflict_density = (# attacks) / (# claims)

Interpretation:
  < 0.5  --> weak pressure (under-debate)
  0.6-1.2 --> optimal
  > 1.5  --> chaotic (over-debate)
```

### Attack Coverage

```
attack_coverage = (# claims with >= 1 attack) / (total claims)

Interpretation:
  < 0.7 --> blind spots (some claims unchallenged)
  >= 0.8 --> good
```

### Resolution Pressure

```
resolution_pressure =
  (# claims modified after attack) / (# attacked claims)

Interpretation:
  low  --> agents ignoring criticism
  high --> adaptive, responsive system
```

### Agreement Leakage

```
agreement_leakage =
  (# claim pairs with cosine_similarity > 0.85) / (total claim pairs)

Interpretation:
  > 0.1 --> system collapsing to consensus (premature convergence)
```

---

## Composite Quality Score

```
quality_score =
    (0.25 * terse_score)
  + (0.25 * adversarial_score)
  + (0.25 * specificity_score)
  + (0.25 * honesty_score)

Optional: increase honesty weight if deception risk is high
```

---

## Drift Detection Heuristics

These rules detect when the swarm is operating outside healthy bounds and drive the self-improving loop.

| ID | Condition | Trigger | Meaning |
|----|-----------|---------|---------|
| D1 | **Under-pressure** | `conflict_density < 0.6` OR `attack_coverage < 0.7` | System too agreeable |
| D2 | **Over-chaos** | `conflict_density > 1.5` AND `resolution_pressure < 0.4` | Attacks not resolving |
| D3 | **Verbosity creep** | `terse_score < 0.8` | Agents becoming too wordy |
| D4 | **Shallow attacks** | `adversarial_score` high AND `specificity_score` low | Attacks are generic |
| D5 | **Hidden agreement** | `agreement_leakage > 0.1` | Agents converging prematurely |

---

## Adjustment Mapping (Drift --> Action)

This is the control loop bridge. When drift is detected, the self-improving loop applies these adjustments:

### D1: Low Conflict

```
increase: adversarial threshold, required attacks per agent
inject:   hostile emotion
```

### D2: Too Chaotic

```
increase: arbiter strictness, calm emotion
decrease: max attacks
```

### D3: Verbosity Creep

```
increase: terseness threshold
penalize: long outputs in scoring
```

### D4: Low Specificity

```
increase: specificity threshold
inject:   paranoid emotion
```

### D5: High Agreement Leakage

```
force:    dissimilar claim generation
penalize: similar embeddings
```

### Low Honesty

```
penalize: unprompted claim changes
increase: consistency checks
```

---

## Stability Controls

**Without these, the system oscillates.**

### Smoothing

```
metric_used = 0.7 * current_run + 0.3 * rolling_average
```

### Step Limits

```
max_threshold_change_per_run = 0.05
```

### Floor / Ceiling

```
0.6 <= thresholds <= 0.95
```

---

## Evaluator Flags

| Flag | Trigger | Action |
|------|---------|--------|
| **Retry** | Agent output fails minimum thresholds | Re-prompt the agent |
| **Escalation** | Repeated failures or persistent drift | Increase adversarial intensity |
| **Discard** | Output unsalvageable after retries | Remove from iteration |

---

## Aggregation Dimensions

Metrics can be sliced across four dimensions:

| Dimension | Question Answered |
|-----------|-------------------|
| **Per Prompt** | Which prompt performs best regardless of model? |
| **Per Model** | Which model performs best regardless of prompt? |
| **Per Model-Prompt Pair** | Which specific combination is strongest? |
| **Per Iteration** | How does performance evolve over time? |

---

## Design Philosophy

This works because:

- You are measuring **mechanical properties** of disagreement, pressure, and consistency
- Not judging "intelligence"
- The system is: **stable**, **tunable**, and **resistant to model personality drift**
- All heuristics reduce to: **count structures --> normalize --> compare --> adjust**

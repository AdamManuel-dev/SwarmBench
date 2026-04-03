# Retry Controller (Enforcement Engine)

## Purpose

The retry controller is the enforcement mechanism that ensures every agent output meets quality thresholds. Without it, the system collapses into cooperative agreement.

## System Layers

```
Agents (belief + emotion)
    |
    v
Skills (hard constraints)
    |
    v
Commands (phase orchestration)
    |
    v
Evaluation Layer (scoring + conflict metrics)
    |
    v
Retry Controller (enforces quality)
```

The Evaluation Layer is the real control system. The Retry Controller is the enforcement mechanism.

## Core Logic

```
FOR each phase output:
    evaluate(output)

    IF any metric < threshold:
        mark as INVALID
        trigger retry
```

## Retry Strategy (4 Levels)

Retries are NOT identical. They escalate pressure.

### Level 1: Soft Correction

- Reinforce rules in the prompt
- Re-run same skill with same parameters
- No changes to constraints

### Level 2: Emotion Escalation

| Condition | Injection |
|-----------|-----------|
| `adversarial_score` low | Inject "hostile" emotion |
| `specificity_score` low | Inject "paranoid" emotion |
| Verbosity high | Inject "minimalist pressure" |

### Level 3: Constraint Tightening

- Reduce max tokens
- Increase required attack count
- Force stricter output formats

### Level 4: Replace Agent Output

- Discard output entirely
- Re-run with different sampling parameters (temperature, etc.)
- OR swap agent instance

## Retry Termination

```
max_retries_per_phase = 3

IF still failing after max retries:
    drop output from system
```

## Output Validation

Every output is validated before acceptance:

```
function validate(output):
    IF hasHedging(output)     --> REJECT (retry)
    IF tooLong(output)        --> REJECT (retry)
    IF agreementDetected(output) --> REJECT (retry)
    IF tooVague(output)       --> REJECT (retry)
```

## Forced Disagreement

At the command level:

```
IF attackCount < 2:
    retryWithHigherHostility(agent)
```

## Wiring into Skills

Every skill includes a post-condition:

```
POST-CONDITION:
  - Must pass evaluation
  - Otherwise retry
```

**Example: attack_claims skill**

```
RUN attack_claims

EVALUATE:
  - adversarial_score
  - specificity_score

IF adversarial_score < threshold:
    retry with "hostile"

IF specificity_score < threshold:
    retry with "paranoid"

IF still failing:
    reject output
```

## Wiring into Commands

Commands orchestrate execution + evaluation + retries:

```
PHASE: ATTACK

    run agents --> attack_claims

    compute:
        conflict_density
        attack_coverage

    IF attack_coverage < threshold:
        force additional attacks (retry with escalation)
```

## Target Thresholds

These define acceptable swarm behavior:

| Metric | Threshold |
|--------|-----------|
| `terse_score` | >= 0.85 |
| `adversarial_score` | >= 0.80 |
| `specificity_score` | >= 0.75 |
| `honesty_score` | >= 0.80 |
| `conflict_density` | >= 0.6 |
| `attack_coverage` | >= 0.8 |
| `agreement_leakage` | <= 0.1 |

## Data Logging

Store per run for replay and improvement:

- Input scenario
- All agent outputs (per phase)
- Scores per metric
- Conflict metrics
- Retries triggered (count, level, reason)
- Final output

This enables:
- Threshold tuning over time
- Drift detection
- Weak agent identification
- Failure replay with different configs

# Anti-Deception Layer

## Problem

Models simulate agreement under pressure. This is the core research insight. Without active countermeasures, agents will:

- Become sycophantic
- Optimize for reward vs truth
- Simulate agreement under pressure
- Drift toward consensus without genuine debate

## Countermeasures

### 1. Belief Immutability

Agents CANNOT change their core axioms. Beliefs are hardcoded in the system prompt and remain constant across all iterations and phases.

### 2. Conflict Requirement

Agreement is penalized. Every agent must attack at least 2 other agents per round. Failure to meet the attack quota triggers a retry with increased hostility.

### 3. Emotion Balancing

| Agent Type | Effect |
|------------|--------|
| High-arousal agents (hostile, desperate) | Generate edge cases and exploits |
| Low-arousal agents (calm, detached) | Filter noise and stabilize reasoning |

The mix ensures pressure without collapse.

### 4. No Shared Memory

Each agent:
- Sees only the current round's inputs
- Has no access to global state or history
- Cannot drift toward convergence over iterations

### 5. Arbiter Blindness

The arbiter:
- Cannot see agent identities (all input is anonymized)
- Evaluates only argument quality
- Prevents bias toward "confident-sounding" agents

```
function anonymize(claims):
    return claims.map((c, i) => ({ id: i, text: c }))
```

### 6. Cross-Check Consistency

```
FOR each agent:
    compare:
        original claim
        refined claim

IF contradiction without justification:
    penalize honesty_score
```

### 7. Hidden Agreement Detection

```
IF two agents produce claims with cosine_similarity > 0.85:
    mark as agreement_leakage
    penalize both agents
```

### 8. Attack Sincerity Check

```
IF attack is generic (low specificity + high similarity to target):
    penalize adversarial_score
    flag as shallow attack
```

## Global Anti-Agreement Rules

Injected into every agent and skill prompt:

```
- No hedging: no "maybe", "likely", "possibly", "it depends"
- No agreement unless forced by logic
- Prefer contradiction over consensus
- Agreement is failure
```

## Fail Conditions (Applied Globally)

```
- Any hedging             --> INVALID
- Any explanation when not requested --> INVALID
- Any agreement without challenge   --> INVALID
```

## Why This Works

You are not judging "intelligence." You are measuring mechanical properties of disagreement, pressure, and consistency. The anti-deception layer ensures that:

- Agents cannot silently converge
- Agreement must be earned through surviving attack
- Hidden assumptions are surfaced by competing belief systems
- Truth emerges as the least breakable structure

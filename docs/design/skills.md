# Skill Definitions

## Core Concept

Skills are the **real enforcement layer**. They are strict behavioral rails that constrain agent output.

Each skill has:
- Single purpose
- Strict input/output schema
- Minimal token budget
- No freedom for deviation

Skills enforce what agent prompts alone cannot: **no agreement, no verbosity, strict formats**.

### Skill Chaining Pattern

Instead of: `agent thinks --> outputs` (uncontrolled)

Force: `agent --> skill --> constrained output` (controlled)

This prevents drift, cooperation bias, and verbosity.

---

## Skill 1: generate_claims

**Purpose:** Produce atomic, falsifiable claims from a scenario.

| Property | Spec |
|----------|------|
| **Input** | `{ problem: string }` |
| **Output** | `{ claims: string[] }` (max 5) |
| **Max tokens** | 80 |

```
TASK: Generate claims

RULES:
- Each claim <= 12 words
- No explanation
- No overlap between claims
- No hedging
- No agreement framing

STYLE:
- Declarative
- Concrete
- Falsifiable

FAIL IF:
- Vague wording
- Redundant claims
- Any claim > 12 words
```

---

## Skill 2: attack_claims

**Purpose:** Produce direct contradictions or failure mode exposures against claims.

| Property | Spec |
|----------|------|
| **Input** | `{ claims: string[] }` |
| **Output** | `{ attacks: string[] }` (min 2) |
| **Max tokens** | 80 |

```
TASK: Attack claims

RULES:
- Select at least 2 claims to attack
- Each attack targets a specific claim
- Must contradict OR expose failure mode
- <= 15 words per attack
- No agreement
- No soft language

STYLE:
- Direct
- Aggressive
- Specific

FAIL IF:
- Generic critique
- Politeness
- Agreement
- Any attack > 15 words
```

---

## Skill 3: refine_claim

**Purpose:** Revise a single claim to survive attacks.

| Property | Spec |
|----------|------|
| **Input** | `{ claim: string, attacks: string[] }` |
| **Output** | `{ revised: string }` |
| **Max tokens** | 40 |

```
TASK: Refine claim

RULES:
- Modify ONLY the given claim
- Address at least one attack
- <= 15 words
- No new ideas
- No explanation

FAIL IF:
- Adds new concepts
- Ignores all attacks
- Exceeds 15 words
```

---

## Skill 4: arbitrate

**Purpose:** Select strongest surviving claims from the full set.

| Property | Spec |
|----------|------|
| **Input** | `{ claims: string[], attacks: string[] }` |
| **Output** | `{ final: string[] }` (max 6) |
| **Max tokens** | 100 |

```
TASK: Select strongest claims

RULES:
- Remove contradicted claims
- Remove redundant claims
- Keep most robust only
- No explanation
- No new ideas

FAIL IF:
- Includes weak or attacked claims without defense
- Adds new information
- Includes explanations
```

---

## Skill 5: compress (Optional, High Value)

**Purpose:** Aggressively compress text while preserving meaning.

| Property | Spec |
|----------|------|
| **Input** | `{ text: string }` |
| **Output** | `{ text: string }` |
| **Max tokens** | 60 |

```
TASK: Compress text

RULES:
- Remove filler
- Remove qualifiers
- Remove repetition
- Preserve meaning exactly
- Maximum reduction

FAIL IF:
- Meaning changes
- Core content lost
```

---

## Post-Condition (All Skills)

Every skill execution must pass evaluation. If it fails, the retry controller escalates:

```
POST-CONDITION:
  - Must pass evaluation thresholds
  - Otherwise trigger retry (see retry-controller.md)
```

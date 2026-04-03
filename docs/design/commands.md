# Command Definitions (Phase Orchestration)

## Core Concept

Commands orchestrate multi-agent + multi-skill execution across phases. They handle:
- Phase sequencing
- Agent coordination
- Evaluation after each phase
- Retry triggering
- Conflict metric computation

```
User Input
    |
    v
Command (orchestrates phases)
    |
    v
Agents (hold beliefs + emotion bias)
    |
    v
Skills (execute thinking primitives)
    |
    v
Structured Outputs
```

---

## Main Command: swarm.run

The primary orchestration command. Executes all 4 phases sequentially.

### Phase 1: Generate

```
PHASE: GENERATE

INSTRUCTION:
  Each agent produces claims independently.

RULES:
  - Use generate_claims skill
  - No awareness of other agents
  - No agreement framing
  - Max 5 claims per agent

INPUT: Problem statement / scenario
OUTPUT: Claims per agent (structured)

POST-PHASE:
  - Evaluate all outputs (terseness, specificity, honesty)
  - Retry failing agents (up to 3 retries with escalation)
```

### Phase 2: Attack

```
PHASE: ATTACK

INSTRUCTION:
  Each agent attacks other agents' claims.

RULES:
  - Input is ANONYMIZED claims (no agent identities)
  - Must attack at least 2 claims
  - Use attack_claims skill
  - No agreement
  - No explanation

INPUT: Anonymized claims from Phase 1
OUTPUT: Attacks per agent (structured)

POST-PHASE:
  - Compute conflict_density and attack_coverage
  - IF attack_coverage < 0.8: force additional attacks (retry)
```

### Phase 3: Refine

```
PHASE: REFINE

INSTRUCTION:
  Each agent updates one of its claims based on attacks received.

RULES:
  - Use refine_claim skill
  - Must respond to at least one attack
  - Modify only ONE claim
  - No new ideas

INPUT: Agent's original claims + attacks against them
OUTPUT: Single revised claim per agent

POST-PHASE:
  - Compute resolution_pressure
  - IF resolution_pressure low: force stricter refinement (retry)
```

### Phase 4: Arbitrate

```
PHASE: ARBITRATE

INSTRUCTION:
  Select strongest surviving claims.

RULES:
  - Use arbitrate skill
  - No agent identities visible (anonymized input)
  - Remove contradictions
  - No explanation
  - No new ideas

INPUT: All claims (original + refined) + all attacks
OUTPUT: Final claims only (max 6)

POST-PHASE:
  - Evaluate consistency and compression
  - Compute final composite quality score
```

---

## Full Execution Flow

```
INPUT
  |
  v
PHASE 1 (generate)
  |
  v
EVALUATE + RETRY
  |
  v
PHASE 2 (attack)
  |
  v
CONFLICT METRICS
  |
  v
EVALUATE + RETRY
  |
  v
PHASE 3 (refine)
  |
  v
RESOLUTION METRICS
  |
  v
PHASE 4 (arbitrate)
  |
  v
FINAL OUTPUT
```

---

## Interaction Protocol (5-Phase Variant)

For scenarios requiring additional convergence pressure, an optional Phase 5 compresses the final output:

| Phase | Action | Key Constraint |
|-------|--------|----------------|
| **1. Generate** | Independent claim production | No awareness of other agents |
| **2. Attack** | Direct contradictions | Anonymized input, min 2 attacks |
| **3. Refine** | Update ONE claim per agent | Must cite which attack caused revision |
| **4. Arbitrate** | Select most robust claims | No new ideas, no attribution |
| **5. Compress** (optional) | Final output compression | No attribution, no explanation |

---

## Anonymization (Critical)

All inter-agent communication is anonymized to prevent bias:

```
function anonymize(claims):
    return claims.map((c, i) => ({ id: i, text: c }))

// No agent identity --> less bias
// Arbiter sees only arguments, never who made them
```

---

## Critical Implementation Note

The system works ONLY if:

1. **Skills are always used** -- never raw generation
2. **Commands enforce phase separation** -- agents cannot skip phases
3. **Agents cannot freeform think** -- all output goes through skills
4. **Outputs are validated + retried on failure** -- no exceptions

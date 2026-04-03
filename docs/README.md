# SwarmBench

**Adversarial multi-agent benchmarking system for prompts and models.**

SwarmBench pits multiple AI agents against each other in structured adversarial debates to benchmark prompt and model performance across multiple dimensions. Each agent represents a unique (model, prompt) pair with immutable beliefs and emotion biases, generating claims, attacking others' claims, refining under pressure, and being scored by a deterministic evaluator.

**Core insight:** You are not orchestrating reasoning. You are orchestrating competing preference gradients. Truth emerges as the least breakable structure.

## Core Properties

- **Adversarial reasoning** -- agents argue, attack, and defend claims under pressure
- **Multi-agent swarm dynamics** -- any number of (model, prompt) pairs compete simultaneously
- **Evaluation rigor** -- deterministic metrics, conflict heuristics, and drift detection
- **Anti-deception** -- belief immutability, forced conflict, arbiter blindness
- **Self-tuning** -- 9-step self-improving loop with A/B shadow testing

## Documentation

### Architecture

| Document | Description |
|----------|-------------|
| [System Architecture](architecture/system-overview.md) | Full architecture: swarm core, embeddings, evaluator, self-improving loop |
| [Metrics & Heuristics](architecture/heuristics-and-metrics.md) | All scoring formulas, drift detection rules, threshold logic, stability controls |
| [Self-Improving Loop](architecture/self-improving-loop.md) | 9-step update cycle, A/B shadow runs, audit trail, emotion injection |
| [Retry Controller](architecture/retry-controller.md) | 4-level enforcement engine, target thresholds, data logging |
| [Anti-Deception Layer](architecture/anti-deception.md) | Belief immutability, forced conflict, arbiter blindness, sincerity checks |

### Design

| Document | Description |
|----------|-------------|
| [Agent Definitions](design/agents.md) | 7 agents (3 tiers), beliefs, emotions, global constraints, token controls |
| [Skill Definitions](design/skills.md) | 5 constrained skills with strict I/O schemas and fail conditions |
| [Command Definitions](design/commands.md) | Phase orchestration, anonymization, execution flow |
| [Benchmarking System](design/benchmarking-system.md) | Multi-model + multi-prompt benchmarking design |
| [Real-Time Chat Window](design/real-time-chat.md) | Live debate viewer with threading, filtering, metrics overlay |
| [Dashboard Wireframe](design/dashboard-wireframe.md) | Full dashboard layout: tiles, heatmaps, conflict graph, controls |

### Plans

| Document | Description |
|----------|-------------|
| [Implementation Plan](plan/implementation-plan.md) | 7-phase build plan with milestones and deliverables |
| [Task DAG](plan/task-dag.md) | 80 tasks across 7 phases with full dependency graph |

### Reference

| Document | Description |
|----------|-------------|
| [Naming](naming.md) | Naming options and recommendations |

## System Layers

```
Agents (belief + emotion bias)
    |
    v
Skills (hard behavioral constraints)
    |
    v
Commands (phase orchestration)
    |
    v
Evaluation Layer (scoring + conflict metrics)
    |
    v
Retry Controller (4-level enforcement)
    |
    v
Self-Improving Loop (9-step threshold tuning)
```

## System Flow

```
User Input / Scenario
        |
        v
Swarm Initialization (agents = model + prompt pairs)
        |
        v
Iterative Argument Loop (N iterations)
  1. Generate --> claims (via generate_claims skill)
  2. Attack --> critique others (via attack_claims skill, anonymized)
  3. Refine --> revise under pressure (via refine_claim skill)
  4. Arbitrate --> prune / approve (via arbitrate skill, blind)
        |
        v
Evaluation + Retry (4-level escalation per phase)
        |
        v
Embeddings & Similarity Pipeline
  - Agreement leakage detection
  - Shallow attack detection
  - Semantic drift detection
        |
        v
Evaluator Agent --> per-agent scores & flags
        |
        v
Self-Improving Loop --> adjust thresholds (9-step cycle)
        |
        v
Dashboards & Reporting --> ranked scorecards
```

## Source File Mapping

How the original brainstorming notes map to structured docs:

| Source | Content | Destination |
|--------|---------|-------------|
| 1.md | Naming brainstorm | [naming.md](naming.md) |
| 2.md | Real-time chat window design | [design/real-time-chat.md](design/real-time-chat.md) |
| 3.md | Single-page system blueprint | [architecture/system-overview.md](architecture/system-overview.md) |
| 4.md | Multi-model benchmarking | [design/benchmarking-system.md](design/benchmarking-system.md) |
| 5.md | Prompt benchmarking blueprint | [design/benchmarking-system.md](design/benchmarking-system.md) |
| 6.md | Dashboard & scorecard designs | [design/dashboard-wireframe.md](design/dashboard-wireframe.md) |
| 7.md | Benchmarking loop schematic | [architecture/system-overview.md](architecture/system-overview.md) |
| 8.md | Full architecture blueprint | [architecture/system-overview.md](architecture/system-overview.md) |
| 9.md | Clickable dashboard mockup | [design/dashboard-wireframe.md](design/dashboard-wireframe.md) |
| 10.md | Dashboard wireframe | [design/dashboard-wireframe.md](design/dashboard-wireframe.md) |
| 11.md | Architecture diagram | [architecture/system-overview.md](architecture/system-overview.md) |
| 12.md | Exact heuristic calculations | [architecture/heuristics-and-metrics.md](architecture/heuristics-and-metrics.md) |
| 13.md | Heuristic calculations (dup of 12) | [architecture/heuristics-and-metrics.md](architecture/heuristics-and-metrics.md) |
| (pasted) | Self-improving loop detail | [architecture/self-improving-loop.md](architecture/self-improving-loop.md) |
| (pasted) | Dashboard sections A-K | [design/dashboard-wireframe.md](design/dashboard-wireframe.md) |
| (pasted) | Evaluation + retry controller | [architecture/retry-controller.md](architecture/retry-controller.md) |
| (pasted) | Agent/skill/command prompts | [design/agents.md](design/agents.md), [design/skills.md](design/skills.md), [design/commands.md](design/commands.md) |
| (pasted) | Anti-deception mechanisms | [architecture/anti-deception.md](architecture/anti-deception.md) |
| (pasted) | Converged architecture | All architecture + design docs |

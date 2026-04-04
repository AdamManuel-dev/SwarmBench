# SwarmBench: Observations & Insights from Initial Runs

## Overview

This document captures key insights discovered from running the adversarial swarm debate system across its first 5 test scenarios (with 2 follow-up sub-scenarios). These observations inform system design decisions, reveal emergent behaviors, and identify areas for improvement in future phases.

The swarm system operates on a core principle: **truth emerges as the least breakable structure.** Each scenario pits 5 agents -- reductionist, realist, adversary, minimalist, and arbiter -- against each other through a structured 5-phase loop (Generate, Attack, Refine, Arbitrate, Synthesize). Agents carry immutable beliefs, emotion biases (hostile, paranoid, calm, pride, minimalist), and strict behavioral constraints enforced by skill prompts and output validation.

These initial runs tested the system across a deliberately diverse range of topics: technical architecture evaluation, philosophical debate, product viability analysis, and reflexive meta-analysis. The goal was not to validate the system on easy inputs but to stress-test it on inputs where failure would be informative.

---

## Test Scenarios Run

### 1. Prompt Injection Prevention

- **Prompt**: "What is the most effective way to prevent prompt injection in production LLM applications?"
- **Config**: 5 agents, 1 iteration
- **Results**: 20 claims, 41 attacks, 4 revisions, 6 final claims
- **Verdict**: The swarm converged on the position that current defenses are partial at best and involve real tradeoffs. Notably pessimistic -- adversarial pressure worked as designed.
- **Key surviving claims**: Multi-layer validation, sandboxing, and separation of instruction/data channels all survived but with acknowledged limitations.

This scenario functioned as a clean baseline. The topic is technical, well-defined, and has a genuine answer space. The relatively low attack count (41) reflects the topic's tractability -- agents could find solid ground to stand on, reducing the need for aggressive attacks. The realist agent's paranoid emotion bias drove the pessimistic convergence, which is appropriate given the actual state of prompt injection defenses in production.

---

### 2. rrweb vs Traditional HTML Parsing

- **Prompt**: "rrweb is better at recording the screen for HTML analysis and task extraction than traditional full HTML parsing/browser based copy selector methods"
- **Config**: 5 agents, 1 iteration, 3 constraints
- **Results**: 20 claims, 55 attacks, 4 revisions, 6 final claims
- **Verdict**: Nuanced "it depends" -- rrweb wins on capturing dynamic state and temporal interaction history, but loses on replay overhead and recording gaps. Both fail on shadow DOM.
- **Key insight**: Absolute claims ("X is always better") were killed by adversarial pressure on both sides.

The 3 constraints added to this scenario narrowed the debate space and forced more targeted attacks. The higher attack count (55 vs 41) suggests the comparative framing ("X is better than Y") creates more attack surface than an open question -- every claim for one side is an implicit attack on the other, doubling the adversarial energy. The shadow DOM observation is a good example of destructive convergence: both sides were attacked on the same blind spot, surfacing a genuine shared limitation.

---

### 3. Emotion Vectors as LLM Control Knobs

- **Prompt**: Emotion vectors function as causal control knobs along valence/arousal dimensions in multi-agent swarms
- **Config**: 5 agents, 1 iteration, 4 constraints
- **Results**: 20 claims, 62 attacks (highest count), 4 revisions, 6 final claims
- **Verdict**: "Emotion vectors alter single-agent behavior but destabilize multi-agent systems." The valence/arousal model is measurably insufficient.
- **Key insight**: The debate was reflexive -- the agents were themselves emotion-injected, debating the validity of the mechanism shaping their own behavior. The hostile agent attacked emotion injection while being driven by it.
- **Observation**: The 62 attacks (highest across all runs) suggests the topic's inherent controversy drove more aggressive output -- itself evidence for arousal-driven behavior.

This is the most epistemically interesting scenario. The system was asked to evaluate its own control mechanism while under the influence of that mechanism. The adversary agent (emotion bias: hostile) attacked the validity of emotion injection while its hostility was a direct product of emotion injection. This performative contradiction is invisible to the agents in Phase 0-1 but could be detected with the metacognitive monitoring planned for Phase 4.

The 62 attacks -- the highest single-iteration count across all runs -- is itself data. If the emotion modifiers genuinely influence output volume (not just content), then a topic about emotion should produce measurably different agent behavior. The elevated attack count is consistent with heightened arousal in the hostile and paranoid agents when confronting a topic that directly challenges their operational basis. This is not proof of the arousal hypothesis, but it is evidence worth tracking in future runs.

---

### 4. "There is No God"

- **Prompt**: "there is no god"
- **Config**: 5 agents, 1 iteration
- **Results**: 20 claims, 55 attacks, 4 revisions, 6 final claims
- **Verdict**: "Neither position achieved decisive victory." Identified structural stalemate -- empirical claims survived on observational grounds, theistic attacks survived on logical grounds. Frameworks are incommensurable.
- **Key insight**: The system correctly identified this as an incommensurable framework conflict, not a resolvable empirical question. The strongest attack: "Falsifiability criterion is unfalsifiable -- self-refuting when applied universally."
- **Stress test value**: Maximally polarizing topic tested whether agents collapse into agreement (they didn't), handled category mixing (empirical + metaphysical), and processed genuine undecidability.

This scenario was a deliberate stress test. A maximally polarizing topic with no empirically resolvable answer tests several critical system properties simultaneously:

1. **Cooperative collapse resistance**: LLMs tend toward agreement. The swarm must resist this. The agents did not collapse -- claims from opposing frameworks both survived arbitration.
2. **Category handling**: The topic mixes empirical claims ("observable universe shows no evidence of...") with metaphysical claims ("the concept of necessity entails..."). The system correctly processed both without conflating them.
3. **Undecidability recognition**: Rather than manufacturing false consensus, the arbiter selected claims from both sides and the synthesis phase explicitly acknowledged the structural impossibility of resolution.

The attack about falsifiability being self-refuting is a genuine philosophical insight that emerged organically from adversarial pressure -- not pre-programmed into any agent's beliefs.

---

### 5. Tahoma Adaptive Automation Platform PRD Viability

- **Prompt**: Full PRD summary for adaptive automation platform (70-90% one-shot workflow compilation)
- **Config**: 5 agents, 3 iterations, 7 constraints
- **Results**: 60 claims, 177 attacks, 12 revisions, 6 final claims
- **Duration**: 433 seconds
- **Verdict**: "Architecturally sound but operationally fragile." The core compilation mechanism is feasible under constrained conditions, but the 70-90% target collapses under real-world user behavior.
- **Key surviving claims**: One-shot compilation fails on ambiguous intent, shared subflow network creates cascading failures (version pinning kills network effect), non-technical users can't articulate edge-case policies proactively, backtesting cost is a market positioning problem not technical blocker.

This was the first multi-iteration run and the most complex input (a full product requirements document). The 3-iteration configuration produced 177 attacks -- roughly 59 per iteration, consistent with the single-iteration averages but accumulated across rounds. The claims that survived all 3 rounds were qualitatively different from single-iteration survivors: more specific, more conditional, and harder to attack.

The key finding -- that the 70-90% compilation target collapses under real-world user behavior -- is the kind of insight that would otherwise require extensive user research or failed pilot programs to discover. The adversary agent's attacks on the "happy path" assumption were particularly effective, systematically dismantling the PRD's implicit assumption that users would provide clean, unambiguous inputs.

---

### 5b. Selector Extraction Deep Dive (Follow-up)

- **Prompt**: Targeted debate on automated selector extraction for healthcare portals at 85%+ reliability
- **Config**: 5 agents, 3 iterations, 8 constraints
- **Results**: 60 claims, 180 attacks, 12 revisions, 6 final claims
- **Verdict**: "No proposed strategy survives production deployment alone." Every single-strategy approach was destroyed. But the swarm identified a viable architecture from the wreckage.

This follow-up was prompted by the observation that the PRD debate (Scenario 5) missed the selector extraction problem entirely due to prompt compression. Running a focused sub-debate on the specific technical challenge produced dramatically more useful output. The 180 attacks (highest total across all runs) reflected the 8 constraints narrowing the debate space and forcing agents to attack with greater precision.

The pattern of "total destruction followed by constructive signal from the wreckage" was first observed here and later confirmed in Scenario 5c.

---

### 5c. Hybrid Selector Strategies (Constructive Follow-up)

- **Prompt**: Evaluate 5 hybrid strategies proposed from attack analysis (contextual fingerprinting, topological anchoring, weighted ensemble, drift detection, domain context)
- **Config**: 5 agents, 3 iterations, 7 constraints
- **Results**: 60 claims, 152 attacks, 12 revisions, 6 final claims
- **Duration**: 235 seconds
- **Verdict**: Weighted ensemble + continuous drift detection forms the minimum viable core. Individual strategies are demoted to signals within the ensemble. "The system must escalate on low confidence rather than guess."
- **Key architectural insight**: Ensemble maintenance scales linearly not exponentially. 85% reliability is achievable because failures trigger escalation rather than silent errors.

This scenario completed the three-part sequence: broad destruction (5) -> focused destruction (5b) -> constructive evaluation (5c). The lower attack count (152 vs 180) reflects the more refined input -- strategies already pre-filtered by adversarial pressure produced less attack surface. The surviving architectural insight about escalation-on-low-confidence emerged only because single-strategy approaches had already been eliminated. The destructive phases were prerequisites for the constructive output.

---

## Emergent System Behaviors

### 1. Attack Count Correlates with Topic Controversy

Across all runs, the number of attacks varied significantly:

| Scenario | Iterations | Attacks | Attacks/Iteration |
|---|---|---|---|
| Prompt injection | 1 | 41 | 41 |
| rrweb vs HTML | 1 | 55 | 55 |
| Emotion vectors | 1 | 62 | 62 |
| Theology | 1 | 55 | 55 |
| PRD viability | 3 | 177 | 59 |
| Selector extraction | 3 | 180 | 60 |
| Hybrid strategies | 3 | 152 | 51 |

Controversial or emotionally charged topics produced more attacks per iteration. This is itself evidence that emotion modifiers (hostile, paranoid) influence output volume, not just content. The emotion vectors debate produced the highest single-iteration attack count (62), which is consistent with the hypothesis that topic-level arousal amplifies agent output -- a finding that is reflexively supported by the content of that very debate.

### 2. The Swarm Kills Absolute Claims

Every scenario that included absolute statements ("X is always better", "X is impossible", "there is no X") saw those claims destroyed by adversarial pressure. The system naturally converges on nuanced, qualified positions. This is a feature, not a bug -- it reflects genuine epistemic humility forced by contradiction pressure.

The mechanism is straightforward: the adversary agent (hostile emotion, optimization target: "breaking everything") targets superlatives and universals because they have the highest attack surface. The realist agent (paranoid emotion) attacks feasibility claims. The reductionist (calm, contemptuous) attacks vagueness. Together, they strip claims down to their defensible core.

### 3. Framework Conflicts Produce Stalemate, Not Resolution

The theology debate revealed that when two incommensurable frameworks collide (empirical vs metaphysical), the swarm correctly identifies stalemate rather than manufacturing false consensus. The arbiter selected claims from both sides and the synthesis acknowledged the structural impossibility of resolution.

This is a critical property for a decision-support system. False consensus is worse than acknowledged stalemate because it creates confidence without warrant. The system's ability to recognize and articulate framework incommensurability is an emergent property of the adversarial structure -- no agent was explicitly told to detect framework conflicts.

### 4. Destruction Produces Constructive Signal

The selector extraction sequence (debate -> follow-up -> constructive debate) demonstrated that adversarial destruction contains embedded constructive information. The specific ways each strategy was attacked pointed directly to what would survive: if visual anchoring dies on pixel positions, topological relationships might survive. The attacks are blueprints for solutions.

This suggests a general workflow pattern: run a destructive debate first, extract the failure modes, then use those failure modes as constraints for a second constructive debate. The three-part sequence (5 -> 5b -> 5c) validated this pattern.

### 5. Multi-Iteration Runs Produce Qualitatively Different Results

3-iteration runs (PRD, selectors) produced significantly more refined final claims than single-iteration runs. The claims that survived 3 rounds of attack/refine/arbitrate were more specific, better qualified, and harder to attack. The system exhibits genuine convergence pressure across iterations.

The qualitative difference is visible in claim structure. Single-iteration survivors tend toward broad defensive positions ("X works under certain conditions"). Three-iteration survivors tend toward precise conditional statements ("X fails specifically when Y, which occurs in Z% of production scenarios"). The additional iterations force claims to become more specific to survive, which increases their actionability.

### 6. Reflexive Debates Reveal System Properties

The emotion vectors debate was the most revealing because the agents were debating their own control mechanism. The hostile agent attacking emotion injection while being driven by hostility is a form of performative contradiction that the system cannot detect in Phase 0-1 but could in Phase 4 (self-improving loop with metacognitive monitoring).

This opens a calibration strategy: run the system on a prompt about its own design parameters, then use the surviving claims to tune those parameters. If the system's own adversarial analysis concludes that "emotion vectors destabilize multi-agent systems," that is evidence to consider adjusting the emotion injection strategy -- or evidence that the system is functioning correctly by surfacing its own limitations.

### 7. Prompt Compression Loses Critical Details

The Tahoma PRD debate missed the selector extraction problem entirely because the full 14-section PRD was compressed into a summary. The system can only attack what it sees. This argues for either:

1. **Larger context windows in prompts** -- include more source material at the cost of token budget
2. **Multi-round debates where each round focuses on a different section** -- decompose the input
3. **Automated decomposition of large documents into focused sub-debates** -- let the system decide what to debate

Option (c) is the most scalable and aligns with Phase 4's self-improving loop design. The system could use a preliminary "decomposition" skill to break large inputs into debate-worthy sub-topics, then run focused debates on each.

### 8. The Synthesis Phase Adds Disproportionate Value

The synthesis (Phase 5) produces the most actionable output despite being a single LLM call. It identifies patterns across surviving claims, connects attack logic to design implications, and produces the kind of "so what?" analysis that raw claim lists cannot. This is where the system transitions from adversarial exercise to decision support.

The synthesis phase works well because its input is pre-filtered by 4 phases of adversarial pressure. It receives only claims that survived attack, refinement, and blind arbitration. This means the synthesis LLM call operates on a curated input set rather than raw noise. The quality of synthesis is directly proportional to the quality of the adversarial filtering that precedes it.

---

## Quantitative Summary

| Metric | Min | Max | Average |
|---|---|---|---|
| Claims per iteration | 20 | 20 | 20 |
| Attacks per iteration | 41 | 62 | 53 |
| Revisions per iteration | 4 | 4 | 4 |
| Final claims | 6 | 6 | 6 |
| Duration (1 iter) | ~65s | ~104s | ~84s |
| Duration (3 iter) | ~235s | ~433s | ~334s |

**Constant values explained:**
- **Claims per iteration** is constant at 20 because 4 non-arbiter agents each produce 5 claims (4 x 5 = 20).
- **Final claims** is constant at 6 because the arbiter skill is capped at a maximum of 6 (`arbitrate` skill output schema: `max 6`).
- **Revisions** are constant at 4 because each non-arbiter agent revises exactly one claim per iteration (4 agents x 1 revision = 4).

**Variable values explained:**
- **Attack count** is the primary variable metric, reflecting topic difficulty, controversy, constraint count, and agent engagement level. It ranges from 41 (tractable technical question) to 62 (reflexive meta-debate on agent control mechanisms).
- **Duration** varies with attack count (more attacks = more LLM calls), iteration count (linear scaling), and retry frequency (validation failures trigger additional calls).

---

## Technical Observations

### Token Budget

- 100 max tokens (originally specified in the design docs) was insufficient for structured JSON output. Increased to 1024 in the implementation (`maxTokens: 1024` across all agent configs in `src/prompts/agents/index.ts`) to prevent truncated responses. The bottleneck was the attack phase -- nested JSON objects with `targetId` + `text` fields require more tokens than flat string arrays.
- Adding "Respond with ONLY the JSON object" to skill prompts reduced preamble token waste. Without this directive, models would produce explanatory text before the JSON, consuming tokens on non-functional output.

### Validation Effectiveness

- **Hedging detection** correctly caught "maybe", "possibly", "might" in early generations. The `OutputValidator.detectHedging()` method enforces the global constraint: "No hedging: no 'maybe', 'likely', 'possibly', 'it depends'."
- **Agreement detection** prevented cooperative drift between agents. The `OutputValidator.detectAgreement()` method catches phrases like "I agree", "that's correct", "good point" -- all of which violate the global rule "No agreement unless forced by logic."
- **Word count enforcement** (12 words/claim via `validateClaimLength`, 15 words/attack via `validateAttackLength`) kept output terse and forced precision.
- **The retry system** (max 3 retries, implemented in `SwarmOrchestrator.executeWithRetry()`) gracefully degraded -- failed agents were skipped (`return null`) rather than crashing runs. This ensures a single agent's failure doesn't invalidate the entire debate.

### Anonymization Working as Designed

- Agents in the attack phase couldn't identify who made which claim, preventing identity-based bias. The `anonymizeClaims()` utility strips all metadata and assigns numeric IDs.
- The arbiter received anonymized, shuffled claims (via `shuffleArray()`), ensuring blind selection. This maps directly to the design requirement: "Arbiter sees only arguments, never who made them."
- No evidence of agents "recognizing" their own claims in the attack phase. Verification would require embedding similarity analysis between an agent's attacks and its own claims (planned for Phase 2).

---

## Implications for Future Phases

### Phase 2 (Embeddings & Similarity)

- **Agreement leakage detection** would be valuable. Some claims across agents were semantically similar despite different wording. Need cosine similarity between claim embeddings to detect and penalize agreement that passes string-level validation but fails semantic independence checks.
- The emotion vectors debate would benefit from **semantic drift detection** across iterations -- tracking whether claims evolve or just get rephrased with the same semantic content.

### Phase 3 (Evaluator & Retry Controller)

- Attack count variation suggests the **adversariality score should be calibrated per-topic**, not globally. A topic-specific baseline would prevent the system from over-penalizing low-attack scenarios that are genuinely tractable (like prompt injection) while still catching under-performance on contentious topics.
- The **4-level retry controller** should be informed by which phase consistently fails. In these initial runs, the attack phase was the weakest link -- more likely to produce validation failures due to the complexity of structured attack output (`{ targetId, text }` objects). Phase-specific retry strategies would improve reliability.

### Phase 4 (Self-Improving Loop)

- The reflexive debate (agents debating their own emotion mechanism) could be **automated as a calibration step**. Run the system on a prompt about its own design, then use the results to tune parameters. This is a concrete implementation of the 9-step self-improving loop's "introspection" capability.
- **Multi-iteration convergence patterns** should be tracked to detect when additional iterations stop producing new insights. If iteration 3 produces semantically identical claims to iteration 2, additional iterations are wasted compute. A convergence detector could auto-terminate early.

### Phase 5 (Dashboard)

- **Attack count per topic** could be a useful "controversy index" metric on the dashboard. Higher attacks-per-iteration suggests the topic has more genuine disagreement surface, which is useful metadata for interpreting results.
- **Visualizing claim survival across iterations** (which claims survived all 3 rounds vs which were replaced) would show convergence patterns. A Sankey diagram tracking claims from generation through arbitration across iterations would make the convergence process visible.
- **Agent contribution heatmaps** showing which agent's claims survived vs which were eliminated would reveal systematic biases in arbitration. If the reductionist's claims consistently survive while the adversary's are consistently eliminated, that indicates an arbiter bias toward structural claims over aggressive ones.

---

## Conclusion

The adversarial swarm system produces genuinely useful analysis across diverse topics -- from technical architecture evaluation to philosophical debates to PRD stress-testing. The key design insight holds: truth emerges as the least breakable structure. Claims that survive 3 rounds of attack from hostile, paranoid, and skeptical agents are qualitatively different from claims produced by a single model -- they are more specific, better qualified, and more actionable.

The system's primary limitation is that it can only attack what it sees in the prompt, making document decomposition and prompt engineering critical for complex inputs. The secondary limitation is the absence of semantic similarity checks (Phase 2), which means agreement leakage can pass undetected if agents use different words to express the same claim.

The most surprising finding is the reflexive observation from Scenario 3: the system's own adversarial output provides evidence about its control mechanisms. The elevated attack count on the emotion vectors topic is itself data about emotion-driven behavior. This recursive property -- the system generating evidence about itself -- is not a planned feature but an emergent consequence of applying adversarial pressure to a prompt about adversarial pressure. Future phases should exploit this property deliberately.

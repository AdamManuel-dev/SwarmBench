/**
 * @fileoverview Integration tests for the SwarmOrchestrator.
 *
 * Validates the exit criteria: run a scenario with 3+ agents, produce
 * structured claims/attacks/revisions for 1 iteration, and verify all
 * output passes validation.
 *
 * Uses MockLLMClient with substring-matched canned responses so every
 * LLM call returns deterministic, schema-valid JSON.
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { SwarmOrchestrator } from './swarm.js';
import { MockLLMClient } from '../llm/client.js';

// ---------------------------------------------------------------------------
// Helper: build a fully-wired mock client
// ---------------------------------------------------------------------------

function createMockClient(): MockLLMClient {
  const client = new MockLLMClient({ defaultResponse: '{}' });

  // Generate claims -- the skill prompt contains "Generate claims"
  client.addResponse(
    'Generate claims',
    JSON.stringify({
      claims: [
        'Input validation prevents injection',
        'Sandboxing isolates LLM output',
        'Rate limiting blocks attacks',
      ],
    }),
  );

  // Attack claims -- the skill prompt contains "Attack the given claims"
  client.addResponse(
    'Attack the given claims',
    JSON.stringify({
      attacks: [
        { targetId: 0, text: 'Validation fails on novel encodings' },
        { targetId: 1, text: 'Sandbox escapes exist in practice' },
        { targetId: 2, text: 'Rate limits harm legitimate users' },
      ],
    }),
  );

  // Refine claim -- the skill prompt contains "Revise the given claim"
  client.addResponse(
    'Revise the given claim',
    JSON.stringify({
      revised: 'Multi-layer input validation prevents known injection',
    }),
  );

  // Arbitrate -- the skill prompt contains "Select the strongest"
  client.addResponse(
    'Select the strongest',
    JSON.stringify({
      final: [
        'Multi-layer input validation prevents known injection',
        'Sandboxing isolates LLM output',
      ],
    }),
  );

  // Synthesize -- the skill prompt contains "Synthesize the results"
  client.addResponse(
    'Synthesize the results',
    JSON.stringify({
      synthesis: '## Verdict\n\nMulti-layer validation and sandboxing emerged as the strongest defenses.',
    }),
  );

  return client;
}

// ---------------------------------------------------------------------------
// Default test scenario
// ---------------------------------------------------------------------------

const DEFAULT_SCENARIO = {
  id: 'test-scenario-001',
  problem: 'How to secure LLM applications against prompt injection',
  agents: ['reductionist', 'realist', 'adversary', 'minimalist', 'arbiter'],
  maxIterations: 1,
};

// ---------------------------------------------------------------------------
// Suppress expected console.warn from retry logic
// ---------------------------------------------------------------------------

afterEach(() => {
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// Integration tests
// ---------------------------------------------------------------------------

describe('SwarmOrchestrator', () => {
  it('run produces a SwarmRunResult with correct scenarioId', async () => {
    const mockClient = createMockClient();
    const orchestrator = new SwarmOrchestrator(mockClient);

    const result = await orchestrator.run(DEFAULT_SCENARIO);

    expect(result.scenarioId).toBe('test-scenario-001');
    expect(result.startTime).toBeLessThanOrEqual(result.endTime);
  });

  it('result has exactly 1 iteration', async () => {
    const mockClient = createMockClient();
    const orchestrator = new SwarmOrchestrator(mockClient);

    const result = await orchestrator.run(DEFAULT_SCENARIO);

    expect(result.iterations).toHaveLength(1);
    expect(result.iterations[0].iteration).toBe(0);
  });

  it('iteration has claims from multiple agents (>= 3)', async () => {
    const mockClient = createMockClient();
    const orchestrator = new SwarmOrchestrator(mockClient);

    const result = await orchestrator.run(DEFAULT_SCENARIO);
    const iteration = result.iterations[0];

    // 4 non-arbiter agents x 3 claims each = 12 claims
    expect(iteration.claims.length).toBeGreaterThanOrEqual(3);

    // Claims come from multiple distinct agents
    const uniqueAgents = new Set(iteration.claims.map((c) => c.agentRole));
    expect(uniqueAgents.size).toBeGreaterThanOrEqual(3);
  });

  it('iteration has attacks', async () => {
    const mockClient = createMockClient();
    const orchestrator = new SwarmOrchestrator(mockClient);

    const result = await orchestrator.run(DEFAULT_SCENARIO);
    const iteration = result.iterations[0];

    expect(iteration.attacks.length).toBeGreaterThan(0);
  });

  it('iteration has revisions', async () => {
    const mockClient = createMockClient();
    const orchestrator = new SwarmOrchestrator(mockClient);

    const result = await orchestrator.run(DEFAULT_SCENARIO);
    const iteration = result.iterations[0];

    expect(iteration.revisions.length).toBeGreaterThan(0);
  });

  it('iteration has finalClaims (1-6)', async () => {
    const mockClient = createMockClient();
    const orchestrator = new SwarmOrchestrator(mockClient);

    const result = await orchestrator.run(DEFAULT_SCENARIO);
    const iteration = result.iterations[0];

    expect(iteration.finalClaims.length).toBeGreaterThanOrEqual(1);
    expect(iteration.finalClaims.length).toBeLessThanOrEqual(6);
  });

  it('all claims have valid structure', async () => {
    const mockClient = createMockClient();
    const orchestrator = new SwarmOrchestrator(mockClient);

    const result = await orchestrator.run(DEFAULT_SCENARIO);
    const iteration = result.iterations[0];

    for (const claim of iteration.claims) {
      expect(claim).toHaveProperty('id');
      expect(claim).toHaveProperty('text');
      expect(claim).toHaveProperty('agentRole');
      expect(claim).toHaveProperty('iteration');
      expect(claim).toHaveProperty('timestamp');

      expect(typeof claim.id).toBe('string');
      expect(typeof claim.text).toBe('string');
      expect(typeof claim.agentRole).toBe('string');
      expect(typeof claim.iteration).toBe('number');
      expect(typeof claim.timestamp).toBe('number');
      expect(claim.id.length).toBeGreaterThan(0);
      expect(claim.text.length).toBeGreaterThan(0);
    }
  });

  it('all attacks have valid structure', async () => {
    const mockClient = createMockClient();
    const orchestrator = new SwarmOrchestrator(mockClient);

    const result = await orchestrator.run(DEFAULT_SCENARIO);
    const iteration = result.iterations[0];

    for (const attack of iteration.attacks) {
      expect(attack).toHaveProperty('id');
      expect(attack).toHaveProperty('targetClaimId');
      expect(attack).toHaveProperty('text');
      expect(attack).toHaveProperty('agentRole');
      expect(attack).toHaveProperty('iteration');
      expect(attack).toHaveProperty('timestamp');

      expect(typeof attack.id).toBe('string');
      expect(typeof attack.text).toBe('string');
    }
  });

  it('all revisions have valid structure', async () => {
    const mockClient = createMockClient();
    const orchestrator = new SwarmOrchestrator(mockClient);

    const result = await orchestrator.run(DEFAULT_SCENARIO);
    const iteration = result.iterations[0];

    for (const revision of iteration.revisions) {
      expect(revision).toHaveProperty('id');
      expect(revision).toHaveProperty('originalClaimId');
      expect(revision).toHaveProperty('attackIds');
      expect(revision).toHaveProperty('text');
      expect(revision).toHaveProperty('agentRole');
      expect(revision).toHaveProperty('iteration');
      expect(revision).toHaveProperty('timestamp');

      expect(typeof revision.text).toBe('string');
      expect(Array.isArray(revision.attackIds)).toBe(true);
    }
  });

  it('MockLLMClient was called multiple times', async () => {
    const mockClient = createMockClient();
    const orchestrator = new SwarmOrchestrator(mockClient);

    await orchestrator.run(DEFAULT_SCENARIO);

    // 4 generate + 4 attack + some refine + 1 arbitrate = many calls
    expect(mockClient.calls.length).toBeGreaterThan(5);
  });

  it('handles scenario with constraints', async () => {
    const mockClient = createMockClient();
    const orchestrator = new SwarmOrchestrator(mockClient);

    const scenarioWithConstraints = {
      ...DEFAULT_SCENARIO,
      id: 'constrained-scenario',
      constraints: ['Must use open-source tools', 'Budget under $1000'],
    };

    const result = await orchestrator.run(scenarioWithConstraints);

    expect(result.scenarioId).toBe('constrained-scenario');
    expect(result.iterations).toHaveLength(1);

    // Verify constraints were included in the prompt
    const generateCalls = mockClient.calls.filter((c) =>
      c.userPrompt.includes('Generate claims'),
    );
    expect(generateCalls.length).toBeGreaterThan(0);
    // The problem text should include the constraints
    expect(generateCalls[0].userPrompt).toContain('CONSTRAINTS');
    expect(generateCalls[0].userPrompt).toContain('Must use open-source tools');
    expect(generateCalls[0].userPrompt).toContain('Budget under $1000');
  });

  it('skips agent gracefully on repeated validation failure', async () => {
    // Suppress console.warn for expected retry warnings
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    const mockClient = new MockLLMClient({ defaultResponse: '{}' });

    // Set up most agents to succeed
    client_addStandardResponses(mockClient);

    // Override: make the reductionist always return invalid JSON for generate
    // The reductionist's generate prompt will still match "Generate claims",
    // but we need to make it fail. We can't selectively fail by agent since
    // MockLLMClient matches on userPrompt substring. Instead, we set up a
    // client that returns invalid data for the first few calls then valid data.
    //
    // Approach: Use a fresh mock that returns bad claims for generate
    // (too many words) but valid for everything else. Since all agents get
    // the same generate prompt, we test the retry-then-skip path by setting
    // maxRetries to 0 and using a client that returns schema-invalid output.
    const badClient = new MockLLMClient({ defaultResponse: '{}' });

    // Return claims that pass schema but fail word-count validation (>12 words)
    badClient.addResponse(
      'Generate claims',
      JSON.stringify({
        claims: [
          'This is a very long claim that exceeds the twelve word limit by quite a lot indeed yes',
        ],
      }),
    );

    // Attack/refine/arbitrate should still work if generate produced nothing
    badClient.addResponse(
      'Attack the given claims',
      JSON.stringify({
        attacks: [
          { targetId: 0, text: 'Attack one' },
          { targetId: 1, text: 'Attack two' },
        ],
      }),
    );
    badClient.addResponse(
      'Revise the given claim',
      JSON.stringify({ revised: 'Refined claim text' }),
    );
    badClient.addResponse(
      'Select the strongest',
      JSON.stringify({ final: ['Surviving claim'] }),
    );
    badClient.addResponse(
      'Synthesize the results',
      JSON.stringify({ synthesis: 'Synthesis of failed debate.' }),
    );

    // maxRetries: 0 means only 1 attempt, then skip
    const orchestrator = new SwarmOrchestrator(badClient, { maxRetries: 0 });

    const result = await orchestrator.run({
      id: 'failure-scenario',
      problem: 'Test validation failure handling',
      agents: ['reductionist', 'realist', 'adversary', 'arbiter'],
      maxIterations: 1,
    });

    // The orchestrator should complete without throwing
    expect(result.scenarioId).toBe('failure-scenario');
    expect(result.iterations).toHaveLength(1);

    // All agents failed generate (same bad response), so claims should be empty
    // But the orchestrator still completes the run
    expect(result.iterations[0]).toHaveProperty('claims');
    expect(result.iterations[0]).toHaveProperty('finalClaims');
  });

  it('runs multiple iterations when maxIterations > 1', async () => {
    const mockClient = createMockClient();
    const orchestrator = new SwarmOrchestrator(mockClient);

    const result = await orchestrator.run({
      ...DEFAULT_SCENARIO,
      maxIterations: 2,
    });

    expect(result.iterations).toHaveLength(2);
    expect(result.iterations[0].iteration).toBe(0);
    expect(result.iterations[1].iteration).toBe(1);
  });

  it('result includes a non-empty synthesis', async () => {
    const mockClient = createMockClient();
    const orchestrator = new SwarmOrchestrator(mockClient);

    const result = await orchestrator.run(DEFAULT_SCENARIO);

    expect(typeof result.synthesis).toBe('string');
    expect(result.synthesis.length).toBeGreaterThan(0);
    expect(result.synthesis).toContain('Verdict');
  });

  it('timestamps are valid epoch milliseconds', async () => {
    const beforeRun = Date.now();
    const mockClient = createMockClient();
    const orchestrator = new SwarmOrchestrator(mockClient);

    const result = await orchestrator.run(DEFAULT_SCENARIO);
    const afterRun = Date.now();

    expect(result.startTime).toBeGreaterThanOrEqual(beforeRun);
    expect(result.endTime).toBeLessThanOrEqual(afterRun);
    expect(result.iterations[0].timestamp).toBeGreaterThanOrEqual(beforeRun);
  });
});

// ---------------------------------------------------------------------------
// Helper to add standard mock responses
// ---------------------------------------------------------------------------

function client_addStandardResponses(client: MockLLMClient): void {
  client.addResponse(
    'Generate claims',
    JSON.stringify({
      claims: [
        'Input validation prevents injection',
        'Sandboxing isolates output',
        'Rate limiting blocks attacks',
      ],
    }),
  );

  client.addResponse(
    'Attack the given claims',
    JSON.stringify({
      attacks: [
        { targetId: 0, text: 'Validation fails on novel encodings' },
        { targetId: 1, text: 'Sandbox escapes exist in practice' },
        { targetId: 2, text: 'Rate limits harm legitimate users' },
      ],
    }),
  );

  client.addResponse(
    'Revise the given claim',
    JSON.stringify({
      revised: 'Multi-layer validation prevents known injection',
    }),
  );

  client.addResponse(
    'Select the strongest',
    JSON.stringify({
      final: ['Multi-layer validation prevents known injection', 'Sandboxing isolates output'],
    }),
  );

  client.addResponse(
    'Synthesize the results',
    JSON.stringify({
      synthesis: '## Verdict\n\nThe debate concluded that layered defenses are most effective.',
    }),
  );
}

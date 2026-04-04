/**
 * @fileoverview Example script demonstrating a single-iteration adversarial swarm run.
 * @lastmodified 2026-04-03T00:00:00Z
 *
 * Usage: ANTHROPIC_API_KEY=sk-... npx tsx src/example.ts
 */

import { SwarmOrchestrator } from './orchestrator/swarm.js';
import { AnthropicLLMClient } from './llm/client.js';

async function main() {
  const client = new AnthropicLLMClient({});
  const swarm = new SwarmOrchestrator(client);

  const result = await swarm.run({
    id: 'rrweb-vs-html-001',
    problem:
      'rrweb is better at recording the screen for HTML analysis and task extraction than traditional full HTML parsing/browser based copy selector methods',
    constraints: [
      'Consider real-world production use cases',
      'Consider developer experience and integration complexity',
      'Consider accuracy and reliability of extracted data',
    ],
    agents: ['reductionist', 'realist', 'adversary', 'minimalist', 'arbiter'],
  });

  console.log(JSON.stringify(result, null, 2));
}

main().catch(console.error);

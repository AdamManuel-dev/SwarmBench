#!/usr/bin/env node

/**
 * @fileoverview CLI entry point for the adversarial swarm debate system.
 * @lastmodified 2026-04-03T00:00:00Z
 * @anchor CLI
 *
 * Provides a command-line interface to run adversarial multi-agent debates.
 * Supports summary and JSON output formats, configurable agents, constraints,
 * iterations, and model selection.
 *
 * Usage: swarm <prompt> [options]
 */

import { parseArgs } from 'node:util';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SwarmOrchestrator } from './orchestrator/swarm.js';
import { AnthropicLLMClient, type TokenUsage } from './llm/client.js';

// ---------------------------------------------------------------------------
// Help Text
// ---------------------------------------------------------------------------

const HELP_TEXT = `
Usage: swarm <prompt> [options]

Arguments:
  prompt                     The problem statement to debate

Options:
  -a, --agents <roles>       Comma-separated agent roles (default: reductionist,realist,adversary,minimalist,arbiter)
  -c, --constraints <list>   Comma-separated constraints
  -i, --iterations <n>       Number of debate iterations (default: 1)
  -m, --model <model>        LLM model to use (default: claude-sonnet-4-5-20250929)
  -o, --output <format>      Output format: summary or json (default: summary)
  -d, --output-dir <path>    Directory to save run transcripts (default: ./runs)
  --no-save                  Skip saving the run transcript
  -v, --verbose              Show phase-by-phase progress
  -h, --help                 Show help

Examples:
  swarm "Is microservices better than monolith for startups?"
  swarm "React vs Vue for enterprise apps" -a reductionist,adversary,arbiter -i 2
  swarm "Should we use GraphQL?" -c "Consider team size,Consider learning curve" -o json
`.trim();

// ---------------------------------------------------------------------------
// Argument Parsing
// ---------------------------------------------------------------------------

function parseCliArgs() {
  const { values, positionals } = parseArgs({
    options: {
      agents: { type: 'string', short: 'a', default: 'reductionist,realist,adversary,minimalist,arbiter' },
      constraints: { type: 'string', short: 'c' },
      iterations: { type: 'string', short: 'i', default: '1' },
      model: { type: 'string', short: 'm' },
      output: { type: 'string', short: 'o', default: 'summary' },
      'output-dir': { type: 'string', short: 'd', default: './runs' },
      'no-save': { type: 'boolean', default: false },
      verbose: { type: 'boolean', short: 'v', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
    allowPositionals: true,
    strict: true,
  });

  return { values, positionals };
}

// ---------------------------------------------------------------------------
// Scenario ID
// ---------------------------------------------------------------------------

function generateScenarioId(prompt: string): string {
  return createHash('sha256').update(prompt).digest('hex').slice(0, 8);
}

// ---------------------------------------------------------------------------
// Output Formatting
// ---------------------------------------------------------------------------

function printSummary(config: {
  prompt: string;
  agents: string[];
  iterations: number;
  claimCount: number;
  attackCount: number;
  revisionCount: number;
  finalClaims: string[];
  synthesis: string;
  durationSeconds: number;
  savedTo?: string;
}) {
  const headerText = 'ADVERSARIAL SWARM DEBATE';
  const boxWidth = 50;
  const pad = Math.max(0, Math.floor((boxWidth - headerText.length) / 2));
  const headerLine = ' '.repeat(pad) + headerText + ' '.repeat(boxWidth - pad - headerText.length);

  console.log();
  console.log('\u2554' + '\u2550'.repeat(boxWidth) + '\u2557');
  console.log('\u2551' + headerLine + '\u2551');
  console.log('\u255A' + '\u2550'.repeat(boxWidth) + '\u255D');
  console.log();

  console.log(`Problem: ${config.prompt}`);
  console.log(`Agents: ${config.agents.join(', ')}`);
  console.log(`Iterations: ${config.iterations}`);
  console.log();

  console.log('\u2501'.repeat(3) + ' Phase Results ' + '\u2501'.repeat(3));
  console.log();
  console.log(`  Claims generated: ${config.claimCount}`);
  console.log(`  Attacks produced: ${config.attackCount}`);
  console.log(`  Revisions made:   ${config.revisionCount}`);
  console.log(`  Final claims:     ${config.finalClaims.length}`);
  console.log();

  console.log('\u2501'.repeat(3) + ' Surviving Claims ' + '\u2501'.repeat(3));
  console.log();
  for (let i = 0; i < config.finalClaims.length; i++) {
    console.log(`  ${i + 1}. ${config.finalClaims[i]}`);
  }
  console.log();

  console.log('\u2501'.repeat(3) + ' Synthesis ' + '\u2501'.repeat(3));
  console.log();
  console.log(config.synthesis);
  console.log();

  console.log('\u2501'.repeat(3) + ' Stats ' + '\u2501'.repeat(3));
  console.log();
  console.log(`  Duration: ${config.durationSeconds.toFixed(1)}s`);
  console.log(`  Agents: ${config.agents.length}`);
  if (config.savedTo) {
    console.log(`  Saved to: ${config.savedTo}`);
  }
  console.log();
}

// ---------------------------------------------------------------------------
// Cost Analysis
// ---------------------------------------------------------------------------

// Pricing per million tokens for claude-sonnet-4-5-20250929
const PRICING = {
  inputPerMtok: 3.00,
  outputPerMtok: 15.00,
  cacheReadPerMtok: 0.30,
  cacheWritePerMtok: 3.75,
};

function printCostAnalysis(usage: TokenUsage, model: string) {
  const toM = (n: number) => n / 1_000_000;
  const inputCost  = toM(usage.inputTokens)      * PRICING.inputPerMtok;
  const outputCost = toM(usage.outputTokens)     * PRICING.outputPerMtok;
  const cacheRCost = toM(usage.cacheReadTokens)  * PRICING.cacheReadPerMtok;
  const cacheWCost = toM(usage.cacheWriteTokens) * PRICING.cacheWritePerMtok;
  const totalCost  = inputCost + outputCost + cacheRCost + cacheWCost;
  const totalTokens = usage.inputTokens + usage.outputTokens;

  const fmt = (n: number) => `$${n.toFixed(6)}`;
  const fmtK = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);

  console.log('\u2501'.repeat(3) + ' Cost Analysis ' + '\u2501'.repeat(3));
  console.log();
  console.log(`  Model:               ${model}`);
  console.log(`  API calls made:      ${usage.totalCalls}`);
  console.log(`  Total tokens:        ${fmtK(totalTokens)}`);
  console.log();
  console.log(`  Input tokens:        ${fmtK(usage.inputTokens).padStart(8)}   ${fmt(inputCost)}`);
  console.log(`  Output tokens:       ${fmtK(usage.outputTokens).padStart(8)}   ${fmt(outputCost)}`);
  if (usage.cacheReadTokens > 0) {
    console.log(`  Cache read tokens:   ${fmtK(usage.cacheReadTokens).padStart(8)}   ${fmt(cacheRCost)}`);
  }
  if (usage.cacheWriteTokens > 0) {
    console.log(`  Cache write tokens:  ${fmtK(usage.cacheWriteTokens).padStart(8)}   ${fmt(cacheWCost)}`);
  }
  console.log();
  console.log(`  ─────────────────────────────────────────`);
  console.log(`  Total cost:                        ${fmt(totalCost)}`);
  if (usage.totalCalls > 0) {
    console.log(`  Cost per API call:                 ${fmt(totalCost / usage.totalCalls)}`);
  }
  console.log();
  console.log(`  Pricing basis: ${PRICING.inputPerMtok}/MTok in · ${PRICING.outputPerMtok}/MTok out`);
  console.log();
}

// ---------------------------------------------------------------------------
// Verbose Logger
// ---------------------------------------------------------------------------

function createVerboseLogger(verbose: boolean) {
  return (phase: string, message: string) => {
    if (verbose) {
      console.error(`[${phase}] ${message}`);
    }
  };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const { values, positionals } = parseCliArgs();

  if (values.help || positionals.length === 0) {
    console.log(HELP_TEXT);
    process.exit(0);
  }

  const prompt = positionals.join(' ');
  const agents = (values.agents as string).split(',').map((s) => s.trim());
  const constraints = values.constraints
    ? (values.constraints as string).split(',').map((s) => s.trim())
    : undefined;
  const iterations = parseInt(values.iterations as string, 10);
  const model = values.model as string | undefined;
  const outputFormat = values.output as string;
  const outputDir = values['output-dir'] as string;
  const noSave = values['no-save'] as boolean;
  const verbose = values.verbose as boolean;

  if (isNaN(iterations) || iterations < 1) {
    console.error('Error: --iterations must be a positive integer');
    process.exit(1);
  }

  if (outputFormat !== 'summary' && outputFormat !== 'json') {
    console.error('Error: --output must be "summary" or "json"');
    process.exit(1);
  }

  // Suppress console.warn retry noise unless verbose
  if (!verbose) {
    console.warn = () => {};
  }

  // Validate API key before starting
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('Error: ANTHROPIC_API_KEY environment variable is required.');
    console.error('Set it with: export ANTHROPIC_API_KEY=sk-...');
    process.exit(1);
  }

  const log = createVerboseLogger(verbose);

  let client: AnthropicLLMClient;
  try {
    client = new AnthropicLLMClient({
      defaultModel: model,
    });
  } catch (error) {
    console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }

  const orchestrator = new SwarmOrchestrator(client);
  const scenarioId = generateScenarioId(prompt);

  log('setup', `Scenario ${scenarioId} with ${agents.length} agents, ${iterations} iteration(s)`);

  try {
    const result = await orchestrator.run({
      id: scenarioId,
      problem: prompt,
      constraints,
      agents,
      maxIterations: iterations,
    });

    // Aggregate stats across all iterations
    const allClaims = result.iterations.flatMap((iter) => iter.claims);
    const allAttacks = result.iterations.flatMap((iter) => iter.attacks);
    const allRevisions = result.iterations.flatMap((iter) => iter.revisions);
    const lastIteration = result.iterations[result.iterations.length - 1];
    const finalClaims = lastIteration?.finalClaims ?? [];

    const synthesis = result.synthesis;
    const durationSeconds = (result.endTime - result.startTime) / 1000;

    // Save run transcript
    let savedTo: string | undefined;
    if (!noSave) {
      const usageForTranscript = client.getUsage();
      const transcript = {
        meta: {
          scenarioId,
          timestamp: new Date().toISOString(),
          durationSeconds,
          config: {
            prompt,
            agents,
            constraints: constraints ?? [],
            iterations,
            model: model ?? 'claude-sonnet-4-5-20250929',
          },
        },
        stats: {
          claims: allClaims.length,
          attacks: allAttacks.length,
          revisions: allRevisions.length,
          finalClaims: finalClaims.length,
          claimsPerIteration: allClaims.length / iterations,
          attacksPerIteration: allAttacks.length / iterations,
        },
        usage: usageForTranscript,
        result,
      };

      try {
        mkdirSync(outputDir, { recursive: true });
        const filename = `${scenarioId}-${Date.now()}.json`;
        savedTo = join(outputDir, filename);
        writeFileSync(savedTo, JSON.stringify(transcript, null, 2));
        log('save', `Transcript saved to ${savedTo}`);
      } catch (saveError) {
        console.error(`Warning: Failed to save transcript: ${saveError instanceof Error ? saveError.message : String(saveError)}`);
      }
    }

    const usage = client.getUsage();
    const resolvedModel = model ?? 'claude-sonnet-4-5-20250929';

    if (outputFormat === 'json') {
      console.log(JSON.stringify({ ...result, usage }, null, 2));
    } else {
      printSummary({
        prompt,
        agents,
        iterations,
        claimCount: allClaims.length,
        attackCount: allAttacks.length,
        revisionCount: allRevisions.length,
        finalClaims,
        synthesis,
        durationSeconds,
        savedTo,
      });
      printCostAnalysis(usage, resolvedModel);
    }
  } catch (error) {
    console.error(`\nError during debate: ${error instanceof Error ? error.message : String(error)}`);
    if (verbose && error instanceof Error && error.stack) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

main();

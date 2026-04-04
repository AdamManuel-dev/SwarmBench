/**
 * @fileoverview Tests for anonymization utilities.
 *
 * Validates that claims and attacks are properly stripped of identity,
 * and that shuffleArray is non-mutating and element-preserving.
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { anonymizeClaims, anonymizeAttacks, shuffleArray } from './anonymize.js';

// ---------------------------------------------------------------------------
// anonymizeClaims
// ---------------------------------------------------------------------------

describe('anonymizeClaims', () => {
  it('strips agentRole and assigns sequential IDs from 0', () => {
    const input = [
      { text: 'Claim one', agentRole: 'realist' },
      { text: 'Claim two', agentRole: 'adversary' },
      { text: 'Claim three', agentRole: 'optimizer' },
    ];

    const result = anonymizeClaims(input);

    expect(result).toEqual([
      { id: 0, text: 'Claim one' },
      { id: 1, text: 'Claim two' },
      { id: 2, text: 'Claim three' },
    ]);
  });

  it('output objects do not contain agentRole', () => {
    const input = [{ text: 'A claim', agentRole: 'realist' }];
    const result = anonymizeClaims(input);

    expect(result[0]).not.toHaveProperty('agentRole');
  });

  it('handles empty input', () => {
    const result = anonymizeClaims([]);
    expect(result).toEqual([]);
  });

  it('handles claims without agentRole', () => {
    const input = [{ text: 'No role claim' }];
    const result = anonymizeClaims(input);
    expect(result).toEqual([{ id: 0, text: 'No role claim' }]);
  });
});

// ---------------------------------------------------------------------------
// anonymizeAttacks
// ---------------------------------------------------------------------------

describe('anonymizeAttacks', () => {
  it('strips agentRole and targetClaimId, keeping only text', () => {
    const input = [
      {
        text: 'Attack one',
        targetClaimId: 'claim-123',
        agentRole: 'adversary',
      },
      {
        text: 'Attack two',
        targetClaimId: 'claim-456',
        agentRole: 'realist',
      },
    ];

    const result = anonymizeAttacks(input);

    expect(result).toEqual([{ text: 'Attack one' }, { text: 'Attack two' }]);
  });

  it('output objects do not contain agentRole or targetClaimId', () => {
    const input = [
      {
        text: 'Attack',
        targetClaimId: 'claim-1',
        agentRole: 'adversary',
      },
    ];

    const result = anonymizeAttacks(input);
    expect(result[0]).not.toHaveProperty('agentRole');
    expect(result[0]).not.toHaveProperty('targetClaimId');
  });

  it('handles empty input', () => {
    const result = anonymizeAttacks([]);
    expect(result).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// shuffleArray
// ---------------------------------------------------------------------------

describe('shuffleArray', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not mutate the original array', () => {
    const original = [1, 2, 3, 4, 5];
    const copy = [...original];

    shuffleArray(original);

    expect(original).toEqual(copy);
  });

  it('preserves all elements (same length)', () => {
    const original = ['a', 'b', 'c', 'd', 'e'];
    const shuffled = shuffleArray(original);

    expect(shuffled).toHaveLength(original.length);
  });

  it('preserves all element values', () => {
    const original = [10, 20, 30, 40, 50];
    const shuffled = shuffleArray(original);

    expect(shuffled.sort((a, b) => a - b)).toEqual(
      original.sort((a, b) => a - b),
    );
  });

  it('handles single-element array', () => {
    const original = [42];
    const shuffled = shuffleArray(original);

    expect(shuffled).toEqual([42]);
    expect(shuffled).not.toBe(original); // new array instance
  });

  it('handles empty array', () => {
    const shuffled = shuffleArray([]);
    expect(shuffled).toEqual([]);
  });

  it('returns a new array instance', () => {
    const original = [1, 2, 3];
    const shuffled = shuffleArray(original);

    expect(shuffled).not.toBe(original);
  });

  it('produces a deterministic result when Math.random is mocked', () => {
    // Mock Math.random to always return 0, producing a known swap pattern
    vi.spyOn(Math, 'random').mockReturnValue(0);

    const result = shuffleArray([1, 2, 3, 4]);

    // With Math.random() = 0, floor(0 * (i+1)) = 0, so element at i swaps with 0
    // i=3: swap [3] and [0] -> [4, 2, 3, 1]
    // i=2: swap [2] and [0] -> [3, 2, 4, 1]
    // i=1: swap [1] and [0] -> [2, 3, 4, 1]
    expect(result).toEqual([2, 3, 4, 1]);
  });
});

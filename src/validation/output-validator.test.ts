/**
 * @fileoverview Tests for the OutputValidator class.
 *
 * Validates hedging detection, agreement detection, verbosity checks,
 * claim/attack length validation, and the combined validateOutput method.
 * Special attention to word-boundary matching to avoid false positives.
 */

import { describe, it, expect } from 'vitest';
import { OutputValidator } from './output-validator.js';

const validator = new OutputValidator();

// ---------------------------------------------------------------------------
// detectHedging
// ---------------------------------------------------------------------------

describe('OutputValidator.detectHedging', () => {
  it('detects "maybe" in text', () => {
    const result = validator.detectHedging('This is maybe a problem');
    expect(result).toContain('maybe');
  });

  it('detects "likely" in text', () => {
    const result = validator.detectHedging('This is likely an issue');
    expect(result).toContain('likely');
  });

  it('detects "possibly" in text', () => {
    const result = validator.detectHedging('This could possibly fail');
    expect(result).toContain('possibly');
  });

  it('detects "it depends" in text', () => {
    const result = validator.detectHedging('Well, it depends on context');
    expect(result).toContain('it depends');
  });

  it('detects "might" in text', () => {
    const result = validator.detectHedging('This might break under load');
    expect(result).toContain('might');
  });

  it('detects "perhaps" in text', () => {
    const result = validator.detectHedging('Perhaps a different approach works');
    expect(result).toContain('perhaps');
  });

  it('detects multiple hedging phrases at once', () => {
    const result = validator.detectHedging(
      'This might possibly fail, and it likely will',
    );
    expect(result).toContain('likely');
    expect(result).toContain('possibly');
    expect(result).toContain('might');
    expect(result.length).toBe(3);
  });

  it('does NOT false positive on "impossible" matching "possibly"', () => {
    const result = validator.detectHedging('This is impossible to break');
    expect(result).not.toContain('possibly');
    expect(result).toHaveLength(0);
  });

  it('does NOT false positive on "slightly" matching "likely"', () => {
    const result = validator.detectHedging('The system is slightly slower');
    expect(result).not.toContain('likely');
    expect(result).toHaveLength(0);
  });

  it('returns empty array for clean adversarial text', () => {
    const result = validator.detectHedging('Systems fail under load');
    expect(result).toEqual([]);
  });

  it('returns empty array for text with no hedging', () => {
    const result = validator.detectHedging(
      'Input validation prevents injection attacks',
    );
    expect(result).toEqual([]);
  });

  it('is case-insensitive', () => {
    const result = validator.detectHedging('MAYBE this, PERHAPS that');
    expect(result).toContain('maybe');
    expect(result).toContain('perhaps');
  });
});

// ---------------------------------------------------------------------------
// detectAgreement
// ---------------------------------------------------------------------------

describe('OutputValidator.detectAgreement', () => {
  it('detects "I agree" in text', () => {
    const result = validator.detectAgreement('I agree with the analysis');
    expect(result).toContain('I agree');
  });

  it('does NOT flag "good point" (relaxed: constructive attacks may acknowledge)', () => {
    const result = validator.detectAgreement('That is a good point but it breaks at scale');
    expect(result).not.toContain('good point');
  });

  it('does NOT flag "that\'s true" (relaxed: partial acknowledgement allowed)', () => {
    const result = validator.detectAgreement("That's true, and it makes the failure worse");
    expect(result).not.toContain("that's true");
  });

  it('does NOT flag "exactly" (relaxed: too common in adversarial phrasing)', () => {
    const result = validator.detectAgreement('Exactly the kind of brittle assumption that breaks in production');
    expect(result).not.toContain('exactly');
  });

  it('returns empty array for adversarial text', () => {
    const result = validator.detectAgreement('This claim fails at scale');
    expect(result).toEqual([]);
  });

  it('does NOT false positive "correction" on "correct"', () => {
    const result = validator.detectAgreement(
      'The correction mechanism works well',
    );
    expect(result).not.toContain('correct');
    expect(result).toHaveLength(0);
  });

  it('does NOT flag "correct" standalone (relaxed: too broad for adversarial text)', () => {
    const result = validator.detectAgreement('This is correct but still insufficient');
    expect(result).not.toContain('correct');
  });

  it('detects "I concede" as pure capitulation', () => {
    const result = validator.detectAgreement('I concede that the argument holds');
    expect(result).toContain('I concede');
  });

  it('detects "you are correct" as pure capitulation', () => {
    const result = validator.detectAgreement('You are correct on all counts');
    expect(result).toContain('you are correct');
  });

  it('is case-insensitive for new capitulation phrases', () => {
    const result = validator.detectAgreement("YOU'RE RIGHT about everything");
    expect(result).toContain("you're right");
  });
});

// ---------------------------------------------------------------------------
// checkVerbosity
// ---------------------------------------------------------------------------

describe('OutputValidator.checkVerbosity', () => {
  it('identifies text exceeding the word limit', () => {
    const longText = Array(201).fill('word').join(' ');
    const result = validator.checkVerbosity(longText, 200);
    expect(result.overLimit).toBe(true);
    expect(result.wordCount).toBe(201);
    expect(result.limit).toBe(200);
  });

  it('passes text within the word limit', () => {
    const shortText = 'Systems fail under load';
    const result = validator.checkVerbosity(shortText, 200);
    expect(result.overLimit).toBe(false);
    expect(result.wordCount).toBe(4);
    expect(result.limit).toBe(200);
  });

  it('handles text exactly at the limit', () => {
    const exactText = Array(200).fill('word').join(' ');
    const result = validator.checkVerbosity(exactText, 200);
    expect(result.overLimit).toBe(false);
    expect(result.wordCount).toBe(200);
  });

  it('handles empty text', () => {
    const result = validator.checkVerbosity('', 200);
    expect(result.overLimit).toBe(false);
    expect(result.wordCount).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// validateClaimLength
// ---------------------------------------------------------------------------

describe('OutputValidator.validateClaimLength', () => {
  it('passes claims under 12 words', () => {
    const claims = [
      'Input validation prevents injection',
      'Sandboxing isolates output',
      'Rate limiting blocks attacks',
    ];
    const result = validator.validateClaimLength(claims, 12);
    expect(result.valid).toBe(true);
    expect(result.violations).toHaveLength(0);
  });

  it('catches claims over 12 words with violation details', () => {
    const claims = [
      'Short claim here',
      'This is a very long claim that exceeds the twelve word limit by quite a lot',
    ];
    const result = validator.validateClaimLength(claims, 12);
    expect(result.valid).toBe(false);
    expect(result.violations).toHaveLength(1);
    expect(result.violations[0].index).toBe(1);
    expect(result.violations[0].text).toBe(claims[1]);
    expect(result.violations[0].wordCount).toBeGreaterThan(12);
  });

  it('handles empty claims array', () => {
    const result = validator.validateClaimLength([], 12);
    expect(result.valid).toBe(true);
    expect(result.violations).toHaveLength(0);
  });

  it('reports multiple violations', () => {
    const claims = [
      'This claim is way too long and exceeds the twelve word limit for sure yes',
      'Another excessively verbose claim that also goes way beyond the allowed word count limit',
    ];
    const result = validator.validateClaimLength(claims, 12);
    expect(result.valid).toBe(false);
    expect(result.violations).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------
// validateAttackLength
// ---------------------------------------------------------------------------

describe('OutputValidator.validateAttackLength', () => {
  it('passes attacks under 15 words', () => {
    const attacks = [
      'Validation fails on novel encodings',
      'Sandbox escapes exist in practice',
    ];
    const result = validator.validateAttackLength(attacks, 15);
    expect(result.valid).toBe(true);
    expect(result.violations).toHaveLength(0);
  });

  it('catches attacks over 15 words', () => {
    const attacks = [
      'This attack is far too long and exceeds the fifteen word limit by quite a lot and keeps going',
    ];
    const result = validator.validateAttackLength(attacks, 15);
    expect(result.valid).toBe(false);
    expect(result.violations).toHaveLength(1);
    expect(result.violations[0].index).toBe(0);
    expect(result.violations[0].wordCount).toBeGreaterThan(15);
  });
});

// ---------------------------------------------------------------------------
// validateOutput (combined)
// ---------------------------------------------------------------------------

describe('OutputValidator.validateOutput', () => {
  it('returns valid for clean adversarial text', () => {
    const result = validator.validateOutput(
      'Systems fail under load. Injection attacks bypass filters.',
    );
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('returns invalid with hedging error', () => {
    const result = validator.validateOutput(
      'This might possibly work, but maybe not',
    );
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0]).toMatch(/Hedging detected/);
  });

  it('returns invalid with agreement error', () => {
    const result = validator.validateOutput(
      'I agree, good point, exactly right',
    );
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Agreement detected'))).toBe(
      true,
    );
  });

  it('returns invalid with verbosity error for very long text', () => {
    const longText = Array(250).fill('word').join(' ');
    const result = validator.validateOutput(longText);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('Verbosity'))).toBe(true);
  });

  it('accumulates multiple error types', () => {
    const badText =
      'I agree this might work. ' + Array(201).fill('word').join(' ');
    const result = validator.validateOutput(badText);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(2);
  });
});

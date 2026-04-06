/**
 * @fileoverview Output validation system for adversarial swarm agent responses.
 * @lastmodified 2026-04-03T00:00:00Z
 * @anchor OutputValidator
 *
 * Detects hedging, agreement, and verbosity violations in agent output.
 * Uses regex word-boundary matching to avoid false positives on substrings.
 * All checks are case-insensitive.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export interface VerbosityResult {
  overLimit: boolean;
  wordCount: number;
  limit: number;
}

export interface LengthViolation {
  index: number;
  text: string;
  wordCount: number;
}

export interface LengthValidationResult {
  valid: boolean;
  violations: LengthViolation[];
}

// ---------------------------------------------------------------------------
// Detection Phrases
// ---------------------------------------------------------------------------

const HEDGING_PHRASES = [
  'maybe',
  'likely',
  'possibly',
  'it depends',
  'could be',
  'might',
  'perhaps',
  'arguably',
  'potentially',
  'probably',
  'seems',
  'appears',
  'in my opinion',
  'I think',
  'I believe',
  'it could',
];

// Pure-capitulation phrases only. Partial agreement ("correct, but...") is
// allowed because constructive attacks can acknowledge before escalating.
// Phrases like "good point", "exactly", "correct", "makes sense" are removed
// since they commonly appear mid-attack without implying capitulation.
const AGREEMENT_PHRASES = [
  'I agree',
  "you're right",
  'well said',
  'I concede',
  'you are correct',
  "you're correct",
  'I was wrong',
  'you were right',
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function countWords(text: string) {
  const trimmed = text.trim();
  if (trimmed === '') return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Builds a case-insensitive regex with word boundaries for the given phrase.
 * Multi-word phrases get word boundaries at the start and end only.
 */
function phraseRegex(phrase: string) {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i');
}

// ---------------------------------------------------------------------------
// Validator
// ---------------------------------------------------------------------------

/** @anchor OutputValidator */
export class OutputValidator {
  /**
   * Runs all validation checks against the text.
   * @anchor validateOutput
   */
  validateOutput(text: string): ValidationResult {
    const errors: string[] = [];

    const hedging = this.detectHedging(text);
    if (hedging.length > 0) {
      errors.push(`Hedging detected: ${hedging.join(', ')}`);
    }

    const agreement = this.detectAgreement(text);
    if (agreement.length > 0) {
      errors.push(`Agreement detected: ${agreement.join(', ')}`);
    }

    const verbosity = this.checkVerbosity(text, 200);
    if (verbosity.overLimit) {
      errors.push(`Verbosity: ${verbosity.wordCount} words exceeds ${verbosity.limit} limit`);
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * Returns hedging phrases found in the text.
   * Uses word-boundary matching to avoid false positives.
   * @anchor detectHedging
   */
  detectHedging(text: string): string[] {
    return HEDGING_PHRASES.filter((phrase) => phraseRegex(phrase).test(text));
  }

  /**
   * Returns agreement phrases found in the text.
   * Uses word-boundary matching to avoid false positives.
   * @anchor detectAgreement
   */
  detectAgreement(text: string): string[] {
    return AGREEMENT_PHRASES.filter((phrase) => phraseRegex(phrase).test(text));
  }

  /**
   * Checks whether word count exceeds the given limit.
   * @anchor checkVerbosity
   */
  checkVerbosity(text: string, maxWords: number): VerbosityResult {
    const wordCount = countWords(text);
    return {
      overLimit: wordCount > maxWords,
      wordCount,
      limit: maxWords,
    };
  }

  /**
   * Validates that each claim is within the word limit.
   * @anchor validateClaimLength
   */
  validateClaimLength(claims: string[], maxWords: number): LengthValidationResult {
    const violations: LengthViolation[] = [];

    for (let i = 0; i < claims.length; i++) {
      const wc = countWords(claims[i]);
      if (wc > maxWords) {
        violations.push({ index: i, text: claims[i], wordCount: wc });
      }
    }

    return { valid: violations.length === 0, violations };
  }

  /**
   * Validates that each attack is within the word limit.
   * @anchor validateAttackLength
   */
  validateAttackLength(attacks: string[], maxWords: number): LengthValidationResult {
    const violations: LengthViolation[] = [];

    for (let i = 0; i < attacks.length; i++) {
      const wc = countWords(attacks[i]);
      if (wc > maxWords) {
        violations.push({ index: i, text: attacks[i], wordCount: wc });
      }
    }

    return { valid: violations.length === 0, violations };
  }
}

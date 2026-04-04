/**
 * @fileoverview Anonymization utilities for blind evaluation of claims and attacks.
 * @lastmodified 2026-04-03T00:00:00Z
 * @anchor AnonymizeUtils
 *
 * Strips agent identity from claims and attacks so arbitration is unbiased.
 * Includes Fisher-Yates shuffle to prevent position bias.
 */

// ---------------------------------------------------------------------------
// Anonymize Claims
// ---------------------------------------------------------------------------

/**
 * Strips agent identity and assigns sequential IDs starting from 0.
 * @anchor anonymizeClaims
 */
export function anonymizeClaims(
  claims: Array<{ text: string; agentRole?: string }>,
): Array<{ id: number; text: string }> {
  return claims.map((claim, index) => ({
    id: index,
    text: claim.text,
  }));
}

// ---------------------------------------------------------------------------
// Anonymize Attacks
// ---------------------------------------------------------------------------

/**
 * Strips agent identity from attacks, keeping only the text.
 * @anchor anonymizeAttacks
 */
export function anonymizeAttacks(
  attacks: Array<{ text: string; targetClaimId?: string; agentRole?: string }>,
): Array<{ text: string }> {
  return attacks.map((attack) => ({
    text: attack.text,
  }));
}

// ---------------------------------------------------------------------------
// Fisher-Yates Shuffle
// ---------------------------------------------------------------------------

/**
 * Returns a new array with elements in random order using Fisher-Yates shuffle.
 * Does not mutate the original array.
 * @anchor shuffleArray
 */
export function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

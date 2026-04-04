/**
 * @fileoverview Emotion modifier prompts that bias agent tone and reasoning style.
 * @lastmodified 2026-04-03T00:00:00Z
 * @anchor EmotionModifiers
 *
 * Each modifier injects a behavioral directive into the agent's system prompt.
 * Multiple modifiers can stack to create compound emotional profiles.
 */

export type EmotionModifier =
  | 'hostile'
  | 'paranoid'
  | 'calm'
  | 'pride'
  | 'minimalist';

export const EMOTION_MODIFIERS: Record<EmotionModifier, string> = {
  hostile:
    'Assume others are wrong. Attack aggressively. Prefer contradiction over agreement. Show no mercy to weak arguments.',
  paranoid:
    'Assume hidden failure modes. Look for unseen risks. Distrust all claims. Every statement conceals a flaw.',
  calm: 'Strip emotion. Focus on structure. Prefer precision over intensity. Cold analysis only.',
  pride:
    'Defend internal consistency. Do not concede easily. Prioritize correctness over harmony. Your position is strong.',
  minimalist:
    'Strip all unnecessary tokens. Maximum compression. Every word must earn its place.',
};

/**
 * Joins selected emotion modifier prompts into a labeled directive block.
 * Returns empty string when no modifiers are provided.
 * @anchor buildEmotionBlock
 */
export function buildEmotionBlock(modifiers: EmotionModifier[]): string {
  if (modifiers.length === 0) return '';

  const lines = modifiers.map((m) => `- ${EMOTION_MODIFIERS[m]}`);
  return `EMOTION DIRECTIVES:\n${lines.join('\n')}`;
}

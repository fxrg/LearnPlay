/**
 * Pure text normalization helpers for slide extraction.
 * Applies Unicode NFKC normalization, collapses whitespace, and detects language.
 */

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const BARE_PAGE_NUMBER_REGEX = /^(?:slide\s*|page\s*|ص\s*|شريحة\s*)?(?:\d{1,4}|[٠-٩]{1,4})(?:\s*[/|-]\s*(?:\d{1,4}|[٠-٩]{1,4}))?$/i;
const LEADING_BULLET_REGEX = /^[\s•·‣⁃◦▪▫■□▸▹►▻➢➣➤❖➔→\-–—*]+\s*/;

export function normalizeText(input: string): string {
  return input
    .normalize('NFKC')
    .replace(/\u200B|\u200C|\u200D|\uFEFF/g, '') // zero-width noise
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function normalizeLine(input: string): string {
  return normalizeText(input).replace(/\s+/g, ' ').trim();
}

export function stripLeadingBullet(line: string): string {
  return line.replace(LEADING_BULLET_REGEX, '').trim();
}

export function isBarePageNumber(line: string): boolean {
  const trimmed = normalizeLine(line);
  if (!trimmed) return true;
  return BARE_PAGE_NUMBER_REGEX.test(trimmed);
}

export function detectLanguage(text: string): 'ar' | 'en' {
  const arabicMatches = text.match(/[\u0600-\u06FF]/g)?.length ?? 0;
  const latinMatches = text.match(/[A-Za-z]/g)?.length ?? 0;
  if (arabicMatches > 0 && arabicMatches >= latinMatches * 0.4) {
    return 'ar';
  }
  return ARABIC_CHAR_REGEX.test(text) && latinMatches === 0 ? 'ar' : 'en';
}

/**
 * Deterministic 32-bit FNV-1a hash encoded as base36 for stable IDs.
 */
export function stableHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

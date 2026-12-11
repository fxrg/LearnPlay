import type { Slide, SlideBullet } from '@/types/curriculum';
import { normalizeLine } from './normalize';

// Citation / page-reference / isolated course code patterns
const CITATION_FRAGMENT_REGEX =
  /\(\s*(?:(?:ch\.?|chapter|pg\.?|pp?\.?|page|pages|slide|fig\.?|sec\.?)\s*[\d\s.,\-–—:/]+)+\s*\)/gi;
const STANDALONE_CITATION_REGEX =
  /^(?:(?:(?:ch\.?|chapter|pg\.?|pp?\.?|page|pages|fig\.?|ref\.?)\s*[\d\s.,\-–—:/]+)+|see\s+(?:ch\.?|chapter|page)\s*\d+.*)$/i;
const ISOLATED_COURSE_CODE_REGEX = /^[A-Z]{2,5}\s*[-–]?\s*\d{3,4}[A-Z]?$/i;

// Non-content slide title / body keywords (EN & AR)
const NON_CONTENT_TITLE_REGEX =
  /\b(?:references|bibliography|primary book|secondary book|textbook|syllabus|course outline|course syllabus|learning outcomes|course objectives|objectives|agenda|instructor|grading|evaluation|assessment|office hours|thank you|thanks|questions\??|q\s*&\s*a|any questions)\b|(?:المراجع|المصادر|الكتاب المقرر|الكتب المقررة|أهداف المقرر|مخرجات التعلم|المحتويات|جدول المحتويات|الخطة الدراسية|توزيع الدرجات|أستاذ المقرر|شكرا لحسن استماعكم|شكراً لحسن استماعكم|شكراً لكم|شكرا لكم|الأسئلة|استفسارات)/i;

const METADATA_LINE_REGEX =
  /\b(?:references|primary book|secondary book|textbook|syllabus|course outline|learning outcomes|objectives|agenda|instructor|professor|dr\.|ch\s*\d+|pg\.|pp\.|edition|isbn|grading|midterm|final exam|office hours)\b|(?:المراجع|الكتاب المقرر|أهداف المقرر|المحتويات|الخطة الدراسية|شكرا لحسن استماعكم|شكراً لكم|د\.|أ\.د\.|توزيع الدرجات)/i;

const COVER_METADATA_REGEX =
  /\b(?:university|college|department|faculty|semester|fall|spring|summer|instructor|dr\.|prof\.|lecture\s*\d+|week\s*\d+|module\s*\d+)\b|(?:جامعة|كلية|قسم|الفصل الدراسي|الدكتور|المحاضرة|الأسبوع)/i;

/**
 * Removes inline citation parentheticals and drops lines that are purely
 * citations, page numbers, or isolated course codes (e.g. "DS471").
 */
export function filterSlideBullets(bullets: readonly SlideBullet[]): SlideBullet[] {
  const result: SlideBullet[] = [];

  for (const b of bullets) {
    const withoutParenCitations = normalizeLine(b.text.replace(CITATION_FRAGMENT_REGEX, ''));
    if (!withoutParenCitations) continue;
    if (STANDALONE_CITATION_REGEX.test(withoutParenCitations)) continue;
    if (ISOLATED_COURSE_CODE_REGEX.test(withoutParenCitations)) continue;

    result.push({
      text: withoutParenCitations,
      level: b.level,
    });
  }

  return result;
}

function hasEducationalDefinition(bullets: readonly SlideBullet[]): boolean {
  return bullets.some((b) => {
    const t = b.text;
    return (
      /^[\p{L}\p{M}\p{N} ()/-]{2,40}?(?:\s*:\s*|\s+[-–—]\s+).{15,}$/u.test(t) ||
      /^[\p{L}\p{N} ()/-]{2,40}?\s+(?:is defined as|refers to|means|is an?|are)\s+.{15,}$/iu.test(t) ||
      /^[\p{Script=Arabic}\p{M} ]{2,40}?\s+(?:هو|هي|يعرف بأنه|يعرف بأنها|يُعرَّف بأنه|يُعرَّف بأنها)\s+.{15,}$/u.test(t)
    );
  });
}

/**
 * Detects whether a slide is non-educational metadata (cover slide,
 * thank-you/Q&A closing slide, syllabus, references, textbooks, or grading).
 */
export function isNonContentSlide(slide: Slide, totalSlides: number): boolean {
  const title = slide.title ?? '';

  // 1. Explicit non-content title (References, Syllabus, Objectives, Thank You, Q&A, etc.)
  if (NON_CONTENT_TITLE_REGEX.test(title)) {
    return true;
  }

  // 2. Closing Thank You / Q&A slide (title or body)
  const bodyJoined = slide.bullets.map((b) => b.text).join(' ');
  if (
    /\b(?:thank you|thanks for listening|any questions|q\s*&\s*a)\b|(?:شكرا لحسن استماعكم|شكراً لحسن استماعكم|شكراً لاستماعكم|هل هناك أسئلة)/i.test(
      `${title} ${bodyJoined}`,
    )
  ) {
    return true;
  }

  // 3. Slide 1 (Title / Cover slide) when deck has multiple slides and Slide 1 has no definitions
  if (slide.index === 1 && totalSlides > 1 && !hasEducationalDefinition(slide.bullets)) {
    const looksLikeCover =
      slide.bullets.length <= 5 ||
      COVER_METADATA_REGEX.test(`${title} ${bodyJoined}`);
    if (looksLikeCover) {
      return true;
    }
  }

  // 4. Body dominated by syllabus / textbook / citation metadata lines
  if (slide.bullets.length > 0) {
    const metaCount = slide.bullets.filter((b) => METADATA_LINE_REGEX.test(b.text)).length;
    if (metaCount >= 2 && metaCount / slide.bullets.length >= 0.4) {
      return true;
    }
  }

  return false;
}

/**
 * Cleans bullet lines and filters out non-content slides before question generation.
 */
export function filterContentSlides(slides: readonly Slide[]): Slide[] {
  const total = slides.length;
  const cleaned: Slide[] = [];

  for (const slide of slides) {
    const filteredBullets = filterSlideBullets(slide.bullets);
    const candidate: Slide = {
      ...slide,
      bullets: filteredBullets,
    };

    if (isNonContentSlide(candidate, total)) {
      continue;
    }
    if (!candidate.title && candidate.bullets.length === 0) {
      continue;
    }
    cleaned.push(candidate);
  }

  return cleaned;
}

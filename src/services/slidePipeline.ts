import type { Slide, SlideBullet } from '@/types/curriculum';
import { normalizeLine } from '@/core/parsing/normalize';

/**
 * 4-Stage Deterministic Slide Cleaning & Module Splitting Pipeline:
 * 1. Boilerplate & Header/Footer Stripping
 * 2. Non-Instructional Slide Classifier (drop cover, syllabus, divider slides)
 * 3. Automatic Module Splitting (Module \d+ / Unit \d+ / Chapter \d+)
 * 4. Citation & Noise Filtering
 */

// Stage 1: Institutional boilerplate, watermarks, dates, isolated course codes
const BOILERPLATE_PATTERNS: RegExp[] = [
  /\bSAUDI\s+ELECTRONIC\s+UNIVERSITY\b/gi,
  /الجامعة\s+السعودية\s+الإلكترونية/g,
  /\bCollege\s+of\s+Computing\s+and\s+Informatics\b/gi,
  /\bBachelor\s+of\s+Data\s+Science\b/gi,
  /\bBachelor\s+of\s+Science\s+in\s+Computer\s+Science\b/gi,
  /\bRestricted\s*[-–—]?\s*/gi,
  /مقيد/g,
];

const STANDALONE_DATE_REGEX =
  /^(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}[/-]\d{1,2}[/-]\d{1,2}|\d{4}\s*[-–—]\s*\d{4}|[٠-٩]{1,4}[/-][٠-٩]{1,4}(?:[/-][٠-٩]{1,4})?)$/;

const ISOLATED_COURSE_CODE_REGEX = /^[A-Z]{2,5}\s*[-–]?\s*\d{3,4}[A-Z]?$/i;

// Stage 2: Non-instructional slide headings & patterns
const SYLLABUS_HEADING_REGEX =
  /\b(?:weekly\s+learning\s+outcomes|learning\s+outcomes|course\s+objectives|topics\s+to\s+cover|course\s+outline|agenda|table\s+of\s+contents|required\s+reading|recommended\s+reading|references|bibliography|textbook|thank\s+you|questions\??|q\s*&\s*a|any\s+questions|grading\s+policy|syllabus)\b|(?:المراجع|المصادر|الكتاب\s+المقرر|أهداف\s+المقرر|مخرجات\s+التعلم|المحتويات|جدول\s+المحتويات|الخطة\s+الدراسية|شكرا|شكراً)/i;

const MODULE_COVER_TITLE_REGEX = /^(?:module|unit|chapter|lecture|week)\s*\d+(?:\s*[:\-–—].*)?$/i;

const COVER_ONLY_LINE_REGEX =
  /\b(?:university|college|department|faculty|bachelor|semester|fall|spring|summer|instructor|dr\.|prof\.|presented\s+by)\b|(?:جامعة|كلية|قسم|بكالوريوس|الفصل\s+الدراسي|الدكتور)/i;

// Stage 3: Multi-module splitting heading detection
const MODULE_SPLIT_REGEX =
  /^(?:(?:module|unit|chapter)\s+(\d+)|(?:الوحدة|الفصل)\s+(\d+))(?:\s*[:\-–—]\s*(.+))?$/i;

// Stage 4: Citation, edition, ISBN, URL noise
const CITATION_OR_NOISE_REGEX =
  /\b(?:edition|pearson|wiley|addison-wesley|mcgraw-hill|springer|oreilly|o'reilly|isbn|nistir|rfc\s*\d+|source:|chapter\s+\d+|ch\.?\s*\d+|pg\.|pp\.)\b|https?:\/\/\S+/i;

const INLINE_PAREN_CITATION_REGEX =
  /\(\s*(?:(?:ch\.?|chapter|pg\.?|pp?\.?|page|pages|slide|fig\.?|sec\.?|rfc|nistir)\s*[\d\s.,\-–—:/]+)+\s*\)/gi;

export interface PipelineModuleChunk {
  title: string;
  slides: Slide[];
}

function stripBoilerplateText(text: string): string {
  let out = text;
  for (const pat of BOILERPLATE_PATTERNS) {
    out = out.replace(pat, '');
  }
  out = out.replace(INLINE_PAREN_CITATION_REGEX, '');
  return normalizeLine(out);
}

function isBoilerplateLine(line: string): boolean {
  if (!line) return true;
  if (STANDALONE_DATE_REGEX.test(line)) return true;
  if (ISOLATED_COURSE_CODE_REGEX.test(line)) return true;
  return false;
}

function hasDefinitionLikeBullet(bullets: readonly SlideBullet[]): boolean {
  return bullets.some((b) => {
    const t = b.text;
    return (
      /^[\p{L}\p{M}\p{N} ()/-]{2,45}?(?:\s*:\s*|\s+[-–—]\s+).{12,}$/u.test(t) ||
      /^[\p{L}\p{N} ()/-]{2,45}?\s+(?:is defined as|refers to|means|is an?|are)\s+.{12,}$/iu.test(t) ||
      /^[\p{Script=Arabic}\p{M} ]{2,45}?\s+(?:هو|هي|يعرف بأنه|يعرف بأنها|يُعرَّف بأنه|يُعرَّف بأنها)\s+.{12,}$/u.test(t)
    );
  });
}

/**
 * Stage 1: Strips institutional headers/footers, watermarks, dates, and course codes.
 */
export function stage1StripBoilerplate(slides: readonly Slide[]): Slide[] {
  return slides.map((slide) => {
    const cleanTitle = slide.title ? stripBoilerplateText(slide.title) : null;
    const title = cleanTitle && !isBoilerplateLine(cleanTitle) ? cleanTitle : null;

    const bullets: SlideBullet[] = [];
    for (const b of slide.bullets) {
      const cleaned = stripBoilerplateText(b.text);
      if (!isBoilerplateLine(cleaned)) {
        bullets.push({ text: cleaned, level: b.level });
      }
    }

    return {
      ...slide,
      title,
      bullets,
    };
  });
}

/**
 * Stage 2: Classifies and drops non-instructional slides (cover, syllabus, Q&A, 1-3 word dividers).
 */
export function stage2IsNonInstructionalSlide(slide: Slide, totalSlides: number): boolean {
  const title = slide.title ?? '';
  const bodyText = slide.bullets.map((b) => b.text).join(' ');

  // Syllabus, outline, references, thank you, Q&A
  if (SYLLABUS_HEADING_REGEX.test(title)) {
    return true;
  }
  if (
    /\b(?:thank\s+you|thanks\s+for\s+listening|any\s+questions|q\s*&\s*a)\b|(?:شكرا\s+لحسن\s+استماعكم|شكراً\s+لحسن\s+استماعكم|شكراً\s+لكم)/i.test(
      `${title} ${bodyText}`,
    )
  ) {
    return true;
  }

  // Section divider slide: 1-3 words total with no explanatory bullets or definitions
  if (slide.bullets.length === 0) {
    const wordCount = title.split(/\s+/).filter(Boolean).length;
    if (wordCount <= 3) {
      return true;
    }
    // Even if longer, a slide with only a title and zero bullets has no instructional body
    if (totalSlides > 1) {
      return true;
    }
  }

  // Cover slide (Slide 1 or Module X cover page) without educational definitions
  if (!hasDefinitionLikeBullet(slide.bullets)) {
    if (slide.index === 1 && totalSlides > 1 && slide.bullets.length <= 5) {
      return true;
    }
    if (
      MODULE_COVER_TITLE_REGEX.test(title) &&
      slide.bullets.length <= 3 &&
      (slide.bullets.length === 0 || slide.bullets.every((b) => COVER_ONLY_LINE_REGEX.test(b.text) || b.text.split(/\s+/).length <= 5))
    ) {
      return true;
    }
    if (
      slide.bullets.length > 0 &&
      slide.bullets.every((b) => COVER_ONLY_LINE_REGEX.test(b.text))
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Stage 4: Filters out book citations, edition info, ISBNs, and URLs from slide bullets.
 */
export function stage4FilterCitationsAndNoise(slides: readonly Slide[]): Slide[] {
  return slides
    .map((slide) => ({
      ...slide,
      bullets: slide.bullets.filter((b) => !CITATION_OR_NOISE_REGEX.test(b.text)),
    }))
    .filter((slide) => slide.bullets.length > 0);
}

/**
 * Stage 3 + full 4-stage pipeline:
 * Cleans slides and splits multi-module PDFs/PPTXs into separate Modules when
 * `Module \d+` / `Unit \d+` / `Chapter \d+` boundaries are detected.
 */
export function runSlidePipeline(
  rawSlides: readonly Slide[],
  defaultModuleTitle: string,
): PipelineModuleChunk[] {
  const stage1 = stage1StripBoilerplate(rawSlides);
  const totalRaw = stage1.length;

  // Detect module boundaries BEFORE dropping cover/divider slides so "Module 2: Basic Cryptography"
  // headers still anchor the split cleanly!
  interface RawBoundary {
    title: string;
    slides: Slide[];
  }

  const buckets: RawBoundary[] = [];
  let currentBucket: RawBoundary | null = null;

  for (const slide of stage1) {
    const titleText = slide.title ?? '';
    const match = titleText.match(MODULE_SPLIT_REGEX);
    if (match) {
      const modTitle = normalizeLine(titleText);
      if (!currentBucket || currentBucket.slides.length > 0) {
        currentBucket = { title: modTitle, slides: [] };
        buckets.push(currentBucket);
      } else {
        currentBucket.title = modTitle;
      }
      currentBucket.slides.push(slide);
      continue;
    }

    if (!currentBucket) {
      currentBucket = { title: defaultModuleTitle, slides: [] };
      buckets.push(currentBucket);
    }
    currentBucket.slides.push(slide);
  }

  // Now apply Stage 2 & Stage 4 within each module bucket
  const cleanedModules: PipelineModuleChunk[] = [];
  for (const bucket of buckets) {
    const stage2 = bucket.slides.filter((s) => !stage2IsNonInstructionalSlide(s, totalRaw));
    const stage4 = stage4FilterCitationsAndNoise(stage2);
    if (stage4.length > 0) {
      cleanedModules.push({
        title: bucket.title,
        slides: stage4,
      });
    }
  }

  if (cleanedModules.length === 0) {
    // Fallback: if all slides were filtered out by strict heuristics, return stage4 on non-empty slides
    const fallback = stage4FilterCitationsAndNoise(
      stage1.filter((s) => !SYLLABUS_HEADING_REGEX.test(s.title ?? '')),
    );
    if (fallback.length > 0) {
      return [{ title: defaultModuleTitle, slides: fallback }];
    }
  }

  return cleanedModules;
}

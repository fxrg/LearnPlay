import type { Lesson, Module, Question, Slide } from '@/types/curriculum';
import { stableHash } from '@/core/parsing/normalize';
import { filterContentSlides } from '@/core/parsing/slideFilter';
import { generateQuestionsFromSlides } from './patternMatcher';
import { createSeededRng, shuffleWithRng, type RandomFn } from './rng';

export interface BuildModuleInput {
  courseId: string;
  title: string;
  fileName: string;
  slides: readonly Slide[];
  order: number;
  existingModuleCount?: number;
  mistakeWeights?: Record<string, number>;
  rng?: RandomFn;
}

export interface BuiltModuleResult {
  module: Module;
  lessons: Lesson[];
}

const SLIDES_PER_LESSON = 5;
const MIN_QUESTIONS_PER_LESSON = 4;
const MAX_FLASHCARDS_PER_LESSON = 3;
const MAX_EXERCISE_QUESTIONS_PER_LESSON = 8;

/**
 * Structures parsed slides into a Module and ordered Lessons (4-5 slides each,
 * 2-3 flashcards first then 6-8 questions). Merges sparse groups (< 4 questions)
 * instead of padding with duplicates.
 */
export function buildModuleCurriculum(input: BuildModuleInput): BuiltModuleResult {
  const rng = input.rng ?? createSeededRng(parseInt(stableHash(input.fileName), 36) || 1337);
  const moduleId = `mod_${stableHash(`${input.courseId}|${input.fileName}|${input.order}`)}`;

  const contentSlides = filterContentSlides(input.slides);
  const pool = generateQuestionsFromSlides(moduleId, contentSlides, rng);

  // Bucket flashcards & questions by slide index
  const flashcardsBySlide = new Map<number, Question[]>();
  const questionsBySlide = new Map<number, Question[]>();

  for (const fc of pool.flashcards) {
    const list = flashcardsBySlide.get(fc.sourceSlide) ?? [];
    list.push(fc);
    flashcardsBySlide.set(fc.sourceSlide, list);
  }
  for (const q of pool.questions) {
    const list = questionsBySlide.get(q.sourceSlide) ?? [];
    list.push(q);
    questionsBySlide.set(q.sourceSlide, list);
  }

  // Group slides into chunks of 4-5 slides
  interface SlideGroup {
    startSlide: number;
    endSlide: number;
    title: string;
    flashcards: Question[];
    questions: Question[];
  }

  const rawGroups: SlideGroup[] = [];
  for (let i = 0; i < contentSlides.length; i += SLIDES_PER_LESSON) {
    const slice = contentSlides.slice(i, i + SLIDES_PER_LESSON);
    if (slice.length === 0) continue;
    const firstSlide = slice[0];
    const lastSlide = slice[slice.length - 1];
    if (!firstSlide || !lastSlide) continue;

    const groupFlashcards: Question[] = [];
    const groupQuestions: Question[] = [];

    for (const s of slice) {
      groupFlashcards.push(...(flashcardsBySlide.get(s.index) ?? []));
      groupQuestions.push(...(questionsBySlide.get(s.index) ?? []));
    }

    const heading =
      slice.find((s) => s.title && s.title.trim().length > 0)?.title ??
      `${input.title} (${firstSlide.index}–${lastSlide.index})`;

    rawGroups.push({
      startSlide: firstSlide.index,
      endSlide: lastSlide.index,
      title: heading,
      flashcards: groupFlashcards,
      questions: groupQuestions,
    });
  }

  // Merge sparse groups (< MIN_QUESTIONS_PER_LESSON total) with the next group
  const mergedGroups: SlideGroup[] = [];
  let pending: SlideGroup | null = null;

  for (const group of rawGroups) {
    const current: SlideGroup = pending
      ? {
          startSlide: pending.startSlide,
          endSlide: group.endSlide,
          title: pending.title,
          flashcards: [...pending.flashcards, ...group.flashcards],
          questions: [...pending.questions, ...group.questions],
        }
      : group;

    const totalCount = current.flashcards.length + current.questions.length;
    if (totalCount < MIN_QUESTIONS_PER_LESSON) {
      pending = current;
    } else {
      mergedGroups.push(current);
      pending = null;
    }
  }

  if (pending) {
    const lastMerged = mergedGroups[mergedGroups.length - 1];
    if (lastMerged) {
      lastMerged.endSlide = pending.endSlide;
      lastMerged.flashcards.push(...pending.flashcards);
      lastMerged.questions.push(...pending.questions);
    } else if (pending.flashcards.length + pending.questions.length > 0) {
      mergedGroups.push(pending);
    }
  }

  const lessons: Lesson[] = [];
  let orderCounter = 1;

  for (const group of mergedGroups) {
    const selectedFlashcards = group.flashcards.slice(0, MAX_FLASHCARDS_PER_LESSON);
    const selectedExercises = diversifyQuestions(
      group.questions,
      MAX_EXERCISE_QUESTIONS_PER_LESSON,
      rng,
    );
    const combined = [...selectedFlashcards, ...selectedExercises];
    if (combined.length === 0) continue;

    lessons.push({
      id: `les_${stableHash(`${moduleId}|std|${orderCounter}|${group.startSlide}-${group.endSlide}`)}`,
      moduleId,
      title: group.title,
      slideRange: [group.startSlide, group.endSlide],
      kind: 'standard',
      order: orderCounter,
      questions: combined,
    });
    orderCounter += 1;
  }

  // Single-module course boss every 6 lessons, or every 2 modules
  const totalModulesAfterThis = (input.existingModuleCount ?? 0) + 1;
  const shouldInsertSingleModuleBoss = totalModulesAfterThis === 1 && lessons.length >= 6;
  const shouldInsertMultiModuleBoss = totalModulesAfterThis >= 2 && totalModulesAfterThis % 2 === 0;

  if (shouldInsertSingleModuleBoss || shouldInsertMultiModuleBoss) {
    const bossQuestions = buildBossQuestions(
      lessons.flatMap((l) => l.questions),
      input.mistakeWeights ?? {},
      rng,
    );
    if (bossQuestions.length >= 4) {
      const firstSlide = contentSlides[0]?.index ?? 1;
      const lastSlide = contentSlides[contentSlides.length - 1]?.index ?? input.slides.length;
      lessons.push({
        id: `les_${stableHash(`${moduleId}|boss|${orderCounter}`)}`,
        moduleId,
        title: `${input.title} — Checkpoint`,
        slideRange: [firstSlide, lastSlide],
        kind: 'boss',
        order: orderCounter,
        questions: bossQuestions,
      });
    }
  }

  const module: Module = {
    id: moduleId,
    courseId: input.courseId,
    title: input.title,
    fileName: input.fileName,
    slideCount: input.slides.length,
    order: input.order,
    lessonIds: lessons.map((l) => l.id),
    createdAt: Date.now(),
  };

  return { module, lessons };
}

/**
 * Picks up to `limit` questions ensuring a balanced mix of exercise types.
 */
function diversifyQuestions(questions: readonly Question[], limit: number, rng: RandomFn): Question[] {
  const byType = new Map<Question['type'], Question[]>();
  for (const q of questions) {
    if (q.type === 'flashcard') continue;
    const list = byType.get(q.type) ?? [];
    list.push(q);
    byType.set(q.type, list);
  }

  const queues = Array.from(byType.values()).map((list) => shuffleWithRng(list, rng));
  const result: Question[] = [];
  let cursor = 0;

  while (result.length < limit && queues.some((q) => q.length > 0)) {
    const queue = queues[cursor % queues.length];
    if (queue && queue.length > 0) {
      const next = queue.shift();
      if (next) result.push(next);
    }
    cursor += 1;
  }

  return result;
}

/**
 * Samples 12-15 non-flashcard questions for a Boss checkpoint, weighted toward past mistakes.
 */
export function buildBossQuestions(
  candidateQuestions: readonly Question[],
  mistakeWeights: Record<string, number>,
  rng: RandomFn = createSeededRng(99),
): Question[] {
  const nonFlashcards = candidateQuestions.filter((q) => q.type !== 'flashcard');
  const uniqueMap = new Map<string, Question>();
  for (const q of nonFlashcards) {
    uniqueMap.set(q.id, q);
  }
  const unique = Array.from(uniqueMap.values());
  if (unique.length === 0) return [];

  const targetCount = Math.min(15, Math.max(12, unique.length));
  const sorted = [...unique].sort((a, b) => {
    const wA = mistakeWeights[a.id] ?? 0;
    const wB = mistakeWeights[b.id] ?? 0;
    if (wB !== wA) return wB - wA;
    return rng() - 0.5;
  });

  return sorted.slice(0, Math.min(targetCount, sorted.length));
}

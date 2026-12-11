import type {
  FillBlankQuestion,
  FlashcardQuestion,
  MatchingQuestion,
  McqQuestion,
  OrderingQuestion,
  Question,
  Slide,
  TrueFalseQuestion,
} from '@/types/curriculum';
import { detectLanguage, normalizeLine, stableHash } from '@/core/parsing/normalize';
import { filterContentSlides } from '@/core/parsing/slideFilter';
import { createSeededRng, shuffleWithRng, type RandomFn } from './rng';

// Exact regexes specified in AGENTS.md Section 7.1
const COLON_OR_DASH_DEF_REGEX =
  /^([\p{L}\p{M}\p{N} ()/-]{2,40}?)(?:\s*:\s*|\s+[-–—]\s+)(.{15,200})$/u;
const EN_VERB_DEF_REGEX =
  /^([\p{L}\p{N} ()/-]{2,40}?)\s+(?:is defined as|refers to|means|is an?|are)\s+(.{15,200})$/iu;
const AR_VERB_DEF_REGEX =
  /^([\p{Script=Arabic}\p{M} ]{2,40}?)\s+(?:هو|هي|يعرف بأنه|يعرف بأنها|يُعرَّف بأنه|يُعرَّف بأنها)\s+(.{15,200})$/u;

const ORDERING_TITLE_REGEX = /\b(?:steps|process|phases|lifecycle|workflow|stages)\b|(?:خطوات|مراحل|دورة حياة)/i;
const NUMBERED_BULLET_REGEX = /^(?:(?:\d{1,2}|[٠-٩]{1,2})[.)\-:]\s+|(?:step|phase|stage)\s+\d+[:.\s-]+)/i;

const FILLER_TERMS = new Set([
  'this',
  'it',
  'there',
  'that',
  'these',
  'those',
  'they',
  'we',
  'you',
  'here',
  'note',
  'notes',
  'example',
  'examples',
  'summary',
  'overview',
  'هذا',
  'هذه',
  'وهو',
  'وهي',
  'هو',
  'هي',
  'ذلك',
  'تلك',
  'هنا',
  'ملاحظة',
  'مثال',
  'ملخص',
]);

export interface ExtractedDefinition {
  term: string;
  definition: string;
  language: 'ar' | 'en';
  slideIndex: number;
  slideTitleGroup: string;
  rawLine: string;
}

export interface GeneratedQuestionPool {
  flashcards: FlashcardQuestion[];
  questions: Question[];
}

function isValidTerm(term: string): boolean {
  const clean = normalizeLine(term);
  if (clean.length < 2 || clean.length > 40) return false;
  const lower = clean.toLowerCase();
  if (FILLER_TERMS.has(lower)) return false;
  const firstWord = lower.split(/\s+/)[0] ?? '';
  if (FILLER_TERMS.has(firstWord) && clean.split(/\s+/).length <= 2) return false;
  if (/^\d+$/.test(clean)) return false;
  return true;
}

function isValidFragment(text: string): boolean {
  const clean = normalizeLine(text);
  if (clean.length < 15) return false;
  // Reject bare URLs or file paths
  if (/^https?:\/\//i.test(clean)) return false;
  return true;
}

export function extractDefinitionFromLine(
  line: string,
  slideIndex: number,
  slideTitle: string | null,
): ExtractedDefinition | null {
  const clean = normalizeLine(line);
  if (!clean) return null;

  const match =
    clean.match(COLON_OR_DASH_DEF_REGEX) ??
    clean.match(AR_VERB_DEF_REGEX) ??
    clean.match(EN_VERB_DEF_REGEX);

  if (!match) return null;
  const rawTerm = match[1]?.trim() ?? '';
  const rawDef = match[2]?.trim() ?? '';

  if (!isValidTerm(rawTerm) || !isValidFragment(rawDef)) return null;

  // Reject if definition simply repeats the term verbatim
  if (rawDef.toLowerCase() === rawTerm.toLowerCase()) return null;

  const language = detectLanguage(`${rawTerm} ${rawDef}`);
  return {
    term: rawTerm,
    definition: rawDef,
    language,
    slideIndex,
    slideTitleGroup: (slideTitle ?? 'general').toLowerCase(),
    rawLine: clean,
  };
}

function makeQuestionId(moduleId: string, sourceText: string, type: Question['type']): string {
  return `q_${stableHash(`${moduleId}|${type}|${sourceText}`)}`;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function promptRevealsAnswer(prompt: string, answer: string): boolean {
  const normPrompt = prompt.toLowerCase().trim();
  const normAnswer = answer.toLowerCase().trim();
  if (normAnswer.length < 3) return false;
  return normPrompt.includes(normAnswer);
}

/**
 * Deterministic, pure question generator from Slide[].
 * Inject `rng` for reproducible unit tests.
 */
export function generateQuestionsFromSlides(
  moduleId: string,
  rawSlides: readonly Slide[],
  rng: RandomFn = createSeededRng(42),
): GeneratedQuestionPool {
  const slides = filterContentSlides(rawSlides);
  const definitions: ExtractedDefinition[] = [];
  const slideDefinitionsMap = new Map<number, ExtractedDefinition[]>();

  // 1. Extract all definitions across slides
  for (const slide of slides) {
    const slideDefs: ExtractedDefinition[] = [];
    const seenTerms = new Set<string>();

    for (const bullet of slide.bullets) {
      const def = extractDefinitionFromLine(bullet.text, slide.index, slide.title);
      if (def && !seenTerms.has(def.term.toLowerCase())) {
        seenTerms.add(def.term.toLowerCase());
        definitions.push(def);
        slideDefs.push(def);
      }
    }

    if (slideDefs.length > 0) {
      slideDefinitionsMap.set(slide.index, slideDefs);
    }
  }

  const flashcards: FlashcardQuestion[] = [];
  const questions: Question[] = [];
  const seenIds = new Set<string>();
  const seenPrompts = new Set<string>();

  const addQuestion = (q: Question, isFlashcard = false): void => {
    if (seenIds.has(q.id)) return;
    const promptKey = `${q.type}:${q.prompt.toLowerCase()}`;
    if (seenPrompts.has(promptKey)) return;
    seenIds.add(q.id);
    seenPrompts.add(promptKey);
    if (isFlashcard && q.type === 'flashcard') {
      flashcards.push(q);
    } else {
      questions.push(q);
    }
  };

  // 2. Definitions -> flashcard, mcq, fill_blank
  for (const def of definitions) {
    const isAr = def.language === 'ar';

    // Flashcard
    const fc: FlashcardQuestion = {
      id: makeQuestionId(moduleId, `${def.term}:${def.definition}`, 'flashcard'),
      type: 'flashcard',
      prompt: def.term,
      term: def.term,
      definition: def.definition,
      explanation: def.rawLine,
      sourceSlide: def.slideIndex,
    };
    addQuestion(fc, true);

    // Same-language distinct distractors from the module
    const sameLangDefs = definitions.filter(
      (other) =>
        other.language === def.language &&
        other.term.toLowerCase() !== def.term.toLowerCase() &&
        other.definition.toLowerCase() !== def.definition.toLowerCase(),
    );

    // MCQ (requires 3 distinct distractors)
    if (sameLangDefs.length >= 3) {
      const picked = shuffleWithRng(sameLangDefs, rng).slice(0, 3);
      const rawOptions = [def.definition, ...picked.map((p) => p.definition)];
      const shuffled = shuffleWithRng(rawOptions, rng);
      const answerIndex = shuffled.indexOf(def.definition);
      const prompt = isAr
        ? `ما هو الوصف الأدق لمصطلح «${def.term}»؟`
        : `Which best describes "${def.term}"?`;

      if (answerIndex >= 0 && !promptRevealsAnswer(prompt, def.definition)) {
        const mcq: McqQuestion = {
          id: makeQuestionId(moduleId, `${def.term}=>${def.definition}`, 'mcq'),
          type: 'mcq',
          prompt,
          options: shuffled,
          answer: answerIndex,
          explanation: `${def.term}: ${def.definition}`,
          sourceSlide: def.slideIndex,
        };
        addQuestion(mcq);
      }
    }

    // Fill-in-the-blank (requires 3 distinct distractor terms)
    if (sameLangDefs.length >= 3) {
      const pickedTerms = shuffleWithRng(sameLangDefs, rng)
        .map((d) => d.term)
        .filter((t, i, arr) => arr.indexOf(t) === i)
        .slice(0, 3);

      if (pickedTerms.length === 3) {
        const options = shuffleWithRng([def.term, ...pickedTerms], rng);
        const prompt = isAr
          ? `______ : ${def.definition}`
          : `______ — ${def.definition}`;

        if (!promptRevealsAnswer(prompt, def.term)) {
          const fillBlank: FillBlankQuestion = {
            id: makeQuestionId(moduleId, `fb:${def.term}:${def.definition}`, 'fill_blank'),
            type: 'fill_blank',
            prompt,
            options,
            answer: def.term,
            explanation: `${def.term}: ${def.definition}`,
            sourceSlide: def.slideIndex,
          };
          addQuestion(fillBlank);
        }
      }
    }
  }

  // 3. Lists -> matching (3-5 Term: Description bullets on a slide -> max 4 pairs)
  for (const [slideIndex, slideDefs] of slideDefinitionsMap.entries()) {
    if (slideDefs.length >= 3) {
      const pairs = slideDefs.slice(0, 4).map((d) => ({
        term: d.term,
        definition: d.definition,
      }));
      const lang = slideDefs[0]?.language ?? 'en';
      const matching: MatchingQuestion = {
        id: makeQuestionId(
          moduleId,
          pairs.map((p) => p.term).join('|'),
          'matching',
        ),
        type: 'matching',
        prompt: lang === 'ar' ? 'طابق كل مصطلح بتعريفه الصحيح' : 'Match each term with its definition',
        pairs,
        explanation: pairs.map((p) => `${p.term}: ${p.definition}`).join(' • '),
        sourceSlide: slideIndex,
      };
      addQuestion(matching);
    }
  }

  // 4. Lists -> ordering (title contains Steps/Process/Phases/Lifecycle/خطوات/مراحل or numbered bullets, 3-6 items)
  for (const slide of slides) {
    const titleMatches = slide.title ? ORDERING_TITLE_REGEX.test(slide.title) : false;
    const numberedBullets = slide.bullets.filter((b) => NUMBERED_BULLET_REGEX.test(b.text));
    const isNumberedList = numberedBullets.length >= 3;

    if (titleMatches || isNumberedList) {
      const rawItems = (isNumberedList ? numberedBullets : slide.bullets)
        .map((b) => normalizeLine(b.text.replace(NUMBERED_BULLET_REGEX, '')))
        .filter((t) => t.length >= 4 && t.length <= 120);

      const uniqueItems = Array.from(new Set(rawItems)).slice(0, 6);
      if (uniqueItems.length >= 3) {
        const lang = detectLanguage(`${slide.title ?? ''} ${uniqueItems.join(' ')}`);
        const prompt = slide.title
          ? lang === 'ar'
            ? `رتّب الخطوات التالية بالترتيب الصحيح: ${slide.title}`
            : `Put these in the correct order: ${slide.title}`
          : lang === 'ar'
            ? 'رتّب الخطوات التالية بالترتيب الصحيح'
            : 'Put the following steps in the correct order';

        const ordering: OrderingQuestion = {
          id: makeQuestionId(moduleId, uniqueItems.join('>'), 'ordering'),
          type: 'ordering',
          prompt,
          items: uniqueItems,
          explanation: uniqueItems.map((item, idx) => `${idx + 1}. ${item}`).join(' → '),
          sourceSlide: slide.index,
        };
        addQuestion(ordering);
      }
    }
  }

  // 5. True / False (balanced 50/50 split: half TRUE, half realistically FALSE)
  interface TfSource {
    trueStatement: string;
    falseStatement: string | null;
    slideIndex: number;
  }

  const tfSources: TfSource[] = [];
  const seenTfStrings = new Set<string>();

  // 5a. Build T/F candidates from extracted definitions (highest quality & always falsifiable when >= 2 definitions exist)
  for (const def of definitions) {
    const isAr = def.language === 'ar';
    const trueStatement = isAr
      ? `${def.term}: ${def.definition}`
      : `${def.term}: ${def.definition}`;

    if (trueStatement.length < 25 || trueStatement.length > 180) continue;
    if (seenTfStrings.has(trueStatement.toLowerCase())) continue;
    seenTfStrings.add(trueStatement.toLowerCase());

    // Swap term with a different term of the same language from another slide (or same module)
    const otherSlideTerms = definitions.filter(
      (other) =>
        other.language === def.language &&
        other.term.toLowerCase() !== def.term.toLowerCase() &&
        other.slideIndex !== def.slideIndex,
    );
    const sameModuleTerms =
      otherSlideTerms.length > 0
        ? otherSlideTerms
        : definitions.filter(
            (other) =>
              other.language === def.language &&
              other.term.toLowerCase() !== def.term.toLowerCase(),
          );

    let falseStatement: string | null = null;
    if (sameModuleTerms.length > 0) {
      const replacement = sameModuleTerms[Math.floor(rng() * sameModuleTerms.length)];
      if (replacement) {
        falseStatement = `${replacement.term}: ${def.definition}`;
      }
    }

    tfSources.push({
      trueStatement,
      falseStatement,
      slideIndex: def.slideIndex,
    });
  }

  // 5b. Also include factual bullet sentences (40-140 chars, never slide titles alone)
  for (const slide of slides) {
    for (const bullet of slide.bullets) {
      const text = normalizeLine(bullet.text);
      if (text.length < 40 || text.length > 140 || text.endsWith('?')) continue;
      if (seenTfStrings.has(text.toLowerCase())) continue;
      seenTfStrings.add(text.toLowerCase());

      const lang = detectLanguage(text);
      const matchingDef = definitions.find(
        (d) => d.language === lang && text.includes(d.term),
      );
      let falseStatement: string | null = null;

      if (matchingDef) {
        const replacements = definitions.filter(
          (d) =>
            d.language === lang &&
            d.term.toLowerCase() !== matchingDef.term.toLowerCase(),
        );
        if (replacements.length > 0) {
          const picked = replacements[Math.floor(rng() * replacements.length)];
          if (picked) {
            const mutated = text.replace(
              new RegExp(escapeRegExp(matchingDef.term)),
              picked.term,
            );
            if (mutated !== text) {
              falseStatement = mutated;
            }
          }
        }
      }

      tfSources.push({
        trueStatement: text,
        falseStatement,
        slideIndex: slide.index,
      });
    }
  }

  // Enforce strict 50/50 balance: assign FALSE to half of falsifiable items, TRUE to the rest
  const shuffledTf = shuffleWithRng(tfSources, rng);
  const targetFalseCount = Math.floor(shuffledTf.length / 2);
  let falseAssigned = 0;

  // First pass: mark which indices become FALSE
  const isFalseIndex = new Set<number>();
  for (let i = 0; i < shuffledTf.length && falseAssigned < targetFalseCount; i += 1) {
    if (shuffledTf[i]?.falseStatement) {
      isFalseIndex.add(i);
      falseAssigned += 1;
    }
  }

  // Build final T/F list and shuffle again so TRUE and FALSE are mixed randomly
  const generatedTf: TrueFalseQuestion[] = [];
  for (let i = 0; i < shuffledTf.length; i += 1) {
    const src = shuffledTf[i];
    if (!src) continue;
    const makeFalse = isFalseIndex.has(i) && src.falseStatement !== null;
    const statement = makeFalse ? (src.falseStatement as string) : src.trueStatement;
    const answer = !makeFalse;

    generatedTf.push({
      id: makeQuestionId(moduleId, `${answer ? 'T' : 'F'}:${statement}`, 'true_false'),
      type: 'true_false',
      prompt: statement,
      answer,
      explanation: src.trueStatement,
      sourceSlide: src.slideIndex,
    });
  }

  for (const tf of shuffleWithRng(generatedTf, rng)) {
    addQuestion(tf);
  }

  return { flashcards, questions };
}

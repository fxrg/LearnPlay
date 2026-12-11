import { describe, expect, it } from 'vitest';
import type { Slide } from '@/types/curriculum';
import {
  extractDefinitionFromLine,
  generateQuestionsFromSlides,
} from '@/core/generation/patternMatcher';
import { buildModuleCurriculum } from '@/core/generation/curriculumBuilder';
import { createSeededRng } from '@/core/generation/rng';

describe('Deterministic pattern matcher', () => {
  it('extracts EN and AR definitions while preserving hyphenated terms and rejecting fillers', () => {
    const hyphen = extractDefinitionFromLine(
      'Client-Server – an architecture splitting tasks between providers and requesters',
      1,
      'Architecture',
    );
    expect(hyphen?.term).toBe('Client-Server');
    expect(hyphen?.language).toBe('en');

    const arDef = extractDefinitionFromLine(
      'الموجّه هو جهاز شبكي يختار أفضل مسار لتوجيه حزم البيانات بين الشبكات',
      1,
      'الشبكات',
    );
    expect(arDef?.term).toBe('الموجّه');
    expect(arDef?.language).toBe('ar');

    const fillerEn = extractDefinitionFromLine(
      'This: is not a valid term definition because it starts with a pronoun',
      1,
      'Intro',
    );
    expect(fillerEn).toBeNull();

    const fillerAr = extractDefinitionFromLine(
      'هذا هو مثال عام لا يجب استخراجه كمصطلح علمي مستقل',
      1,
      'مقدمة',
    );
    expect(fillerAr).toBeNull();
  });

  it('generates flashcards, MCQ, fill_blank, matching, ordering, and true_false reproducibly', () => {
    const slides: Slide[] = [
      {
        index: 1,
        title: 'Core Concepts',
        bullets: [
          { text: 'Process: an executing program with its own isolated address space', level: 0 },
          { text: 'Thread: the smallest unit of CPU execution inside a parent process', level: 0 },
          { text: 'Mutex: a mutual exclusion lock protecting a shared critical section', level: 0 },
          { text: 'Deadlock: a permanent stall caused by circular waiting for resources', level: 0 },
        ],
        boldTerms: ['Process', 'Thread', 'Mutex', 'Deadlock'],
        notes: null,
      },
      {
        index: 2,
        title: 'Boot Process Steps',
        bullets: [
          { text: '1. Power-on self test checks attached hardware components', level: 0 },
          { text: '2. Bootloader locates and loads the operating system kernel', level: 0 },
          { text: '3. Kernel initializes device drivers and mounts the root filesystem', level: 0 },
        ],
        boldTerms: [],
        notes: null,
      },
    ];

    const run1 = generateQuestionsFromSlides('mod_1', slides, createSeededRng(42));
    const run2 = generateQuestionsFromSlides('mod_1', slides, createSeededRng(42));

    expect(run1).toEqual(run2);
    expect(run1.flashcards).toHaveLength(4);

    const types = new Set(run1.questions.map((q) => q.type));
    expect(types.has('mcq')).toBe(true);
    expect(types.has('fill_blank')).toBe(true);
    expect(types.has('matching')).toBe(true);
    expect(types.has('ordering')).toBe(true);
    expect(types.has('true_false')).toBe(true);

    // Verify 50/50 True/False balance
    const tfQuestions = run1.questions.filter((q) => q.type === 'true_false');
    const trueCount = tfQuestions.filter((q) => q.answer === true).length;
    const falseCount = tfQuestions.filter((q) => q.answer === false).length;
    expect(trueCount).toBeGreaterThan(0);
    expect(falseCount).toBeGreaterThan(0);
    expect(Math.abs(trueCount - falseCount)).toBeLessThanOrEqual(1);
  });

  it('builds a module curriculum and adds a Boss checkpoint on the 2nd module', () => {
    const slides: Slide[] = [
      {
        index: 1,
        title: 'Networking',
        bullets: [
          { text: 'DNS: distributed directory mapping domain names to IP addresses', level: 0 },
          { text: 'HTTP: application layer protocol for transferring hypermedia web documents', level: 0 },
          { text: 'TCP: connection-oriented transport protocol guaranteeing ordered delivery', level: 0 },
          { text: 'UDP: connectionless transport protocol optimized for low-latency datagrams', level: 0 },
        ],
        boldTerms: [],
        notes: null,
      },
    ];

    const res = buildModuleCurriculum({
      courseId: 'c1',
      title: 'Lecture 2',
      fileName: 'lec2.pdf',
      slides,
      order: 2,
      existingModuleCount: 1,
      rng: createSeededRng(7),
    });

    expect(res.lessons.some((l) => l.kind === 'standard')).toBe(true);
    expect(res.lessons.some((l) => l.kind === 'boss')).toBe(true);
  });
});

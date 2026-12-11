# AGENTS.md — SlideQuest (working title)

Engineering spec for AI coding agents. Visual and UX rules live in [`DESIGN.md`](./DESIGN.md). Read both before writing code. If they conflict, this file wins for behavior and `DESIGN.md` wins for appearance.

## 1. Product

A bilingual (AR/EN) PWA that turns university lecture slides (`.pdf`, `.pptx`) into short gamified lessons.

### Non-negotiables

1. **Client-side processing, no AI.** Parsing and question generation run in the browser with deterministic rules. No LLM calls, no processing server.
2. **Raw files never leave the device.** Firebase Authentication manages accounts. Firestore stores progress, review state and preferences only; courses, lessons and parsed slide text stay in IndexedDB. Deliberate course sharing uses a compressed URL fragment, not Firestore.
3. **Offline first.** Everything except sign-in and sync works offline. Guest mode works with no account.
4. **RTL and LTR are both first class.**

## 2. Stack

| Area | Choice |
|---|---|
| Core | React 18+, TypeScript (`strict`), Vite |
| Styling | Tailwind CSS 3.4 |
| State | `zustand` (session and UI state only) |
| Parsing | `pdfjs-dist`, `jszip` + `DOMParser`, run in a Web Worker where possible (`DOMParser` is main-thread only) |
| Storage | `idb` (IndexedDB), Firebase Auth, Cloud Firestore |
| PWA | `vite-plugin-pwa` |
| Feedback | `lottie-react`, `canvas-confetti`, `howler` |
| Icons | `lucide-react`, stroke width 2.5 |
| i18n | `i18next`, `react-i18next`, `i18next-browser-languagedetector` |
| Testing | `vitest`, Testing Library, Playwright |

Do not add a dependency without stating why.

## 3. Directory structure

```
src/
  app/            # router, providers, error boundaries
  pages/          # DashboardMapPage, LessonArenaPage, UploadPage, SummaryPage
  components/
    ui/           # PressButton, ProgressBar, Sheet, Toast
    hud/          # TopHUD, CourseSwitcher
    map/          # LessonCard, ModuleHeader, BossCard
    questions/    # MCQView, MatchingView, OrderingView, TrueFalseView, FillBlankView, FlashcardView
    mascot/
  core/           # pure logic: no React, no Firebase
    parsing/      # pdfParser, pptxParser, normalize
    generation/   # patternMatcher, curriculumBuilder
    game/         # hearts, combo, streak, review
  services/       # firebase, idb, sync
  stores/
  types/          # curriculum.ts, progress.ts
  i18n/           # ar.json, en.json
  assets/         # lottie/, sounds/
tests/fixtures/   # small AR, EN and mixed PDF/PPTX files
```

## 4. Data models (`src/types/`)

```ts
export interface Slide {
  index: number;            // 1-based, presentation order
  title: string | null;
  bullets: { text: string; level: number }[];
  boldTerms: string[];
  notes: string | null;
}

interface BaseQuestion {
  id: string;               // stable hash of module + source text + type
  prompt: string;
  explanation: string;
  sourceSlide: number;
}

export type Question = BaseQuestion &
  (
    | { type: 'flashcard'; term: string; definition: string }
    | { type: 'mcq'; options: string[]; answer: number }
    | { type: 'fill_blank'; options: string[]; answer: string }
    | { type: 'true_false'; answer: boolean }
    | { type: 'matching'; pairs: { term: string; definition: string }[] }
    | { type: 'ordering'; items: string[] }   // stored in correct order
  );

export interface Course  { id: string; code: string; name: string; createdAt: number; moduleIds: string[] }
export interface Module  { id: string; title: string; order: number; lessonIds: string[] }
export interface Lesson  { id: string; kind: 'standard' | 'boss'; order: number; questions: Question[] }

export interface UserProgress {
  xp: number;
  gems: number;
  hearts: number;
  heartsUpdatedAt: number;
  dailyStreak: number;
  lastActiveDate: string;   // local YYYY-MM-DD
  completedLessons: Record<string, number>;                 // lessonId -> completedAt
  review: Record<string, { box: 1 | 2 | 3 | 4 | 5; dueAt: number }>;
}
```

One uploaded file is one **module**. A course holds many modules.

## 5. Firestore

```
users/{uid}                                   # UserProgress, lang, theme
users/{uid}/review/{moduleId}                 # Review state only; no question or slide content
```

- Courses, modules, lessons and parsed slide text are stored locally in IndexedDB, never in Firestore.
- Review documents contain question IDs and Leitner state only; they do not contain question text.
- Batch-sync progress at sign-in and lesson end. Never write per answer.
- Security rules ship with the first commit:

```
match /users/{uid} {
  allow read, write: if request.auth != null && request.auth.uid == uid;
}
match /users/{uid}/review/{moduleId} {
  allow read, write: if request.auth != null && request.auth.uid == uid;
}
```

- Sync merge: union of `completedLessons` (earliest timestamp); max of `xp`; for each review item the most recently updated wins. `gems` and `hearts` follow the latest write.

## 6. Parsing (`core/parsing`)

All parsers return `Slide[]`. Apply Unicode `NFKC` normalization and collapse whitespace.

**PDF**
- Group text items into lines by Y (`transform[5]`) with a small tolerance, not exact equality.
- Font size comes from `item.height` (or `Math.hypot(transform[2], transform[3])`).
- PDF origin is bottom-left. The title is the largest text in the top 25% of the page.
- Drop lines repeated on more than 70% of pages (only for files with 4+ pages), and bare page numbers.
- Verify Arabic reading order against fixtures. Extraction can reorder or split words.

**PPTX**
- Take slide order from `ppt/presentation.xml` (`p:sldIdLst`) and its relationships, **not** from file names.
- Title: shapes with `p:ph type="title"` or `ctrTitle`.
- Body: `a:p` paragraphs, indent from `a:pPr@lvl`. Join all `a:t` runs.
- Bold terms: `a:rPr b="1"`.
- Notes: resolve each slide's notes relationship.

**Errors** (toast with a next step, never a blank screen)
- No extractable text: "This file looks scanned. Upload a text-based PDF."
- Legacy `.ppt`, encrypted or corrupt file: say which, and how to re-export.
- Limits: 50 MB, 300 pages.

## 7. Question generation (`core/generation`)

Pure functions with an injected random generator, so tests are reproducible.

### 7.1 Definitions → `flashcard`, `mcq`, `fill_blank`

Apply to each line, using the `u` flag:

```ts
// "Term: definition" or "Term – definition" (dash needs spaces, so "Client-Server" stays whole)
/^([\p{L}\p{M}\p{N} ()\/-]{2,40}?)(?:\s*:\s*|\s+[-–—]\s+)(.{15,200})$/u
// English verbs
/^([\p{L}\p{N} ()\/-]{2,40}?)\s+(?:is defined as|refers to|means|is an?|are)\s+(.{15,200})$/iu
// Arabic verbs (whitespace required, so "هو" never matches inside a word)
/^([\p{Script=Arabic}\p{M} ]{2,40}?)\s+(?:هو|هي|يعرف بأنه|يعرف بأنها|يُعرَّف بأنه|يُعرَّف بأنها)\s+(.{15,200})$/u
```

- Reject terms that are pronouns or fillers (`this`, `it`, `there`, `هذا`, `وهو`).
- MCQ distractors: 3 distinct definitions from the same module and language. If fewer exist, do not generate the MCQ.

### 7.2 Lists → `matching`, `ordering`

- 3–5 `Term: Description` bullets → one matching exercise using all of them (max 4 pairs).
- Ordering only when the title contains Steps, Process, Phases, Lifecycle, خطوات, مراحل, or bullets are numbered. 3–6 items.

### 7.3 `true_false`

- Source: factual sentences of 40–140 characters.
- Half stay intact (`true`). Half get one term replaced (`false`).
- Mutate only if the original term appears literally and the replacement is a different term of the same language and slide-title group. Otherwise keep the sentence true or skip it.
- Keep the original sentence in `explanation`.

### 7.4 Quality gate

Discard duplicates, prompts that reveal their own answer, and fragments. Let the user report or delete a bad question.

## 8. Curriculum (`curriculumBuilder`)

- A lesson covers 4–5 slides: 2–3 flashcards first, then 6–8 questions.
- If a group yields fewer than 4 questions, merge it with the next group. Never pad with duplicates.
- Boss checkpoint: after every 2 modules. For a single-module course, after every 6 lessons. It samples 12–15 questions from everything since the previous boss, weighted toward past mistakes.

## 9. Game rules

Keep every number in `core/game/config.ts`.

| Rule | Value |
|---|---|
| Hearts | Max 5, wrong answer −1, +1 every 4 hours |
| At 0 hearts | Pause lesson (keep queue). Refill for 50 gems, or finish a 5-card practice round for +1 |
| XP | 10 per first-try correct answer, 5 on retry |
| Gems | 5 per completed lesson, 20 per boss |
| Combo | Counter shows from 3, ×2 XP from 5, resets on a wrong answer |
| Daily streak | At least one completed lesson per local calendar day |
| Mistakes | Wrong question goes to the end of the queue. Lesson ends when all are correct |
| Review | Leitner boxes with intervals of 1, 2, 4, 7, 14 days. Correct moves up one box, wrong returns to box 1 |

Flashcards cost no hearts. Offline hearts rely on device time, which is acceptable for a study app.

## 10. PWA

- Manifest: `display: standalone`, `orientation: portrait`, colors from `DESIGN.md`.
- Precache the app shell, fonts, sounds and Lottie files.
- Viewport: `width=device-width, initial-scale=1, viewport-fit=cover`. Do **not** disable zoom.
- Prompt the user before applying a new service worker. Never reload mid-lesson.

## 11. Coding standards

- Logical Tailwind utilities only: `ms-* me-* ps-* pe-* start-* end-* text-start text-end border-s border-e`. No `ml/mr/pl/pr/left/right`. Enforce with a lint rule.
- `dir="auto"` on every element that renders slide content.
- All UI strings come from `i18n/`. Use ICU-style plurals for Arabic.
- Touch targets at least 48px. Full keyboard support, visible focus, `prefers-reduced-motion` respected.
- No `any`. `core/` never imports from React or Firebase.
- Render slide text as text. Never `dangerouslySetInnerHTML`.
- Firebase config comes from env variables. No secrets in the repo.

## 12. Build order

1. Parsers and fixtures
2. Question generation and curriculum builder, with tests
3. Lesson arena with local storage only
4. Map, HUD, game rules
5. PWA and offline
6. Firebase auth and sync

## 13. Definition of done

`tsc`, lint and tests pass; the feature is checked in AR and EN, light and dark, at 360px width, and offline.

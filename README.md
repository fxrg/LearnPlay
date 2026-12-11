<div align="center">
  <img src="./public/icon.svg" alt="LearnPlay logo" width="96" />
  <h1>LearnPlay</h1>
  <p><strong>Turn boring lecture slides into a Duolingo-style study game.</strong></p>
  <p dir="rtl"><strong>حوّل شرائح محاضراتك المملة إلى لعبة مذاكرة تفاعلية.</strong></p>
  <p>
    Drop in a <strong>PDF</strong> or <strong>PowerPoint</strong> lecture and get short, playable lessons —
    flashcards, quizzes, streaks, hearts, and spaced review.
    <br />
    <strong>100% in your browser. No uploads. No AI service. No account needed. Works offline.</strong>
  </p>
  <p>
    <a href="https://fxrg.github.io/LearnPlay/"><strong>▶ Try the live demo</strong></a>
    &nbsp;·&nbsp;
    <a href="./assets/promo-learnplay-en.mp4"><strong>🎬 Watch the promo (EN)</strong></a>
    &nbsp;·&nbsp;
    <a href="./assets/promo-learnplay-ar.mp4"><strong>🎬 شاهد الإعلان (AR)</strong></a>
  </p>
  <p>
    <strong>Arabic · English (RTL/LTR)</strong>
    &nbsp;|&nbsp;
    <strong>Offline-first · Installable PWA</strong>
  </p>
</div>

<div align="center">

[![GitHub stars](https://img.shields.io/github/stars/fxrg/LearnPlay?style=for-the-badge&logo=github)](https://github.com/fxrg/LearnPlay/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/fxrg/LearnPlay?style=for-the-badge&logo=github)](https://github.com/fxrg/LearnPlay/network/members)
[![Last commit](https://img.shields.io/github/last-commit/fxrg/LearnPlay?style=for-the-badge&logo=git)](https://github.com/fxrg/LearnPlay/commits)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Offline--first-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](./LICENSE)

</div>

[العربية](#العربية) · [English](#english) · [Live demo](https://fxrg.github.io/LearnPlay/) · [Contributing](./CONTRIBUTING.md)

## Why LearnPlay?

Most "AI quiz generators" want you to upload your lectures to their server, create an account, and pay for credits. LearnPlay does the opposite:

|  | LearnPlay | Typical AI quiz tools |
| --- | --- | --- |
| Your lecture files | **Never leave your device** — parsed locally in the browser | Uploaded to a third-party server |
| Cost | **Free**, no credits, no subscription | Freemium / paywalled |
| Account | **Not required** — guest mode, optional Google sync | Usually required |
| Internet | **Works fully offline** as an installable PWA | Online only |
| Question generation | **Deterministic rules** — instant, predictable, no hallucinations | AI-generated, variable quality |
| Languages | **Arabic + English**, full RTL/LTR | English-first, Arabic as an afterthought |

## How it works

1. **Upload** a text-based PDF or PPTX lecture (up to 50 MB / 300 pages).
2. **Preview** the lessons and questions generated from your slides — edit the course structure before saving.
3. **Play** through short lessons on a course map, earn XP, keep your streak, and let spaced review bring back what you're about to forget.

## Features

- 📄 **PDF & PPTX import** — parsing and question generation happen entirely client-side (PDF.js + JSZip)
- 🎮 **6 question types** — flashcards, multiple choice, fill-in-the-blank, true/false, matching, and ordering
- 🗺️ **Course map** — modules, lesson nodes, boss/exam arena, XP, gems, hearts, combos, and streaks
- 🧠 **Spaced review** — Leitner-style scheduling resurfaces questions before you forget them
- 🌍 **Bilingual** — Arabic and English with proper RTL/LTR layouts
- 📴 **Offline-first PWA** — install it, study anywhere, get prompted before updates apply
- 🔒 **Private by design** — slides and questions stay in local IndexedDB; optional Firebase sync covers progress only
- 🔗 **Shareable courses** — send a course to a classmate as a compressed link, no server involved

## 🎬 Promo videos

- 🇬🇧 [Watch the English promo](./assets/promo-learnplay-en.mp4)
- 🇸🇦 [شاهد الإعلان بالعربي](./assets/promo-learnplay-ar.mp4)

---

## العربية

LearnPlay تطبيق مذاكرة يحوّل ملفات المحاضرات (PDF وPowerPoint) إلى دروس قصيرة وتفاعلية بأسلوب الألعاب. استخراج النصوص وتوليد الأسئلة يتمان **داخل متصفحك بالكامل** — دون رفع ملفاتك لأي خادم، ودون ذكاء اصطناعي، ودون حساب إجباري.

**جرّبه الآن:** [fxrg.github.io/LearnPlay](https://fxrg.github.io/LearnPlay/) · [شاهد الإعلان](./assets/promo-learnplay-ar.mp4)

### المميزات

- رفع ملفات PDF وPPTX، معاينة الأسئلة الناتجة، ثم حفظها ضمن مواد ووحدات على خريطة دروس.
- ستة أنواع من التمارين: بطاقات تعليمية، اختيار من متعدد، أكمل الفراغ، صح أو خطأ، توصيل، وترتيب.
- نقاط خبرة وسلاسل أيام وقلوب ومراجعة متباعدة بأسلوب Leitner.
- واجهة عربية وإنجليزية تدعم RTL وLTR.
- وضع ضيف والعمل دون اتصال؛ تسجيل Google ومزامنة Firebase اختياريان.
- تطبيق PWA قابل للتثبيت، ويطلب موافقتك قبل تطبيق التحديث.

### الخصوصية والبيانات

- ملفات PDF وPPTX الأصلية تُعالج في المتصفح ولا تُرفع أبداً.
- المواد والنصوص المستخرجة والأسئلة تُحفظ محليًا في IndexedDB.
- Firebase Authentication للحسابات؛ وFirestore للتقدم والإعدادات وحالة المراجعة فقط.
- المزامنة عند تسجيل الدخول وإنهاء الدرس، وليس بعد كل إجابة.
- عند اختيار **مشاركة**، يُنشأ رابط مضغوط يحتوي على بيانات المادة ليستوردها المستلم. لا تشارك موادًا لا تملك صلاحية مشاركتها.

### التشغيل

المتطلبات: Node.js 20 LTS وnpm.

```bash
npm install
cp .env.example .env.local   # Windows PowerShell: Copy-Item .env.example .env.local
npm run dev
```

يمكن ترك إعدادات Firebase فارغة لاستخدام التطبيق كضيف. إعداد Firebase الاختياري موضّح في [القسم الإنجليزي](#configure-firebase-optional).

يدعم التطبيق ملفات `.pdf` و`.pptx` بحد أقصى 50 MB، وPDF بحد أقصى 300 صفحة. لا يدعم ملفات `.ppt` القديمة أو ملفات PDF المصورة التي لا تحتوي على نص قابل للاستخراج.

---

## English

## Privacy and data

| Data | Where it is kept |
| --- | --- |
| Original PDF/PPTX files | Processed in the browser; not uploaded |
| Courses, parsed slide text, lessons, and questions | Local IndexedDB |
| Account | Firebase Authentication |
| Progress, preferences, and question review state | Cloud Firestore, when signed in |

Firestore stores progress and review identifiers/state—not slide text, question text, or uploaded files. Progress sync runs at sign-in and lesson completion, not after every answer.

**Sharing is separate from sync:** choosing Share creates a compressed URL fragment containing the course bundle. Anyone you send that link to can import its content, so only share material you have permission to share.

## Get started

### Requirements

- Node.js 20 LTS (Node.js 18+ is supported by the current Vite toolchain)
- npm

### Install and run

```bash
npm install
cp .env.example .env.local   # Windows PowerShell: Copy-Item .env.example .env.local
npm run dev
```

Open the local URL printed by Vite. Firebase variables may be left blank for guest/offline mode.

### Configure Firebase (optional)

1. Create a Firebase project and register a **Web app**.
2. In **Authentication**, enable the Google provider and add your development/production domains to Authorized domains.
3. Create a **Cloud Firestore** database.
4. Copy the Web app values into `.env.local`.
5. In Firestore **Rules**, publish the rules from [`firestore.rules`](./firestore.rules).

```dotenv
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
```

`VITE_FIREBASE_MEASUREMENT_ID` is optional. `.env.local` is git-ignored; for deployments, configure these `VITE_` variables in your hosting provider. These are browser configuration values, not a substitute for secure Firestore rules.

### Firestore data shape

```text
users/{uid}                 # XP, gems, hearts, streak, completed lessons, preferences
users/{uid}/review/{moduleId} # Question IDs and Leitner review state only
```

Rules allow each authenticated user to access only their own user document and review documents. Course and lesson paths are not permitted.

## File support

- Supported: `.pdf` and `.pptx`
- Maximum file size: **50 MB**
- Maximum PDF length: **300 pages**
- Scanned/image-only PDFs, encrypted files, and legacy `.ppt` files are not supported. Use a text-based PDF or re-export the presentation as `.pptx` or PDF.

## Development commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run TypeScript checks |
| `npm run lint` | Run ESLint on `src` and `tests` |
| `npm test` | Run the Vitest suite |
| `npm run test:watch` | Run Vitest in watch mode |

## Project structure

```text
assets/         # Promo videos and media used by this README
promo-video/    # Source project that renders the promo videos
src/
  app/          # App shell, error boundary, PWA update prompt
  components/   # HUD, course map, question views, and shared UI
  core/
    parsing/    # PDF/PPTX extraction and slide normalization
    generation/ # Deterministic question and curriculum generation
    game/       # Hearts, streaks, combos, and review rules
  i18n/         # Arabic and English translations
  pages/        # Upload, course map, lesson, exam, and summary screens
  services/     # IndexedDB, Firebase sync, sharing, and audio
  stores/       # Zustand application state
  types/        # Curriculum and progress models
tests/          # Unit tests and parser fixtures
```

## Tech stack

React 18 · TypeScript · Vite · Tailwind CSS · Zustand · IndexedDB (`idb`) · Firebase Authentication · Cloud Firestore · PDF.js · JSZip · i18next · Vitest · Vite PWA

## Contributing

Bug reports, feature ideas, and pull requests are welcome — see [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

[MIT](./LICENSE) — free to use, modify, and share.

---

<div align="center">

**Made for focused study — one slide, one lesson, one step at a time.**

⭐ If LearnPlay helps you study, consider starring the repo — it helps other students find it.

</div>

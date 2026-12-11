# Contributing to LearnPlay

Thanks for your interest in LearnPlay! Bug reports, feature ideas, translations, and pull requests are all welcome.

## Quick start

Requirements: Node.js 20 LTS and npm.

```bash
npm install
cp .env.example .env.local   # Windows PowerShell: Copy-Item .env.example .env.local
npm run dev
```

Firebase variables may be left blank — the app runs fully in guest/offline mode.

## Before you open a pull request

Run the checks CI-style, locally:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Guidelines

- **Keep it client-side.** Parsing and question generation must stay in the browser — no uploads, no AI service, no processing server. This is the core promise of the project.
- **Privacy first.** Slide text and generated questions belong in local IndexedDB. Firestore may only store progress, preferences, and review state.
- **Bilingual by default.** New UI strings go in both `src/i18n/en.json` and `src/i18n/ar.json`, and layouts must work in RTL and LTR.
- **Offline must keep working.** Guest mode with no network and no Firebase config is a supported path, not a fallback.
- **Small, focused PRs** with a clear description are much easier to review and merge.

## Reporting bugs

Use the bug report template and include: what you did, what you expected, what happened, your browser/device, and — if it's a parsing issue — the file type (PDF/PPTX), page/slide count, and whether the file contains selectable text. Please don't attach private lecture files; a small sample that reproduces the issue is ideal.

## Feature ideas

Open a feature request issue describing the study problem you're trying to solve, not just the feature. That helps prioritize what actually helps students.

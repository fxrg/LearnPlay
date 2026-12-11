# DESIGN.md — SlideQuest

Visual and UX system. Behavior and architecture live in [`AGENTS.md`](./AGENTS.md).

## 1. Direction

Duolingo is a **reference for the learning loop only** (short lessons, instant feedback, streaks). Do not copy its colors, mascot, circular winding path, 3D buttons or wording.

The identity comes from the student's own material: **slides, highlighter and ink.**

1. **One thing per screen.** One question, one primary action.
2. **Pages you can press.** Cards have a stacked-page edge, offset down and to the end.
3. **Readable before playful.** Slide content stays calm and high contrast.
4. **The highlighter is the signature.** Use it for key terms, the current lesson and the combo. Nowhere else.

## 2. Color

| Token | Fill | Edge | Text on fill | Use |
|---|---|---|---|---|
| `primary` | `#4B3FD1` | `#32289A` | white | Primary action, selection |
| `highlight` | `#FFD84D` | `#D9AE12` | ink | Key terms, current lesson, combo |
| `success` | `#0E7C66` | `#095646` | white | Correct, completed |
| `danger` | `#C4363B` | `#8F2227` | white | Wrong, hearts |
| `flame` | `#FF8A4C` | `#D9632A` | ink | Streak |
| `boss` | `#1D1A39` | `#4B3FD1` | white | Boss checkpoint |

`ink` is `#1D1A39`.

| Surface | Light | Dark |
|---|---|---|
| `bg` | `#FBFBFE` | `#14122A` |
| `surface` | `#F0EFF8` | `#201D3D` |
| `border` | `#DCDAEB` | `#3A3663` |
| `text` | `#1D1A39` | `#F2F1FA` |
| `muted` | `#5E5A7A` | `#B4B0D0` |

| State | Light bg / text | Dark bg / text |
|---|---|---|
| Correct | `#DDF3EC` / `#095646` | `#12332D` / `#6FD9BD` |
| Wrong | `#FBE3E4` / `#8F2227` | `#3D1B27` / `#FF9A9E` |
| Selected | `#E8E6FB` / `#32289A` | `#2A2666` / `#C9C4FF` |

Never signal state by color alone. Add an icon or label.

## 3. Typography

```css
--font-ui: 'Nunito', 'IBM Plex Sans Arabic', sans-serif;
--font-code: 'JetBrains Mono', monospace;
```

Nunito comes first so Latin text uses it and Arabic falls back to Plex. Self-host both for offline use.

| Role | Classes | Mobile / desktop | Line height |
|---|---|---|---|
| Module title | `text-xl md:text-2xl font-extrabold` | 20 / 24px | 1.3 |
| Question | `text-lg md:text-xl font-bold` | 18 / 20px | 1.5 |
| Flashcard term | `text-2xl md:text-3xl font-extrabold` | 24 / 30px | 1.3 |
| Button | `text-base font-bold` | 16px | 1.4 |
| Body | `text-sm md:text-base font-medium` | 14 / 16px | 1.6 |
| HUD number | `text-sm font-extrabold tabular-nums` | 14px | 1.0 |

No letter-spacing on Arabic. It breaks letter joining.

## 4. Shape, spacing, motion

- Spacing on a 4px grid. Screen padding 16px.
- Radius: buttons `rounded-xl`, cards `rounded-lg`, like pages rather than bubbles.
- Press: 75ms. Sheet: 250ms ease-out. Celebration: 1.5s max.
- With reduced motion, drop sweeps, confetti and bounce.

## 5. Components

### PressButton

- Rest: `min-h-12 rounded-xl font-bold shadow-[0_4px_0_var(--edge)] transition-all duration-75`
- Pressed: `active:translate-y-1 active:shadow-none`
- Focus: `focus-visible:ring-4 ring-primary/50`
- Disabled: `bg-border text-muted shadow-none`

### Answer option

- A page card: `bg-bg border-2 border-border`, hover `bg-surface`
- Selected, correct and wrong: use the state colors above
- Desktop: keycap `1`–`4` at the start edge (`hidden md:flex w-7 h-7`)

### Question types

| Type | Interaction |
|---|---|
| MCQ, fill blank | Pick one, then Check |
| True/false | Two large buttons |
| Matching | Tap a term, then its definition |
| Ordering | Tap items in order, tap again to remove |
| Flashcard | Tap to flip, then Continue |

## 6. Screens

### Top HUD
Sticky, `h-16`, bottom border. Start to end: course pill (opens switcher and upload), streak, gems, hearts. Hearts pulse at 1 or less.

### Learning path (the slide stack)
- `max-w-md mx-auto pt-6 pb-28`, one straight column.
- Module header: title, file name and slide count on a plain page card.
- Each lesson is a wide card showing its title and slide range ("Slides 6–10").
- Completed: collapsed, success check. Current: opened, highlighter stripe on the title, Start button. Locked: stacked edges, muted, lock.
- Boss: a thick ink card holding the whole module's stack, unlocked when earlier lessons are done.
- Empty state: one upload button and a sample course to try.

### Lesson arena
`h-[100dvh]` column.
1. Header: close (confirm before quitting), segmented progress, one segment per question, combo badge, hearts.
2. Stage: scrollable, `max-w-2xl`, instruction, mascot (80px) with speech bubble, answers.
3. Footer: Check button (disabled until an answer is chosen). After checking, it becomes a success or danger sheet with explanation and Continue. Long explanations scroll inside the sheet.

### Summary
XP, accuracy, streak, mistakes to review, one Continue button.

### Upload
File picker and drop zone, parsing progress, preview of generated questions with delete, then Save.

## 7. Mascot

Optional, small and original: a bookmark ribbon with a face. States: `idle`, `happy`, `sad`, `celebrate`. Encouraging, never guilt-tripping. The app must work well without it.

## 8. Sound

`correct`, `wrong`, `combo`, `level-up`. Short and soft, with a mute toggle.

## 9. PWA and safe areas

- `theme_color: #4B3FD1`, `background_color: #14122A`
- Fixed header: `pt-[env(safe-area-inset-top)]`. Footer: `pb-[env(safe-area-inset-bottom)]`.

## 10. Tailwind config

```js
// tailwind.config.js
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
const pair = (DEFAULT, dark) => ({ DEFAULT, dark });

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#1D1A39',
        primary: pair('#4B3FD1', '#32289A'),
        highlight: pair('#FFD84D', '#D9AE12'),
        success: pair('#0E7C66', '#095646'),
        danger: pair('#C4363B', '#8F2227'),
        flame: pair('#FF8A4C', '#D9632A'),
        boss: pair('#1D1A39', '#4B3FD1'),
        bg: v('bg'), surface: v('surface'), border: v('border'),
        text: v('text'), muted: v('muted'),
      },
      fontFamily: {
        sans: ['Nunito', '"IBM Plex Sans Arabic"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
};
```

```css
:root {
  --bg: 251 251 254; --surface: 240 239 248; --border: 220 218 235;
  --text: 29 26 57;  --muted: 94 90 122;
}
.dark {
  --bg: 20 18 42;    --surface: 32 29 61;    --border: 58 54 99;
  --text: 242 241 250; --muted: 180 176 208;
}
```

`primary-dark` means the edge shade, not a dark-mode color. Set `--edge` per button variant.

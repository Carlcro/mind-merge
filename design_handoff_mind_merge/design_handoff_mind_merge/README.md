# Handoff: Mind Merge — UI Design

## Overview
Mind Merge is a two-player word game where both players simultaneously try to guess "the word that lives between" two given words. Each round, the players see the same pair of clue words and write a single guess. If their guesses match, they "merge" and the round ends. If not, the two new words become the next round's clue pair, and they keep going until they converge.

This handoff covers the full mobile UI: onboarding, home/friends, gameplay, results, and supporting flows. The aesthetic is **playful, cartoony, hand-drawn** — chunky display type, hand-painted accents, soft pink + lilac palette on a deep navy background.

## About the Design Files
The files in this bundle are **design references created in HTML/JSX** — interactive prototypes showing the intended look and behavior. They are NOT production code to copy directly. They use plain HTML, CSS variables, and inline React (Babel) so they can be viewed in a browser; they do not have a build pipeline, state management, networking, or routing.

Your task is to **recreate these designs in the target codebase's existing environment** (React Native, SwiftUI, Flutter, Kotlin Compose, etc.), using its established patterns, libraries, and design system. If no UI environment exists yet, choose the most appropriate framework for the project.

The HTML/CSS/JSX is a precise visual + interaction reference. The exact tokens (colors, type, spacing, radii, shadows, animation timings) are documented below — port them into your codebase's token system.

## Fidelity
**High-fidelity (hifi).** Pixel-perfect mockups with final colors, typography, spacing, animation, and interactions. Recreate the UI as closely as possible to what the prototype shows, using your codebase's existing component library and patterns. Animations are documented with explicit durations and easings.

## Screens / Views

The design canvas (`Mind Merge.html`) lays out every screen side-by-side. Each screen is a 320×660 phone frame.

### Onboarding & Auth (`screens-onboarding.jsx`)

#### **OnboardA — Welcome / Splash**
- **Purpose:** First-launch landing; introduces the brand and the core concept (two minds → one word) via an animated brain-merge hero.
- **Layout (top to bottom):** eyebrow label "✦ mind merge ✦" → animated split-brain hero → tagline "two minds. / one word!" → one-line subcopy → primary CTA "let's play →" → ghost link "I have an account".
- **Hero animation (the centerpiece — see `primitives.jsx` → `Halves`):**
  - Two cartoon brain hemispheres: left is **pink-400 (#f1c5cb)**, right is **lilac-400 (#b9b8e0)**, both stroked navy-900 (#141833) at 3px with squiggly cortex folds at 1.8px stroke / 0.6 opacity.
  - The two halves slide together horizontally (transform-only, no layout reflow).
  - Driven by a single `requestAnimationFrame` loop that produces a continuous 0..1 `progress` value.
  - Loop timeline: hold apart 600ms → ease to merged 1400ms → hold merged 2200ms → ease back to apart 350ms → loop. Easing: `easeInOutCubic`.
  - When fully merged (progress ≥ 0.85), a faint central "groove" path fades in to suggest the two halves have become one whole brain.
  - **Critical:** there is no overshoot, no spring bounce, no sparkle/glow burst, no up-and-down bobbing. The motion is one smooth horizontal merge. Earlier iterations had these and they read as stutter — keep it pure.
- **Tagline typography:**
  - "two minds." — `DynaPuff` 700, 36px, color: paper (#faf6f1).
  - 8px gap.
  - "one word!" — `Caveat Brush` 400, 54px, color: pink-400, rotated -3°.
- **Subcopy:** Nunito 600, 14px, text-dim. Inline emphasis on "together" uses `Caveat Brush` 17px in pink-300.
- **Primary CTA:** `.btn .btn-primary .btn-large` — pink-400 background, navy-900 text, pill radius, 4px hard shadow in pink-600 below. Hover lifts -2px and grows shadow; active presses +2px.
- **Secondary:** transparent background, no shadow, 70% opacity, weight 700.
- **Background:** three soft blurred orbs (pink + lilac, blur 40px) in fixed positions plus a subtle SVG grain overlay. **Do NOT change the background during the merge animation** — it's static so the merge is the only thing in motion.

#### **OnboardB — Sign In**
- **Purpose:** Returning user login.
- **Layout:** eyebrow "step 01" → "hi again!" headline (DynaPuff 700, 48px; "!" in pink-400) → email field (label + value with hairline underline) → password field (label + dots, underline in pink-400 to indicate active) → "sign in" primary button + "forgot?" text link.
- **Field underlines:** 2px. Inactive: rgba(255,255,255,0.2). Active: pink-400.

#### **OnboardC — How It Works (Tutorial)**
- **Purpose:** Explain the core mechanic.
- **Layout:** progress indicator "02 / 03" (mono, 13px, text-dim) + "skip" link → centered animated brain (`Halves` at `progress=0.7`, i.e. close-but-not-merged) → headline "guess the word that lives between!" ("between!" in Caveat Brush 40px, pink-400) → 3-dot pagination (current dot wider, pink-400) → "next" CTA.

#### **OnboardD — Choose Display Name**
- **Purpose:** Final onboarding step.
- **Layout:** eyebrow "last step" → "what should we call you?" (38px display) → name input rendered as a Caveat Brush 42px word with a 3px pink-400 underline + blinking caret bar → helper text → suggestion chips (5 emoji+name chips, e.g. "🦊 fox") → "enter →" CTA.

### Home (`screens-home.jsx`)

#### **HomeA — Today's Games (default home)**
- **Purpose:** See your active games, jump back into ones where it's your turn.
- **Layout:**
  - Header row: eyebrow "tuesday" + "hi robin!" greeting ("robin!" in Caveat Brush 42px pink-400, rotated -4°) — and user avatar on right.
  - "your turn · 2" eyebrow with pulsing pink dot.
  - **Sticker card** (active game with current player) — pink-400 fill, 2.5px navy stroke, 4px hard navy shadow, slight rotation (-1°), shows opponent avatar + name + round number + the two clue words centered (Caveat Brush 28px, dot separator).
  - **Sticker card** for an opponent's-turn game — navy-700 fill with lilac-400 border + lilac shadow, slight rotate (0.5°).
  - "friends" eyebrow + horizontal-scroll row of avatars with names below.
  - Spacer + "+ start a game" CTA.

#### **HomeB — Friends List (alt layout)**
- **Purpose:** Browse all friends.
- **Layout:** Header "friends · 12" + search/add chips. Vertical list: each row has 2-digit mono index, name in DynaPuff 26px, last words in Caveat Brush 12px below, status indicator on right (pulse dot for "your turn", lilac dot for "their turn", nothing for idle). Idle names dim to text-dim. Hairlines between rows.

#### **HomeC — Friend Constellation (alt layout)**
- **Purpose:** Spatial/playful friend picker.
- **Layout:** "your circle" headline (Caveat Brush "circle" in pink-400) → free-floating area: "you" pill at center (72×72 pink circle with hard shadow + outer glow ring), 5 friend avatars positioned at percentage offsets around it, each with a 6px float animation at staggered delays. Pulse badge on friends with pending turns. CTA at bottom.

### Gameplay (`screens-game.jsx`)
Read the file for full per-screen detail — the same visual vocabulary applies. Key recurring elements:
- **Word display:** Caveat Brush, 28–54px, paper or pink-400 color. Always in lowercase, often with a small dot (·) separator between paired clue words.
- **Round counter:** small chunky stickers or eyebrow labels.
- **Both-player input row:** two avatars with a connecting line/ellipsis, each side has its own writing state (typing, locked, revealed).
- **Reveal animation:** when the round ends, both words fade in side by side; if they match, the merge brain plays once with the same timing as the welcome screen.

### Round-End / Results / Misc (`screens-flow.jsx`)
Same vocabulary. Score displays use the `BigNumber` primitive (DynaPuff 700, paper, 0.85 line-height, sized 80–140px).

## Interactions & Behavior

### Animations
| Animation | Where | Duration | Easing | Notes |
|---|---|---|---|---|
| Brain merge (the headline animation) | OnboardA hero | 4.55s loop total | easeInOutCubic | Single rAF loop driving 0..1 progress; halves translate in transform-only. NO overshoot, glow, or sparkle. |
| Pulse ring (turn indicator) | `.pulse` | 1.6s, infinite | ease-out | Scale 0.6 → 1.8, opacity 0.6 → 0. |
| Wobble | `.wobble` | 3s, infinite | ease-in-out | Rotate -2° ↔ 2°. |
| Bounce | `.bounce` | 2.4s, infinite | ease-in-out | translateY 0 ↔ -8px. |
| Float | `.float` | 3.5s, infinite | ease-in-out | translateY 0 ↔ -6px. Used in HomeC. |
| Button press | All `.btn-primary` | 150ms | linear | Hover: lift -2px, grow shadow. Active: press +2px, shrink shadow. |

### State (per screen)
- **OnboardA:** internal rAF-driven `progress` (0..1) for brain animation. No external state.
- **OnboardB:** form state for email/password; submit → home.
- **OnboardC:** static; tap "next" advances tutorial slide.
- **OnboardD:** name input; suggestion chip tap fills input.
- **HomeA/B/C:** list of active games + friends; "your turn" flag per game; round number; last-played words.
- **Gameplay screens:** see file — round number, both players' submitted words per round, reveal state, merged flag.

### Navigation
The prototype is a static side-by-side canvas, NOT a connected flow. Wire up navigation in your codebase per your standard patterns:
- OnboardA → OnboardC (tutorial) or OnboardB (sign-in).
- OnboardC → OnboardD → Home.
- HomeA → Game (in progress) on game card tap.
- Home → New Game flow on CTA.

## State Management
This is presentational — adapt to your codebase's existing state libraries (Redux, Zustand, MobX, Riverpod, SwiftUI `@Observable`, etc.). Minimum domain shape:

```ts
type User = { id: string; displayName: string; avatarTone: 'pink'|'lilac'|'cream'|'dark' };
type Round = { clueA: string; clueB: string; guessA?: string; guessB?: string; merged: boolean };
type Game = { id: string; opponent: User; rounds: Round[]; status: 'your-turn'|'their-turn'|'finished'|'idle' };
```

## Design Tokens

### Colors
```
--navy-950: #0c0f24   // deepest
--navy-900: #141833   // page background, primary text-on-light
--navy-800: #1f2547
--navy-700: #2a3158   // raised surface (e.g. opponent card)
--navy-600: #3a4170

--pink-300: #f8d6db   // accent text on dark
--pink-400: #f1c5cb   // primary accent (CTAs, "robin!", emphasis)
--pink-500: #ea9da7   // glow inner
--pink-600: #db7686   // hard shadow under primary button

--lilac-300: #d6d5ec
--lilac-400: #b9b8e0   // secondary accent (right brain half, opponent borders)
--lilac-500: #9695c4

--cream:    #f5efe8
--paper:    #faf6f1   // primary text on dark
--ink:      #0c0f24

--text-dim:   rgba(245,239,232,0.55)
--text-faint: rgba(245,239,232,0.30)
--line:       rgba(255,255,255,0.08)
```

### Typography
- **Display (chunky cartoon):** `DynaPuff` weight 700, letter-spacing -0.01em, line-height 1. Sizes used: 26, 32, 36, 38, 48, 54.
- **Hand-painted accents:** `Caveat Brush` weight 400, letter-spacing 0.01em, line-height 0.95. Sizes: 12, 17, 18, 24, 28, 40, 42, 46, 54.
- **Body:** `Nunito` weights 500/600/700/800/900. Sizes: 11 (eyebrow), 12, 13, 14 (body), 16/17 (button).
- **Mono:** `Sniglet` weights 400/800 — for numeric indices.
- **Eyebrow style:** Nunito 800, 11px, lowercase, letter-spacing 0.04em, color text-dim.

Replace fonts with your codebase's analogues if you have a brand system; otherwise these are loaded from Google Fonts.

### Spacing
No formal scale — designs use direct px values. Common values: 4, 6, 8, 10, 12, 14, 18, 22, 28, 32, 40. Phone padding is typically 22–28px horizontal, 14–40px vertical.

### Radii
```
--radius-sm:   14px
--radius:      22px   // default cards
--radius-lg:   32px
--radius-pill: 999px  // buttons, chips, avatars
```

### Shadows
- **Hard cartoon shadows** (the signature look): `box-shadow: Xpx Ypx 0 var(--accent)` — flat, no blur, in the accent color. Used on stickers (4px 4px 0 navy-900) and primary buttons (0 4px 0 pink-600).
- **Soft drop:** `0 30px 60px -20px rgba(0,0,0,0.5)` for the phone frame.
- **Glow accent:** `0 6px 16px -4px rgba(241,197,203,0.4)` under primary CTAs.

### Strokes
- Stickers and brain halves: 2.5–3px solid navy-900.
- Hairlines between list rows: 1px var(--line).

## Assets
- **Fonts:** Google Fonts — DynaPuff, Nunito, Caveat Brush, Sniglet, Fredoka. Listed in the @import at the top of `tokens.css`.
- **Brain SVG:** Hand-authored paths in `primitives.jsx` → `Halves`. Two hemispheres (`leftPath`, `rightPath`) plus 6 cortex-fold paths each. ViewBox 0 0 100 108. Recreate as native vector (SVG, SwiftUI `Path`, Compose `Path`) or import as SVG asset.
- **Grain overlay:** Inline SVG data-URI using `<feTurbulence>` (see `.grain::before` in tokens.css). Replace with a noise texture asset if your platform doesn't render SVG filters cheaply.
- **Avatars:** Initials-based, generated from names (no image assets).
- **No bitmap assets** — everything is vector + type + color.

## Files in This Bundle
- `Mind Merge.html` — entry point: design canvas with all screens laid out side-by-side.
- `tokens.css` — all design tokens (colors, type, radii, shadows) + shared component classes (.phone, .btn, .sticker, .chip, .av, .pulse, animation keyframes). Read this first.
- `primitives.jsx` — `Phone`, `Halves` (the brain), `Orb`, `Avatar`, `BigNumber`, `Word`. The critical file for the merge animation.
- `screens-onboarding.jsx` — OnboardA/B/C/D.
- `screens-home.jsx` — HomeA/B/C.
- `screens-game.jsx` — gameplay screens.
- `screens-flow.jsx` — round-end / results / misc.
- `design-canvas.jsx` — wraps all screens in the side-by-side canvas (irrelevant to your implementation; ignore).
- `tweaks-panel.jsx` — design-time tweak controls (irrelevant to your implementation; ignore).

## Implementation Order (Recommended)
1. Port tokens (colors, type, radii) into your codebase's token system.
2. Build the **`Halves` brain primitive** — it's the brand mark and the centerpiece animation. Get the rAF-driven progress loop right before anything else.
3. Build shared atoms: button, sticker card, avatar, pulse, chip.
4. Build the phone-screen scaffold + status bar (or skip if your target is native).
5. Wire up screens in this order: OnboardA → OnboardC → HomeA → Game → Round-End. Auth and the alt home variants are lower priority.

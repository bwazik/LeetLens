# UI GUIDELINES

## Tokens

Everything visual reads from CSS variables declared in `src/styles/tokens.css` under
`:root`, with a `prefers-color-scheme: dark` block. No component hardcodes a
colour, radius, font or size.

| Group    | Tokens                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------ |
| Surfaces | `--bg`, `--bg-subtle`, `--surface`, `--surface-2`, `--surface-3`                                       |
| Lines    | `--border`, `--border-strong`                                                                          |
| Text     | `--text`, `--text-muted`, `--text-faint`                                                               |
| Intent   | `--accent`, `--accent-soft`, `--accent-contrast`, `--good`, `--good-soft`, `--danger`, `--danger-soft` |
| Spacing  | `--space-1` (4px) ... `--space-7` (48px)                                                               |
| Radius   | `--radius` (10px), `--radius-sm` (6px), `--radius-pill`                                                |
| Type     | `--font-sans`, `--font-mono`, `--text-xs` ... `--text-lg`, `--text-code`                               |
| Layout   | `--cell` (34px, must match `CELL` in `ArrayView.tsx`)                                                  |

Dark is the default (`:root`), light is the `prefers-color-scheme: light` block.
Contrast: body text is `#e8eef5` on `#0a0d12` and `#101820` on `#f7f8fa`; muted
text is `#9aa8b8` / `#4d5b6a`. Tone colours are darker in the light theme
(`#a15c00`, `#1d4ed8`, `#0f766e`) to keep AA on white. Change a token and
re-check contrast before committing.

Component classes (`panel`, `btn`, `cell`, `stack`, `card`, `chip`, `code`,
`note`, `label`, `pulse`, `top-ring`, `pointer`, `skeleton`, `state`) live in
`@layer components` so Tailwind utilities can still override them for layout.

## Layout rules

- One screen, `max-width: 1180px`, 16px gutters on mobile.
- The drawing owns the page: one panel with the input row, the legend, then the
  labelled regions (big scalar card, stacks with their type hint).
- The note bar sits full width under the drawing, with measured values
  highlighted inside the sentence.
- Controls: a glowing cyan Next, secondary Previous / Auto-play / Reset, speed,
  then the scrubber, then the keyboard legend.
- The source panel is a collapsed toggle at the bottom; it opens to the C#
  source and highlights the mirror of the current line.
- Mobile: the same order, everything stacked, array row scrolls sideways.
- Panels do not stretch to each other's height (`items-start` on the grid).

## Motion

- Springs, not linear tweens, for anything that moves: `stiffness: 420,
damping: 34`.
- Elements travel. The array pointer and the stack top ring are single elements
  with `layoutId`; they move to their new home instead of fading out and back
  in. The code line marker is a border on the active line.
- A changed element gets one pulse: a ring that fades from `opacity 0.5` to `0`
  while scaling to `1.14`.
- Several changes in one step animate in sequence: the player passes
  `delay = position in the changed list * 0.08s`, in view order.
- A jump of more than one step renders with `duration: 0`; nothing flies across
  the screen to catch up.
- `prefers-reduced-motion` turns every transition into a no-op (both in Motion,
  through `useMotionConfig`, and in CSS).
- Motion 14 springs accept two keyframes only; multi-keyframe animations use the
  `pulse` tween from `useMotionConfig`.

## Interaction

- Focus is always visible: `:focus-visible` gets a 2px accent outline with 2px
  offset.
- Buttons disable at the ends rather than silently doing nothing.
- Keyboard: arrows step, space plays/pauses, home/end jump, r resets. Keys are
  ignored while a form control has focus.
- The scrubber is the only control that can jump more than one step, which is
  what exercises the snap path.

## States

Loading, empty and error are designed, not blank: a skeleton with the same
panel geometry, a titled empty panel, and an error panel with a reload button.

## Layout: canvas and rail

- The canvas is the biggest thing on the page: full width, 32px padding, 46px
  cells (against 40px elsewhere). Pointers live on the canvas, attached to the
  cells they index.
- The rail sits under it: at most two panels, `flex: 1 1 320px`, 16/24px padding,
  wrapping to one column on a narrow screen. Nothing a problem does not use is
  drawn, so the rail never holds a placeholder.
- The note bar, the controls and the source toggle keep their order below both,
  so the page reads top to bottom: what am I looking at, what is the state, what
  just happened, what can I do.
- A stack is a well, not a row: 208px wide, at least 212px tall, full-width bars
  on its floor. Equal width across a pair; full width of its panel under 640px.
- A tree is a canvas shape: circles joined by lines, layout fixed for the run,
  statuses as colour (unvisited dimmed, queued blue, visited green, current
  accent) with a legend labelled `nodes`. A tree wider than its panel scales
  down to 0.65, then scrolls.
- A queue is a horizontal well with `front` and `back` labels and only the front
  item in accent, so direction is never ambiguous.

## Scratch state

An edit that is not saved is a warning, not a hint. It uses the danger tone, it
says the word `scratch`, it names what ends it (`a reload loses it`), and it
stays on screen for as long as the state lasts - never a toast, never a
disappearing dot. Changed lines carry two marks, a colour and a dot, so the
difference survives a colour-blind reader and a greyscale screenshot. Colour
alone never carries a state.

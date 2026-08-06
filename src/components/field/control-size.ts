/* Shared control geometry for the Field-based form controls (Input, Select
 * trigger, Combobox shell, NumberInput, DateInput, …). Intentionally NOT
 * re-exported by the package barrel — the style maps stay internal (only the
 * public per-control `*Size` type aliases are re-exported from each component),
 * exactly like `avatar/shared.ts`.
 *
 * Values are Untitled UI 1:1 (verified against `.refs/untitledui-react`):
 * every bar control uses the SAME height/padding/gap/text/icon at each size —
 * so this is the single source of truth that ends the per-file drift (Select /
 * Combobox had diverged to `text-sm`/`px-3.5`/`px-4`/`gap-1.5`, all bugs).
 *
 * Geometry (utility strings incl. the `[&_svg]:size-*` variant) belongs in a
 * const map per AGENTS §5 — NOT in `@theme` tokens (§7 governs colour only, and
 * `@theme` cannot express a descendant-variant selector). The underlying
 * primitives (`--text-md`, `--radius-md`, …) already live in `theme.css`. */

export type ControlSize = "sm" | "md" | "lg";

/** Value/placeholder text size. UUI: `text-md` (16px) at md across Input /
 *  Select / Combobox / Textarea; `text-sm` only at sm. */
export const CONTROL_TEXT: Record<ControlSize, string> = {
  sm: "text-sm",
  md: "text-md",
  lg: "text-md",
};

/** Adornment icon size, **descendant** form (`[&_svg]`). UUI: 16px at sm, 20px at md AND lg —
 *  the icon does NOT grow for the large control. At sm the stroke thickens to
 *  2.25 so 16px line icons keep visual weight (UUI `stroke-[2.25px]`; same
 *  recipe as Button's XS_ICON).
 *
 *  ONLY put this on the element that OWNS the icon (a chevron button, an indicator wrapper) —
 *  never on a field shell. See {@link SLOT_ICON} for the rule and why. */
export const CONTROL_ICON: Record<ControlSize, string> = {
  sm: "[&_svg]:size-4 [&_svg]:[stroke-width:2.25px]",
  md: "[&_svg]:size-5",
  lg: "[&_svg]:size-5",
};

/** The canonical **node-slot** icon cap — same steps as {@link CONTROL_ICON} but `[&>svg]`
 *  (DIRECT child). This is what a caller-facing `leading`/`trailing` slot uses across the
 *  library (Input's affix, Select/Combobox's option slots, DateInput's icons).
 *
 *  Why two forms, and why a shell gets NEITHER:
 *  - A slot receives a node the CALLER composed. A bare `<svg>` should be auto-sized (AGENTS §4),
 *    but a composed node (`<Avatar>`, `<Badge>`, `<Indicator>`) owns its own size AND contains
 *    svgs of its own — Avatar's fallback user glyph, Indicator's check. The direct-child form
 *    sizes the first, never reaches the second.
 *  - Tailwind emits `[&_svg]:size-3` … `size-5` adjacently, so two descendant rules of EQUAL
 *    specificity are decided by class-emission order, not DOM proximity. A blanket
 *    `[&_svg]:size-5` on an outer shell therefore beats a nested owner's own smaller rule — which
 *    is exactly how a 24px Tag chip inside Combobox silently became 28px, and why `Input`'s
 *    password eye and `Select`'s md chevron once needed `size-4!` to fight their own shell.
 *    Keep icon size on owners; keep shells free of any `[&_svg]` rule. */
export const SLOT_ICON: Record<ControlSize, string> = {
  sm: "[&>svg]:size-4 [&>svg]:[stroke-width:2.25px]",
  md: "[&>svg]:size-5",
  lg: "[&>svg]:size-5",
};

/** The uniform 8px control corner — `rounded-lg`, the same name and value the reference uses. */
export const CONTROL_RADIUS = "rounded-lg";

/** Hint (`Field.Description`) + error (`Field.Error`) text size, keyed by the
 *  control size. UUI `hint-text`: `text-sm` normally, `text-xs` only at sm. */
export const HINT_TEXT: Record<ControlSize, string> = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-sm",
};

/** Horizontal padding shared by the bar-shaped controls (UUI Input/Select). */
const BAR_PX: Record<ControlSize, string> = {
  sm: "px-3",
  md: "px-3",
  lg: "px-3.5",
};

/** Fixed-height bar controls: Input, Select trigger, DateInput, NumberInput.
 *  The sm gap is 6px, taken from UUI's DATE input (`input-date.tsx`: icon
 *  `left-3` + `size-4` + input `pl-8.5` → 12+16 = 34px ⇒ 6px). UUI's plain
 *  Input (`input.tsx`: `pl-9`) and Select (`select-shared.tsx`: `gap-2`) are
 *  8px at sm — so those three run 2px tight here, deliberately traded for ONE
 *  shared bar geometry. md/lg are 8px everywhere and match exactly.
 *
 *  Carries NO icon rule (see {@link SLOT_ICON}): a shell is not the owner of the icons inside
 *  it, and a blanket `[&_svg]` here reached the caller's composed nodes and any nested pill. Each
 *  adornment applies {@link SLOT_ICON} (node slots) or {@link CONTROL_ICON} (fixed glyphs) itself. */
export const BAR_SIZE: Record<ControlSize, string> = {
  sm: `h-9 ${BAR_PX.sm} gap-1.5 ${CONTROL_TEXT.sm} ${CONTROL_RADIUS}`,
  md: `h-10 ${BAR_PX.md} gap-2 ${CONTROL_TEXT.md} ${CONTROL_RADIUS}`,
  lg: `h-11 ${BAR_PX.lg} gap-2 ${CONTROL_TEXT.lg} ${CONTROL_RADIUS}`,
};

/** Combobox shell: `min-h-*` instead of a fixed height, so a taller inner row (a chip's
 *  line box, a scrollbar-less scroll region) can never clip — otherwise the same geometry
 *  as {@link BAR_SIZE}. Chips themselves stay on one sideways-scrolling line.
 *
 *  Deliberately does NOT include {@link CONTROL_ICON} — same as `BAR_SIZE`: this shell HOSTS
 *  nested pills (the multi-select chips), and `CONTROL_ICON` is a **descendant** rule
 *  (`[&_svg]`), so on the outermost box it would resize every `<svg>` at any depth — including
 *  a chip's own 12px ✕, which carries an equal-specificity `[&_svg]:size-3` and therefore loses
 *  on nothing but Tailwind's class-emission order (a 24px pill silently became 28px). Icon size
 *  belongs on the element that owns the icon, so each adornment inside the shell applies
 *  `CONTROL_ICON[size]` to its own wrapper/button. Same reason `TAG_SHELL_SIZE` omits it. */
export const SHELL_SIZE: Record<ControlSize, string> = {
  sm: `min-h-9 ${BAR_PX.sm} gap-1.5 ${CONTROL_TEXT.sm} ${CONTROL_RADIUS}`,
  md: `min-h-10 ${BAR_PX.md} gap-2 ${CONTROL_TEXT.md} ${CONTROL_RADIUS}`,
  lg: `min-h-11 ${BAR_PX.lg} gap-2 ${CONTROL_TEXT.lg} ${CONTROL_RADIUS}`,
};

/* THERE IS DELIBERATELY NO `BAR_MIN_W` HERE. One existed briefly and was actively harmful — this
 * comment is the guardrail against re-adding it.
 *
 * The reasoning that produced it: a `fullWidth={false}` field squeezed into a hostile flex row
 * bottomed out anywhere from 77px to 243px, so the family looked like it needed a declared floor.
 * Adding `min-w-28` to the column did the OPPOSITE of flooring it. A flex item's default
 * `min-width: auto` ALREADY floors it at its min-content width, and an explicit `min-width`
 * REPLACES that. So the "floor" let every control shrink BELOW its own content — measured:
 * Input 205 → 112, PaymentInput 243 → 112, DatePicker 145 → 112. It raised only the two whose
 * min-content was already under 112px, and lowered everything else.
 *
 * CSS cannot express what was actually wanted: `max(7rem, min-content)` is invalid, because
 * intrinsic sizing keywords are illegal inside math functions. So the correct mechanism is to raise
 * MIN-CONTENT itself and let `min-width: auto` keep doing the flooring — see
 * `src/lib/intrinsic-width.tsx`, which stacks every value a CLOSED-SET control can display into one
 * grid cell. That fixes the cause (a trigger whose `min-w-0 truncate` value contributes nothing to
 * min-content, so the column measured its label instead) rather than the symptom.
 *
 * `Textarea` keeps a hand-written floor for the one case that mechanism cannot reach: its content is
 * wrapped PROSE, so there is no closed set to enumerate and its min-content is genuinely degenerate
 * (77px — narrower than its own placeholder). See `Textarea.tsx`. */

/** Listbox-only sm horizontal padding override — UUI's select/combobox family is
 *  asymmetric at sm (`pl-3 pr-2.5`, chevron edge 2px tighter) while Input /
 *  DateInput / NumberInput keep symmetric `px-3`. Compose AFTER BAR_SIZE /
 *  SHELL_SIZE via `cn()` so it wins the px-3. */
export const LISTBOX_PX_SM = "pl-3 pr-2.5";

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

/** Leading/trailing adornment icon size. UUI: 16px at sm, 20px at md AND lg —
 *  the icon does NOT grow for the large control. At sm the stroke thickens to
 *  2.25 so 16px line icons keep visual weight (UUI `stroke-[2.25px]`; same
 *  recipe as Button's XS_ICON). */
export const CONTROL_ICON: Record<ControlSize, string> = {
  sm: "[&_svg]:size-4 [&_svg]:[stroke-width:2.25px]",
  md: "[&_svg]:size-5",
  lg: "[&_svg]:size-5",
};

/** UUI's uniform 8px corner (their `rounded-lg`) — our `rounded-md` = 8px. */
export const CONTROL_RADIUS = "rounded-md";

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
 *  shared bar geometry. md/lg are 8px everywhere and match exactly. */
export const BAR_SIZE: Record<ControlSize, string> = {
  sm: `h-9 ${BAR_PX.sm} gap-1.5 ${CONTROL_TEXT.sm} ${CONTROL_ICON.sm} ${CONTROL_RADIUS}`,
  md: `h-10 ${BAR_PX.md} gap-2 ${CONTROL_TEXT.md} ${CONTROL_ICON.md} ${CONTROL_RADIUS}`,
  lg: `h-11 ${BAR_PX.lg} gap-2 ${CONTROL_TEXT.lg} ${CONTROL_ICON.lg} ${CONTROL_RADIUS}`,
};

/** Combobox shell: chips wrap, so it grows with `min-h-*` instead of a fixed
 *  height — otherwise identical geometry to {@link BAR_SIZE}. */
export const SHELL_SIZE: Record<ControlSize, string> = {
  sm: `min-h-9 ${BAR_PX.sm} gap-1.5 ${CONTROL_TEXT.sm} ${CONTROL_ICON.sm} ${CONTROL_RADIUS}`,
  md: `min-h-10 ${BAR_PX.md} gap-2 ${CONTROL_TEXT.md} ${CONTROL_ICON.md} ${CONTROL_RADIUS}`,
  lg: `min-h-11 ${BAR_PX.lg} gap-2 ${CONTROL_TEXT.lg} ${CONTROL_ICON.lg} ${CONTROL_RADIUS}`,
};

/** Listbox-only sm horizontal padding override — UUI's select/combobox family is
 *  asymmetric at sm (`pl-3 pr-2.5`, chevron edge 2px tighter) while Input /
 *  DateInput / NumberInput keep symmetric `px-3`. Compose AFTER BAR_SIZE /
 *  SHELL_SIZE via `cn()` so it wins the px-3. */
export const LISTBOX_PX_SM = "pl-3 pr-2.5";

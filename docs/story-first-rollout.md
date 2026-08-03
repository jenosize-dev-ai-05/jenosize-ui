# Story-first playground rollout — ordered prompts

> ⚠️ **ARCHIVED — finished work, kept for provenance only. Do not follow this document.**
>
> The rollout it describes landed in commit 67e1e12 — all 21 pages are `status: "ready"`. Its last
> prompt asks for an "RHF + Zod adapter" that was deliberately never built (`src/` never imports
> zod; see tsup.config.ts). Running these prompts would redo finished work.
> Authoritative today: **AGENTS.md** for the house rules, `docs/components/*.md` for the specs.

Redo each remaining playground page into the **story-first** structure (locked in
`AGENTS.md` §9 + `.claude/skills/new-component/references/eval-rubric.md`; exemplar:
`playground/pages/AvatarPage.tsx`). Component code is already good — this is a **demo**
redo, but a page may reveal a real component gap (as Avatar did with `imageProps`).

## Run order — why this sequence

Ordered by the internal dependency graph (`graph.json`, `pnpm graph`): a page whose
component is **depended on** by other components is redone first, so if its redo surfaces a
component improvement, the dependents are built against the improved version. Foundation
(`button` · `tooltip` · `tag` · `badge` + the pageless `field`/`overlay`/`icons`) leads;
`avatar` is already done (the pilot). Within a tier, **pattern-setters** (Input for the
Field family, Select for data-first/overlay listboxes, Dialog for overlays) go first so the
rest of their family can copy an established pattern.

> Run the prompts **top to bottom**. Each is self-contained — paste one, let it finish
> (it commits + verifies), then the next.

## The shared contract (every prompt assumes this)

Each prompt below is short because it leans on the repo's own docs. Any agent running one MUST:

1. Read `AGENTS.md` §9 + `.claude/skills/new-component/references/eval-rubric.md` +
   `playground/pages/AvatarPage.tsx` (the exemplar) first.
2. Rebuild the page to: **kitchen-sink playground → Stories (real-context compositions +
   the behavioral rubric that applies) → the family playgrounds (if any) → Reference
   appendix (exhaustive matrix — coverage kept, not dropped)**. Four principles the Avatar
   pilot review nailed down (all in the eval-rubric): (a) **every playground — including the
   family/sibling ones — exposes every prop** as a control, not a reduced set; (b) **every behavioral story is its own
   interactive playground** (a control + one live preview + a note), exposing every relevant
   option and real scenario — async / server-side fetch (loaded-N-of-M, a simulated refetch),
   enable/disable of a behaviour — never a static row of examples the reader must decode; (c) when a story shows a transform, **show the raw input beside the result**
   (source image next to the cropped avatar); (d) real-context stories are **few, self-
   explanatory, and source-visible** (inline JSX / `code`) — no opaque `<CommentThread/>`.
3. Use **deterministic** assets in behavioral stories (inline data-URIs, the pravatar stub) —
   never a random network image (it breaks visual baselines).
4. **Surface component gaps, don't auto-apply** — if a story reveals the component should do
   more, propose the use-case with a recommendation and let the human decide (apply only the
   obviously-safe ones).
5. Verify before finishing: regenerate that page's visual baseline
   (`pnpm test:visual:update`), then `node scripts/run-gates.mjs full` must pass. Commit.
   Do NOT touch the registry status (pages are already `ready`).

---

## Tier 0 — foundation (redo first; improvements propagate)

### 1 · Button `→ depended on by Dialog, FileTrigger`

> Redo `playground/pages/ButtonPage.tsx` to story-first per the shared contract above.
> Real-context stories: a form's action row (submit/cancel/destructive), a toolbar of
> `ButtonUtility` icon buttons, a `CloseButton` on a banner/card. Behavioral rubric:
> **loading** (the `loading` + `showTextWhileLoading` states in a real submit flow),
> **disabled in context**, **overflow** (long label truncation / `fullWidth`), **icon-only
> needs aria-label**. Reference appendix: every variant × size, leading/trailing icon,
> iconOnly, link variants. Watch for gaps around async/pending affordances.

### 2 · Tooltip `→ depended on by Button, Avatar, Field`

> Redo `playground/pages/TooltipPage.tsx` to story-first. Real-context stories: a truncated
> label revealing full text on hover, a help-circle on a form field, an icon-button tooltip.
> Behavioral rubric: **overflow/long content**, **interaction** (hover + focus-visible open,
> keyboard), **placement collision** near a viewport edge, **disabled-trigger** handling.
> Reference: every side/align, delay, with-arrow.

### 3 · Tag `→ depended on by Select, Combobox, TagInput`

> Redo `playground/pages/TagPage.tsx` to story-first. Real-context stories: a filter bar of
> removable tags, a `TagGroup` from `options`, tags with avatars/dots/counts. Behavioral
> rubric: **overflow/quantity** (many tags wrapping/scrolling), **removable interaction**
> (the Base UI button constraint — selectable ≠ removable), **empty**, **long label**.
> Reference: every size/color/variant, dismissable, with leading avatar/dot.

### 4 · Badge `→ leaf foundation`

> Redo `playground/pages/BadgePage.tsx` to story-first. Real-context stories: status pills in
> a table row, a `BadgeGroup` with trailing action, count badges on nav. Behavioral rubric:
> **overflow** (long label), **empty**, **dismissable interaction**. Reference: every
> color × variant × size, dot, leading icon/image, `BadgeGroup` themes.

---

## Tier 1 — pattern-setters (establish each family's story shape)

### 5 · Input `→ Field-family pattern-setter`

> Redo `playground/pages/InputPage.tsx` to story-first — this sets the pattern the whole
> Field family copies. Real-context stories: a sign-in form, a search field with leading
> icon + clear, an input with prefix/suffix addons. Behavioral rubric: **error/invalid in a
> real form** (the `Field` validity contract — non-empty `error` implies invalid, hint
> hides), **disabled/readonly**, **overflow** (long value), **loading** if applicable.
> Reference: every size, addon slot, invalid/disabled/readonly, hint + required `*`.

### 6 · Select `→ data-first + overlay-listbox pattern-setter (uses Tag, Avatar)`

> Redo `playground/pages/SelectPage.tsx` to story-first. Lead with the `options` prop
> (data-first, per `docs/api-policy.md`). Real-context stories: a country/user picker with
> rich rows (avatar + supporting text), a multi-select rendering `tags`, a grouped listbox.
> Behavioral rubric: **empty options**, **loading/async options**, **overflow** (many
> options → scroll; long labels), **error in a form**, **open/selected interaction**.
> Reference: single/multi, checkbox/checkmark indicators, sizes, `NativeSelect`.

### 7 · Dialog `→ overlay pattern-setter (uses Button)`

> Redo `playground/pages/DialogPage.tsx` to story-first. Real-context stories: a destructive
> confirm (`AlertDialog`), a form-in-dialog, a scrollable-body dialog. Behavioral rubric:
> **open/close interaction** (focus trap, Esc, backdrop), **overflow** (long scrolling body
> → the scroll-fade), **loading** (async confirm). Reference: `Dialog` vs `AlertDialog`,
> sizes, header/body/footer slots. Capture the OPEN state for the hero.

---

## Tier 2 — the rest (dependency-ordered; copy the family pattern-setter)

### 8 · Textarea `(Field family — copy Input)`

> Redo `playground/pages/TextareaPage.tsx` to story-first, mirroring the Input pattern.
> Behavioral rubric emphasis: **overflow** (auto-grow / max-rows scroll), **error in form**,
> **disabled/readonly**, **resize handle**. Reference: sizes, rows, invalid states.

### 9 · NumberInput `(Field family; uses icons)`

> Redo `playground/pages/NumberInputPage.tsx` to story-first (copy Input). Real-context: a
> quantity stepper in a cart row. Behavioral: **min/max clamping at the edges**, **error**,
> **disabled**, keyboard step. Reference: sizes, stepper buttons, invalid.

### 10 · Checkbox `(Field family)`

> Redo `playground/pages/CheckboxPage.tsx` to story-first. Real-context: a terms-accept row,
> a settings list, a bordered card group (`OptionRow`). Behavioral: **indeterminate**,
> **error in form**, **disabled**, group select-all. Reference: sizes, checked/indeterminate,
> bordered.

### 11 · Radio `(Field family)`

> Redo `playground/pages/RadioPage.tsx` to story-first. Lead with the `options` prop
> (data-first). Real-context: a plan picker (bordered cards), a settings choice. Behavioral:
> **error in form**, **disabled**, keyboard arrow nav. Reference: sizes, bordered, grouped.

### 12 · Switch `(Field family)`

> Redo `playground/pages/SwitchPage.tsx` to story-first. Real-context: a settings toggle
> list, a switch with label + supporting text (`OptionRow`). Behavioral: **disabled**,
> **loading/optimistic** if applicable, checked interaction. Reference: sizes, bordered.

### 13 · DateInput `(Field family)`

> Redo `playground/pages/DateInputPage.tsx` to story-first. Real-context: a booking form.
> Behavioral: **invalid date / error in form**, **empty**, segment keyboard nav, **disabled**.
> Reference: sizes, segments, invalid.

### 14 · FileTrigger `(uses Button + Input)`

> Redo `playground/pages/FileTriggerPage.tsx` to story-first. Real-context: an avatar/document
> upload — including the picker-field composition (`Input` + a seamless add-on `Button`) that
> replaced the old `FileInput` component. Behavioral rubric is rich here: **empty (no file)**,
> **uploading progress**, **error (rejected type/size)**, **overflow (many files / long
> filename)**, drag-over state. Reference: trigger shapes, field sizes/states, dropzone.

### 15 · PaymentInput `(Field family)`

> Redo `playground/pages/PaymentInputPage.tsx` to story-first. Real-context: a checkout card
> form. Behavioral: **card-type detection as you type**, **invalid/error in form**, **empty**,
> masked segments. Reference: sizes, the detected-brand icons, invalid.

### 16 · TagInput `(uses Tag)`

> Redo `playground/pages/TagInputPage.tsx` to story-first. Real-context: an email
> recipients / keywords field. Behavioral: **overflow (many tags → maxRows scroll)**,
> **empty**, **error in form**, add/remove interaction, paste-to-split. Reference: sizes,
> inner vs outer, max.

### 17 · Combobox `(uses Tag, Avatar; copy Select)`

> Redo `playground/pages/ComboboxPage.tsx` to story-first, mirroring Select. Lead with
> `options`. Real-context: an async user search, a multi-select with removable tags.
> Behavioral: **empty / no-results**, **loading/async**, **overflow**, **error in form**,
> ghost-text/typeahead interaction. Reference: single/multi, searchable, indicators.

### 18 · DropdownMenu `(overlay; copy Dialog for overlay mechanics)`

> Redo `playground/pages/DropdownMenuPage.tsx` to story-first. Real-context: an account menu
> (avatar trigger), a table row actions menu, a menu with submenu + destructive item.
> Behavioral: **open/keyboard interaction**, **overflow (long menu → scroll)**, disabled
> items, checkbox/radio items. Reference: item variants, separators, submenus. Capture OPEN.

### 19 · Tabs `(flat · items)`

> Redo `playground/pages/TabsPage.tsx` to story-first. Real-context: a settings page with
> panels, a segmented filter. Behavioral: **overflow (many tabs → scroll/no-scrollbar)**,
> **selected/keyboard interaction**, disabled tab. Reference: variants, orientations, sizes.

### 20 · Toast `(overlay)`

> Redo `playground/pages/ToastPage.tsx` to story-first. Real-context: a save-success flow, an
> error with retry action, a promise toast (loading → success/error). Behavioral:
> **loading/async transitions**, **overflow (long message)**, stacking/quantity, auto-dismiss
>
> - interaction. Reference: every type, with action, positions. Capture a visible toast.

### 21 · Form `(RHF adapter — composes everything; do last)`

> Redo `playground/pages/FormPage.tsx` to story-first. This is the integration showcase:
> lead with a complete real form (sign-up / checkout) wired through the RHF + Zod adapter.
> Behavioral rubric is the whole point here: **validation errors on submit**, **async submit
> (loading)**, **server error**, **reset/dirty state**, field-level vs form-level errors.
> Reference: the adapter API, each supported control wired. It depends on every control, so
> its stories double as a final integration check.

---

## After the rollout

- Re-run `pnpm gallery` (hero shots may have moved) and `pnpm test:visual:update` per page.
- The icon-dedup follow-ups not yet done: the 14×14 `CheckGlyph` (checkbox marker, dup ×4)
  and `UserIcon`/`PlusIcon` (dup ×2) could join `src/components/icons/` the same way
  (parameterized, verified by visual-regression).

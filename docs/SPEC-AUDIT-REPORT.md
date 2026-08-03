# jenosizeui — Spec Audit Report

> ⚠️ **ARCHIVED — finished work, kept for provenance only. Do not follow this document.**
>
> A remediated audit record from 2026-06. Its "decisions used" line locks in `leadingIcon`, a name
> `pnpm slots:check` now BANS — the canonical slot names are `leading`/`trailing`
> (docs/slot-policy.md). It also cites `docs/components/command.md` and `Command.Root`/`Select.Root`
> compound parts, none of which exist any more.
> Authoritative today: **AGENTS.md** for the house rules, `docs/components/*.md` for the specs.

> **✅ STATUS: REMEDIATED (2026-06-26)** — finding ทั้ง 56 ข้อด้านล่างถูกแก้แล้วผ่าน remediation workflow (18 ไฟล์, edit+verify ต่อไฟล์, ผ่าน invariant sweep ครบ). เอกสารนี้เก็บไว้เป็น _audit record (สถานะก่อนแก้)_. การตัดสินใจ design ที่ใช้: validity = `invalid` + `error?`, callbacks ส่ง `event` ทุกตัว, naming/size รวมให้เหมือนกัน (`leadingIcon`, `fullWidth`, `sm|md|lg`). ข้อที่ตั้งใจ defer: การ rename compound root `<Tabs>`/`<RadioGroup>` → `X.Root` (นอก scope รอบนี้).

Audit ของ 16 component specs + foundation (theme/typography/install/README) ผ่าน multi-agent workflow (91 agents) + adversarial verify ทุก finding.

- Findings ยืนยันแล้ว: **56** (S2=12, S3=23, S4=21) | S1 (blocker) = 0
- ถูก verify ตัดออก (false positive): 12
- ทุก spec มีครบ 11 section ตาม template (ไม่มี missing section), ทุกไฟล์ status=draft

## [S2] dim D — (cross) — Validity/error state is expressed three incompatible ways across form fields (and absent on Radio/Switch)

- **file:** `/Users/kkatana/Projects/jenosize/jenosizeui/docs/components/checkbox.md`
- **where:** Checkbox Props `invalid`; cross-ref Input/Textarea `error`, Select/Combobox `state`
- **evidence:** Checkbox: "`invalid` | `boolean` | `false` | Error styling (red border + error ring) and `aria-invalid`." vs Input: "`error` | `string | boolean`" vs Select: "`state` | `"default" | "error"`". RadioGroup and Switch expose no error/invalid prop at all (Radio: "no error/success styling on the control").
- **fix:** Pick ONE validity contract for form controls and apply it everywhere: e.g. `invalid: boolean` plus an optional `error?: string` message, or a `state: 'default' | 'error'` enum. Right now a developer must remember `error` (Input/Textarea), `state="error"` (Select/Combobox), and `invalid` (Checkbox), and gets nothing on Radio/Switch — three names plus two gaps for the same concept.

## [S2] dim D — (cross) — Change-callback signatures inconsistently include the `event` argument

- **file:** `/Users/kkatana/Projects/jenosize/jenosizeui/docs/components/dropdown-menu.md`
- **where:** DropdownMenu.CheckboxItem/RadioGroup callbacks; cross-ref Checkbox/Switch/RadioGroup/Select/Tabs/Command
- **evidence:** DropdownMenu.CheckboxItem: "`onCheckedChange` | `(checked: boolean) => void`" and DropdownMenu.RadioGroup: "`onValueChange` | `(value: string) => void`" — no event — but Checkbox/Switch use "`onCheckedChange` | `(checked: boolean, event: Event) => void`" and RadioGroup/Select/Combobox/Tabs use "`onValueChange` | `(value: string, event: Event) => void`". Command also omits it: "`onValueChange` | `(value: string) => void`".
- **fix:** Decide whether change callbacks pass the source `event` and apply uniformly. Today the top-level form controls give you `(value, event)` / `(checked, event)` while the menu sub-items (dropdown-menu.md) and Command (command.md) drop the event, so handlers can't be shared and the trailing-arg shape is unpredictable.

## [S2] dim C — (cross) — Command's required `cmdk` peer is missing from the package.json peer manifest

- **file:** `/Users/kkatana/Projects/jenosize/jenosizeui/docs/install.md`
- **where:** section (c) — package.json snippet, peerDependencies / peerDependenciesMeta (lines 105-110)
- **evidence:** "peerDependencies": { "react": ">=18", "react-dom": ">=18", "tailwindcss": ">=4", "@base-ui/react": ">=1" }, "peerDependenciesMeta": { "sonner": { "optional": true } } — no cmdk in either field, yet command.md line 8 states Peer deps: `cmdk` **and** `@base-ui/react` (cmdk is the one extra peer this component adds beyond Base UI).
- **fix:** Add `cmdk` to the manifest as an optional, Command-only peer: list it in `peerDependencies` (e.g. "cmdk": ">=1") AND mark it `peerDependenciesMeta: { "cmdk": { "optional": true } }` alongside sonner. Without it a consumer importing `Command` hits a runtime 'Cannot find module cmdk'.

## [S2] dim E — avatar — Root aria-label not exposed because no ARIA role is specified

- **file:** `docs/components/avatar.md`
- **where:** Accessibility — "What we add" (line ~108)
- **evidence:** Root carries `aria-label={name}` (when provided) so screen readers announce the person even when only initials/icon render.
- **fix:** Base UI `Avatar.Root` renders a bare `<span>` (role=generic), and `aria-label` on a generic span is not reliably announced by assistive tech. Document that the root also gets `role="img"` alongside `aria-label={name}` so the initials/icon fallback is exposed as a named image.

## [S2] dim B — badge — Solid error fill uses raw ramp --color-error-600 instead of the semantic role --color-bg-error

- **file:** `docs/components/badge.md`
- **where:** Variants > variant token matrix (error row, ~line 73)
- **evidence:** | error | `--color-bg-error-soft` / `--color-fg-error` | `--color-error-600` / `--color-fg-on-brand` | `--color-fg-error` / `--color-fg-error` |
- **fix:** Replace `--color-error-600` in the solid error cell with `--color-bg-error`, which is defined in theme.md as error-600 and explicitly scoped for "solid-error badge". This keeps the token semantic and consistent with the destructive-button usage.

## [S2] dim G — badge — False claim that no solid-fill role exists — contradicted by --color-bg-error

- **file:** `docs/components/badge.md`
- **where:** Variants, note bullet after matrix (~line 75)
- **evidence:** The `-600` ramp stops are referenced only for solid `success`/`warning`/`error`/`gray`, where no semantic "solid fill" role exists.
- **fix:** Correct the claim: a solid-fill semantic role DOES exist for error (`--color-bg-error` = error-600, documented for "solid-error badge"). Reword to scope the raw-ramp exception to only gray/success/warning, and have error use `--color-bg-error`.

## [S2] dim B — button — Destructive variant uses raw error ramp stops instead of the semantic solid-error roles

- **file:** `docs/components/button.md`
- **where:** Variants (destructive row, line 89) + States (hover row, line 108) + Tokens used (line 121)
- **evidence:** bg `--color-error-600`, hover `--color-error-700`, text `--color-fg-on-brand`, ring `--color-ring-error`, `--shadow-xs`
- **fix:** Replace raw `--color-error-600` with `--color-bg-error` (it maps to error-600) and `--color-error-700` with `--color-bg-error-hover` (maps to error-700) in the destructive variant row, the States hover row, and the Tokens used list. Raw ramp here also breaks dark mode: `--color-bg-error-hover` remaps to error-500 in `.dark`, but raw `--color-error-700` would not.

## [S2] dim G — button — False claim that no semantic solid-error role exists

- **file:** `docs/components/button.md`
- **where:** Tokens used (line 121)
- **evidence:** `--color-error-600`, `--color-error-700` _(solid destructive fill — no semantic solid-error role exists)_
- **fix:** Remove the parenthetical claim — `--color-bg-error` (theme.md line 138: "solid error fill (destructive btn, solid-error badge)") and `--color-bg-error-hover` are exactly the solid-error roles for this case. Update the bullet to list `--color-bg-error`, `--color-bg-error-hover`.

## [S2] dim C — combobox — Async Usage omits filter={null} it requires elsewhere (double-filtering bug)

- **file:** `docs/components/combobox.md`
- **where:** Usage (async example, Combobox.Root lines 57-66)
- **evidence:** setUsers(await searchUsers(query)); // your API; already-filtered results
- **fix:** Add filter={null} to the async <Combobox.Root>. The Props row for onInputChange ('disable built-in filtering (see filter)') and Do/Don't ('For async data, set filter={null}') both require it; without it Base UI re-filters the already-filtered server results client-side and can hide valid matches.

## [S2] dim E — combobox — Icon-only Trigger chevron has no documented accessible name

- **file:** `docs/components/combobox.md`
- **where:** Accessibility — 'We add' (line 257)
- **evidence:** accessible labels on the `Clear` and chip-remove buttons
- **fix:** The Trigger is an icon-only toggle button ('Renders the fixed chevron ... No custom icon'). Add it to the labeled set (e.g. aria-label 'Show options') or state explicitly that Base UI provides its name / that it is aria-hidden because the input carries combobox semantics.

## [S2] dim E — command — Modal dialog's accessible name relies on an optional `label` prop

- **file:** `docs/components/command.md`
- **where:** Props → Command.Dialog (`label` row, line 151) + Accessibility ("We add")
- **evidence:** | `label` | `string` | — | Accessible name for the dialog **and** listbox (`aria-label`). |
- **fix:** Make `label` required on `Command.Dialog` (drop the `—` default and mark it required), or render a fallback `Dialog.Title`/default `aria-label`. As written the only source of the dialog+listbox accessible name is optional, so omitting it yields a modal dialog with no accessible name (WCAG failure / Base UI Dialog warning).

## [S2] dim B — switch — Raw ramp --color-gray-200 used where semantic role --color-bg-muted-hover maps to the same stop

- **file:** `docs/components/switch.md`
- **where:** States (line 73, off-track hover)
- **evidence:** **hover** (enabled): off-track darkens to `--color-gray-200`; on-track darkens to `--color-bg-brand-hover`.
- **fix:** Replace `--color-gray-200` with `--color-bg-muted-hover`. theme.md defines `--color-bg-muted-hover: var(--color-gray-200)` (light) / `var(--color-gray-700)` (dark) and explicitly labels it "hover on a muted fill (Switch off-track)". Using the raw ramp also breaks dark mode (it would stay light gray-200 under .dark instead of remapping to gray-700).

## [S3] dim D — (cross) — size union diverges across form selectors, and Combobox falsely claims it 'matches Select'

- **file:** `/Users/kkatana/Projects/jenosize/jenosizeui/docs/components/combobox.md`
- **where:** Combobox 'Variants' + 'Fixed by design'; cross-ref Select Props
- **evidence:** Combobox: "**No `lg`/`xl` size** — only `sm` | `md` (matches Select / DropdownMenu)." — but Select declares `size | "sm" | "md" | "lg"` (default md), i.e. Select DOES have `lg`.
- **fix:** The size union is non-uniform: text/box fields Input, Textarea, Select, Dialog, Button expose sm|md|lg while Combobox, Checkbox, Radio, Switch, DropdownMenu, Command, Tabs expose sm|md. That tiering may be intentional, but Combobox's stated rationale is factually wrong — Combobox matches DropdownMenu/Command (sm|md), NOT Select (sm|md|lg). Either add `lg` to Combobox so the two sibling 'select' components align, or correct the claim to reference DropdownMenu/Command and explicitly note the Select↔Combobox size divergence in both specs (select.md, combobox.md).
- **verify:** adjusted → S3

## [S3] dim D — (cross) — Compound root naming inconsistent: bare `<Tabs>`/`<RadioGroup>` vs `X.Root` everywhere else

- **file:** `/Users/kkatana/Projects/jenosize/jenosizeui/docs/components/tabs.md`
- **where:** Tabs Anatomy/Props root; cross-ref RadioGroup vs Select/Dialog/Tooltip/DropdownMenu/Combobox/Command
- **evidence:** Tabs Props header is "### `Tabs` (root)" (root exported as `<Tabs>`), and RadioGroup is "### `RadioGroup` (root)" (`<RadioGroup>`), whereas every other compound uses `.Root`: `Select.Root`, `Combobox.Root`, `Tooltip.Root`, `Dialog.Root`, `DropdownMenu.Root`, `Command.Root`.
- **fix:** Standardize the compound entry-point convention. Either expose `Tabs.Root` / `RadioGroup.Root` to match the majority `.Root` pattern, or document the bare-root exception explicitly. As-is, `Select.Root` works but `Tabs.Root` does not, which is a discoverability trap (radio.md + tabs.md vs the rest).
- **verify:** adjusted → S3

## [S3] dim D — (cross) — `onOpenChange` signature: Combobox is the lone outlier passing `event`

- **file:** `/Users/kkatana/Projects/jenosize/jenosizeui/docs/components/combobox.md`
- **where:** Combobox.Root `onOpenChange`; cross-ref Dialog/Tooltip/DropdownMenu/Command
- **evidence:** Combobox.Root: "`onOpenChange` | `(open: boolean, event: Event) => void`" — but Dialog.Root, Tooltip.Root, DropdownMenu.Root, and Command.Dialog all declare "`onOpenChange` | `(open: boolean) => void`".
- **fix:** Align the open-state callback signature across all overlay components. Either add `event` to Dialog/Tooltip/DropdownMenu/Command `onOpenChange`, or drop it from Combobox, so `open`-controlled components share one signature.
- **verify:** adjusted → S3

## [S3] dim D — (cross) — Stretching a control: Button exposes `fullWidth` prop while sibling form controls require `className="w-full"`

- **file:** `/Users/kkatana/Projects/jenosize/jenosizeui/docs/components/button.md`
- **where:** Button Props `fullWidth`; cross-ref Input/Select/Combobox/Textarea Do/Don't
- **evidence:** Button: "`fullWidth` | `boolean` | `false` | Stretches to `w-full` of the container." vs Select Do: "Use `className=\"w-full\"` on `Select.Trigger` to stretch within a form row." and Input: "Use `className` for width/grid placement (`w-full`...)."
- **fix:** Pick one stretch mechanism for form-row controls. Either give Input/Select/Combobox/Textarea a `fullWidth` prop to match Button, or drop Button's `fullWidth` in favor of the documented `className="w-full"` contract everyone else uses. Mixing the two means full-width is a prop on Button but a className everywhere else.

## [S3] dim D — (cross) — `disabled` lives on different parts of trigger-based compounds

- **file:** `/Users/kkatana/Projects/jenosize/jenosizeui/docs/components/dropdown-menu.md`
- **where:** DropdownMenu.Trigger `disabled`; cross-ref Select.Root/Combobox.Root/Tooltip.Root
- **evidence:** DropdownMenu.Root has no `disabled`; it sits on the trigger — DropdownMenu.Trigger: "`disabled` | `boolean` | `false` | Disables opening." But Select.Root, Combobox.Root, and Tooltip.Root all put `disabled` on the Root.
- **fix:** Place `disabled` consistently. For overlay compounds, expose it on `.Root` (matching Select/Combobox/Tooltip) and/or on the Trigger uniformly, so disabling a DropdownMenu vs a Select doesn't require knowing which part owns the prop.

## [S3] dim C — (cross) — Peer-deps guide omits `cmdk`, so Command users are never told to install it

- **file:** `/Users/kkatana/Projects/jenosize/jenosizeui/docs/install.md`
- **where:** section (e) Peer dependencies — table (lines 164-169) and install commands (lines 157-162); also quick start (f)
- **evidence:** Peer table ends at: "| `sonner` | optional | only for the Sonner-backed Toast |" and the commands list only `react react-dom`, `tailwindcss`, `@base-ui/react`, `sonner` — there is no cmdk row or `pnpm add cmdk`, despite command.md / README.md (line 71: "command | `cmdk` + Base UI `Dialog`") requiring it.
- **fix:** Add a `cmdk` row to the peer table mirroring sonner (Required?: optional — only for the Command palette) and a guarded command `pnpm add cmdk  # ONLY if you use Command`. Keep it parallel to the existing sonner/toast treatment.
- **verify:** adjusted → S3

## [S3] dim C — (cross) — Icon import path inconsistency: select/combobox use `@jenosizeui/icons`, every other spec uses `lucide-react`

- **file:** `/Users/kkatana/Projects/jenosize/jenosizeui/docs/components/select.md`
- **where:** Usage example import (select.md line 29; combobox.md line 37)
- **evidence:** select.md line 29: import { GlobeIcon, FlagUsIcon, FlagThIcon } from "@jenosizeui/icons"; and combobox.md line 37: import { UserIcon } from "@jenosizeui/icons"; — whereas button.md/input.md/badge.md/dropdown-menu.md/command.md/tabs.md all use `from "lucide-react"`. The scoped `@jenosizeui/icons` package appears nowhere in install.md (not a peer, not documented) and uses a different scope than the unscoped `jenosizeui` package.
- **fix:** Change the select.md and combobox.md example imports to `from "lucide-react"` (matching the other six icon-using specs), or, if `@jenosizeui/icons` is a real package, document it as a peer/dependency in install.md and use it consistently across all specs.

## [S3] dim B — checkbox — `--text-md` listed in Tokens used but never referenced

- **file:** `docs/components/checkbox.md`
- **where:** Tokens used (line 128) vs Variants (lines 86-87)
- **evidence:** - `--text-md` (+ `--text-md--line-height`)
- **fix:** Both `md` and `sm` variants set label/description to `--text-sm` (lines 86-87), so `--text-md` is never consumed. Either remove `--text-md` / `--text-md--line-height` from the Tokens used list, or correct the `md` variant to use `--text-md` if larger text was intended.

## [S3] dim B — checkbox — `--color-fg` and `--font-weight-normal` listed but not referenced in Variants/States

- **file:** `docs/components/checkbox.md`
- **where:** Tokens used (lines 113, 126)
- **evidence:** - `--color-fg`
- `--font-weight-normal`
- **fix:** Neither `--color-fg` (label color) nor `--font-weight-normal` (description weight) appears in the Variants or States sections. Add them explicitly to the variant/state descriptions (e.g. label color `--color-fg`, description `--font-weight-normal`) or drop them from the Tokens used list so the list equals the tokens actually referenced.

## [S3] dim A — combobox — Purpose line exceeds 140-char limit

- **file:** `docs/components/combobox.md`
- **where:** Title / one-line purpose (line 3)
- **evidence:** > Searchable select / autocomplete: a fixed-styled text field that filters a listbox popup as you type, with optional async loading, empty state, and a documented multi-select (chips) mode.
- **fix:** Trim to <=140 chars, e.g. 'Searchable select / autocomplete: a fixed-styled field that filters a listbox popup as you type, with async loading and empty states.' Move the multi-select mention into the body.

## [S3] dim C — combobox — multiple mode is labeled 'roadmap' but treated as a shipped feature elsewhere

- **file:** `docs/components/combobox.md`
- **where:** Variants (Multiple mode, line 208) vs purpose / Props / Fixed by design
- **evidence:** ### Multiple (chips) mode — _roadmap_ ... it ships behind the roadmap flag.
- **fix:** Reconcile status: either mark `multiple` (Props row), the purpose line ('a documented multi-select (chips) mode'), and 'Fixed by design' ('Multi-select only via the documented `multiple` mode') as roadmap-gated too, or drop the 'roadmap' label if it ships in this version.

## [S3] dim B — combobox — Tokens used attributes --radius-sm to 'items' but body never does

- **file:** `docs/components/combobox.md`
- **where:** Tokens used — Radii (line 249)
- **evidence:** Radii: `--radius-sm` (items + chips), `--radius-md` (field), `--radius-xl` (popup)
- **fix:** Body assigns chips `--radius-sm` (Multiple mode) and the field/control `--radius-md` (Variants); item radius is undocumented. Remove the unsupported 'items' attribution from the --radius-sm bullet, or document the item radius in States/Variants to match.

## [S3] dim D — combobox — Size union drops lg, deviating from the sm/md/lg interactive convention

- **file:** `docs/components/combobox.md`
- **where:** Variants — size (line 201)
- **evidence:** **`size`** — `"sm" | "md"` (default **`"md"`**). ... No `lg`/`xl`
- **fix:** theme.md §3 documents sm/md/lg for every interactive component (Button, Input, Select). If the sm/md restriction is intentional and shared with Select/DropdownMenu, confirm those siblings also drop lg; otherwise add `lg` to match the convention. Default md is correct.

## [S3] dim G — command — `onKeyDown` used in Usage but not declared in Command.Input props

- **file:** `docs/components/command.md`
- **where:** Usage (nested-pages example, line 113) vs Props → Command.Input (lines 169-179)
- **evidence:** onKeyDown={(e) => {
- **fix:** Add an `onKeyDown?: (e: React.KeyboardEvent) => void` row to the Command.Input Props table (or document that native `<input>` props are forwarded via `...rest`). The nested-pages example depends on `onKeyDown`, but it appears nowhere in the props contract.

## [S3] dim B — dropdown-menu — Popup surface described as 'white' instead of referencing --color-bg

- **file:** `docs/components/dropdown-menu.md`
- **where:** Variants (line 189)
- **evidence:** The popup surface itself has no visual variants: one fixed look (white surface, `--color-border` hairline, `--shadow-lg`, `--radius-xl`).
- **fix:** Replace the prose color word "white surface" with "`--color-bg` surface". theme.md mandates "reference token names only — never hardcoded values", and the literal word "white" is dark-mode-unsafe (the surface is gray-950 under .dark). The token is already correct in Tokens used; only the Variants prose is loose.

## [S3] dim B — input — "Tokens used" lists tokens never referenced in Variants/States (or anywhere in the body)

- **file:** `docs/components/input.md`
- **where:** Tokens used (lines 116-137)
- **evidence:** - `--color-bg`
- `--color-fg-muted`
- `--font-sans`
- `--font-weight-medium`
- **fix:** Reconcile the list with actual usage: either reference these in States/Variants (e.g. document that the default control background is `--color-bg`, the hint/`Field.Description` text uses `--color-fg-muted`, and the label uses `--font-sans` + `--font-weight-medium` + `--text-sm`), or remove the unreferenced bullets. As written they appear only in the Tokens-used list and nowhere else in the spec, so the list does not equal the tokens referenced in Variants/States.

## [S3] dim B — radio — "Tokens used" lists tokens never referenced in Variants/States

- **file:** `docs/components/radio.md`
- **where:** Tokens used (lines 106, 115, 116)
- **evidence:** - `--color-fg-muted` ... - `--font-weight-medium` - `--font-weight-normal`
- **fix:** Per rule B(4) the bullet list must equal tokens referenced in Variants/States. Either reference them where they are actually consumed (label weight = `--font-weight-medium`, description color = `--color-fg-muted`, description weight = `--font-weight-normal`) by adding them to the Variants/States text, or remove these three bullets from "Tokens used". The description text color in particular is never specified anywhere in Variants or States.

## [S3] dim C — radio — Anatomy attributes `size` (and `orientation`) context to Base UI RadioGroup

- **file:** `docs/components/radio.md`
- **where:** Anatomy compose tree (line 15)
- **evidence:** RadioGroup (Base UI RadioGroup — owns value, name, orientation, size context)
- **fix:** Base UI `RadioGroup` exposes value/name/defaultValue/onValueChange/disabled/required but has no `size` prop (and `size` is explicitly our context per line 12 "size flows to items via context"); orientation is likewise our layout-only prop (line 86 "No token impact; layout only"). Reword the parenthetical to separate Base UI-owned props (value, name, required, disabled) from our additions (size + orientation context) so it doesn't imply Base UI provides size/orientation.

## [S3] dim G — switch — False justification: claims no semantic role matches the off-track hover delta

- **file:** `docs/components/switch.md`
- **where:** Tokens used (line 84)
- **evidence:** `--color-gray-200` — off-track hover fill (only raw ramp stop; no semantic role matches this hover delta)
- **fix:** The claim is factually wrong and contradicts theme.md: `--color-bg-muted-hover` maps to exactly gray-200 and its comment names it "Switch off-track" hover. Remove this raw-ramp bullet and reference `--color-bg-muted-hover` instead.

## [S3] dim B — tabs — Extra token in "Tokens used": --radius-full is never referenced in Variants/States

- **file:** `docs/components/tabs.md`
- **where:** Tokens used → Radii (line 126)
- **evidence:** - Radii: `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-full`
- **fix:** The "Tokens used" list must equal the tokens actually referenced. --radius-full does not appear in Variants or States (the only radii used are --radius-lg for the pill track, --radius-md for the pill indicator/focus ring, and --radius-sm for the underline focus ring). Either remove `--radius-full` from this bullet, or — if the count badge is intended to be pill-shaped — add an explicit `--radius-full` reference to the badge description in States/Variants.

## [S3] dim A — toast — Facade Props table uses non-conforming columns

- **file:** `docs/components/toast.md`
- **where:** Props → `toast(...)` — imperative facade table (~line 89)
- **evidence:** | Method | Signature | Description |
- **fix:** Template requires every Props table to use columns EXACTLY "Prop | Type | Default | Description". Convert the facade table to those columns (e.g. Prop = method name, Type = signature, Default = "—") rather than "Method | Signature | Description".

## [S3] dim B — toast — `--text-xs` in Tokens used but never referenced; contradicts States

- **file:** `docs/components/toast.md`
- **where:** Tokens used (line 148) vs States (line 131)
- **evidence:** `--text-xs` (+ `--text-xs--line-height`)
- **fix:** States (line 131) types BOTH title and description as text-sm, so `--text-xs`/`--text-xs--line-height` are never consumed in Variants/States. Either remove `--text-xs`/`--text-xs--line-height` from Tokens used, or correct States to specify `--text-xs` where intended (e.g. the description or a meta/timestamp line).

## [S3] dim G — tooltip — State hook uses Radix-style data-state, but the named primitive (Base UI) exposes data-open/data-closed

- **file:** `docs/components/tooltip.md`
- **where:** States (lines 82-83)
- **evidence:** - **open** — `data-[state=open]` / `data-starting-style` ... - **closed** — `data-[state=closed]` / `data-ending-style`
- **fix:** Base UI Tooltip.Popup exposes `data-open`/`data-closed` (not Radix's `data-state`); the spec already correctly cites `data-starting-style`/`data-ending-style`/`data-side` from Base UI, so change the selectors to `[data-open]` / `[data-closed]` for consistency with the declared primitive.

## [S4] dim C — (cross) — Surface token --color-bg-muted-hover defined in theme.md but missing from glance

- **file:** `docs/README.md`
- **where:** Foundation tokens at a glance → Semantic roles → Surfaces bullet
- **evidence:** _Surfaces:_ `--color-bg`, `--color-bg-subtle`, `--color-bg-muted`, `--color-bg-brand`,
  `--color-bg-brand-hover`, `--color-bg-brand-soft`.
- **fix:** Add `--color-bg-muted-hover` to the Surfaces list (defined in theme.md @theme line 106, dark remap line 170, mapping table line 221: gray-200 / gray-700, 'Hover on a muted fill (Switch off-track hover)').
- **verify:** adjusted → S4

## [S4] dim C — (cross) — Border tokens --color-border-success and --color-border-warning missing from glance

- **file:** `docs/README.md`
- **where:** Foundation tokens at a glance → Semantic roles → Borders bullet
- **evidence:** _Borders:_ `--color-border`, `--color-border-strong`, `--color-border-brand`,
  `--color-border-error`.
- **fix:** Add `--color-border-success` and `--color-border-warning` to the Borders list (defined in theme.md @theme lines 124-125, dark remap lines 188-189, mapping table lines 235-236: success-300 / warning-300 light, used for success/warning outline badge borders).
- **verify:** adjusted → S4

## [S4] dim C — (cross) — Semantic-role count '~25 tokens' understates the 29 tokens actually defined

- **file:** `docs/README.md`
- **where:** Foundation tokens at a glance → Semantic roles header (also Dark mode bullet)
- **evidence:** **Semantic roles** (~25 tokens, light → dark; **use these in components**):
- **fix:** Update the count to match reality. theme.md defines 29 semantic-role tokens (Surfaces 7, Foreground 6, Borders 6, Ring 2, Feedback 8); change '~25' here and in the Dark mode bullet ('re-points only the ~25 semantic role tokens') to ~29 once the missing tokens above are added.
- **verify:** adjusted → S4

## [S4] dim D — (cross) — Leading-icon prop named `leadingIcon` on Button/Input but `icon` on every item/badge/tab

- **file:** `/Users/kkatana/Projects/jenosize/jenosizeui/docs/components/button.md`
- **where:** leading-icon prop naming; cross-ref Input vs Badge/Tabs/Select/Combobox/DropdownMenu/Command items
- **evidence:** Button: "`leadingIcon` | `React.ReactNode` ... Icon element rendered before the label" (and `trailingIcon`); Input also uses `leadingIcon`. But Badge/Tabs.Tab/Select.Item/Combobox.Item/DropdownMenu.Item/Command.Item all use "`icon` | `ReactNode` | — | Optional leading icon".
- **fix:** Document/normalize the rule: components with two icon slots use `leadingIcon`/`trailingIcon`; single-slot components use `icon`. Tabs.Tab and Badge are single-leading-icon yet diverge from Button's `leadingIcon` naming, so at minimum state the convention in a shared API-conventions doc so consumers stop guessing between `icon` and `leadingIcon`.
- **verify:** adjusted → S4

## [S4] dim D — (cross) — className contract wording is not uniform (cosmetic phrasing drift)

- **file:** `/Users/kkatana/Projects/jenosize/jenosizeui/docs/components/dropdown-menu.md`
- **where:** `className` prop descriptions across all specs
- **evidence:** DropdownMenu.Item: "Layout-only overrides." / Content: "Layout-only overrides (e.g. `min-w`); never restyles the surface."; Dialog/Tabs/Radio: "Layout/spacing overrides only (merged via `cn()`)."; Button: "**Layout/spacing only** (margin, flex/grid placement, width). Merged via `cn()`. Never restyle internals."
- **fix:** Adopt one canonical sentence for the className contract (e.g. "Layout/spacing only (margins, placement, width); merged via cn(); never restyles internals") and reuse it verbatim. The intent is identical everywhere; the varied phrasing ("Layout-only overrides" vs "Layout/spacing overrides only" vs "Layout/spacing only") just adds noise and ambiguity about whether the contracts differ.
- **verify:** adjusted → S4

## [S4] dim C — (cross) — Base UI version drift: manifest pins `>=1` but the peer table states no version

- **file:** `/Users/kkatana/Projects/jenosize/jenosizeui/docs/install.md`
- **where:** section (e) peer table (line 168) vs section (c) package.json snippet (line 107)
- **evidence:** package.json (line 107): "@base-ui/react": ">=1" but the human peer table (line 168) lists "| `@base-ui/react` | yes | headless primitive behind every interactive component |" with no version — even though the same table DOES pin react ("yes (>=18)", line 166) and tailwind ("`tailwindcss` (v4)", line 167). The install command (line 160) `pnpm add @base-ui/react` is likewise unpinned, so consumers get the latest alpha, which for an alpha-stage primitive with breaking changes between releases can mismatch what the components were authored against.
- **fix:** State the `>=1` constraint in the peer table row and in the install command (e.g. `pnpm add @base-ui/react@>=1`), matching how react and tailwind versions are already shown, so the docs and manifest agree.
- **verify:** adjusted → S4

## [S4] dim C — (cross) — `sonner` is declared only in `peerDependenciesMeta`, not in `peerDependencies`

- **file:** `/Users/kkatana/Projects/jenosize/jenosizeui/docs/install.md`
- **where:** section (c) — package.json snippet (lines 105-110)
- **evidence:** "peerDependencies": { "react": ">=18", "react-dom": ">=18", "tailwindcss": ">=4", "@base-ui/react": ">=1" }, "peerDependenciesMeta": { "sonner": { "optional": true } } — sonner appears in peerDependenciesMeta but is absent from peerDependencies. (Note: prose treats sonner correctly as optional/toast-only in toast.md line 8 and the section (e) table, so it is not 'treated as required' anywhere — the issue is the manifest shape.)
- **fix:** Per npm semantics, `peerDependenciesMeta` only annotates peers already listed in `peerDependencies`; a meta-only entry is effectively undeclared. Add `"sonner": ">=1"` to `peerDependencies` while keeping the `peerDependenciesMeta.sonner.optional` flag, so the optional Toast peer is actually expressed (and apply the same both-fields pattern when adding cmdk).
- **verify:** adjusted → S4

## [S4] dim G — avatar — "always has an accessible name" is overstated for the nameless avatar

- **file:** `docs/components/avatar.md`
- **where:** Props — `alt` row (line ~53); contradicted by Usage line 36
- **evidence:** Alt text for the `<img>`. Falls back to `name` so the avatar always has an accessible name.
- **fix:** Soften the claim: when both `name` and `src`/`alt` are omitted (e.g. the icon-only `<Avatar shape="square" size="xl" />` shown in Usage) the avatar has no accessible name and is purely decorative. State that an accessible name is guaranteed only when `name` (or explicit `alt`) is provided.

## [S4] dim H — badge — Purpose line exceeds the 140-character limit (142 chars)

- **file:** `docs/components/badge.md`
- **where:** Title / one-line purpose (line 3)
- **evidence:** > Small non-interactive status/label chip with a fixed 5-color palette, three fill styles, and an optional dot, leading icon, or dismiss button.
- **fix:** Trim to <=140 chars, e.g. "Small non-interactive status/label chip: fixed 5-color palette, three fill styles, optional dot, leading icon, or dismiss button."

## [S4] dim H — checkbox — Usage example uses `useState` without importing it

- **file:** `docs/components/checkbox.md`
- **where:** Usage (lines 28-31)
- **evidence:** import { Checkbox } from "jenosizeui";

export function Example() {
const [checked, setChecked] = useState(false);

- **fix:** Add `import { useState } from "react";` to the Usage snippet so the realistic TSX example compiles.

## [S4] dim C — checkbox — Accessibility cites `readOnly` but it is not an exposed prop

- **file:** `docs/components/checkbox.md`
- **where:** Accessibility — From the primitive (line 136)
- **evidence:** Reflects `disabled`, `required`, `readOnly` and emits `data-checked` / `data-unchecked` / `data-indeterminate` / `data-disabled` state attributes used for styling.
- **fix:** `readOnly` is not in the Props table nor noted as a passthrough. Either add a `readOnly?: boolean` row to the Props table (or a general Base UI passthrough note) or remove `readOnly` from this sentence to avoid implying an undocumented prop.

## [S4] dim C — combobox — Anatomy cites Combobox.ItemText but it is absent from the Primitive sub-component list

- **file:** `docs/components/combobox.md`
- **where:** Anatomy intro (line 12) vs Primitive list (line 6)
- **evidence:** `Item` folds `ItemText` + `ItemIndicator`
- **fix:** Add `Combobox.ItemText` to the Primitive sub-component enumeration on the Primitive line, or correct the Anatomy prose to match the listed parts (it lists ItemIndicator but not ItemText).

## [S4] dim H — combobox — Empty example renders a literal {query} placeholder with out-of-scope variable

- **file:** `docs/components/combobox.md`
- **where:** Usage (async example, line 74)
- **evidence:** <Combobox.Empty>No people match “{`{query}`}”.</Combobox.Empty>
- **fix:** `query` is only the param of handleInputChange and is not in render scope; the `{`{query}`}` expression prints the literal text '{query}'. Use the controlled inputValue (e.g. {inputValue}) or simplify to static copy like 'No people found.'

## [S4] dim H — dialog — Malformed inline JSX snippet missing opening angle bracket

- **file:** `docs/components/dialog.md`
- **where:** Do / Don't (line 200)
- **evidence:** `Dialog.Close render={<Button variant="secondary">Cancel</Button>} />`
- **fix:** Add the missing leading `<` so the inline code reads `<Dialog.Close render={<Button variant="secondary">Cancel</Button>} />`, matching the valid element in the Usage example (line 50).

## [S4] dim H — dropdown-menu — Usage TSX uses useState without importing it

- **file:** `docs/components/dropdown-menu.md`
- **where:** Usage (lines 32-37)
- **evidence:** const [density, setDensity] = useState("comfortable");
- **fix:** Add `import { useState } from "react";` to the Usage example imports (only `jenosizeui` and `lucide-react` are currently imported).

## [S4] dim A — radio — Unselected resting control appearance documented only in Accessibility prose

- **file:** `docs/components/radio.md`
- **where:** Variants / States vs Accessibility (line 121)
- **evidence:** the styled circle's resting border uses `--color-border-strong` so the control is perceivable against `--color-bg`
- **fix:** The default unselected resting border (`--color-border-strong`) and resting fill are not described in Variants or States (which jump straight to hover/selected/disabled). Add a resting line to the "Both:" Variants bullet, e.g. "unselected resting: border `--color-border-strong`, fill `--color-bg`", so the base state is documented where an implementer expects it.

## [S4] dim A — select — One-line purpose exceeds 140-char limit

- **file:** `docs/components/select.md`
- **where:** Title + purpose (line 3)
- **evidence:** Single-select dropdown with a fixed-styled trigger and listbox popup, built on Base UI Select. Items support an optional leading icon and a selected check.
- **fix:** Trim to <=140 chars (currently 155), e.g. drop the trailing sentence: "Single-select dropdown with a fixed-styled trigger and listbox popup, built on Base UI Select, with optional item icons."

## [S4] dim A — select — Two parts share one Props table

- **file:** `docs/components/select.md`
- **where:** Props (Select.Group / Select.GroupLabel)
- **evidence:** ### `Select.Group` / `Select.GroupLabel`
- **fix:** Per the template's "one table per part" rule, split into a `Select.Group` table and a `Select.GroupLabel` table (even if both only expose `children` + `className`).

## [S4] dim B — switch — Tokens used lists --color-fg and --font-weight-medium that are never referenced in Variants or States

- **file:** `docs/components/switch.md`
- **where:** Tokens used (lines 86-87, 93) vs Variants/States
- **evidence:** `--color-fg` — label text color
  ...
  `--font-weight-medium` — label weight (Label text style)
- **fix:** The Tokens-used list must equal tokens referenced in Variants/States. The label's resting color (`--color-fg`) and weight (`--font-weight-medium`) are never described there (Variants only shows `text-sm`; States only mentions disabled `--color-fg-disabled`). Add the label resting color/weight to the Variants "Label text" column (or a States entry) so these tokens are anchored.
- **verify:** adjusted → S4

## [S4] dim H — switch — Radius token written without the -- prefix, inconsistent with Tokens used

- **file:** `docs/components/switch.md`
- **where:** Variants table (lines 64, 65, 68)
- **evidence:** `h-5 w-9` (20×36px), `radius-full`, 2px inset
- **fix:** Write the token as `--radius-full` (as Tokens used line 91 does) wherever it appears in the Variants table and the thumb line, instead of `radius-full`.

## [S4] dim H — tooltip — Default value not bolded in Variants — only the "(default)" annotation is bold, deviating from the house convention

- **file:** `docs/components/tooltip.md`
- **where:** Variants (lines 76-77)
- **evidence:** - **`side`** — `"top"` (**default**) | `"right"` ... - **`arrow`** (`showArrow`) — `true` (**default**) | `false`
- **fix:** Bold the default value itself per the template ("DEFAULT value in bold") and the house convention used in theme.md (e.g. "**`md`** (default)"): write **`"top"`** and **`true`** rather than bolding the parenthetical word.

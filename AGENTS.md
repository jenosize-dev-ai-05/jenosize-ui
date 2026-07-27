# AGENTS.md — jenosizeui

House rules for any AI agent (Claude Code, Codex, Cursor, …) working in this repo. This is
the always-loaded **static context**. Heavy, task-specific procedures live in **skills**
(loaded on demand) — see [Static vs dynamic context](#static-vs-dynamic-context).

> Human docs are the source these rules are lifted from: `docs/README.md`,
> `docs/IMPLEMENTATION-PLAN.md`, `docs/theme.md`, `docs/components/_TEMPLATE.md`. If a rule here
> and a human doc ever disagree, the human doc wins — fix this file.

---

## 1. What this repo is — the one golden rule

`jenosizeui` is a **personal, me-only, opinionated React component library**. Its shape is
**styled-on-headless**: behavior + accessibility come from a headless primitive (almost always
[Base UI](https://base-ui.com) — `@base-ui/react`); **the visuals are 100% ours**.

> **Golden rule:** keep Base UI for behavior/a11y; write our own Tailwind visuals on top.
> It is **original code** — NOT a copy-paste registry, NOT shadcn or Untitled UI used as a base.

Opinionated, not flexible: few fixed variants, strong defaults, no arbitrary color/style props.
Distributed as a **git dependency pinned by tag** — never published to npm.

## 2. Tech stack & toolchain

- React 18+ (`react` / `react-dom` peer `>=18`; dev runs on React 19), `@base-ui/react` 1.6.
- **Tailwind CSS v4, CSS-first** — tokens in `src/styles/theme.css` via `@theme`. There is **NO
  `tailwind.config.js`** and there must never be one.
- `tsup` → `dist/index.js` + `.d.ts` (ESM; react/react-dom/@base-ui externalized).
- Vite + `@tailwindcss/vite` for the `playground/` dev app. `cn()` = `clsx` + `tailwind-merge`.
- **pnpm**, Node 22, TypeScript 5.6 (strict; `verbatimModuleSyntax`, `noUncheckedIndexedAccess`).

## 3. Commands

| Command                                     | What                                                              |
| ------------------------------------------- | ----------------------------------------------------------------- |
| `pnpm dev`                                  | Vite playground (http://localhost:5173)                           |
| `pnpm typecheck`                            | `tsc --noEmit`                                                    |
| `pnpm build`                                | `tsup` + `build:css` → `dist/`                                    |
| `pnpm lint` / `pnpm format:check`           | eslint / prettier gates                                           |
| `pnpm test:run`                             | Vitest (unit + a11y)                                              |
| `pnpm gen:component <name> --primitive <x>` | scaffold a component (see the `new-component` skill)              |
| `pnpm check:component <name>`               | the deterministic component gate                                  |
| `pnpm docs:check`                           | docs↔source prop-drift gate (bespoke props documented)            |
| `pnpm play:check`                           | playground "always show the code" gate                            |
| `pnpm snippet:check`                        | playground "code is self-contained" gate (no opaque refs shown)   |
| `pnpm compound:check`                       | opinionated-compound-API gate (flat default + dotted displayName) |
| `pnpm slots:check`                          | slot-naming gate (`leading`/`trailing`, never `*Icon`)            |
| `pnpm seamless:check`                       | seamless-affordance gate (boxless `seamless` prop; bans the hack) |

## 4. LOCKED conventions (verbatim from `docs/IMPLEMENTATION-PLAN.md`)

Every component follows these — do not deviate:

- **Styling:** Tailwind utilities over `@theme` semantic-role tokens only (`bg-bg-brand`,
  `text-fg`, `ring-ring`, …); **no raw ramp stops in components**; no `tailwind.config.js`.
- **Variants:** small `cva`-like map keyed by concrete unions; default in the type.
- **`className`:** layout/spacing only, merged via `cn()`; **never restyles internals.**
- **Validity:** `invalid?: boolean` (+ `error?: string`) wired through Base UI `Field`.
- **Polymorphism:** Base UI `render` prop via `useRender` — **no `as` string prop.**
- **Sizing:** `sm` (h-9) · **`md` (h-10, default)** · `lg` (h-11).
- **Slots:** a leading/trailing content slot is **always** named **`leading` / `trailing`** (never
  `leadingIcon`/`trailingIcon`/`startIcon`/`endIcon`) and is **node-typed** (`React.ReactNode`) — the
  caller composes the node (`<Avatar>`/`<Badge>`/icon/dot) and owns its size; the component just
  places it (`aria-hidden`, `shrink-0`; a bare `<svg>` auto-sizes via `[&>svg]:size-*`). This is
  **one name across the whole library** so callers + code-gen never guess. A **text affix** is not
  a separate slot — pass a **string** to `leading`/`trailing` (it renders as muted affix text, e.g.
  Input `leading="https://"`); there is no `prefix`/`suffix`. Enforced by `pnpm slots:check` (bans
  `leadingIcon`/`trailingIcon`/`startIcon`/`endIcon`/`iconLeading`/`iconTrailing`/`prefix`/`suffix`).
  Genuinely out of scope (different concepts, keep their names): a single-icon control's `icon` (e.g.
  `ButtonUtility`) and interactive bordered `leadingAddon`/`trailingAddon`. `supporting` is a
  listbox-only field (Select/Combobox), not a universal slot.
- **Seamless:** an interactive control that must sit **flush inside an `<Input>` add-on slot** (a Copy
  button, a protocol/currency picker) exposes a boolean **`seamless`** prop that drops its own box
  (radius/shadow/ring/border/bg + the offset focus outline) — never a hand-rolled `rounded-none border-0
shadow-none ring-0` className pile, and never spelled `borderless`/`bare`/`flush`/`unstyled`/`naked`.
  Inside a slot it auto-derives its divider + size-matched bleed + `self-stretch` from the host context
  (`src/lib/seamless.tsx`) and defers focus to the host; standalone it keeps an inset ring. Field-wrapped
  controls (Select/NativeSelect) bypass `FieldFrame` when seamless (no `label`/`hint` — use `aria-label`).
  Capable today: **Button, Select, NativeSelect**. Full doc: **`docs/seamless-policy.md`**. Enforced by
  `pnpm seamless:check`.

## 5. Component file pattern

Each component is `src/components/<name>/<Name>.tsx`, exported from `src/index.ts`. Visual
classes live in small `const` maps composed by `cn()`:

```ts
const BASE = "…shared classes…";
const VARIANT: Record<Variant, string> = { … };
const SIZE: Record<Size, string> = { … };
const className_ = cn(BASE, VARIANT[variant], SIZE[size], className); // className = layout only
```

Canonical exemplars — read these instead of guessing:

- **`src/components/button/Button.tsx`** — `useRender` + `mergeProps` polymorphism (no `as`); BASE/VARIANT/SIZE.
- **`src/components/input/Input.tsx`** — the `Field` validity contract.
- **`src/components/badge/Badge.tsx`** — pure styled `<span>` (no primitive).
- **`src/components/avatar/Avatar.tsx` + `shared.ts`** — compound (Base UI Root/parts + internal style-map).

## 6. Field / validity contract

`Field`-based controls (Input, Textarea, Select, Combobox, Checkbox, Radio, NumberInput,
DateInput, FileInput, PaymentInput, TagInput — plus the **RadioGroup / CheckboxGroup** groups) wire
validity through Base UI `Field`: `invalid?: boolean`; a **non-empty** `error?: string` **implies**
`invalid`; the error message renders via `Field.Error` and the hint (`Field.Description`) is hidden
while an error shows. (**Switch** is the one form control with **no** validity — it is a setting
toggle, never "invalid".)

This contract is **centralized — do NOT copy Input's JSX.** Use `useFieldValidity(invalid, error)`
with one of the two internal scaffolds from `src/components/field/` (like `avatar/shared.ts`):

- **`FieldFrame`** — a **single** control. Owns `Field.Root` + label (+ required `*`) + optional help
  tooltip + hint + error; the control tree is its `children`. Pass `labelId` when the trigger/input
  wires `aria-labelledby` itself (Select / Combobox / DateInput). Bar geometry from `control-size.ts`
  (`BAR_SIZE` / `SHELL_SIZE` / `CONTROL_TEXT` / …).
- **`FieldGroupFrame`** — a **group** of controls (RadioGroup, CheckboxGroup). Identical chrome, but
  the label is a plain element named via `aria-labelledby={labelId}` (**never** a `<label>` — a group
  has many controls and a `<label>` would activate one). The caller generates `labelId` and sets the
  same id as `aria-labelledby` on the Base UI group root.

Toggle-style rows (Checkbox / Radio item / Switch) lay out via **`OptionRow`** (control beside a
label+hint column, whole-row clickable, optional `bordered` card) — NOT a frame. Their `required` is
**aria-only**: no visible `*` (the `*` is a field/group-label convention, matching UUI). Compose a
marker into the `label` node if a lone toggle needs a visible indicator.

**Boolean controls are invalid only while `required && !checked`.** A Checkbox / Radio item / Switch
that is checked has satisfied its requirement, so it can **never** be invalid — the form layer drives
`invalid`/`error` onto the _unchecked_ state only. The checked brand ring deliberately covers the
error ring (so a "checked + invalid" state renders no red — correct, because it must not exist); never
author that contradictory combination in code or demos.

## 7. Token discipline — `theme.css` is the source of truth

`src/styles/theme.css` declares the **primitive ramps** (`gray/brand/success/warning/error`
`25`–`950`) and the **semantic roles**. Components use **semantic roles only**:

- Surfaces `bg-bg`, `bg-bg-subtle`, `bg-bg-muted`(`-hover`), `bg-bg-brand`(`-hover`/`-soft`),
  solid fills `bg-bg-neutral-solid` / `bg-bg-success-solid` / `bg-bg-warning-solid` / `bg-bg-error`,
  scrim `bg-bg-overlay`.
- Foreground `text-fg`, `text-fg-muted`, `text-fg-subtle`, `text-fg-disabled`, `text-fg-brand`,
  `text-fg-on-brand`, feedback `text-fg-success/-warning/-error`.
- Borders `border-border`(`-strong`/`-brand`/`-error`/`-success`/`-warning`); ring `ring-ring`/`ring-ring-error`.
- Soft surfaces `bg-bg-success-soft/-warning-soft/-error-soft`.

> The Tailwind v4 utility for `--color-bg-brand` is `bg-bg-brand` (the `bg-bg-` prefix is correct,
> not a typo). Same for `bg-bg-overlay`, `bg-bg-neutral-solid`, etc.

**Forbidden in `src/components/**`:** raw ramp stops (`bg-gray-600`, `text-brand-500`, …), hex/oklch
literals, and a `tailwind.config.js`. If a needed color has no semantic role, **add the role to
`theme.css`** (with a `.dark` pairing if it isn't a constant scrim) — never reach past the token layer.

## 8. The Untitled UI 1:1 visual contract

Every component and every playground page must **visually clone [Untitled UI React](https://www.untitledui.com/react/components) 1:1.**

- **Fidelity is visual only.** Match the look exactly — height, padding, radius, shadow,
  typography, color, and every interaction state (hover / focus-visible / active / disabled /
  open / selected) in **both light and `.dark`**. We keep Base UI for behavior/a11y.
- **Reference, don't copy.** Untitled UI React is MIT for its free tier
  (`github.com/untitleduico/react`, built on Tailwind v4 + React Aria — _not_ Base UI). Read their
  source as the **reference for exact visual values**, then re-express those values as **our
  semantic `@theme` tokens** on **our Base UI structure**. Do not paste their React Aria code, and
  do not paste their literal `gray-600`/`brand-500` classes (map them to our roles — see §7).
- **Read the source locally.** A gitignored read-only checkout lives at
  `.refs/untitledui-react/` (sync/refresh with `pnpm ref:uui`): source under
  `components/base/<folder>/`, classic pre-v8 ramps in `.storybook/colors.css`, tokens in
  `styles/theme.css`. Prefer this over WebFetch — faster, offline, one pinned commit. Never read
  `components/application/` (PRO).
- **Free tier only.** Foundational components (button, input, avatar, badge, tooltip, checkbox,
  radio, select, toggle, textarea, …) are MIT and fair to reference. **PRO page examples
  (dashboards/settings) are NOT MIT — do not reference or commit them.**
- The full porting workflow + a raw-class→semantic-token cheat-sheet live in the
  **`new-component` skill** (`.claude/skills/new-component/`), loaded on demand.

## 9. Playground conventions

`playground/` is a hash-router app driven by `playground/components-registry.ts`
(`RegistryEntry{slug,title,page,status:'ready'|'todo'}`). **`playground/pages/AvatarPage.tsx` is
the exemplar `ready` page** (live playgrounds with code-gen + `ExampleBlock`s + `PageHeader`).

**Every `ready` page is STORY-FIRST — it sells the component, then documents it.** The locked
structure (exemplar: `AvatarPage.tsx`):

1. **Kitchen-sink playground** — one all-in-one live Playground (a control for every prop + code-gen).
2. **Stories** — the headline. Lead with **real-context compositions** (the component doing its actual
   job in a believable UI fragment, ideally with a focused mini-playground), then **behavioral stories**
   from the generic rubric — the behaviours a variant grid never shows: empty/fallback, media resilience
   (broken image, non-square/oversized source), loading, overflow/quantity, error-in-context.
3. **The family** — a focused playground per sibling component, if any.
4. **Reference** (appendix) — the exhaustive matrix: **every variant · size · applicable state · slot ·
   public prop**, all in **light AND dark**. Coverage lives here so the stories stay focused — it is
   NOT dropped.

Lead with what the component is FOR and how it behaves under real conditions; keep exhaustive coverage
as the appendix. To finish a component: build that story-first page, then flip its registry entry
`todo`→`ready`. (Full structure + generic behavioral rubric: `.claude/skills/new-component/references/eval-rubric.md`.)

**Always show the code (enforced).** Every interactive playground — the kitchen-sink AND each
behavioral/story mini-playground — must render the **source that reproduces its preview**: a
`<CodeBlock code={build…Code(state)} />` (code-gen reflecting the live controls; put it in
`StoryPlayground`'s `footer` prop) or an enclosing `<ExampleBlock>` (its built-in Preview/Code
toggle). A preview with controls but no code is half a doc. `pnpm play:check` gates this
(`scripts/check-playground-code.mjs`): controls present ⇒ code present.

**Show self-contained code (enforced).** "Shows code" is not enough — the shown source must be
**copy-pasteable and faithful to the preview**. Two rules: (a) a snippet must reference **only symbols
the reader can see** — library components/icons a reader can import, or things defined **inline in the
same snippet** — **never** a page-local data const (`items={MANY_TABS}`) or a phantom/local component
(`content: <Preview/>`); inline the real data or define an in-snippet helper. (b) code generated from
live controls (`build…Code`) must **serialize from the SAME config the preview renders from**, so the
two can't drift (a status dot, exact label, placeholder present in the preview must appear in the code).
`pnpm snippet:check` gates rule (a) deterministically (`scripts/check-playground-snippets.mjs`); rule
(b) — render↔code parity — is a review concern a static gate can't prove, so keep the single-source
discipline. Idiomatic doc abstractions (a generic `onClick={() => {}}`, a lowercase stand-in var,
elided surrounding layout) are fine — they don't misrepresent the component's own props.

**Readable, not a wall (convention).** A shown snippet that presents **multiple sibling examples** must
not read as one undifferentiated cluster: separate each distinct example with a **blank line** and a
short comment naming it (`{/* solid — emphasis */}` for JSX, `// …` for imperative), mirroring the
block's description. Exemplar: `BadgePage.tsx` `GLANCE_CODE`. **Exception:** a uniform one-prop grid
(a sizes row `sm/md/lg`, a tones row) needs only blank-line separation — don't comment every
identical-shape item. Note that a `<CodeBlock>`/`<ExampleBlock>` whose children are wrapped in one
`<div>` still auto-serializes to a single wall, so such blocks need an explicit `code={…}` to be
readable. This is a review concern (not gated) — the serializer (`playground/ui/childrenToCode.ts`)
only blank-line-separates top-level siblings.

**Dev server + screenshots (avoid the theme/port traps):** the dev server is pinned to
**`:5173`** (`strictPort` — a second `pnpm dev` errors instead of hopping to 5174/5176; reuse the
running one). The route is **`/#/components/<slug>`** (not `/#/<slug>`). Theme is a **global**
`.dark` class + `localStorage["jz-theme"]`, so for ANY fidelity screenshot (MCP/manual) **pin the
theme via the `?theme=light|dark` URL override** and full-reload — e.g.
`http://localhost:5173/?theme=dark#/components/switch` — and **capture both**; never trust the
tab's current toggle state. The `eval:visual` / `test:visual` harnesses already pin theme in
isolated headless contexts, so a human toggling elsewhere can't corrupt them.

## 10. Guardrails

The "no raw ramp" and "no `as` prop" rules are enforced at three layers sharing one vocabulary:

- **Edit-time** (advisory): a Claude Code hook (`.claude/hooks/guard-visual-contract.mjs`) warns on
  raw ramps and blocks an `as=` prop inside `src/components`.
- **CI** (blocking): the eslint rule in `eslint.config.mjs` (`no-restricted-syntax`).
- **Scaffold gate** (blocking): `pnpm check:component`.

Escape hatch for a genuinely irreducible raw ramp: annotate the line `/* raw-ramp-ok: <reason> */`.
Prefer adding a semantic token instead (that's what `bg-bg-overlay` / `bg-bg-*-solid` are).

## 11. List API policy — data-first, flat-only

Full doc: **`docs/api-policy.md`** (source of truth; this section is the summary).

**Decision rule:** a list-driven component is **data-first, flat-only** (its whole public API is a
canonical `options` prop + bounded props, with **no exported compound parts**) **iff** every item =
`value + label + fixed display metadata` **and** items are homogeneous. Else **compound-first** (a bare
parts-namespace, no `options`).

- **Tier A · data-first, flat-only** (`options` prop, **zero public parts**): **Select, Combobox,
  RadioGroup, CheckboxGroup, TagGroup**. `<Select options=…/>` renders the whole control from data; there
  is no `Object.assign` parts-namespace, no trailing `children`, and no "omit `options` = alias of `.Root`"
  mode (all removed). Capabilities the old parts held are bounded props: `actions={[{label,onClick,icon?}]}`
  (pinned footer action rows) ＋ `meta` (muted footer status line), `emptyMessage` / `loading` /
  `loadingMessage`, `filter={null}`+`onInputChange` (async search), the root `selectionIndicatorAlign`
  enum, `selectAllLabel`/`allValues` (CheckboxGroup), and the fixed option metadata.
- **DropdownMenu + Tabs · data-first, flat-only too** — but their data channel is **`items`**:
  DropdownMenu takes a recursive union of _actions_ (action / separator / group / submenu / checkbox /
  radio) plus a `trigger` element and `header` / `footer` node slots; Tabs takes `TabItem[]`
  (`value` + `label` + `leading`/`trailing` + `content`, a node or a lazily-evaluated thunk) and renders
  strip ＋ panels itself. NOT value-`options`: their rows are actions / panels, not a value selection, so
  they are the two flat controls whose prop is `items`.
- **Tier B · compound-first** (no `options`): **currently NONE.** Tabs was the last member and is now flat,
  so the `TIER_B` allowlist is empty. (Dialog / AlertDialog are FLAT too — `trigger`/`title`/`description`/
  `footer` props + a `close()` render-fn.)
- **Tier C · single control**: Checkbox, Switch.

**Rules:** for value-selection lists the prop is always `options` (never `items` — that channel was
removed; **the only exceptions are DropdownMenu and Tabs, whose data is `items`** because their rows are
actions / panels, not selectable values); groups use nested
`{ label, options }[]` (Select, Combobox, **and RadioGroup** titled clusters; CheckboxGroup and TagGroup
are flat rows);
each component extends the shared base in `src/components/field/options.ts` (`Option` / `ListboxOption`)
rather than one universal type — `SelectOption`/`ComboboxOption = ListboxOption` (`supporting` +
`leading`/`trailing` nodes), `RadioOption`/`CheckboxGroupOption`
re-declare `label: string` (+ `hint?` / `className?`), `TagOption` adds `leading?`/`trailing?` node slots
(a count is `trailing={<Badge>N</Badge>}`, a status dot is `leading={<Indicator/>}`, an avatar is
`leading={<Avatar size="xxs"/>}` — like Tabs; a `<Badge>` in `trailing` self-configures to the tag count chip) `+ className?`.
Playground pages + docs **lead with `options`**; there are no compound examples to demo.

**Compound APIs — the generalized rule (enforced by `pnpm compound:check`):** expose the SIMPLEST
form that is still fully expressive. A component may ship a raw parts-namespace (`X.Root`/`X.Trigger`/…)
**only** when the compound genuinely unlocks capability a flat call cannot — the **`TIER_B`** allowlist,
which is **empty today** (nothing in the library has earned it; Tabs, its last member, is now flat).
Everything else is **flat with no public parts**: the Tier-A list controls (**`TIER_A`** allowlist —
Select/Combobox/RadioGroup/CheckboxGroup/TagGroup/**DropdownMenu**/**Tabs**), **`Tooltip`**
(`<Tooltip content=… side=…>{trigger}</Tooltip>`, only `Tooltip.Provider` is a sub-export), and
**`Dialog`/`AlertDialog`** (flat `trigger`/`title`/`description`/`footer` props + a `close()` render-fn).
`DropdownMenu` and `Tabs` are flat too (a `trigger`/strip + an `items` array — recursive action union for
the menu, `TabItem[]` with `content` for tabs). Shipping a redundant compound gives two inconsistent ways
to write the same thing. Where a Tier-B compound (or `Tooltip.Provider`) _does_ expose a part, that part
must set `displayName` to its public dotted name so generated code / devtools never leak internal names.
The gate cross-checks both allowlists: a `TIER_A` name that ships any part **fails**; a bare namespace not
in `TIER_B` **fails**.

## Static vs dynamic context

- **Static (this file):** always loaded. The rules above — they shape every edit.
- **Dynamic (skills):** loaded only when a task matches. `new-component` (scaffold + port a
  component, with the Untitled UI 1:1 workflow + token cheat-sheet) lives in
  `.claude/skills/new-component/` and its `references/`. Keep heavy procedures there, not here, so
  this file stays dense and cheap.

## Where things live

```
src/components/<name>/<Name>.tsx   components (barrel: src/index.ts)
src/components/field/              internal Field scaffold: useFieldValidity + FieldFrame + control-size tokens
src/entries/<name>.ts              per-component subpath entry barrels (import { X } from "jenosizeui/<name>")
src/styles/theme.css               @theme tokens — source of truth for color/radius/shadow/type
src/lib/cn.ts                      cn() = clsx + tailwind-merge
src/theme/                         ThemeProvider / useTheme (shipped theming)
src/form/                          RHF + Zod adapter (subpath: jenosizeui/form)
playground/                        Vite dev app (registry-driven)
docs/components/_TEMPLATE.md       spec contract shape
.claude/skills/new-component/      authoring skill (dynamic context)
scripts/gen-component.mjs          scaffold generator
scripts/check-component.mjs        deterministic component gate
```

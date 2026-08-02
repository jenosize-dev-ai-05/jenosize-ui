# Slot policy — `leading` / `trailing`

> AGENTS.md §4 carries a one-line summary of this file; if the two ever disagree, **this file wins**
> (fix the summary). Enforced by `pnpm slots:check`.

## The contract, in four layers

A leading/trailing content slot is the `ReactNode` a caller drops an `<Avatar>`, a `<Badge>`, an
icon, or a status dot into. Four things are fixed across the whole library:

| Layer                   | Rule                                                                                                                                     | Enforced                                         |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| **Name**                | always `leading` / `trailing` — never `leadingIcon`, `trailingIcon`, `startIcon`, `endIcon`, `prefix`, `suffix`                          | `pnpm slots:check` (rule 1)                      |
| **Type**                | node-typed (`React.ReactNode`); the caller composes the node and owns its **size**                                                       | convention + review                              |
| **String = text affix** | a **string** in `leading`/`trailing` renders as muted affix text (`leading="https://"`), which is why there is no `prefix`/`suffix` prop | `slots:check` bans the names; `Input` renders it |
| **Placement**           | the node goes through the ONE shared wrapper, `src/lib/slot.tsx`                                                                         | `pnpm slots:check` (rules 2 + 3)                 |

## The a11y rule: OWNERSHIP, not appearance

**A slot never `aria-hidden`s the caller's node.** The node decides for itself:

| Node                                | What it does on its own                                                                 |
| ----------------------------------- | --------------------------------------------------------------------------------------- |
| a bare `<svg>`                      | has no accessible name → AT skips it whether we hide it or not                          |
| `<Indicator>`                       | already `aria-hidden`s its own visual; exposes `label` when it isn't decorative         |
| `<Avatar>`                          | carries its own `alt` — pass `alt=""` when it merely decorates its own name (see below) |
| a count `<Badge seamless>8</Badge>` | **real information** → must be announced                                                |

Why the default is "announce", not "hide": **`aria-hidden` on an ancestor is a one-way door.** A
caller cannot un-hide from inside a hidden subtree, so hiding by default silently drops a count or an
avatar's name from the accessible name — and there is no escape hatch. Announcing leaves the caller
two (hide the node itself, or set the host's `aria-label`). Hiding by default is also what let the
library drift: the same `<Badge seamless>8</Badge>` was announced inside a `Tag` and silent inside
`Tabs`.

**What this costs, and the escape hatch.** Adjacent inline text composes without a separator, so
`label="Members"` + an `8` chip yields the accessible name `"Members8"` (speech engines read the
digit out, so it is understood — but it is not a good name). Where a host can be named directly, pass
one: `Tabs`' `TabItem.ariaLabel` wins over the composed content **whenever it is set** — not just for
icon-only tabs — so `ariaLabel="Members, 8 people"` is the fix. Do **not** try to buy a nicer name by
hiding the chip.

**The duplicate-decoration caveat.** A node that repeats what the host already says is decorative, and
saying so is the NODE's job: an `<Avatar name="Olivia Rhye">` in a listbox row whose label already reads
"Olivia Rhye" would otherwise be announced twice, so pass **`alt=""`** (`Avatar` defaults `alt` to
`name`, which is right for a standalone avatar and wrong beside its own label). Same shape as any other
decorative-image rule — the wrapper cannot make this call for the caller, which is precisely why it must
not try.

### A component's own glyph is NOT a slot

A chevron, `Input`'s password eye, a dismiss `✕`, a `Button` spinner, a presentational checkbox
marker: the component authored these, they are decorative by construction, and they **keep**
`aria-hidden` where they are rendered. Do not route them through `Slot` — that is exactly the line
rule 3 draws. `BadgeGroup` shows both halves in one place: its **default** arrow is its own glyph
(hidden, plain `<span>`), a `trailing` node the caller passed goes through `Slot` (not hidden).

The one decorative case a slot **does** own is `tone="text"`: a **string** affix (`"$"`,
`"https://"`). The component authored its meaning, it duplicates context the field already conveys,
and there is no node to carry semantics — so it is `aria-hidden`.

## Icon sizing: cap on the OWNER, direct-child form

The wrapper also ends the second drift: **the bare-`<svg>` cap belongs on the slot in
direct-child form (`[&>svg]:size-*`)**, never as a blanket descendant rule (`[&_svg]:size-*`) on the
host shell. Tailwind emits `[&_svg]:size-3 … size-5` adjacently, so two descendant rules of equal
specificity are decided by class-emission order, not DOM proximity — a shell's `[&_svg]:size-5` beats
a nested owner's own smaller rule. That is how a 24px Tag chip inside `Combobox` silently became
28px, and how a tab's `[&_svg]:size-5` reached inside a composed `<Indicator content="icon">`.

Full reasoning: `SLOT_ICON` / `CONTROL_ICON` in `src/components/field/control-size.ts`.

## Where the wrapper lives

`src/lib/slot.tsx` exports `Slot` (`children`, `tone?: "node" | "text"`, `className?`). It lives in
`src/lib/` (not `src/components/`) so foundation components import it with **zero dependency-graph
edges**, like `cn` and `seamless`. Each host passes its own geometry through `className` — the cap
(`SLOT_ICON[size]`, `GLYPH`, `tagSlotClass(size)`, `TAB_SLOT_ICON[size]`), the tone, the alignment.

```tsx
// inside the host's JSX: `{leading != null ? … : null}`
<Slot className={cn("text-fg-quaternary", SLOT_ICON[size])}>{leading}</Slot>
```

## The gate — `pnpm slots:check`

1. **Naming** — a slot prop declared as `leadingIcon` / `trailingIcon` / `startIcon` / `endIcon` /
   `iconLeading` / `iconTrailing` / `prefix` / `suffix` fails.
2. **Shared wrapper** — a file that declares a `leading`/`trailing` prop must import
   `src/lib/slot.tsx` (type-only declarations are allowlisted in `TYPE_ONLY`, e.g.
   `src/components/field/options.ts`).
3. **No hidden slots** — `aria-hidden` on the tag that renders a caller's `{leading}` / `{trailing}`
   fails. The match is confined to a single tag, so a neighbouring component-owned glyph is never
   blamed.

## When adding a component with a slot

1. Name it `leading` / `trailing`, type it `React.ReactNode`.
2. Render it with `<Slot>` and pass your own cap in `className` — **direct-child** form
   (`[&>svg]:size-*`), on the slot, not on the shell.
3. Do not add `aria-hidden`. If the composed accessible name reads poorly, give the host an
   `aria-label` escape hatch (like `TabItem.ariaLabel`) and document it.
4. Keep your own fixed glyphs out of `Slot`; they stay `aria-hidden` where they are.
5. Document the slot in `docs/components/<name>.md` and regenerate `api-snapshot.md`.

# i18n policy — the library never owns the copy

> Sibling of `docs/link-policy.md`, `docs/slot-policy.md`, `docs/rule-policy.md`.
> Enforced by `pnpm i18n:check`. Kernel: `src/lib/labels.ts`.

## The problem

Twenty-two components author text the caller never passes in — `aria-label="Select row"`, a `sr-only`
"Actions", the live region's `"Move cancelled. Card returned to Backlog."`. None of it had a way in.
An app could restyle every pixel of this library and still ship an English screen reader, and there
was nothing the app could do about it from outside, because the library builds the element.

Roughly **110 strings across 22 components** were in that state. The half that is `sr-only` or a live
region is worse than the visible half: it is invisible to `pnpm test:visual`, to every screenshot,
and to a designer reviewing the page — so it could not even be noticed, let alone fixed.

## The mechanism, and why it is not new

**`src/form/messages.tsx` already solved this** for validation copy, and its header states the rule:

> ONE key space (the rule names), TWO scopes that cascade like CSS … Fallback chain: field →
> provider → the built-in English defaults. There is deliberately NO per-form scope: app-wide IS
> i18n, field-level IS the one-off.

This generalises that from 24 rule names to the whole library. The chain:

```
instance `labels` prop  →  <JenosizeUIProvider labels={…}>  →  the built-in English default
```

```tsx
<JenosizeUIProvider
  labels={{
    table: { selectRow: "เลือกแถว", selectionCount: (c) => t("table.selected", { count: c.count }) },
    pagination: { rowsPerPage: "แถวต่อหน้า" },
  }}
>
```

Every key is optional. A scope you never mention, and a key you leave out of a scope you do, both
stay English. Nested providers **merge per scope** — a subtree that translates one table does not
blank the other twenty-one.

## The guarantee that makes it safe

**Every built-in default is byte-identical to the literal it replaced.** A provider that is not
mounted renders exactly what shipped before this layer existed: same DOM, same accessible names, same
pixels. That is why the 80 pixel baselines were untouched by a 22-component change, and why every
pre-existing `getByRole("button", { name: "Dismiss" })` still passes.

Consequence for review: **a diff that changes an English string is a bug in this pass.** Rewording is
a separate commit. `src/lib/labels.integration.test.tsx` asserts the exact English for the
highest-traffic components precisely so a drift fails rather than ships.

## `Label<Ctx>` — string or function

```ts
export type Label<Ctx = void> = [Ctx] extends [void] ? string : (ctx: Ctx) => string;
```

~79 keys are fixed strings. ~33 interpolate, and those are **functions**, not a `{token}` grammar:

- a mini-templating language would have to be invented, documented and dev-warned on;
- it could not express plurals, and `Intl.PluralRules` belongs to the app, not here;
- the English default keeps its own plural branch (`count === 1 ? "row" : "rows"`), so a language
  with three forms overrides the whole function rather than fighting a hard-coded rule.

**A ctx carries already-FORMATTED display strings — never a `Date`, a node, or a domain object.**
Formatting is the component's decision (it owns the locale, the timezone and the era); the label
function only reorders words. A translator must never have to reimplement `formatIn`. Calendar's
`movedTo({ title, when })` is the shape: `when` is already `"Wednesday 10:30"` in the app's locale.

A ctx key also accepts a **plain string** — a language that does not need the hole should not have to
write `() => "…"`.

## What is NOT a label

Per-instance **content** stays a prop and still wins over the table:

| Stays a prop                           | On                                            |
| -------------------------------------- | --------------------------------------------- |
| `placeholder`                          | Input, Select, Combobox, DatePicker, TagInput |
| `emptyMessage`                         | Select, Combobox, Tree, all six charts        |
| `label`, `hint`, `error`, `aria-label` | every Field control                           |
| `removeLabel` · `dismissLabel`         | Tag · Badge                                   |

The table only supplies what these **default to**. That is what makes the whole pass non-breaking:
no call site changed.

**Dev-warning copy is deliberately out of scope.** `src/lib/dev-warn.ts` messages address whoever is
writing the code, in the language the code is in. They are not translated and the gate does not scan
them.

## Where a component's copy lives

One `labels.ts` per component folder, holding the defaults and the derived override type:

```ts
export const NUMBER_INPUT_LABELS = {
  decrease: "Decrease",
  increase: "Increase",
} satisfies LabelTable;

export type NumberInputLabels = LabelOverrides<typeof NUMBER_INPUT_LABELS>;
```

and the component reads it:

```ts
const t = useLabels("numberInput", NUMBER_INPUT_LABELS, labels);
t.decrease; // a fixed key is a property
t.columnInfo({ header: "Email" }); // a ctx key is a call
```

**Defaults are passed IN, never held in a central registry.** A `DEFAULT_LABELS` importing all 22
components would make `import { Badge } from "jenosize-ui"` pull in Table, Calendar and the whole
board — `pnpm treeshake:check` exists to catch exactly that. The context carries only the caller's
plain nested object, which imports nothing, and `LibraryLabels` names the 22 scopes through
**type-only** imports that are erased at build.

### Two ways the reader reaches a part

Most components hand `t` straight to their JSX. Two shapes need more:

1. **Threaded as a prop**, when the parts are the component's own and already take props — `<Table>`
   resolves once and passes `t` into `cells` / `toolbar` / `cards`, the same way the columns travel.
2. **Republished into the context** via `usePublishedLabels`, when the parts are several levels down
   or inside a **portal** — `ToastProvider` (a card lives inside `BaseToast.Portal`), `Combobox` (its
   trigger, clear and create rows are separate components inside a popup), `Calendar` (three views
   plus `useGrabMode`), `KanbanBoard` (five components, four levels), the two pickers.

## Locale, timezone, era, week start

Same two layers, different concern — `src/lib/locale.ts`:

```tsx
<JenosizeUIProvider locale={th} timeZone="Asia/Bangkok" era="be">
```

Six components defaulted these per instance (`useCalendar`, `DatePicker`, `DateRangePicker`,
`DateCalendar`, `DateRangeCalendar`, `DateInput`). An app that is Thai is Thai in all six, and
`era="be"` forgotten on the seventh call site renders a Gregorian year to a Thai user.

Resolution is **`prop ?? provider ?? the shipped default`**, and the default _parameters_ had to go:
`locale = enUS` fires on `undefined`, which is exactly what an unset prop is, so it would have
shadowed the provider and the app-wide setting would have silently done nothing.

**One thing this does not do: infer the week start from the locale.** `weekStartsOn` stays
`"monday"` in every locale — `src/lib/date.ts` records why at length. This makes it _settable_
app-wide, not locale-derived; `"locale"` remains the opt-in member that defers to date-fns.

## Relationship to `<FormMessages>`

It stays exactly as it is. Its key space is **rule names** (`required`, `maxLength`), a different
vocabulary from label names, and it is shipped public API. A `labels.form` alias is a possible
follow-up; this pass does not touch it.

## The gate

`pnpm i18n:check` (`scripts/check-i18n.mjs`, in the FAST suite) fails a literal a user can read or
hear in `src/components/**`: an `aria-label`, `sr-only` text, a `tooltip`, or an interpolated
sentence reaching `announce()` / an accessible name.

It earned its keep on the first run: it found an `aria-label={isOpen ? "Collapse row" : "Expand row"}`
in `table/cards.tsx` and the column-reorder announcement in `KanbanBoard.tsx` — **two strings a manual
read of those same files had missed.**

Deliberately narrow in two places. `src/components/icons/**` is exempt whole, because the
`aria-label`s inside a flag SVG are letterforms on `<path>` elements (the letters spelling LIBERTAS on
San Marino's arms) — drawings of text, not UI copy. And the sentence rule is scoped to sites that
reach a person rather than to every template literal; unscoped it flagged 34 things, every one a
dev-warning, a className or an SVG data URI, and a gate with that ratio is one people learn to bypass.

Genuinely not copy? Annotate the line **`/* i18n-ok: <reason> */`** — the same shape as
`/* raw-ramp-ok: … */` and `/* surface-ok: … */`. An exception is a decision someone writes down.

## Wiring it to an app's i18n runtime

```tsx
import { useTranslation } from "react-i18next";

function UIProvider({ children }: { children: React.ReactNode }) {
  const { t, i18n } = useTranslation();
  const labels = React.useMemo(
    () => ({
      table: {
        selectRow: t("ui.table.selectRow"),
        selectionCount: (c) => t("ui.table.selected", { count: c.count }),
      },
      pagination: { rowsPerPage: t("ui.pagination.rowsPerPage") },
    }),
    [t]
  );
  return (
    <JenosizeUIProvider labels={labels} locale={i18n.language === "th" ? th : enUS} era={i18n.language === "th" ? "be" : "ce"}>
      {children}
    </JenosizeUIProvider>
  );
}
```

Memoise the object: it is context, so a fresh identity per render re-renders every component that
reads it.

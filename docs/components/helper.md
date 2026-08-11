# Helpers

> The small non-component utilities the library exports. Today: `token()`, a house colour as a CSS **value**.

- **Status:** stable
- **Primitive:** none — plain functions.
- **Import:** `import { token } from "jenosize-ui"` — or `import { token } from "jenosize-ui/helper"`
- **Peer deps:** none

## Why this exists

Almost everything here is coloured by a **Tailwind class** over a semantic role (`bg-brand-solid`,
`text-primary`, `border-secondary`), and that is still the right answer wherever a class can reach.

A few places take a colour as a **value** instead:

- a chart's `palette` and per-series `color` (`src/components/chart/palette.ts` hands them to an
  inline `style`),
- any `style` an app writes itself against library chrome.

A class is no help there. `token()` is the one supported way to spell a house colour in that
position, so nobody has to hand-write `var(--color-…)` or guess whether a name exists.

## Usage

```tsx
import { BarChart, token } from "jenosize-ui";

const rows = [
  { month: "Jan", visits: 186, signups: 80 },
  { month: "Feb", visits: 305, signups: 200 },
];

<BarChart
  data={rows}
  x="month"
  series={[
    { key: "visits", label: "Visits" },
    { key: "signups", label: "Signups" },
  ]}
  palette={[token("utility-blue-600"), token("utility-green-600"), "#e11d48"]}
  aria-label="Traffic"
/>;
```

`token("utility-blue-600")` returns the string `"var(--color-utility-blue-600)"`. Nothing more — it
is a prefix and a lookup, and its whole value is in the lookup being **checked**.

## Props

`token()` is a function, not a component, so its "props" are its one argument and its return.

| Prop      | Type         | Default | Notes                                                                                                                                            |
| --------- | ------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name`    | `ColorToken` | —       | A `--color-*` property `theme.css` declares, without the `color-` prefix — `"utility-blue-600"`, `"bg-primary"`, `"brand-500"`. GENERATED union. |
| _returns_ | `string`     | —       | `` `var(--color-${name})` `` — nothing more. The value is in the lookup being checked.                                                           |

`ColorToken` is exported alongside it, so an app can type its own colour config against the same set.

## The argument is a generated closed union

`var(--color-nope)` is perfectly valid CSS. It does not throw, does not warn and fails no gate — the
declaration is simply invalid at computed-value time and the element keeps its **inherited** colour.
That is the same silent-failure shape as an undeclared Tailwind token, and it gets the same answer:
the vocabulary is ours, so it is a type.

`src/lib/token.generated.ts` is emitted from `theme.css` by `scripts/build-tokens.mjs` and gated by
`pnpm tokens:check`, so the union cannot drift from what the stylesheet declares. A typo is a compile
error, and autocomplete lists every legal name.

Two deliberate scope decisions:

- **Primitive ramp stops are included** (`token("brand-500")`, `token("neutral-100")`). AGENTS §7's
  "no raw ramp stops" governs `src/components/**`; it does not govern what an app may ask for.
- **Tailwind's own stock palette is NOT included.** `--color-neutral-950` resolves at build time —
  it is how `bg-sunken` is authored — but it is only _emitted_ when some class pulls it in, so
  offering it here would ship a name that works right up until nothing uses it.

> **`@theme static` in `theme.css` is what makes every listed name real.** Tailwind tree-shakes
> `@theme` vars nothing references out of `:root`; measured, that pruned 9 of the 127. Harmless for a
> token read through a class, silent light-mode-only breakage for one read as a value.
> `pnpm styles:check` asserts every declared colour token reaches the shipped `:root`.

## Colours only

A radius, a shadow or a type step each live under a different property prefix (`--radius-*`,
`--shadow-*`, `--text-*`). One function that guessed the prefix from the name would be several
vocabularies wearing one name — if those are ever wanted, they get their own helper.

## Accessibility

Nothing of its own. It returns a colour string; contrast is the caller's, exactly as it is when they
pick a class. The house pairs that are known to clear AA are documented in `docs/theme.md` and
`src/lib/color.ts`.

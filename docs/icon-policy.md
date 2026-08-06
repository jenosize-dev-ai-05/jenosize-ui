# Icon policy

How icons are sourced, named and shipped. Enforced by `pnpm icons:check`
(`scripts/check-icons.mjs`).

---

## Two tiers, and why they are separate

### Tier 1 — the house glyph set (`src/components/icons/house.tsx`)

Every fixed glyph the **library's own chrome** draws: chevrons, checks, spinners, the password eye,
the toast type marks. Inline SVG. **Internal** — not exported by the package barrel.

**This tier has zero dependencies, and that is the whole point.** Tier 2 re-exports
`@untitledui/icons`, which is an _optional_ peer. If the chrome drew from it, someone who installed
`jenosizeui` and nothing else would get a `<Select>` with no chevron and a `<Button loading>` with
no spinner. So Tier 1 draws its own.

### Tier 2 — the public catalogue (`src/components/icons/{core,payment,app,integration,flag,file}/`)

What an **app author** imports. Generated, committed, and reachable through six subpaths.
`@untitledui/icons`, `@untitledui/file-icons` and `flag-icons` are optional peers — needed only if
you import the subpath that uses them.

### The tiers overlap on purpose

Both ship a `ChevronDownIcon`, and their geometry differs slightly. That is **accepted, not a bug**.
Repointing the components at Tier 2 would add a required runtime dependency _and_ rewrite every
visual baseline, to buy nothing a reader can see.

---

## Naming

```ts
import { SearchLgIcon, Home01Icon } from "jenosizeui/icons"; // core, unprefixed
import { PaymentVisaIcon } from "jenosizeui/icons/payment"; // 58
import { AppFigmaIcon } from "jenosizeui/icons/app"; // 23
import { IntegrationClaudeIcon } from "jenosizeui/icons/integration"; // 16
import { FlagThRectIcon, FlagThSquareIcon } from "jenosizeui/icons/flag"; // 271 × 2
import { FileTypeIcon } from "jenosizeui/icons/file"; // 1 component
```

Three rules, in order of how much work they do:

1. **`-Icon` suffix, always.** A bare noun collides with a component — `Input` vs `InputIcon`,
   `Table` vs `TableIcon`. No exceptions, including for families whose upstream names already read
   like icons.
2. **The family is a name prefix.** Not decoration: Untitled UI itself ships `FigmaIcon` in
   `integration-icons` and `Figma` in `social-icons`, and `GitHub` in both. `AppFigmaIcon` vs
   `IntegrationFigmaIcon` is what separates them. `core` is the unprefixed default family — an app
   author writes `SearchLgIcon`, not `CoreSearchLgIcon`.
3. **The source is a subpath, never an identifier prefix.** A second source later becomes
   `jenosizeui/icons/lucide`, and its `SearchIcon` cannot collide with ours because they are
   different modules. Encoding the source in the name (`UuiSearchLgIcon`) would tax ~2,000
   identifiers forever to solve a problem the module system already solves.

Within Tier 1 the `*Sm` suffix means **a lighter, tighter cut of the same glyph, meant for a small
box** — `CheckSmIcon` is the marker inside a 14px checkbox, not `CheckIcon` scaled down.

---

## Props

```ts
export interface IconProps {
  className?: string;
  strokeWidth?: number;
}
export interface GlyphProps {
  className?: string;
}
```

Deliberately narrower than what upstream offers. Untitled UI's own icons take
`FC<SVGProps<SVGSVGElement> & { color?: string; size?: number }>`; we expose neither `color` (an
arbitrary colour prop — forbidden outright, AGENTS §7) nor `size` (a bare number for a vocabulary we
own, §4), nor the SVG spread (which would let `className` restyle internals, contradicting §4).

Narrowing needs **no cast**: by prop contravariance, a component accepting _more_ props is
assignable where one accepting _fewer_ is expected. That is what lets Tier 2 re-export upstream
components under our type.

`GlyphProps` exists so a glyph whose stroke weight is baked into its path does not _declare_ a
`strokeWidth` it silently ignores — a prop that lies is exactly the failure §4 exists to prevent.

---

## Licensing — read this before vendoring anything

`@untitledui/icons@0.0.22` reports `license: MIT` in its npm metadata, but the LICENSE file it
actually ships says:

> **You are not allowed to:** • Sell, sublicense, or **distribute the icons (in original or modified
> form)** • **Create derivative icon libraries based on the icons** • Use the icons in any form of UI
> kit, library, or template intended for resale

Generating those 1,100 glyphs into this repo would be "a derivative icon library" and "distributing
them in modified form". The resale clause does not bite (this is private and never published to
npm), but the first two do. **So the core set is referenced, never vendored** — `src/components/
icons/core/` holds re-export lines and no geometry.

What _is_ freely vendorable, each verified against the actual licence file:

| Source                    | Licence                                     | Vendored?                             |
| ------------------------- | ------------------------------------------- | ------------------------------------- |
| `@untitledui/icons`       | restrictive (above), despite npm saying MIT | **No** — re-export only               |
| `@untitledui/file-icons`  | **no LICENSE file at all**; npm says MIT    | **No** — re-export only               |
| `.refs/untitledui-react/` | genuinely MIT (real MIT text)               | **Yes** — payment / app / integration |
| `flag-icons`              | MIT                                         | **Yes** — geometry inlined            |

Untitled UI's flags are free on their site but were never packaged — no npm, no ZIP, no repo — and
carry the same restrictive terms as the core set. `flag-icons` (MIT, 271 countries, 4x3 + 1x1) is
the source instead. It costs ~2 MB of committed geometry, which is the accepted price of a family we
are allowed to redistribute.

---

## One definition per glyph

The rule used to be "shared glyphs live in the icons module, single-consumer variants stay local".
That is a judgement call, and "single-consumer" is true right up until it isn't — fifteen glyphs
re-accumulated across the component tree under it, including **the 14×14 check defined six times**
(Checkbox, Select, Combobox, DropdownMenu, Tree, Tag) and the indeterminate dash twice.

A judgement call cannot be gated. A location can. So the rule is now flat:

> **A fixed glyph belongs in `house.tsx` even with one consumer.** `pnpm icons:check` fails an
> inline `<svg>` glyph component defined anywhere else under `src/`.

Genuinely different **drawings** get a distinct _name_ here, not a distinct _location_ —
`SpinnerIcon` (Button's 20-grid dasharray) and `SpinnerRingIcon` (the 24-grid ring that replaces a
chevron) are two glyphs in one file.

**Not covered, because they are not glyphs:** a shape whose dimensions only make sense against its
own component's box — Tooltip's 100×100 arrow wedge, Indicator's scalloped seal, Illustration's
artwork. These are listed in `NOT_A_GLYPH` in the gate, each with a reason. A component's own fixed
glyph still keeps `aria-hidden` and still must not go through `<Slot>` (`docs/slot-policy.md`).

---

## Demos import the public set

`playground/` imports from `jenosizeui/icons`, never from a third-party icon package. A shown
snippet has to be copy-pasteable (`pnpm snippet:check`), and a demo that imports `lucide-react`
teaches a package we do not ship. The gate enforces both the import ban and the absence of
`lucide-react` from `package.json`.

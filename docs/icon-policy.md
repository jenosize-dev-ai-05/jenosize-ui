# Icon policy

How icons are sourced, named and shipped. Enforced by `pnpm icons:check`
(`scripts/check-icons.mjs`).

---

## ONE tier, ONE source

### The catalogue (`src/components/icons/{core,payment,app,integration,flag}/`)

Generated, committed, and reachable through five subpaths: 2,643 exports — 2,007 core (Lucide, ISC)
plus payment (56), app (22), integration (16) and flag (542, 271 countries x rect/square). Nothing is
an optional peer: `lucide-react` arrives as a plain `dependency`, and the other four families ship
their geometry inside the package.

**An app author and the library's own chrome import the same thing.** Chevrons, checks, spinners, the
password eye, the toast type marks — every fixed glyph a component draws comes from `../icons/core`.
A component may not hand-draw an `<svg>`; `pnpm icons:check` fails one, and the escape hatch is
`NOT_A_GLYPH` in that gate, reserved for component GEOMETRY (an arrow wedge, a seal mark) rather than
an icon.

### There used to be a second tier

`src/components/icons/house.tsx` held 43 exports the chrome imported as `../icons`: 35 typed
re-exports of `lucide-react` under house names, and 8 hand-drawn glyphs. It existed because the
catalogue once re-exported `@untitledui/icons`, an _optional_ peer — chrome drawing from the public
catalogue would have shipped a chevron-less `<Select>` to anyone who installed `jenosize-ui` alone.
Lucide being a plain dependency removed that constraint, and the file is now deleted.

The 35 aliases were a second NAME for a glyph that already shipped, so they resolved to Lucide's own
(`AlertTriangleIcon` -> `TriangleAlertIcon`, `HelpCircleIcon` -> `CircleHelpIcon`, `DotsGridIcon` ->
`GripVerticalIcon`, and four more). The 8 hand-drawn ones were substituted from core; three of those
changed behaviour and were accepted as changes, not equivalences:

| Was                                                                     | Now                                    | What changed                                                                                                                                                               |
| ----------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DotIcon` (constant 8x8, 5px filled disc)                               | `CircleIcon` + `size-1.5 fill-current` | ~5.5px disc. Deliberately NOT core's `DotIcon`: Lucide's `Dot` is r=1 on a 24 grid, so its glyph is 1/6 of its box and any box small enough for a badge renders sub-pixel. |
| `SpinnerIcon` (20-grid, arc spinning against a static opacity-30 track) | `LoaderCircleIcon` + `animate-spin`    | no dimmed track; the whole glyph spins.                                                                                                                                    |
| `SpinnerRingIcon` (24-grid ring, same two-layer design)                 | `LoaderCircleIcon` + `animate-spin`    | same.                                                                                                                                                                      |

The remaining five were a look change only, captured in the visual baselines: `CheckSmIcon` and
`CheckBoldIcon` -> `CheckIcon`, `DashSmIcon` -> `MinusIcon`, `XSmIcon` -> `XIcon`,
`AlertCircleSmIcon` -> `CircleAlertIcon`. Their point had been a lighter, tighter cut on a 14/20 grid
for a small box; they now take the 24-grid catalogue drawing like everything else.

## Naming

```ts
import { SearchIcon, HomeIcon } from "jenosize-ui/icons"; // core, unprefixed
import { PaymentVisaIcon } from "jenosize-ui/icons/payment"; // 56
import { AppFigmaIcon } from "jenosize-ui/icons/app"; // 22
import { IntegrationClaudeIcon } from "jenosize-ui/icons/integration"; // 16
import { FlagThRectIcon, FlagThSquareIcon } from "jenosize-ui/icons/flag"; // 271 × 2
```

Three rules, in order of how much work they do:

1. **`-Icon` suffix, always.** A bare noun collides with a component — `Input` vs `InputIcon`,
   `Table` vs `TableIcon`. No exceptions, including for families whose upstream names already read
   like icons.
2. **The family is a name prefix.** Not decoration: Untitled UI itself ships `FigmaIcon` in
   `integration-icons` and `Figma` in `social-icons`, and `GitHub` in both. `AppFigmaIcon` vs
   `IntegrationFigmaIcon` is what separates them. `core` is the unprefixed default family — an app
   author writes `SearchIcon`, not `CoreSearchLgIcon`.
3. **The source is a subpath, never an identifier prefix.** A second source later becomes
   `jenosize-ui/icons/lucide`, and its `SearchIcon` cannot collide with ours because they are
   different modules. Encoding the source in the name (`UuiSearchLgIcon`) would tax ~2,000
   identifiers forever to solve a problem the module system already solves.

There is no `*Sm` suffix any more. It used to mean _a lighter, tighter cut of the same glyph, for a
small box_ — `CheckSmIcon` was the marker inside a 14px checkbox rather than `CheckIcon` scaled down
— and it existed only inside the deleted house set. The catalogue ships one cut per glyph.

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
assignable where one accepting _fewer_ is expected. That is what lets the catalogue re-export upstream
components under our type.

`GlyphProps` exists so a glyph whose stroke weight is baked into its path does not _declare_ a
`strokeWidth` it silently ignores — a prop that lies is exactly the failure §4 exists to prevent.

---

## Licensing — read this before vendoring anything

Every icon in this library now comes from a source whose licence text and npm metadata **agree**, and
which explicitly permits redistribution. That was not always true, and the exception is why this
section exists.

| Source                    | Licence                                                        | Vendored?                                        |
| ------------------------- | -------------------------------------------------------------- | ------------------------------------------------ |
| `lucide-react`            | **ISC** (＋ Feather MIT for the subset Lucide derives from it) | no — re-export; geometry stays in the dependency |
| `.refs/untitledui-react/` | **MIT** (real MIT text)                                        | **yes** — payment / app / integration            |
| `flag-icons`              | **MIT**                                                        | **yes** — geometry inlined                       |

### What was removed, and why it is not coming back

`@untitledui/icons@0.0.22` reports `license: MIT` in its npm metadata, but the LICENSE file it
actually ships says:

> **You are not allowed to:** • Sell, sublicense, or **distribute the icons (in original or modified
> form)** • **Create derivative icon libraries based on the icons** • Use the icons in any form of UI
> kit, library, or template intended for resale

Two documents from the same vendor, in direct contradiction. The package was survivable while it was
an OPTIONAL peer that we only re-exported — nothing of theirs reached `dist`, so no clause was
engaged. But that posture had to be argued, re-derived every time the terms were read, and it
imposed a real cost: because the peer was optional, `pnpm` installed nothing for it, so the
library's own chrome could not draw from it. That is the only reason the house set hand-drew 43 glyphs, and
why `SunIcon` / `CheckIcon` / ~12 others existed **twice** in this repo with different geometry.

Lucide is ISC — a genuine OSI grant naming distribution — so it can simply be a `dependency`. One
source, one drawing per glyph, no argument to maintain. `@untitledui/file-icons` went with it: it
ships **no licence file at all**, its MIT claim existing only in npm metadata, and the
`jenosize-ui/icons/file` subpath it backed was dropped rather than kept on an unverifiable grant.

**Do not reintroduce either package.** `pnpm icons:check` fails on any `@untitledui/*` import or
dependency entry, and on `lucide-react` being anything other than a plain `dependency`.

### Untitled UI is still a source — just the MIT one

`untitleduico/react` (the GitHub repo that `pnpm ref:uui` clones) ships real MIT text and is a
**different work** from the icons npm package. Its payment / social / integration marks and its
illustrations are vendored here, legitimately. Untitled UI's own flags were never packaged and carry
the restrictive terms, so flags come from `flag-icons` (MIT) instead — ~2 MB of committed geometry,
the accepted price of a family we may redistribute.

**Vendoring obliges a NOTICE, and the notice has to reach `dist`.** MIT and ISC both require the
copyright line "in all copies", and `files` publishes `dist/` — so the generator's `/* Ported from …
*/` header, which lives in `src/`, reaches no consumer. Two mechanisms close that, both gated:
`THIRD-PARTY-NOTICES.md` is packed alongside `LICENSE` (`pnpm license:check`), and the five bundles
carrying a large verbatim body get a `/*!` legal banner written by `stampLegalNotices()` in
`tsup.config.ts` (`pnpm pack:check`).

**Provenance of every ported value: the MIT repo only.** Everything read from Untitled UI came from
the `untitleduico/react` checkout — never from Untitled UI PRO, and never from their Figma UI kit.
Those are separately licensed products whose terms restrict building competing kits, and neither was
ever used here; `scripts/sync-uui-ref.mjs` clones only the public repo. This matters more than the
pixels do: the house look is deliberately UUI-like, and it is that MIT grant — not a similarity
argument — that makes the resemblance a non-issue.

### Owner sign-off for the first `npm publish`

`AGENTS.md` §1 and `scripts/release.mjs` both point here for it, so the procedure is written down
here rather than assumed. Publishing is a one-way door — a version cannot be replaced, only
deprecated, and unpublish is blocked after 72h — and it releases Jenosize-owned code as MIT under a
name that is public and permanent. Neither is a gate's call to make, so it is a person's.

**What sign-off attests**, all four of which the gates above already prove mechanically — the
signature is the owner agreeing to publish given that they hold:

1. Nothing restrictively licensed is redistributed — every icon source is ISC or MIT with matching
   metadata, `@untitledui/*` is gone entirely, and `dist/icons.js` carries no geometry
   (`pnpm icons:check` ＋ `pnpm pack:check`).
2. Every vendored family is attributed in a `THIRD-PARTY-NOTICES.md` that ships inside the tarball
   (`pnpm license:check`), with `/*!` banners surviving into the five affected bundles.
3. No upstream brand appears in the package `name` / `description` / `keywords` / README title.
4. The library's own code is released MIT, permanently and irrevocably, to anyone.

**Signed off:** Jay (owner, jay@jenosize.com) — **2026-08-07**, for the first publish of
`jenosize-ui`. Recorded when the npm publish step was added to the release ritual. A change of
licence, scope, or name needs a fresh line here; a routine version bump does not.

---

## House-set provenance (`house.tsx`) — audited 2026-08-07, then dissolved entirely

The house set was **inlined into every `dist` entry**, so it was the one place a restricted glyph could ship
without anyone noticing. All 43 hand-drawn glyphs were measured — character-trigram similarity of
each normalized `d` against `lucide-static` (ISC), `@untitledui/icons` (restricted) and
`.refs/untitledui-react` (MIT). Two were verbatim copies of the restricted set: `EyeIcon` (0.86 vs
their `Eye`) and `EyeOffIcon` (0.87), with no permissive counterpart above 0.28. Attribution could
not cure those — their LICENSE forbids the distribution outright — so both were redrawn.

**Exact matching is not enough, and this is the lesson worth keeping.** `EyeOffIcon` scored ZERO on
exact match because upstream writes `a1.173 1.173` where the file wrote `a1.2 1.2` — same curve,
different digits. Any future audit of vendored geometry must be **fuzzy**.

The migration to Lucide made most of this moot — 35 of the 43 became typed re-exports — and deleting
the file finished the job. Every glyph the chrome draws is now a catalogue re-export, so its
provenance is simply "Lucide, ISC, declared in `package.json`". **There are no hand-drawn glyphs
left**, and the bar for adding one back is the bar these eight met and were nevertheless retired at:
Lucide has no equivalent, AND the difference is worth a second drawing to maintain. What the eight
cost to give up is recorded above, in [There used to be a second tier](#there-used-to-be-a-second-tier).

A sweep of all non-generated `src/` files found **zero** paths where the restricted corpus beat every
permissive one. The MIT-derived geometry outside the generated icon dirs —
`payment-input/card-icons.tsx`, `illustration/art/*`, `Indicator.tsx`, `Tooltip.tsx` — is listed in
`THIRD-PARTY-NOTICES.md` §2; note that `pnpm icons:check` does **not** cover those files.

---

## One definition per glyph

The rule used to be "shared glyphs live in the icons module, single-consumer variants stay local".
That is a judgement call, and "single-consumer" is true right up until it isn't — fifteen glyphs
re-accumulated across the component tree under it, including **the 14×14 check defined six times**
(Checkbox, Select, Combobox, DropdownMenu, Tree, Tag) and the indeterminate dash twice.

A judgement call cannot be gated. A location can. So the rule is now flat:

> **A fixed glyph comes from the catalogue, even with one consumer.** `pnpm icons:check` fails an
> inline `<svg>` glyph component defined anywhere under `src/` outside the generated icon dirs.

Where a component needs the same glyph to read differently in two places, that is a `className` at
the call site, not a second drawing — `LoaderCircleIcon` is Button's in-flight glyph at
`SPINNER_SIZE[size] animate-spin` and Combobox's async-search glyph at plain `animate-spin`.

**Not covered, because they are not glyphs:** a shape whose dimensions only make sense against its
own component's box — Tooltip's 100×100 arrow wedge, Indicator's scalloped seal, Illustration's
artwork. These are listed in `NOT_A_GLYPH` in the gate, each with a reason. A component's own fixed
glyph still keeps `aria-hidden` and still must not go through `<Slot>` (`docs/slot-policy.md`).

---

## Demos import the public set

`playground/` imports from `jenosize-ui/icons`, never from a third-party icon package. A shown
snippet has to be copy-pasteable (`pnpm snippet:check`), and a demo that imports `lucide-react`
teaches a package we do not ship. The gate enforces both the import ban and the absence of
`lucide-react` from `package.json`.

# QrCode

> A QR code drawn as an SVG at print-grade error correction, with an optional centre mark, downloadable as PNG or SVG.

- **Status:** ready
- **Primitive:** none — the visual is ours end to end. `uqr` (MIT, zero dependencies) supplies the module matrix and nothing else; it is quarantined to `src/components/qr-code/encode.ts`, the same posture `chart/primitives.ts` holds with recharts and `table/use-table.ts` with TanStack.
- **Import:** `import { QrCode, qrToSvgString, qrToPngBlob } from "jenosize-ui"`
- **Peer deps:** none extra (pure styled — no Base UI)

## Anatomy

There are no parts. `QrCode` is flat and exports none — the structure below is what it _emits_, and it
matters because it is what a download serializes.

```
<div>                          ← className lands here; layout only
 ├─ <svg role="img">           ← w-full aspect-square; viewBox is the MODULE grid
 │   ├─ <rect>                 ← the plate: white, and it IS the quiet zone
 │   ├─ <path>                 ← every dark module, one path
 │   ├─ <path>                 ← the three finder RINGS   ⎫ only when the eyes are
 │   ├─ <path>                 ← the three finder PUPILS  ⎭ drawn (see Shapes/Colour)
 │   ├─ <rect>                 ← the logo hole (only when `logo` is set)
 │   └─ <g transform>          ← your `logo` node, scaled into the hole
 ├─ <span class="sr-only">     ← the accessible name: the encoded value as text
 └─ <div>                      ← the download row (only when `download` is set)
     └─ <Button> …             ← one per format
```

The logo is a **child of our `<svg>`**, not an overlay. That is the whole design: anything positioned
over a QR with CSS shows on screen and vanishes from the saved file.

## Usage

```tsx
import { QrCode } from "jenosize-ui";

// The minimum. Level H, a 4-module quiet zone, fills its container.
<QrCode value="https://liff.line.me/ajt-loyalty/survey/SV-01" className="max-w-56" />;
```

```tsx
// A survey code for a printed poster: a centre mark and both file formats.
<QrCode
  value={`https://liff.line.me/ajt-loyalty/survey/${survey.id}`}
  logo={<ZapIcon />}
  download={{ formats: ["png", "svg"], fileName: `survey-${survey.id}` }}
  className="max-w-56"
/>
```

```tsx
// The headless layer — no component, no logo. One file per row, in a loop.
import { qrToPngBlob } from "jenosize-ui";

for (const batch of batches) {
  const blob = await qrToPngBlob(`https://liff.line.me/ajt-loyalty/code/${batch.id}`, { pixelSize: 2048 });
  await zip.add(`${batch.id}.png`, blob);
}
```

### Sizing — the code takes its width from you

There is no `size` prop. The `<svg>` is `w-full aspect-square`, so the code fills whatever box it is
given and stays square. **Bound the width**, not the height:

```tsx
<QrCode value={url} className="max-w-56" />   // ≤ 224px, shrinks in a narrow column
<QrCode value={url} className="w-40" />       // exactly 160px
<QrCode value={url} />                        // fills the parent
```

A `size-*` class would also constrain the _stack_ — the sr-only text and the download row live under the
code — so it is the wrong tool. The saved PNG's resolution is a separate decision and has its own name:
`download.pixelSize`.

### Error correction — the one setting that decides whether a printed code works

A QR embeds redundant Reed–Solomon data, so it still decodes when part of it is unreadable. Four levels:

| `ecc`   | Recoverable | Use it for                                                                                           |
| ------- | ----------- | ---------------------------------------------------------------------------------------------------- |
| `L`     | ~7%         | A dense value on a clean screen, nothing else.                                                       |
| `M`     | ~15%        | The QR spec's own default. Screen only.                                                              |
| `Q`     | ~25%        | Print with no mark over it.                                                                          |
| **`H`** | **~30%**    | **The default.** Packaging, posters, anything photographed at an angle — and anything with a `logo`. |

Higher recovery costs density: the same value needs more modules, so at a fixed CSS width each module
gets smaller. Measured on a 300-character payload, the grid goes **69 → 77 → 89 → 97** modules across
`L → M → Q → H`. For a URL that is free; for a 500-character payload it is not.

**A `logo` spends the same budget as damage.** That is why the default is `H`, and why `ecc="L"` or `"M"`
with a `logo` **does not compile** — `QrLogoLimit` is a union, so the pair is an error at the call site,
and a mark that reaches the geometry anyway (a JS caller, an `as any`, props built from a fetched config)
is **DROPPED**: the bare, scannable code renders and a dev warning says the mark was removed.

That is the only diagnosis in this component that is acted on rather than reported — every other one
(oversized mark, thin contrast, locator collision) leaves a code that still decodes off a clean screen,
where a clamp would hide the caller's mistake. This pair has no working rendering at all, so the choice is
only which artefact ships, and a code that does not scan is not one of the options. It was a dev warning
first, which was the wrong instrument twice over: dev-only, so a production build shipped the dead code in
silence, and addressed to whoever reads the console rather than to whoever writes the call.

**How far that goes, measured.** Every cell below is a real decode through zxing-wasm on rasterized
pixels, `tryHarder` off, square mark. The columns are the `value`'s length in characters; **`✗` is a code
that returns nothing to a decoder.**

| level · `logo.size` | 10  | 20  | 30  | 45  | 60  | 80  | 120 | 180 | 260 | 400 |
| ------------------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `L` · `sm`          | ✗   | ✗   | ✗   | ✗   | ✗   | ✗   | ✓   | ✓   | ✓   | ✓   |
| `L` · `md`          | ✗   | ✗   | ✗   | ✗   | ✗   | ✗   | ✗   | ✗   | ✗   | ✓   |
| `L` · `lg`          | ✗   | ✗   | ✗   | ✗   | ✗   | ✗   | ✗   | ✗   | ✗   | ✗   |
| `M` · `sm`          | ✗   | ✗   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   |
| `M` · `md`          | ✗   | ✗   | ✗   | ✗   | ✗   | ✓   | ✓   | ✓   | ✓   | ✓   |
| `M` · `lg`          | ✗   | ✗   | ✗   | ✗   | ✗   | ✗   | ✓   | ✓   | ✓   | ✓   |
| `Q` · `sm`          | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   |
| `Q` · `md`          | ✗   | ✗   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   |
| `Q` · `lg`          | ✗   | ✗   | ✗   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   |
| **`H` · `sm`**      | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   |
| **`H` · `md`**      | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   |
| **`H` · `lg`**      | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   | ✓   |

Three things to read off it:

- **`H` never fails at any length or step** — including a 10-character value, where the mark trips the
  locator warning and still decodes, because that warning is deliberately conservative.
- **A smaller `logo.size` does not rescue a low level.** `L` · `sm` still needs ~120 characters; the
  hole is 18% of the code at its smallest and `L` recovers ~7%.
- **The dead cells are not reachable, and never were silent.** Every `L`/`M` row above is now a compile
  error (and a dropped mark at runtime), so the table is a record of WHY the limit exists rather than a
  menu. The `✗` cells that remain — the short end of `Q` — fire the locator warning or the budget one.

**Swept exhaustively: 15,552 configurations, 31,104 decodes, zero silent failures.** `ecc` (4) × payload
length (12, from 10 to 1,200 characters) × `logo.size` (3) × `aspect` (4) × `modules` (3) × `eyes` (3) ×
`color` (3), each rendered twice — bare hole and with the mark filled in solid. **Not one combination
fails to decode without firing a warning first.** Three results worth keeping:

- **At the default `H`, 3,861 of 3,888 configurations decode.** The 27 that do not are all one cell —
  `size="lg"` with `aspect: 0.5` on a **10-character** value, i.e. a version-1 code, which the locator
  warning already reports. Every other length, shape, aspect and colour is clean.
- **`ecc="L"` with `logo.size="lg"` never decodes** — 324 of 324 dead, at every length up to 1,200. `L`
  with `md` is dead in 245–297 of 324 depending on aspect. That level cannot carry a mark, full stop.
- **The mark's ink is not what costs you.** At `Q` and `H` the bare hole and the solid mark give the
  **identical** verdict in all 7,776 configurations. They diverge only at `L` and `M` — the levels that
  already warn — and there the divergence runs both ways (109 cases where the inked code survives the
  bare hole's failure, 55 the other way). A decoder sees **errors, not erasures**: it does not know
  where the hole is, so white makes every truly-dark module under it wrong and dark makes every
  truly-light one wrong. Which costs more is a property of the payload, not a rule.

### The quiet zone is part of the image

Four blank modules on every side, always, not configurable. A QR flush against a card edge does not
scan — the scanner cannot find the finder patterns' boundary. It is drawn _inside_ the SVG, so it
survives the download and no call site can remove it with `p-0`.

Note that `uqr`'s own default is a **1-module** border, which does not reliably scan. This component
overrides it.

### The centre mark

`logo` takes a node and draws it inside the SVG, centred, over a punched white square. Two rules:

**It must be self-contained.** An SVG icon component, or an `<image>` with a `data:` URI. An external
URL (`<img src="https://…">`) will render on screen and then fail the download twice over: the canvas
raster taints and throws, and a standalone `.svg` file references a host the viewer may not reach.

**Its footprint is three fixed steps.** The default hole is 24% of the code's width plus one module of
white bleed on each side, which covers between **6.5% and 13% of the modules** at every version from 1 to 40. `logo={{ node, size }}` moves it one step either way:

| `size` | Fraction of the code's width |                                  |
| ------ | ---------------------------- | -------------------------------- |
| `sm`   | 18%                          | a discreet mark on a dense code  |
| `md`   | 24%                          | **the default**                  |
| `lg`   | 28%                          | as large as a mark can safely be |

It is a closed union rather than a number, and the reason is not the one this page used to give. The old
text said no caller-supplied number "can be validated against a payload the component has not encoded
yet" — which stopped being true once the codeword walk existed. What is still true is that a caller
cannot pick the number _well_: the binding quantity moves with version, level and aspect at once. Three
measured steps beat a slider nobody can aim.

**Two things about the steps that a reader will otherwise trip over.**

First, **`lg` sometimes renders exactly what `md` does.** A hole is snapped to an odd number of modules so
that it lands on the grid rather than straddling it, which means fractions map onto a handful of integers
and neighbours collapse — at versions 4 and 6 among others, the two steps produce the same hole. Read that
as the quantization refusing to sell room the version does not have.

Second, and more important: **the step values were set by decoding, not by the budget arithmetic below.**
`lg` was first 30%, which satisfied every budget argument and kept all three steps distinct everywhere.
Swept through a real decoder over 294 combinations it produced codes that **do not scan** — most
reproducibly at version 13, where it measures only **45%** of the recovery budget, while the highest ratio
that decoded cleanly across the same sweep was **110%**. The ratio does not order the outcomes. It is
necessary and not sufficient, because Reed–Solomon works per interleaved block rather than on one
symbol-wide pool, and because a large hole also erases alignment patterns that are free only up to a
point. At 28% exactly one combination in 294 fails, and it is one the component warns about.

**Module percentage is the flattering unit, and this page used to stop there.** Reed–Solomon recovers
whole _codewords_, and a codeword is a 2-wide × 4-tall block — erasing one module destroys eight bits.
Walked against the real placement, version 3's hole is 9.6% of its modules and **70% of level H's codeword
budget**. That is a far better number than the module count, and it is what bounds the aspect band below —
but see the caveat above: it is a floor on the honest answer, not the answer.

**When a mark outspends the budget, the component warns and changes nothing.** A short value with a wide
mark at `size="lg"` is the one combination inside the shipped steps that goes over, and it genuinely does
not scan. Shrinking the mark to fit would be the wrong fix twice over: it hides the caller's mistake, and
it silently hands back a mark too small to be the brand it was there to carry. The warning names the three
things that do help — a smaller step, a longer value, or a squarer aspect.

**A wide mark: `logo={{ node, aspect }}`.** `aspect` is the mark's width ÷ height on the 24-unit grid, so
`aspect: 2` means the node is drawn on 48×24. The hole is **allocated to a constant area and then trimmed
to the mark**, so a wider mark is also a shorter one and never asks the code for more room than a square
one would.

The trim is the second half, and it matters to what you see as much as to what scans. Snapping the hole's
two sides to odd modules can only round one of them — rounding both lets them inflate together — so the
allocated pair comes out _wider_ than the ratio you asked for, and the mark, fitted at its exact declared
shape, cannot reach the surplus. Until it was trimmed that surplus rendered as **dead white on one axis
only**: at `aspect: 2` on a version-7 code the hole was 21×9 around a 14×7 mark, i.e. 3.5 modules of side
gap against 1 above and below. Each axis is now cut back to the smallest odd that still holds the mark.
The mark keeps the size it had, the gap reads even, and the modules given back are **banked as scan
margin, not spent on a bigger mark** — the same trade `shape: "circle"` makes below. `aspect: 1` is
unchanged to the pixel.

The residue is **≤ 0.875 module**, and it is parity rather than slack: equal gaps need `wi = a·hi` with
both sides odd, so they need `aspect` to be a ratio of two odd integers. `1` is exact everywhere; `2`
never can be, since an odd side doubled is even; `1.5`, `0.75` and `0.5` never land on an integer. Forcing
it would mean shrinking the mark below the largest rect that fits — ~14% at `aspect: 2` — to even out a
fraction of a module of white against white.

It is clamped to **0.5 – 2**. Inside that band the aspect is close to free: at version 6, level H,
`size="lg"`, the five steps 0.5 · 0.75 · 1 · 1.5 · 2 measure **53% · 51% · 55% · 63% · 61%** of budget, so
a mark's _step_ costs far more than its shape. The bound is still Reed–Solomon rather than geometry — a
wide hole crosses more codewords than a square one covering the same modules — and it stays where it is
until something re-measures it: the purely geometric wall, where the hole first touches a timing pattern,
is much further out at about 3.57.

**A round mark: `logo={{ node, shape }}`.** `shape` cuts the hole as a box (`"square"`, the default) or a
disc (`"circle"`). One radius, taken from the hole's short side, so `circle`
is a **pill** wherever the aspect is not 1 — which is the right hole for a wide mark, and means `shape`
and `aspect` compose instead of fighting.

It is not decoration. The hole is the only thing in this component that destroys codewords outright, and
a disc erases π/4 ≈ 78.5% of the modules a square of the same width erases. So a round mark, at exactly
the size a square hole gives it, costs **11–20% fewer codewords**:

| version | `square` | `circle` |      |
| ------- | -------- | -------- | ---- |
| 6       | 28       | 25       | −11% |
| 10      | 50       | 44       | −12% |
| 18      | 96       | 84       | −13% |
| 28      | 223      | 178      | −20% |
| 40      | 345      | 275      | −20% |

Codewords destroyed at level H, `size="lg"`, aspect 1. **The saving is banked as scan margin, not spent
on a bigger mark** — the size steps are unchanged and `logoBox` is byte-identical, so a round hole is
strictly safer than the square it replaces rather than a new trade. Swept over **1,080 decodes** (the 3
shapes of the day × 3 sizes × 3 aspects × 10 lengths × `{Q, H}` × `{bare, inked}`): zero codes decode
worse than their square sibling, and **11 decode where the square one is dead** — all `circle`, all at version 2 or 3, where the
budget is tightest.

**There is no soft-box step between the two, and the reason is that it could not be SEEN.** A third
member — `rounded`, at 0.15 of the short side — shipped and was deleted. It was already known to buy
nothing measurable (at some versions it destroys exactly what the square does, because a codeword is a
2×4 block and the few modules a shallow radius gives back belong to codewords the hole already destroyed
elsewhere), and was kept as a look. It is not one: the hole is white ink on a white plate, so its radius
is **never painted** — the only visible trace of a curve is which dark modules stop being erased, and
that verdict is a per-module CENTRE test, so the boundary is a whole-module staircase whatever curve
produced it. A corner module's centre sits 0.5 modules in from the corner, so it stays inside the arc
until `r > √2/(2(√2−1)) ≈ 1.71` modules — a hole **13 modules wide** at that radius. Measured: `square`
and `rounded` emitted a byte-identical module path for this page's own demo value at `sm` and `md`, and
differed by exactly the 4 corner modules at `lg`. A member whose whole contract is an appearance, and
which renders the default's pixels across most of its range, is a second spelling of `square`.

**A curve cannot align to the module grid**, so a module whose centre falls just outside it stays dark and
gets a bite taken out of one corner by the plate. That is safe on the same measurement the module shapes
rest on — a decoder samples the module _centre_, and a corner bite is precisely what leaves the centre
alone — and the sweep above is what turned that from an argument into a result.

**`shape` is DECLARED, and it is the one declaration nothing can check.** The overflow warning below
measures a bounding _box_, and a box cannot tell round ink from square: a square mark declared
`shape: "circle"` puts its corners where the code still lives and no warning exists to catch it. The
alternative — insetting the mark to the disc's inscribed square — would shrink every honest round mark by
29% to police a caller error, which is the clamp-hides-the-mistake posture this component refuses
everywhere else. Declare it when your artwork is actually round.

**The mark is FITTED to its box, so its authored size does not matter — only its aspect.** The component
measures what the artwork actually drew and scales it so the ink fills the box. That is worth stating
plainly because it is not what a bare `translate/scale` does, and the difference is large: **no glyph in
the catalogue draws past 20.1 of its 24 units** — lucide reserves a 2-unit margin on every side — so
without fitting a catalogue icon filled 83% of its box and, once the bleed was counted, 56% of the hole's
width and ~40% of its area. Measured across 398 glyphs; the median is 20.0 and not one reaches 22.

Fitting targets the **box**, never the hole, so the one-module bleed survives by construction rather than
by a clamp. It is also self-limiting: however small the ink, it cannot escape the box. A square glyph now
reaches 85% of the hole on both axes (72% of its area); a non-square one fills its limiting axis and
leaves the rest, which is inherent to putting a tall glyph in a square hole.

It runs in a **layout effect**, before paint, so there is no size pop — and only the mark's scale is
measured, never the hole. That distinction is the whole reason it is safe: the hole is an _input_ to the
module path, so measuring for it would mean a two-pass paint with the grid visibly shifting and geometry a
server could not reproduce. The mark's scale is an output that changes nothing else. The download stays
correct because `serializeSvg` clones the live element; `qrToSvgString` has no `logo` at all, so the two
cannot disagree. Where the DOM cannot be measured — a server, jsdom — the base transform is what renders.

**A wide mark must be wide by NATURE, and a wordmark must be PATHS.** Both follow from the same fact:
the fit is taken from the mark's **narrow** axis, so any dead space on the wide one is scaled up along
with the ink. A square catalogue glyph declared `aspect: 2` therefore letterboxes — the hole is punched
2:1 and the artwork fills half of it. `<text>` fails the same way from the inside, because it measures by
the FONT's box rather than by its glyphs: an `Acme` at 12px reports a bbox of **31 × 13.6** for a face
whose cap height is ~8.4, so **38% of that height is leading and descender space**, and the fit scales
that up as if it were ink. Paths have no leading, so the ink _is_ the box and the mark hugs its hole. (The
older reason still stands on its own: a downloaded `.svg` carries no font.) The playground demonstrates
the geometry with a bar chart rather than a wordmark — one mark that is genuinely 2:1 and, turned 90°,
genuinely 1:2 — so the pair covers both ends of the band; the `<text>` trap above is a caller's to avoid
and needs no demo to be true.

**The aspect itself is still DECLARED, not measured**, because it decides the hole's shape. In development
the component warns when the artwork comes out **more than 15% wider** than declared: the mark is scaled
down to fit rather than allowed to spill, so nothing breaks, but the hole was punched the wrong shape and
the unused axis is wasted. Narrower is not reported — a measurement sees _ink_ while the declaration is
about the _box_, so every glyph in the catalogue measures narrow, and a symmetric check warned on the
library's own canonical mark.

The fraction is taken against the **code**, not against the image. Keying it to the full image would
make the mark cover 18% of a small code and 6% of a large one, because the quiet zone is a fixed 8
modules while the code itself grows from 21 to 177.

**What the component checks, and what it deliberately does not.** In development it reads the encoded
matrix and warns when the hole covers a **finder, timing, format or version** module. Those are the
modules a decoder must read _before_ error correction exists, so covering one is unrecoverable at any
`ecc`. In practice that happens only on a **version 1 or 2** code — a value of ~14 characters or fewer at
level H — where no centre mark can fit at all; the warning names the fix.

It does **not** warn about **alignment** patterns, and that is a measured decision rather than an
oversight: from version 7 up, the alignment grid always places a pattern at the exact centre of the
code, so every logo-bearing code above ~30 characters covers one. Decoders predict alignment positions
from the finder patterns and tolerate a missing centre square — which is why every QR-with-logo in the
field works. A warning that fired on 36 of the 40 versions would be noise, not signal.

### Shapes — and the one rule that is not a preference

`modules` is the shape every dark module is drawn as; `eyes` is the **corner** of the three finder
patterns. They are independent, and all nine combinations are valid.

- **`modules="rounded"` is INSET**, drawn at 85% of its cell with a corner radius a quarter of that — so
  every module is a discrete rounded square with a 0.15-module gap on each side. The inset is the point
  of the shape, not a detail of it: at full cell size adjacent modules butt together and fuse into
  continuous rounded-ended runs with a pinch notch at each diagonal junction. That is a "liquid" look,
  and it is not the separated rounded squares a branded code actually uses.
- **`modules="dot"` is the full inscribed circle**, radius half a module, with **no** inset. Circles in
  adjacent cells already touch at a single point and read as separated, so insetting them too would buy
  an appearance the geometry has anyway and spend real margin for it.
- **The floor both sit above is resolution, not tolerance.** A decoder samples one pixel at the
  _estimated_ module centre, and mid-grid centre error of ±0.2–0.3 module is routine. What matters is the
  ink's half-width from that centre: `dot` gives 0.5 module, `rounded` 0.425. Ink area is 78.5% and 68.4%
  of a cell — so `rounded` is now the thinnest of the three, and what backs it is the decode suite
  reading every member back out of real pixels, not a geometric argument.
- **`eyes="rounded"` is free.** A decoder finds a QR by scanning for a 1:1:3:1:1 dark/light run through a
  finder, and on a 7×7 eye that ratio only exists in a band exactly 3 modules tall. A corner radius of 2
  confines the arcs to the rows _outside_ that band — disjoint sets, so every scanline in it reads a
  bit-exact square finder.
- **`eyes="circle"` costs something real.** A concentric annulus gives exactly 1:1:3:1:1 through the
  centre in every direction, including the 45° diagonal cross-check, but off-centre scanlines read a
  chord — leaving **86%** of the band. It is the geometry every styled-QR generator ships, and it is the
  one preset that measurably narrows detection.

**A shaped `modules` always draws the finder patterns solid, whatever `eyes` says.** This is the rule
that is not negotiable. Left in the module loop, a finder is painted by the module shape — so
`modules="dot"` builds its rings out of separated dots, and the run a detector scans for reads
dark-light-dark-light instead of one continuous bar. Measured: **all twelve** such combinations failed to
decode, at every level and every colour, and all twelve pass now. `eyes` therefore names the corner and
never the drawing.

The **separator** — the one-module light ring around each eye — is never drawn and never tinted. It is
what terminates the outermost run of the ratio test; an eye drawn past 7×7 merges that run with the
adjacent data module and the pattern stops being findable.

### Colour — a hex, and a floor measured in the right unit

`color` sets the dark. **The plate is always `#ffffff`,** in both themes: a camera reads this, and an
inverted or themed code stops scanning.

It is a **hex literal rather than a token**, and that is forced rather than chosen. A downloaded `.svg`
is opened with no stylesheet attached, and `qrToSvgString` runs on a server with no DOM — there is
nothing for a `var(--color-brand-600)` to resolve against in either place. Alpha is rejected for the same
kind of reason: a translucent module composites against whatever sits behind the plate, which is not
something a scanner can threshold.

The floor is **ISO/IEC 15415 Symbol Contrast** — `R_max − R_min`, which against a fixed white plate is
just `1 − relative luminance` — and **not** a WCAG ratio. WCAG's flare term is calibrated for a human
reading text on an emissive display and is harshest exactly where brand colours live: LINE's shipped
green `#06C755` scores an alarming 2.26:1 there and a perfectly healthy **58.5%** here.

| Colour                   | Symbol contrast |                                           |
| ------------------------ | --------------- | ----------------------------------------- |
| `#000000`                | 100%            |                                           |
| `#1DB954` Spotify green  | 64%             |                                           |
| `#06C755` LINE green     | 59%             | the reference this was calibrated against |
| `#25D366` WhatsApp green | 52%             | the tightest real brand colour measured   |
| **45%**                  |                 | **the floor — below this, dev-warns**     |
| `#CCCCCC`                | 40%             |                                           |
| `#FFD700` gold           | 30%             |                                           |
| `#FFEB3B` yellow         | 19%             |                                           |

Nothing observed lands between 52% and 40%, which is why the floor sits there.

**The warning is about print, not pixels.** A clean digital raster is the easiest input a decoder ever
gets — two exact colours, no blur, no glare, perfect focus — and `#CCCCCC` decodes from one without
trouble. What the floor buys is the headroom that disappears on a matte label, at an angle, under warm
light. The colour is returned unchanged either way: a clamp would hide the mistake, a warning reports it.

(Not every warning in this component is that kind. The `logo.size` budget warning above marks a real
decode cliff, not a margin — the two read alike and are not alike, so the decode suite pins both.)

#### The finders can be tinted apart from the data

```tsx
// One colour paints everything — the default, and nothing changes.
<QrCode value={url} color="#06C755" />

// Dark data, brand finders. `pupilColor` follows `eyeColor` unless it is named.
<QrCode value={url} color="#111827" eyeColor="#06C755" />

// Three colours: ring brand, pupil back to the data colour.
<QrCode value={url} color="#111827" eyeColor="#06C755" pupilColor="#111827" />
```

The cascade is `pupilColor ?? eyeColor ?? color`, so naming one colour still paints the whole symbol and
a code that names none is byte-identical to what it always was.

**Each colour is measured against the plate, never against its neighbour.** A decoder binarizes every
module against the background, so the ring's contrast with the pupil is not a quantity that matters; both
have to clear the floor on their own.

**A tinted finder is held to the same floor as the data, and if anything the argument is stronger there.**
A finder is _located_ before error correction exists — it is what the detector searches for to find the
symbol at all — so a washed-out ring costs a detection rather than a recoverable erasure. There is no
looser floor for decoration here.

One mechanical consequence, visible in the DOM: naming a tint splits the finders out of the module path
into their own two elements, because one `<path>` carries one `fill`. Comparing _resolved_ colours rather
than which props were passed is what keeps that split from happening for nothing.

### Download

`download` is off by default. Set it and the component renders one `<Button>` per format under the code.

```tsx
<QrCode value={url} download />                                   // ✗ not a boolean — see below
<QrCode value={url} download={{ fileName: "survey-01" }} />       // PNG, named survey-01.png
<QrCode value={url} download={{ formats: ["png", "svg"] }} />     // two buttons
<QrCode value={url} download={{ formats: ["svg"], pixelSize: 2048 }} /> // legal, but see pixelSize
```

`download` is `false | AtLeastOne<QrDownloadOptions>` rather than a boolean plus four flat props, so
`download={{}}` is a type error — an empty object would be a second spelling of "on with defaults"
(AGENTS §11). `false` is the named off state.

Both files contain the logo, because both are serialized from the element on screen. The **headless**
`qrToSvgString` / `qrToPngBlob` cannot include one: a `ReactNode` has no meaning outside React. That
asymmetry is deliberate — use the component when there is a mark, the utils when there is a page of
codes and no DOM to spare.

## Props

### `QrCode`

| Prop         | Type                                                  | Default              | Description                                                                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`      | `string`                                              | —                    | The encoded string. Required. Empty, or past the level's capacity (1,273 bytes at `H`), renders an empty plate and warns in development rather than throwing.                                                                                   |
| `ecc`        | `"L" \| "M" \| "Q" \| "H"`                            | `"H"`                | Error correction level. See above — this is the print/screen decision. **`"L"` and `"M"` cannot be combined with a `logo`** (`QrLogoLimit`): the pair does not compile, and a mark that reaches the geometry anyway is dropped.                 |
| `logo`       | `React.ReactNode \| { node, aspect?, size?, shape? }` | —                    | A centre mark, drawn inside the SVG on a 24×24 grid. Self-contained nodes only. `aspect` re-shapes the hole, `size` resizes it, `shape` (`"square" \| "circle"`) curves it; see _The centre mark_. Requires `ecc` `"Q"` or `"H"` (the default). |
| `color`      | `` `#${string}` ``                                    | `"#000000"`          | The dark colour, as a 3- or 6-digit hex. The plate is always `#ffffff`. Dev-warns below 45% symbol contrast; see _Colour_.                                                                                                                      |
| `eyeColor`   | `` `#${string}` ``                                    | `color`              | The three finder **rings** — the 7×7 squares at the corners. Same contrast floor as `color`; see _Colour_.                                                                                                                                      |
| `pupilColor` | `` `#${string}` ``                                    | `eyeColor`           | The finders' 3×3 centres.                                                                                                                                                                                                                       |
| `modules`    | `"square" \| "rounded" \| "dot"`                      | `"square"`           | The shape every dark module is drawn as.                                                                                                                                                                                                        |
| `eyes`       | `"square" \| "rounded" \| "circle"`                   | `"square"`           | The **corner** of the three finder patterns — never whether they are drawn. See _Shapes_.                                                                                                                                                       |
| `download`   | `false \| AtLeastOne<QrDownloadOptions>`              | `false`              | Render download controls. See `QrDownloadOptions`.                                                                                                                                                                                              |
| `aria-label` | `string`                                              | derived from `value` | Overrides the generated accessible name, and removes the `sr-only` copy of the value.                                                                                                                                                           |
| `labels`     | `QrCodeLabels`                                        | —                    | Per-instance copy override. Cascades under `<JenosizeUIProvider labels={{ qrCode }}>`; see `docs/i18n-policy.md`.                                                                                                                               |
| `className`  | `string`                                              | —                    | Layout/spacing only. Bound the **width**.                                                                                                                                                                                                       |

### `QrDownloadOptions`

| Prop        | Type                          | Default     | Description                                                                                                                                                                  |
| ----------- | ----------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `formats`   | `readonly ("png" \| "svg")[]` | `["png"]`   | One button per entry, in the order given.                                                                                                                                    |
| `fileName`  | `string`                      | `"qr-code"` | Basename, no extension — the format supplies it.                                                                                                                             |
| `pixelSize` | `number`                      | `1024`      | The PNG raster's edge in px, snapped **down** to a whole number of pixels per module. On an `svg` it sets the file's intrinsic display size only. 1024px is ~87mm at 300dpi. |

### `qrToSvgString(value, options?)` → `string`

A complete standalone `<svg>` document: plate, quiet zone, modules. No logo, no `className`, no DOM
required — safe on a server. `options` is `{ ecc?, pixelSize?, color?, eyeColor?, pupilColor?, modules?, eyes? }`
— the same visual axes as the component, minus `logo`; `pixelSize` sets the document's intrinsic
`width`/`height`. **Throws a `RangeError`** when the value is empty or past
capacity — unlike the component, which has a render to protect, a caller looping over a thousand rows
needs to know which row failed.

### `qrToPngBlob(value, options?)` → `Promise<Blob>`

The same geometry rasterized. `options` is `QrToFileOptions`, as above. Browser only — it
draws to a canvas. Rejects with the same `RangeError`.

## Variants

**`ecc`** — `"L"` · `"M"` · `"Q"` · **`"H"` (default)**. Changes the module _count_, not the paint: a
higher level is a denser grid at the same width.

**`modules`** — `"square"` (default) · `"rounded"` · `"dot"`. **`eyes`** — `"square"` (default) ·
`"rounded"` · `"circle"`. Two independent unions; all nine combinations are valid.

**`logo.size`** — `"sm"` · **`"md"` (default)** · `"lg"`. The mark's footprint. Not distinct at every
version — see _The centre mark_.

None of the four drives a token. There is deliberately **no** `variant` or component-level `size` axis,
and the colours are hexes rather than tones — see _Colour_ and _Fixed by design_.

## States

| State                                         | What changes                                                                                                                                                                                                                                                                                               |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **default**                                   | Black square modules on a white plate, in both themes.                                                                                                                                                                                                                                                     |
| **unencodable `value`**                       | The value is empty, or exceeds the level's capacity. The plate renders with no modules; the accessible name falls back to the labels table's `unavailable` sentence; the download buttons are `disabled`; `devWarn` reports it. No visual error treatment — this is a caller bug, not a user-facing state. |
| **`logo` over a locator pattern**             | Nothing visual. `devWarn` in development only.                                                                                                                                                                                                                                                             |
| **any colour below the contrast floor**       | Nothing visual — the colour is used exactly as passed. `devWarn` names the measured percentage and the prop that carried it (`color`, `eyeColor` or `pupilColor`). Reported, never clamped.                                                                                                                |
| **`logo` over the recovery budget**           | Nothing visual. `devWarn` names the three fixes. Suppressed when the locator warning is already firing — one mistake, one message. Unlike the contrast floor, this one marks a real decode cliff.                                                                                                          |
| **`logo.aspect` outside 0.5–2**               | Clamped to the band, and the warning says so. The mark still renders, re-centred in whatever box the clamp produced.                                                                                                                                                                                       |
| **download in progress**                      | The PNG button is `loading` (and therefore disabled) while the raster runs — typically under 100 ms, but a 2048px raster on a slow machine is noticeable. The SVG button never busies; it is a synchronous serialize.                                                                                      |
| **hover / focus-visible / active / disabled** | The download buttons' own, unchanged, from `<Button variant="secondary" size="sm">`. The code itself has no interactive state — it is not a control.                                                                                                                                                       |

**Dark mode changes nothing about the code.** The plate stays white and the modules stay black. A camera
needs the contrast; a themed QR does not scan. Only the download row follows the theme, because it is a
`<Button>`.

## Tokens used

The code itself consumes **no colour token at all**, and that is the point. The plate is a `#ffffff`
literal annotated `/* raw-ramp-ok: camera-read, must not be themed */`, and the dark is either the
`#000000` default or the caller's hex. A QR is decoded by a sensor, not read by a person — a semantic role
would invert in `.dark` and stop it scanning, and a `var()` has nothing to resolve against once the file
is downloaded. The only precedent in the library is `payment-input/card-icons.tsx`, where brand marks are
trademark colours for the same reason: an attribute, not a style.

Everything else is inherited:

- The download row: `<Button variant="secondary" size="sm">` — its own tokens, nothing added.
- `sr-only` text: no paint.
- No border, no shadow, no radius. Wrap it in a `<Card>` if it needs an edge.

## Accessibility

- The `<svg>` is `role="img"` with `aria-labelledby` pointing at a `sr-only` sibling holding the encoded
  value as text. The name is a `Label<Ctx>` — `` ({ value }) => `QR code for ${value}` `` — so a
  translator reorders the words without reimplementing anything.
- **An `aria-label` alone would not be enough**, and that is a deliberate stance rather than a
  simplification. `ChartFrame` already argues it: an SVG is unreadable to a screen reader no matter how
  many ARIA attributes it carries, so the honest version is to ship the real content. Here the real
  content is the destination, as selectable, copyable text.
- **Render the destination visibly too, next to the code.** A sighted user who cannot scan (no phone, a
  desktop screen) has no other way in. The component does not draw it — that is page copy, and the page
  owns its truncation and its `title`.
- `logo` is the caller's node and the caller's semantics. `QrCode` does **not** `aria-hidden` it (that is
  a one-way door — AGENTS §Slots) and does not name it. A decorative mark should hide itself.
- The download controls are real `<Button>`s: focusable, named from the labels table, in the tab order
  after the code.
- No keyboard interaction of its own. It is an image, not a widget.

## Fixed by design (what we deliberately do NOT expose)

> This list used to include colour, module shape, eye styling and logo shape, on the grounds that "a QR's
> geometry is a spec, not a canvas". Those four are now exposed, deliberately and with the scan cost
> measured for each (see _Shapes_, _Colour_, _The centre mark_). **Per-eye colour and logo size followed,
> after a re-evaluation against Untitled UI's QR component** — the only two things its `options`
> passthrough could do that this component refused. Both were taken with the scan cost measured the same
> way, and `logo.size`'s top step was cut from 30% to 28% because a decoder rejected the larger one.
>
> That same review declined UUI's two visual features outright: the four brand-coloured **corner
> brackets** and the **`GradientScan`** overlay. Both are page decoration around a code rather than
> anything the code does, both are trivially composable by a caller, and neither survives a download —
> UUI draws them as sibling `<div>`s. They are not deferred; they are refused.
>
> What survives below is what is still refused, and why.

- **No `size` prop.** Width is layout, and layout is `className`'s. The vector has no natural size; the
  PNG's resolution is a separate, differently-named decision.
- **No colour but the dark one.** The plate is always `#ffffff`; there is no `plate`/`background` prop
  and no inversion. An inverted code fails on a large share of scanners, and the plate is functional
  geometry rather than chrome. No gradients either — a gradient has no single symbol contrast to measure.
- **No PER-CORNER styling.** `eyeColor` / `pupilColor` / `eyes` each apply to all three finders at once.
  Colouring the ring apart from the pupil is supported; giving the top-left corner a different treatment
  from the bottom-left is not. A detector searches for three matching patterns, and nothing asks for it.
- **No frame, brackets or scan overlay.** See the note above. A `<Card>`, or four positioned elements at
  the call site, and neither belongs in the saved file.
- **No `quietZone` / `margin`.** Fixed at 4 modules. It is the difference between scanning and not.
- **No logo position, and no free-number size.** The mark is always centred, and `size` is three measured
  steps rather than a fraction — the value that decides whether a code survives moves with version, level
  and aspect at once, so it is not a number a caller can aim. See _The centre mark_.
- **No `version` / `maskPattern` passthrough.** The encoder picks both; a caller who needs to pin them
  needs `uqr`, not this.
- **No compound parts, no `children`.** Flat, like every other non-list component here.
- **No `useQrCode()` hook.** There is no state — encoding is synchronous and pure, so a hook would own
  nothing (AGENTS §11's one-state-owner rule needs a state owner to exist).
- **No `onError` / `error` prop.** An unencodable value is a caller bug. It warns in development and
  renders an empty plate; it does not model a user-facing failure.
- **No prop spread.** `QrCodeProps` does not extend `ComponentPropsWithoutRef<"div">`, so there is no
  `style` and no `data-*` passthrough. Same posture as the chart family.
- **Seamless (required decision — see `docs/seamless-policy.md`): no.** A QR code is never placed inside
  another control's slot. It has no box, ring, radius or fill to strip — the white plate is functional
  geometry, not chrome — and it is not interactive, so there is no focus to defer to a host.

## Do / Don't

- ✅ Bound the **width**: `className="max-w-56"`, `className="w-40"`.
- ❌ `className="size-56"` — that constrains the whole stack, download row included.
- ✅ Leave `ecc` alone for anything printed. It already defaults to `H`.
- ❌ `ecc="L"` with a `logo`. It does not compile, and at runtime the mark is dropped: L recovers less than
  the mark erases, and the code would render perfectly and silently stop scanning.
- ✅ Render the destination as text beside the code.
- ❌ Rely on the `sr-only` name to serve a sighted user who cannot scan.
- ✅ Pass a self-contained, **solid, low-detail** node to `logo` — a filled icon, or a `data:` URI.
- ❌ `logo={<img src="https://cdn.example.com/mark.png" />}`. It renders, then breaks both downloads.
- ✅ Use `color` for a brand code, and check the number the warning prints if it fires.
- ❌ `color="#FFD700"` on anything that will be printed. It renders, it decodes on screen, and it grades F.
- ✅ Tint the finders with `eyeColor` when the brand mark wants to read at the corners.
- ❌ `eyeColor="#CCCCCC"` "because it is only the frame". A finder is located before error correction
  exists, so a washed-out ring costs the whole scan rather than a recoverable erasure.
- ✅ Reach for `logo={{ node, size: "lg" }}` on a long value — a denser code has room to spare.
- ❌ `size: "lg"` with an off-square `aspect` on a short value at `ecc="Q"`. 25 characters at `aspect: 0.5`
  measures 129% of budget and measurably stops scanning; the warning that fires is not advisory. (`H` has
  the headroom to absorb the same mark — level and length buy far more margin than the aspect costs.)
- ✅ Let `eyes` follow `modules` when you want a styled code — the finders are drawn solid either way.
- ❌ Read `eyes="square"` as "leave the finders alone". It sets their corner; a shaped `modules` still draws them.
- ✅ Convert a `<text>` centre mark to paths before print — a standalone `.svg` carries no font.
- ✅ Wrap it in a `<Card>` when it needs an edge or a surface.
- ❌ Hand-roll `rounded-xl border bg-primary p-3` around it, or add padding that eats into the quiet zone.
- ✅ Use `qrToPngBlob` for a page of codes.
- ❌ Mount a hundred `<QrCode>` components to build a zip.

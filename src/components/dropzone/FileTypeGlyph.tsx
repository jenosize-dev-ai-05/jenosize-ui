import { cn } from "../../lib/cn";
import { SOLID } from "../../lib/color";
import { FileIcon } from "../icons/core";

import { GLYPH_BOX, extensionTone } from "./shared";

import type { FILE_TONE, FileExtension } from "./shared";

/* The 40px file tile a `<FileList>` row leads with.
 *
 * PUBLIC, and deliberately NOT under `jenosize-ui/icons`. It is not an icon: an icon is a fixed
 * drawing taking `IconProps` (`className` ＋ `strokeWidth`), interchangeable with its 2,642
 * neighbours, whereas this takes a DATA string and derives its chip and tone at render time. Two
 * further costs the icons tree would charge it — that build ships with no sourcemap because its
 * input is 100% generated, and `stampLegalNotices` stamps an upstream copyright per subpath, which
 * this has no upstream to carry. It ships beside `FileList` instead (`jenosize-ui` ＋
 * `jenosize-ui/dropzone`), which is also where its only other seam, `fileIcon`, lives.
 *
 * The name is `…Glyph`, not `…Icon`, for the same reason and one mechanical one: `FileIcon` and
 * `FileTypeIcon` are BOTH already Lucide exports in `src/components/icons/core`, so either of the
 * obvious names would hand a reader two different components under one identifier. Nothing in the
 * catalogue ends in `Glyph`.
 *
 * The reference draws a full-bleed illustrated page per file type, from a 52-glyph artwork package
 * whose licence forbids redistribution (`@untitledui/file-icons` ships no LICENSE file at all).
 * Ours reproduces its TWO signals — a page silhouette and a named, colour-coded type — from the
 * catalogue plus one text chip, with zero new artwork:
 *
 *     ┌──────────┐   40px box (GLYPH_BOX), relative
 *     │  ╭────╮╲ │   FileIcon, absolute inset-0, size-10, text-border-primary @ strokeWidth 0.6
 *     │  │▓▓▓▓│ ││   …FILLED with bg-secondary — the page is PAPER, not an outline
 *     │  │▓▄▄▄│ ││   chip: absolute bottom-1.5 left-0.5, tone fill + white label
 *     │  │█PDF│ ││
 *     │  ╰────╯ ││
 *     └──────────┘
 *
 * The page silhouette is a HAIRLINE, not an icon: it is the frame the chip sits in, so it takes the
 * EDGE tone (`border-primary`, the same token `Tree` gives its row furniture) rather than an `fg-*`
 * one, and the chip carries the colour alone.
 *
 * **The page is FILLED, and that is load-bearing.** Lucide ships outline-only glyphs (`fill="none"`
 * as a presentation attribute on the root `<svg>`), but a CSS `fill` utility beats a presentation
 * attribute, so `fill-bg-secondary` opacifies it with no forked drawing — and the fold path
 * (`M14 2v4a2 2 0 0 0 2 2h4`) being OPEN is harmless: its implicit close lands inside the page and
 * takes the same fill, so there is no wedge artifact and no mask is needed. Two reasons it is not
 * optional. (1) A document reads as a sheet of paper, not a wireframe. (2) An unfilled page is
 * TRANSPARENT, so the moment two overlap — a stacked/grouped treatment — every silhouette and every
 * corner-fold prints through every other one and the tile becomes an unreadable scribble; a fill is
 * what lets the front page OCCLUDE the ones behind it, which is the entire depth cue.
 *
 * `bg-secondary` and NOT `bg-primary`: the fill has to DIFFER from the host surface or it is a
 * visual no-op. `bg-primary` is the row's own fill (white / neutral-950), so it buys occlusion and
 * nothing else; `bg-primary_alt` is white in light too, so it only reads in dark. `bg-secondary`
 * (neutral-50 / neutral-900) is the one declared surface role that lands OFF the row in BOTH themes.
 * The direction inverts by theme — a touch darker than a white row, a touch lighter than a near-black
 * one — which is correct: paper reads by contrast with the desk, not by being white.
 *
 * The cost, accepted: this assumes a `bg-primary` host, the same assumption Avatar/Indicator's halo
 * already makes with `ring-bg-primary`. Inside `FileList` that always holds (`ROW`/`FILL_ROW` are
 * `bg-primary` and neither hover-washes). A caller who puts this on a `bg-secondary` surface loses
 * the paper and keeps the hairline.
 *
 * `strokeWidth` reads thin because the BOX is 40px, not 24: a 24-unit viewBox drawn at 40px
 * multiplies the stroke by 40/24, so 0.6 lands at exactly 1px optical — a real hairline, matching
 * the `ring-1` edges around it. The nominal 1.5 it shipped with rendered at 2.5px, which is why the
 * tile read as bloated and the corner fold turned to mush. Do NOT "correct" this number toward the
 * catalogue's 1.5–2 default; that default assumes a 16–24px box.
 */

/** The extension chip. `text-[8px]` has no scale step — 12px is the smallest token and it does not
 *  fit four characters inside a 40px page. Sized once here rather than per call site.
 *
 *  **The three numbers are one decision, and the frame is the page — not the 40px box.** `FileIcon`
 *  draws on a 24 viewBox at 40px, so its page spans y 3.3→36.7 and x 6.7→33.3 in box pixels. The chip
 *  must sit INSIDE that, with air below it: `bottom-1.5` (6px) puts its baseline edge at 34px, ~3px
 *  clear of the page's bottom hairline, where the shipped `bottom-1` landed at 36px — flush against
 *  it, which is what read as "too close to the bottom". And 12px of leading is ~36% of the page's
 *  33px height where 14px was 42% — the same complaint's other half. The left overhang (`left-0.5`,
 *  clearing the page edge by ~4.7px) is deliberate: the chip reads as applied TO the page. */
const CHIP = "absolute bottom-1.5 left-0.5 rounded-sm px-0.75 text-[8px] leading-[12px] font-bold tracking-tight uppercase";

/** Four characters is what the page's inner width holds at 9px; `"pages"` shows as `"page"`. */
const MAX_CHIP_LENGTH = 4;

export interface FileTypeGlyphProps {
  /**
   * The file TYPE, and the only input — required, because it is the whole subject of the component:
   * a glyph with no type to name is not a file glyph, it is a rectangle.
   *
   * A bare extension, no dot (`"xlsx"`, `"pdf"`). NOT a file name and NOT a MIME string: parsing one
   * of those is the caller's step, and `fileExtension` / `fileGlyphSource` are exported for exactly
   * that. Taking a name here meant sniffing a vocabulary we own out of caller data, which is the
   * looseness AGENTS §4 warns about — the prop described a filename while the component only ever
   * used four characters of it.
   *
   * {@link FileExtension} is the 27 members of {@link FILE_TONE} plus any other string: the known
   * set autocompletes and a typo is visible beside it, while a real `.parquet` still renders. The
   * tone follows from this value and nothing else — see {@link extensionTone}.
   *
   * `""` is legal and draws the bare page, which is what an extensionless file (`Makefile`,
   * `.env`, a name ending in a dot) resolves to.
   */
  extension: FileExtension;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

/** Our own fixed chrome, so the whole tile is `aria-hidden`: the row's `<p>` already announces the
 *  file name, and a duplicated "PDF" is noise. This is NOT the slot-policy violation §4 warns about
 *  — that rule is about a CALLER's node, and `fileIcon` (the caller's seam) is never wrapped. */
export function FileTypeGlyph({ extension, className }: FileTypeGlyphProps) {
  // ONE derivation, no override. A `tone` prop shipped here for exactly one day and was wrong on its
  // own terms: the colour IS what the type means, so letting a caller contradict it produces a green
  // PDF that no table can explain. A type the table has no opinion about is `neutral` — a documented
  // answer, not a hole an override needs to plug.
  const tone = extensionTone(extension);

  return (
    <div aria-hidden="true" className={cn(GLYPH_BOX, className)}>
      <FileIcon className="absolute inset-0 size-10 fill-bg-secondary text-border-primary" strokeWidth={0.6} />
      {extension ? <span className={cn(CHIP, SOLID[tone])}>{extension.slice(0, MAX_CHIP_LENGTH)}</span> : null}
    </div>
  );
}

# Carousel

> Flat, data-driven slide track — arrows, dot/line indicator, thumbnails, autoplay with a real pause control, drag, multi-slide rails and a vertical axis, over a contained Embla engine.

- **Status:** ready
- **Primitive:** none (no Base UI root). A **contained engine** — `embla-carousel` 8.6.0 (MIT) through
  `embla-carousel-react`, plus `embla-carousel-fade` — named only in
  `src/components/carousel/engine.ts`, exactly as recharts sits under the charts and TanStack under
  `<Table>`. It supplies snap physics, momentum, rubber-banding, loop teleporting and per-axis
  `touch-action`; every pixel is ours.
- **Import:** `import { Carousel } from "jenosize-ui"` (or `jenosize-ui/carousel`)
- **Peer deps:** none. `embla-carousel-react` and `embla-carousel-fade` are plain **dependencies** —
  never peers, because an optional peer installs nothing and the consumer gets a carousel that does
  not move.

## Anatomy

`Carousel` is **flat**: pass one `items` array and the whole control renders from data. There are
**no compound parts**, no `opts`/`plugins`/`setApi` passthrough, and no `useCarousel()` hook.

```
<section aria-roledescription="carousel" aria-label>
 ├─ live region                     (visually hidden — "3 of 7")
 ├─ controls: prev · next · pause   (BEFORE the viewport in the DOM)
 ├─ viewport                        (overflow-hidden, touch-action per axis)
 │   └─ container                   (flex | flex-col)
 │       └─ slide  role=group aria-roledescription="slide"  [inert when out of view]
 ├─ indicator  role=group           (dot | line)
 └─ thumbnails strip                (a second engine, when `thumbnails` is set)
```

Two things the tree is there to fix in your head. **Controls come before the viewport in the DOM**,
even when `arrows="overlay"` paints them on top of the media — that is APG's own arrangement and it is
what keeps the reading order meaningful. And **the live region is a sibling of the viewport**, not
inside it, so a slide change is announced without the announcement scrolling away.

Slides are keyed by `value`, never by index. Embla's snap list is not its slide list once
`slides.perView > 1`, so "index 3" would mean two different things depending on `align` and `step`; a
`value` names a slide unambiguously, survives an append, and reads as `"pricing-hero"` in a deep link.

**And that split is why the indicator counts PAGES, not items.** A page is one resting position of the
track. `containScroll` is pinned to `"trimSnaps"`, which drops the positions that would scroll into
empty space, so **four slides at `perView: 3` is two pages, and the strip draws two dots** — one for
"1, 2, 3" and one for "2, 3, 4". Drawing four there was the shipped defect: the last two dots pointed
at positions the track has no way to reach, so clicking them did nothing and neither could ever take
`aria-current`. At the default `perView: 1` a page IS a slide and nothing about the strip changes.

`value` still names a **slide**, and the two directions are not symmetrical, because a page holds
several slides:

- **Setting `value` never loses it.** Give it any slide and the track goes to the page that shows it;
  the value you set is the value it keeps. A `value` naming the third of four slides at `perView: 3`
  stays the third slide — the carousel does not round it to something else behind your back.
- **A gesture reports the page's leading slide.** When a drag, an arrow, a pip or an autoplay tick
  moves to another page, nobody has named a slide there, so `onValueChange` reports the one that page
  leads with. That is what makes the answer safe to hand straight back: every value the carousel
  reports re-selects the same position, which a "first visible slide" would not (it belongs to two
  pages, so setting it would pull the track backwards).

Between them there is no echo: moving to a page the current `value` already sits on reports nothing.
And the page↔slide mapping is the **engine's** own table of which slides each page owns, never
arithmetic over `align`/`step`/`peek` — re-deriving that is what produced the dead dots.

## Usage

```tsx
import { Carousel } from "jenosize-ui";

// A hero banner: fading, autoplaying, overlaid controls.
<Carousel
  aria-label="Featured stories"
  items={[
    { value: "launch", content: <StoryCard story={launch} /> },
    { value: "hiring", content: <StoryCard story={hiring} /> },
    { value: "report", content: <StoryCard story={report} /> },
  ]}
  effect="fade"
  aspect="wide"
  arrows="overlay"
  indicator="dot"
  indicatorPlacement="overlay"
  autoplay={{ delay: 6000 }}
  loop
/>;

// A card rail: three at a time, a sliver of the next, controls beside it.
<Carousel
  aria-label="Related products"
  items={products.map((p) => ({ value: p.id, content: <ProductCard product={p} /> }))}
  slides={{ perView: 3, step: 1, peek: true, gap: "md" }}
  arrows="outside"
  indicator="line"
  size="sm"
/>;

// A product gallery: a synced thumbnail strip, controlled.
<Carousel
  aria-label="Product photos"
  items={photos.map((p) => ({
    value: p.id,
    content: <img src={p.full} alt={p.alt} />,
    thumb: <img src={p.thumb} alt="" />,
  }))}
  value={photo}
  onValueChange={setPhoto}
  aspect="square"
  thumbnails={{ perView: 6 }}
/>;

// Lazy slides: a function content is evaluated only once its slide enters view.
<Carousel aria-label="Dashboards" items={boards.map((b) => ({ value: b.id, content: () => <ExpensiveChart board={b} /> }))} />;
```

## Props

### `Carousel`

| Prop                 | Type                                                                | Default        | Description                                                                                                                                                    |
| -------------------- | ------------------------------------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`              | `readonly CarouselItem<V>[]`                                        | —              | The slides, in order. Required.                                                                                                                                |
| `value`              | `NoInfer<V>`                                                        | —              | Controlled active slide. Checked against `items`.                                                                                                              |
| `defaultValue`       | `NoInfer<V>`                                                        | first item     | Initial active slide (uncontrolled).                                                                                                                           |
| `onValueChange`      | `(value: V, reason: CarouselChangeReason) => void`                  | —              | Fires in **both** modes. `reason` is `"drag" \| "arrow" \| "indicator" \| "keyboard" \| "autoplay" \| "api"`, so analytics can tell a swipe from a timer tick. |
| `arrows`             | `"overlay" \| "outside" \| "below" \| "none"`                       | `"overlay"`    | Where the prev/next controls sit, and whether they exist.                                                                                                      |
| `indicator`          | `"dot" \| "line" \| "none"`                                         | `"dot"`        | The position readout.                                                                                                                                          |
| `indicatorPlacement` | `"below" \| "overlay"`                                              | `"below"`      | `"overlay"` puts the strip on the media, inside a translucent framed pill.                                                                                     |
| `autoplay`           | `false \| AtLeastOne<CarouselAutoplayOptions>`                      | `false`        | Auto-advance **and every setting it owns**, as one object.                                                                                                     |
| `slides`             | `false \| AtLeastOne<CarouselSlidesOptions>`                        | `false`        | Multi-slide layout **and every setting it owns**, as one object.                                                                                               |
| `thumbnails`         | `false \| AtLeastOne<CarouselThumbnailsOptions>`                    | `false`        | A synced thumbnail strip, driven by each item's `thumb`.                                                                                                       |
| `orientation`        | `"horizontal" \| "vertical"`                                        | `"horizontal"` | Scroll axis.                                                                                                                                                   |
| `align`              | `"start" \| "center" \| "end"`                                      | `"start"`      | Where the active slide rests. Identical to `center` at one slide per view, so it only bites on a rail.                                                         |
| `loop`               | `boolean`                                                           | `false`        | Wrap past the ends.                                                                                                                                            |
| `drag`               | `"snap" \| "free" \| "none"`                                        | `"snap"`       | Pointer behaviour.                                                                                                                                             |
| `aspect`             | `"auto" \| "square" \| "video" \| "banner" \| "wide" \| "portrait"` | `"auto"`       | What sets the viewport height. `"auto"` tracks the **active** slide.                                                                                           |
| `effect`             | `"none" \| "fade" \| "scale"`                                       | `"none"`       | Transition treatment. `"fade"` implies one slide per view.                                                                                                     |
| `size`               | `"sm" \| "md" \| "lg"`                                              | `"md"`         | Arrow-button, indicator and gap scale.                                                                                                                         |
| `keepMounted`        | `boolean`                                                           | `false`        | Keep every slide's content mounted when out of view. A per-item `keepMounted` wins.                                                                            |
| `onReachEnd`         | `() => void`                                                        | —              | Fires once when the last slide comes into view. Append to `items`; the carousel holds no shadow copy.                                                          |
| `aria-label`         | `string`                                                            | —              | The region's name. Provide this or `aria-labelledby`; its absence is a dev warning.                                                                            |
| `aria-labelledby`    | `string`                                                            | —              | Same, by reference.                                                                                                                                            |
| `labels`             | `CarouselLabels`                                                    | —              | Per-instance copy overrides (12 keys — `goToPage` labels the pips once one press moves several slides). Cascades under `<JenosizeUIProvider labels>`.          |
| `className`          | `string`                                                            | —              | Layout/spacing for the root only, merged via `cn()`.                                                                                                           |

### `CarouselItem<V>`

| Prop          | Type                                         | Default    | Description                                                                                     |
| ------------- | -------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------- |
| `value`       | `V` (a string)                               | —          | Stable id. This is the carousel's `value`. Required.                                            |
| `content`     | `React.ReactNode \| (() => React.ReactNode)` | —          | The slide. A **function is evaluated lazily**, once the slide has entered view. Required.       |
| `ariaLabel`   | `string`                                     | `"N of M"` | Overrides the slide's accessible name.                                                          |
| `thumb`       | `React.ReactNode`                            | —          | This slide's node in the thumbnail strip. Omit on every item and no strip renders.              |
| `keepMounted` | `boolean`                                    | root's     | Keep **this** slide's content mounted when out of view.                                         |
| `className`   | `string`                                     | —          | Layout for this slide only (`basis-auto w-72`). This is how a variable-width rail is expressed. |

### `CarouselAutoplayOptions`

| Prop                | Type                 | Default    | Description                                                                                                  |
| ------------------- | -------------------- | ---------- | ------------------------------------------------------------------------------------------------------------ |
| `delay`             | `number`             | `5000`     | Dwell time per slide, ms.                                                                                    |
| `pauseOnHover`      | `boolean`            | `true`     | Pause while the pointer is over the carousel.                                                                |
| `pauseOnFocus`      | `boolean`            | `true`     | Pause while focus is inside it.                                                                              |
| `stopOnInteraction` | `boolean`            | `false`    | Stop for good on a deliberate interaction (drag, arrow, indicator). Hover and focus never latch.             |
| `control`           | `"button" \| "none"` | `"button"` | The WCAG 2.2.2 pause affordance. `"none"` is legal **only** when you render your own; a dev warning says so. |

### `CarouselSlidesOptions`

| Prop      | Type                             | Default   | Description                                                                                          |
| --------- | -------------------------------- | --------- | ---------------------------------------------------------------------------------------------------- |
| `perView` | `number`                         | `1`       | Slides visible at once.                                                                              |
| `step`    | `number`                         | `perView` | Slides advanced per arrow press or snap.                                                             |
| `peek`    | `boolean`                        | `false`   | Show a sliver of the neighbouring slide, so the overflow is self-evident.                            |
| `gap`     | `"none" \| "sm" \| "md" \| "lg"` | `"sm"`    | Gutter between slides. `sm` is 8px — Untitled UI's `gap-2`, the only slide gap the reference states. |

### `CarouselThumbnailsOptions`

| Prop      | Type                                                      | Default   | Description                          |
| --------- | --------------------------------------------------------- | --------- | ------------------------------------ |
| `perView` | `number`                                                  | `6`       | Thumbs visible at once in the strip. |
| `aspect`  | `"square" \| "video" \| "banner" \| "wide" \| "portrait"` | `"video"` | The strip's own frame ratio.         |

## Ported from

The indicator's geometry came from Untitled UI's `pagination-dot.tsx` / `pagination-line.tsx` in the
first pass. The rest of the visual came from the same library's `carousel.demo.tsx` in a
**re-validation on 2026-08-19**, after the owner reported that the component was not 1:1 — AGENTS §8
makes a reference apply only when it is named, and it was. Read for VALUES, re-expressed on our
roles; none of its code, its compound namespace or its `useCarousel()` hook came with them.

What the re-validation actually found was not a tint. `bg-primary` is a PAGE surface, and the arrow
buttons wore it while floating over the caller's photograph; in dark that resolved to a near-black
disc carrying a 1.9:1 chevron, beside an indicator pill that stayed white — two different on-media
surfaces on one image. Both now draw `bg-on-color`, which is why that role stopped being
theme-constant.

Two things are knowingly NOT the reference: the indicator keeps a **hover** (UUI styles none, and
`check-contrast.mjs` requires a rescue for any accepted sub-3:1 pair), and **`banner`** is our name
for UUI's unnamed `aspect-[1.6]` demo frame.

## Variants

- **`arrows`** — **`overlay`** (absolutely positioned over the media, the hero case) · `outside`
  (flanking the viewport, so nothing covers content — the rail case) · `below` (beside the indicator)
  · `none`. **There are two arrow boxes and the placement picks one.** `overlay` is the only one over
  the caller's media, and it wears the on-media chip — `bg-on-color` fill, `backdrop-blur-xs`,
  `text-fg-secondary` glyph, no ring and no shadow. `outside` and `below` sit on the page, where a
  90%-opaque on-media surface would be an invisible smudge, so they keep the house utility-button
  box: `bg-primary` fill, a `ring-1 ring-inset ring-primary` **ring** (never a border — a border
  grows the box 2px), `shadow-skeuomorphic`, and the same `text-fg-secondary` glyph. Disabled at the
  ends unless `loop`.
- **`indicator`** — **`dot`** (a row of circles) · `line` (a row of bars, **all equal width** — the
  active one changes colour, it does not grow) · `none`. Rest `bg-quaternary`, active
  `bg-fg-brand-primary_alt`.
- **`indicatorPlacement`** — **`below`** · `overlay`, which additionally draws the framed pill
  (`bg-on-color backdrop-blur rounded-full`) so the strip reads on an unknown photo. Under
  `indicator="line"` the framed strip is **bounded** (`w-36`/`w-40`/`w-44`) rather than full width:
  a full-bleed pill made `overlay` and `below` render as the same horizontal band.
- **`size`** — `sm` (6px dot / 4px bar) · **`md`** (8px / 6px) · `lg` (10px / 8px). The ladder also
  drives the arrow buttons and the strip gap. `md` and `lg` are Untitled UI's two steps renamed so
  that the default is always called `md`; `sm` is ours, minted for a carousel inside a `<Card>`, where
  the 8px dot reads oversized.
- **`aspect`** — **`auto`** (the viewport tracks the active slide's height) · `square` · `video`
  (16/9) · `banner` (8/5, the frame Untitled UI's own carousel demos use) · `wide` (21/9) ·
  `portrait` (3/4).
- **`effect`** — **`none`** · `fade` (cross-fade in place; implies one slide per view) · `scale`
  (off-centre slides shrink slightly, a depth cue for a centred rail).
- **`drag`** — **`snap`** (drag, then settle on a slide) · `free` (momentum, no snap) · `none`.
- **`align`** — **`start`** · `center` · `end`. No visible effect at one slide per view.
- **`orientation`** — **`horizontal`** · `vertical`.

## States

Every one of these is owed in **light and `.dark`**.

| Part              | State                                   | Visual                                                                                                                                                                                               |
| ----------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arrow (`overlay`) | rest / focus-visible / disabled         | `bg-on-color` + `backdrop-blur-xs`, `text-fg-secondary` glyph; no hover fill (the reference styles none); `outline-focus-ring` at 2px offset 2; disabled is `opacity-50`, never hidden               |
| Arrow (page)      | rest / hover / focus-visible / disabled | `bg-primary` → `bg-secondary` wash; `outline-focus-ring` at 2px offset 2; disabled drops to `text-fg-disabled` and is `disabled`, never hidden — a control that vanishes at the end moves the layout |
| Indicator button  | rest                                    | `bg-quaternary`                                                                                                                                                                                      |
| Indicator button  | hover                                   | `bg-fg-quaternary_hover` — a constant across themes, so it steps darker in light and lighter in dark                                                                                                 |
| Indicator button  | active                                  | `bg-fg-brand-primary_alt` — brand in light, neutral-300 in dark. Every bar is `flex-1`; none grows                                                                                                   |
| Indicator button  | focus-visible                           | `outline-focus-ring`, 2px, offset 2. The active one is **never disabled** — disabling it would pull it out of the tab order                                                                          |
| Slide             | in view                                 | interactive                                                                                                                                                                                          |
| Slide             | out of view                             | `inert` — not `aria-hidden`, which would break announcement of a partly visible slide and would do nothing about focus                                                                               |
| Pause button      | playing ⇄ paused                        | the **label** flips Pause ⇄ Play. No `aria-pressed`: a toggle that changes both announces twice                                                                                                      |
| Whole control     | 1 slide                                 | arrows and indicator suppressed — there is nowhere to go                                                                                                                                             |
| Whole control     | 0 slides                                | renders nothing                                                                                                                                                                                      |
| Whole control     | reduced motion                          | autoplay never starts, the button reads Play, and the scroll duration is 0 — a jump cut, not a slow crawl                                                                                            |

## Tokens used

- Surfaces — `bg-on-color` (the framed indicator pill **and** the overlay arrow chip — one on-media
  surface, so a photograph never carries two; 90% opaque and it **inverts in dark**, as Untitled
  UI's `alpha-white` does), `bg-primary` / `bg-secondary` (the page-side arrow box and its hover)
- Non-text foreground — `text-fg-secondary` (every arrow glyph), `text-fg-secondary_hover` (**new**),
  `text-fg-quaternary_hover` (the indicator's hover), `text-fg-disabled` (page arrow at a bounded end)
- Surface-as-mark — `bg-quaternary` (the idle indicator pip). Deliberately a **surface** role and not
  `fg-quaternary`: an idle pip is a mark you COUNT, not one you read, so the pair that matters is
  pip-against-pip. It measures 1.26 light / 1.91 dark and is a frozen entry in
  `scripts/check-contrast.mjs`'s `ACCEPTED_NON_TEXT`, rescued by the hover
- Brand — `bg-fg-brand-primary_alt` (**new**: the active indicator pip; brand-600 in light,
  neutral-300 in dark). The `_alt` split is the mechanism — on a dark pill, "active" is carried by
  lightness against faint siblings rather than by hue
- Focus — `outline-focus-ring`
- Blur — stock `backdrop-blur` (8px, the pill) and `backdrop-blur-xs` (4px, the arrow chip). **Not**
  `--blur-overlay`: that token is 6px and belongs to `overlay/backdrop.ts`, so re-tuning it to match
  the reference would have moved a dialog

## Accessibility

**Region, not a tablist.** The root is
`<section aria-roledescription="carousel" aria-label=…>`, per APG. A name is required and its absence
is a dev warning.

**It is deliberately not a tablist.** Slides carry `aria-roledescription="slide"` and are not
tabpanels; `tablist` would imply roving focus with automatic activation, a different interaction
model; and a screen reader announcing "tab 3 of 7" for a dot strip is simply false. So the indicator
is a `role="group"` of ordinary buttons, each named "Go to slide 3 of 7" and carrying `aria-current`
when active.

**Two labels, because there are two countable things.** A pip is named `goToSlide` — "Go to slide 3 of
7" — while one press moves one slide. Once it moves several (`slides.perView > 1` or `step > 1`) the
pips count pages, so they take **`goToPage`** ("Go to page 2 of 3") instead: a pip that advances three
slides is not "slide 2 of 7" to anybody. `goToSlide` keeps the **thumbnail** strip permanently, which
stays one thumb per slide — a picture of slide 3 is not a picture of page 2 — and keeps the pips of
every carousel where the two counts agree, so a default `perView: 1` carousel says exactly what it
always said. The **live region** stays per slide too ("4 of 4"), because it reads a position in the
content, not a control.

**Out-of-view slides are `inert`, not `aria-hidden`.** `aria-hidden` breaks announcement of a
partially visible slide and does nothing about focus. `inert` is what stops `Tab` escaping into an
off-screen slide's link — the classic carousel bug.

**The live region** is a visually-hidden sibling of the viewport reading "3 of 7". Its politeness is
conditional: `polite` when autoplay is off or paused, and **`off` while autoplaying**, because an
auto-rotating carousel must not announce on every tick. It also announces the pause and resume.

**Keyboard.** `←`/`→` (or `↑`/`↓` when vertical) move one step; `Home`/`End` jump to the first and last
slide. The keys are handled **only** when the event originates on the viewport or on one of the
carousel's own controls — never when it comes from inside slide content, so an `<input>`, a `<select>`
or a `contenteditable` in a slide keeps its own arrow keys.

**Focus order** is live region → prev, next, pause → slides → indicator, with `arrows="overlay"`
painting the first two over the media. Controls-before-content is APG's arrangement, and
prev-then-next matches visual left-to-right, so 1.3.2 holds.

**WCAG 2.2.2 (Pause, Stop, Hide).** Autoplay moves content for more than five seconds, so a mechanism
is mandatory and it must be keyboard-operable and persistent — hover-pause alone does not discharge
it. The carousel therefore renders a **visible** pause button by default, whose label flips Pause ⇄
Play. `pauseOnHover` and `pauseOnFocus` pause on top of it but are not the mechanism.
`prefers-reduced-motion` stops autoplay starting at all. `autoplay.control: "none"` exists for the
caller who renders their own control, and warns, because the type cannot check that they did.

## Fixed by design (what we deliberately do NOT expose)

- **No compound parts, and no engine passthrough.** No `Carousel.Root`/`.Item`/`.PrevTrigger`, and no
  `opts` / `plugins` / `setApi`. Naming the engine in a public type is what turns its next major into a
  twenty-file change instead of a one-file change.
- **No `useCarousel()` hook.** A carousel's whole state is one active slide, which the ordinary
  controlled triple already owns; the thumbnail strip derives from the same `items` and the same
  `value`, so there is no second channel to reconcile; and a hook cannot be called in a `.map()`,
  which a grid of product cards each carrying a carousel needs. **Revisit trigger, recorded so it is
  not re-derived:** if a second _top-level_ component ever needs the same engine instance — a
  `<CarouselThumbnails>` placed in a page header, a `<CarouselProgress>` in a sticky bar — that is when
  a hook becomes honest. Same trigger `StepPanel` records.
- **No `index` prop.** Slides are keyed by `value`. See Anatomy.
- **Not a tablist.** Written down so it is not "fixed" later by someone reading the dot strip as tabs.
- **The indicator is not drawn from the rule vocabulary** (`src/lib/rule.ts`). A rule is an **edge** —
  a gradient `background-image` on three inheriting custom properties, which by its own documentation
  cannot follow a radius. An indicator bar is a **filled foreground mark**: a state-dependent fill, a
  `rounded-full` corner, and a `<button>`. Drawing it from `--rule-image` would be a category error.
- **No dot/line variant on `<Pagination>`.** That component's spec already says so, and it stays true:
  what ships here is a carousel indicator, owned by the carousel.
- **No right-to-left mode.** There is not one `rtl:` variant, one logical-property utility or one
  `dir=` anywhere in `src/`. Shipping one RTL component in a physically-laid-out library is a promise
  every sibling breaks the moment it sits beside one. RTL is a library-wide pass, not a carousel
  feature.
- **No auto-scroll (a continuous marquee).** It has no snap, so there is no current slide to announce,
  no indicator state and no rest position. It fails 2.2.2 harder than autoplay, because it never rests.
- **No wheel-gesture capture.** Hijacking the wheel over a page that also scrolls is scroll-jacking and
  breaks trackpad paging.
- **No scrollbar and no progress bar.** The `line` indicator already reports position, discretely and
  more precisely; two position readouts on one carousel contradict each other. Scrollbars belong to
  `<ScrollArea>`.
- **No parallax, and no per-state class hooks.** Parallax needs a second element inside each slide that
  only the caller can author — structural freedom this API does not grant. A "class names" mechanism is
  a per-internal `className` hook, which the house rules forbid outright; our own effects read the same
  information through a CSS custom property we own.
- **No `breakpoints`, `duration` or `skipSnaps` props.** A media-query→options map is an arbitrary CSS
  grammar in a public type. Drive `slides.perView` from your own media query instead — the engine
  re-initialises when options change, so it is fully reactive. Motion timing is the house's. And a drag
  that skips snaps makes the announced position unpredictable.
- **No iOS-style picker mode.** That is a form control — it produces a value — and belongs with Select
  and DateInput.
- **No `viewportClassName` / `indicatorClassName`.** `className` is the one hook and it is layout only.
- **Seamless: no.** A carousel is a layout region; it is never placed inside an `<Input>` add-on slot,
  so it has no host box to defer to.

## Do / Don't

- ✅ Name it — `aria-label="Featured stories"`. Without a name the region is announced as an
  unidentified group, and a dev warning says so.
- ✅ Drive a responsive rail from your own media query; the engine re-initialises on option change:
  `slides={{ perView: isWide ? 3 : 1 }}`. This is the shape `breakpoints` was refused in favour of.
- ✅ Size a variable-width rail per slide — `className: "basis-auto w-72"` on the item.
- ✅ Pass a function `content` for anything expensive; it is evaluated once the slide enters view.
- ❌ Don't autoplay a carousel whose slides carry forms or long prose. 2.2.2 is satisfiable, but a
  moving form is hostile regardless.
- ❌ Don't put a second position readout beside it — the `line` indicator **is** the progress bar.
- ❌ Don't reach for an index. Slides are keyed by `value`, and at `perView > 1` an index is ambiguous.
- ❌ Don't hide the pause button with `control: "none"` unless you are rendering your own. It is the
  only thing discharging 2.2.2.

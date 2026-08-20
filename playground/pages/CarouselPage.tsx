import * as React from "react";

import {
  Avatar,
  Badge,
  Button,
  Card,
  Carousel,
  cn,
  type CarouselAlign,
  type CarouselArrows,
  type CarouselAspect,
  type CarouselDrag,
  type CarouselEffect,
  type CarouselIndicator,
  type CarouselIndicatorPlacement,
  type CarouselOrientation,
  type CarouselSize,
} from "../../src";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

/* Every slide on this page is drawn from a CSS gradient, a `<Card>` or an `<Avatar>` initial — never
 * a network image. That is not a style choice: `pnpm test:visual` takes a fullPage screenshot of this
 * page in both themes and retakes it until two consecutive shots match, so one un-stubbed remote
 * asset is a flaky baseline for every story below it. A page that needs no `page.route` stub cannot
 * regress into one. */
/* Only hues `theme.css` actually declares. `utility-pink`, `utility-orange` and `utility-success`
 * were in the first draft and all three painted NOTHING — a Tailwind class naming a token that does
 * not exist is valid CSS, so it throws nothing, warns nothing and fails no gate; the element simply
 * keeps its inherited colour. `pnpm token:check` cannot reach inside a utility class name, which is
 * why three of five thumbnails were invisible and everything was green. Derive this list from
 * `grep -o "--color-utility-[a-z]*-500" src/styles/theme.css`. */
const GRADIENTS = [
  "from-brand-500 to-brand-700",
  "from-utility-blue-500 to-utility-blue-700",
  "from-utility-green-500 to-utility-green-700",
  "from-utility-amber-500 to-utility-amber-700",
  "from-utility-red-500 to-utility-red-700",
] as const;

function Tile({ index, label }: { index: number; label: string }) {
  return (
    <div className={`flex size-full items-center justify-center bg-linear-to-br ${GRADIENTS[index % GRADIENTS.length]} p-6`}>
      <span className="text-display-xs font-semibold text-fg-white">{label}</span>
    </div>
  );
}

const STORY_SLIDES = [
  { value: "launch", label: "Launch week" },
  { value: "hiring", label: "We're hiring" },
  { value: "report", label: "Annual report" },
  { value: "roadmap", label: "2027 roadmap" },
] as const;

const heroItems = STORY_SLIDES.map((s, i) => ({
  value: s.value,
  content: <Tile index={i} label={s.label} />,
}));

/* The kitchen sink gets its OWN list, and the length is arithmetic rather than taste.
 *
 * With `containScroll: "trimSnaps"` the snaps sit at slide 0, `step`, `2 x step` … with the last one
 * clamped to the end of the track — and **`align` only has anything to say at a snap that is neither
 * of those two ends**. Four slides (what `heroItems` carries) gives `perView: 2` and `perView: 3`
 * exactly two snaps each, BOTH clamped, so flipping `align` to `center` moved nothing on screen at
 * the two settings where centring is the whole point, and the control read as broken. Seven is the
 * first length that buys an interior snap at every `perView` the control offers — measured with
 * `step` following `perView`: 7 snaps / 5 interior at `perView: 1`, 4 / 2 at `2`, 3 / 1 at `3`, and
 * 33px of ink on each edge at every one of them. Six is not enough: at `perView: 3` its second snap
 * IS max-scroll, so there is still nothing between the two clamped ends.
 *
 * Its own const rather than three more `STORY_SLIDES`, because `heroItems` also feeds the hero
 * banner, the autoplay demo, the vertical feed and every `MiniCarousel` — none of which asked to get
 * longer, and all of which are pixel-gated. */
const SINK_SLIDES = [
  { value: "launch", label: "Launch week" },
  { value: "hiring", label: "We're hiring" },
  { value: "report", label: "Annual report" },
  { value: "roadmap", label: "2027 roadmap" },
  { value: "offsite", label: "Team offsite" },
  { value: "awards", label: "Design awards" },
  { value: "recap", label: "Quarter recap" },
] as const;

const sinkItems = SINK_SLIDES.map((s, i) => ({
  value: s.value,
  content: <Tile index={i} label={s.label} />,
}));

const PRODUCTS = [
  { value: "p1", name: "Ceramic mug", price: "฿420" },
  { value: "p2", name: "Linen apron", price: "฿890" },
  { value: "p3", name: "Cast pan", price: "฿2,400" },
  { value: "p4", name: "Oak board", price: "฿1,150" },
  { value: "p5", name: "Copper kettle", price: "฿3,200" },
] as const;

/* Its own list rather than a sixth `PRODUCTS` entry, so the Card rail above — and its pixel
 * baseline — is untouched. Six is the minimum the symmetric-peek story needs, and the reason is
 * arithmetic: at `perView: 3, step: 1` six slides give FOUR snaps, so two of them are interior.
 * `PRODUCTS`' five give three, with a single interior snap, which reads as an accident rather than
 * the rule. Gradient tiles rather than `<Card>`s because the whole subject is a 20px sliver: a white
 * card's sliver against a white page is the thing the story is trying to show, unshown. */
const DESTINATIONS = [
  { value: "bkk", label: "Bangkok" },
  { value: "cnx", label: "Chiang Mai" },
  { value: "hkt", label: "Phuket" },
  { value: "krb", label: "Krabi" },
  { value: "udn", label: "Udon Thani" },
  { value: "hdy", label: "Hat Yai" },
] as const;

const QUOTES = [
  { value: "q1", who: "Aran P.", role: "Head of Design", text: "It replaced three components and a week of glue code." },
  { value: "q2", who: "Mai S.", role: "Engineering lead", text: "The pause button is the first one our audit didn't flag." },
  { value: "q3", who: "Chai T.", role: "Product", text: "Keyboard users can finally reach the third slide." },
] as const;

/* ── 1 · the kitchen sink ─────────────────────────────────────────────────────────────────────── */

const ARROWS: readonly CarouselArrows[] = ["overlay", "outside", "below", "none"];
const INDICATORS: readonly CarouselIndicator[] = ["dot", "line", "none"];
const PLACEMENTS: readonly CarouselIndicatorPlacement[] = ["outside", "overlay"];
const SIZES: readonly CarouselSize[] = ["sm", "md", "lg"];
const ALIGNS: readonly CarouselAlign[] = ["start", "center", "end"];
const DRAGS: readonly CarouselDrag[] = ["snap", "free", "none"];
const EFFECTS: readonly CarouselEffect[] = ["none", "fade", "scale"];
const ASPECTS: readonly CarouselAspect[] = ["auto", "square", "video", "banner", "wide", "portrait"];
const ORIENTATIONS: readonly CarouselOrientation[] = ["horizontal", "vertical"];
/* `step` defaults to `perView`, and that default needed a NAME rather than being the unspellable
   absence of a choice (AGENTS §4 — the "neither" state gets a real member). `auto` IS "follow
   perView"; picking a number states it outright. Without this control the sink could not reach the
   one multi-slide config that actually ships — a rail advancing one card at a time, which is what
   the Card rail story uses — and `step` is also what decides how many snaps exist, so it was the
   hidden half of every "align does nothing" surprise. */
const STEPS = ["auto", "1", "2", "3"] as const;
type SinkStep = (typeof STEPS)[number];

interface SinkState {
  arrows: CarouselArrows;
  indicator: CarouselIndicator;
  indicatorPlacement: CarouselIndicatorPlacement;
  size: CarouselSize;
  align: CarouselAlign;
  drag: CarouselDrag;
  effect: CarouselEffect;
  aspect: CarouselAspect;
  orientation: CarouselOrientation;
  loop: boolean;
  perView: number;
  step: SinkStep;
  peek: boolean;
}

function buildSinkCode(s: SinkState): string {
  const lines = [
    `<Carousel`,
    `  aria-label="Featured stories"`,
    `  items={[`,
    /* Serialized from SINK_SLIDES rather than hand-listed, because the COUNT is load-bearing here:
       how many slides there are decides how many snaps exist, and therefore whether `align` has an
       interior snap to act on at all. A hand-written list drifts from the preview the moment the
       real one changes length — which is exactly what it did. The `<img>` is the idiomatic stand-in
       for a caller's own media; the preview paints gradients so the pixel baseline never waits on a
       network asset. */
    ...SINK_SLIDES.map((slide) => `    { value: "${slide.value}", content: <img src="/${slide.value}.jpg" alt="${slide.label}" /> },`),
    `  ]}`,
  ];
  if (s.arrows !== "overlay") lines.push(`  arrows="${s.arrows}"`);
  if (s.indicator !== "dot") lines.push(`  indicator="${s.indicator}"`);
  if (s.indicatorPlacement !== "outside") lines.push(`  indicatorPlacement="${s.indicatorPlacement}"`);
  if (s.size !== "md") lines.push(`  size="${s.size}"`);
  if (s.align !== "start") lines.push(`  align="${s.align}"`);
  if (s.drag !== "snap") lines.push(`  drag="${s.drag}"`);
  if (s.effect !== "none") lines.push(`  effect="${s.effect}"`);
  if (s.aspect !== "auto") lines.push(`  aspect="${s.aspect}"`);
  if (s.orientation !== "horizontal") lines.push(`  orientation="${s.orientation}"`);
  if (s.loop) lines.push(`  loop`);
  if (s.perView > 1 || s.peek || s.step !== "auto") {
    const parts = [`perView: ${s.perView}`];
    /* Order follows the type, not the state: `perView` then `step` then `peek`, so the generated
       object reads the way `CarouselSlidesOptions` declares it. */
    if (s.step !== "auto") parts.push(`step: ${s.step}`);
    if (s.peek) parts.push("peek: true");
    lines.push(`  slides={{ ${parts.join(", ")} }}`);
  }
  lines.push(`/>`);
  return lines.join("\n");
}

function SinkPlayground() {
  const [state, setState] = React.useState<SinkState>({
    arrows: "overlay",
    indicator: "dot",
    indicatorPlacement: "outside",
    size: "md",
    align: "start",
    drag: "snap",
    effect: "none",
    aspect: "video",
    orientation: "horizontal",
    loop: false,
    perView: 1,
    step: "auto",
    peek: false,
  });
  const set = <K extends keyof SinkState>(key: K, v: SinkState[K]) => setState((s) => ({ ...s, [key]: v }));

  return (
    <StoryPlayground
      title="Playground"
      description="Every public prop, live. The code below is generated from these controls, so it is always the source that reproduces the preview."
      layout="stack"
      controlColumns={3}
      preview={
        <Carousel
          aria-label="Featured stories"
          items={sinkItems}
          arrows={state.arrows}
          indicator={state.indicator}
          indicatorPlacement={state.indicatorPlacement}
          size={state.size}
          align={state.align}
          drag={state.drag}
          effect={state.effect}
          aspect={state.aspect}
          orientation={state.orientation}
          loop={state.loop}
          slides={
            state.perView > 1 || state.peek || state.step !== "auto"
              ? { perView: state.perView, peek: state.peek, ...(state.step !== "auto" && { step: Number(state.step) }) }
              : false
          }
          className={state.orientation === "vertical" ? "max-w-md" : STAGE}
        />
      }
      controls={
        <>
          <Field label="arrows">
            <SegmentedControl value={state.arrows} onChange={(v) => set("arrows", v)} options={ARROWS} />
          </Field>
          <Field label="indicator">
            <SegmentedControl value={state.indicator} onChange={(v) => set("indicator", v)} options={INDICATORS} />
          </Field>
          <Field label="indicatorPlacement">
            <SegmentedControl value={state.indicatorPlacement} onChange={(v) => set("indicatorPlacement", v)} options={PLACEMENTS} />
          </Field>
          <Field label="size">
            <SegmentedControl value={state.size} onChange={(v) => set("size", v)} options={SIZES} />
          </Field>
          <Field label="effect">
            <SegmentedControl value={state.effect} onChange={(v) => set("effect", v)} options={EFFECTS} />
          </Field>
          <Field label="aspect">
            <SegmentedControl value={state.aspect} onChange={(v) => set("aspect", v)} options={ASPECTS} />
          </Field>
          <Field label="align" hint="No visible effect at one slide per view.">
            <SegmentedControl value={state.align} onChange={(v) => set("align", v)} options={ALIGNS} />
          </Field>
          <Field label="drag">
            <SegmentedControl value={state.drag} onChange={(v) => set("drag", v)} options={DRAGS} />
          </Field>
          <Field label="orientation">
            <SegmentedControl value={state.orientation} onChange={(v) => set("orientation", v)} options={ORIENTATIONS} />
          </Field>
          {/* Both numeric groups carry an `aria-label`, and it is not decoration: the panel's visible
              `<label>` has no `htmlFor` (the group is a `<div role="group">`, not a labelable
              control), so without it these two announce as an unnamed group — and once `step` exists
              there are two groups whose buttons read "1"/"2"/"3", so a name is also the only stable
              way anything can address one of them. */}
          <Field label="slides.perView">
            <SegmentedControl aria-label="slides.perView" value={String(state.perView)} onChange={(v) => set("perView", Number(v))} options={["1", "2", "3"]} />
          </Field>
          <Field label="slides.step" hint="Slides advanced per arrow press. auto follows perView — a page at a time.">
            <SegmentedControl aria-label="slides.step" value={state.step} onChange={(v) => set("step", v)} options={STEPS} />
          </Field>
          <ControlToggle label="loop" checked={state.loop} onChange={(v) => set("loop", v)} />
          <ControlToggle label="slides.peek" checked={state.peek} onChange={(v) => set("peek", v)} />
        </>
      }
      footer={<CodeBlock code={buildSinkCode(state)} />}
    />
  );
}

/* ONE width for every full-column stage on this page, and the reason is arithmetic: this page is
 * `wide: true` in the registry, so its column runs to 1600px, and a `aspect="video"` slide fills
 * whatever it is given — at 1500px wide a single hero slide is 843px TALL, taller than the viewport,
 * so the reader scrolls past one demo per screen and the page reads as a slideshow of billboards.
 * Capping the stage (not the prose) keeps every carousel a believable size and keeps the whole page
 * comparable — two stages of different widths are two different `perView` measurements, because the
 * engine measures its container. Grids of minis are already bounded by their columns and stay as
 * they are; a stage that is deliberately narrower than this (the vertical feed, the gallery, the
 * single-slide edge case) keeps its own tighter cap. */
const STAGE = "max-w-2xl";

/* ── 2 · stories ──────────────────────────────────────────────────────────────────────────────── */

const HERO_CODE = `<Carousel
  aria-label="Featured stories"
  items={[
    { value: "launch", content: <img src="/launch.jpg" alt="Launch week" /> },
    { value: "hiring", content: <img src="/hiring.jpg" alt="We're hiring" /> },
    { value: "report", content: <img src="/report.jpg" alt="Annual report" /> },
  ]}
  effect="fade"
  aspect="wide"
  arrows="overlay"
  indicator="dot"
  indicatorPlacement="overlay"
  loop
/>`;

const GALLERY_CODE = `// A synced thumbnail strip: give each item a \`thumb\` and turn \`thumbnails\` on.
// Both engines are internal — there is no hook to wire and nothing to keep in sync.
<Carousel
  aria-label="Product photos"
  aspect="square"
  thumbnails={{ perView: 5 }}
  arrows="none"
  indicator="none"
  items={photos.map((photo) => ({
    value: photo.id,
    content: <img src={photo.full} alt={photo.alt} />,
    thumb: <img src={photo.thumb} alt="" />,
  }))}
/>`;

const RAIL_CODE = `// Three at a time, one at a time on press, a sliver of the next so the overflow is obvious.
// \`arrows="outside"\` parks the buttons in the gutters, so nothing covers a card the reader is reading.
<Carousel
  aria-label="Related products"
  arrows="outside"
  indicator="line"
  size="sm"
  aspect="auto"
  slides={{ perView: 3, step: 1, peek: true, gap: "md" }}
  items={products.map((product) => ({
    value: product.id,
    content: (
      <Card padding="md" className="h-full">
        <p className="font-medium text-primary">{product.name}</p>
        <p className="text-sm text-tertiary">{product.price}</p>
      </Card>
    ),
  }))}
/>`;

const SYMMETRIC_CODE = `// \`align="center"\` SPLITS the sliver across BOTH edges. The default \`"start"\` spends the whole
// 12% on the right (the Card rail above); \`"end"\` spends it all on the left.
// It reads as symmetric only at an INTERIOR snap: the engine pins \`containScroll: "trimSnaps"\`,
// so the first and last snap sit flush against their own edge — a snap that scrolls into empty
// space is not a snap. Six slides at \`step: 1\` give four snaps, and \`defaultValue\` lands on an
// interior one so the state is on screen without pressing anything.
// \`gap\` and \`peek\` compete for the same pixels, because the peek budget is ONE 12% of a slide's
// share and centring spends a gutter on each side of it. Measured on this story — 592px viewport,
// three per view — the ink per edge runs 36px at \`"none"\`, 28px at \`"sm"\`, 21px at \`"md"\` and
// 13px at \`"lg"\`. Every one of those is legible, so this is a trade to make on looks, not a trap.
<Carousel
  aria-label="Destinations"
  align="center"
  defaultValue="hkt"
  arrows="outside"
  indicator="line"
  size="sm"
  aspect="square"
  slides={{ perView: 3, step: 1, peek: true, gap: "sm" }}
  items={destinations.map((destination) => ({
    value: destination.id,
    content: (
      <div className={\`flex size-full items-center justify-center bg-linear-to-br \${destination.gradient}\`}>
        <span className="text-display-xs font-semibold text-fg-white">{destination.name}</span>
      </div>
    ),
  }))}
/>`;

const SCALE_CODE = `// \`effect="scale"\` shrinks the off-centre slides — a depth cue for a centred rail.
// It is one CSS custom property written from the engine's scroll event; no plugin.
<Carousel
  aria-label="What people say"
  effect="scale"
  align="center"
  aspect="auto"
  slides={{ perView: 2, gap: "lg" }}
  items={quotes.map((quote) => ({
    value: quote.id,
    content: (
      <Card padding="lg" className="h-full">
        <p className="text-md text-primary">{quote.text}</p>
        <p className="mt-3 text-sm text-tertiary">{quote.who}</p>
      </Card>
    ),
  }))}
/>`;

const VARIABLE_CODE = `// There is no \`variableWidths\` prop — a slide's width is layout, and layout is \`className\`'s job.
// \`basis-auto\` releases the shared basis, then each slide states its own width.
<Carousel
  aria-label="Mixed formats"
  arrows="outside"
  indicator="none"
  aspect="auto"
  slides={{ gap: "md" }}
  items={[
    { value: "wide", className: "basis-auto w-96", content: <img src="/wide.jpg" alt="A 16:9 frame" /> },
    { value: "tall", className: "basis-auto w-40", content: <img src="/tall.jpg" alt="A portrait frame" /> },
    { value: "square", className: "basis-auto w-64", content: <img src="/square.jpg" alt="A square frame" /> },
    { value: "narrow", className: "basis-auto w-32", content: <img src="/slim.jpg" alt="A slim frame" /> },
  ]}
/>`;

const VERTICAL_CODE = `// The axis is a prop, and the arrow keys follow it: Up/Down instead of Left/Right,
// and \`touch-action\` flips to \`pan-x\` so the page still scrolls sideways where it can.
<Carousel
  aria-label="Story feed"
  orientation="vertical"
  aspect="portrait"
  arrows="overlay"
  indicator="dot"
  className="max-w-xs"
  items={stories.map((story) => ({
    value: story.id,
    content: (
      <Card padding="lg" className="h-full">
        <p className="font-medium text-primary">{story.title}</p>
        <p className="text-sm text-tertiary">{story.summary}</p>
      </Card>
    ),
  }))}
/>`;

/* ── 3 · behaviour ────────────────────────────────────────────────────────────────────────────── */

function AutoplayStory() {
  /* Seeded PAUSED on purpose, and it is a deliberate demo decision as well as a harness one. The
     pixel gate retakes a fullPage screenshot until two consecutive shots match, and `animations:
     "disabled"` finishes CSS transitions without stopping a JS timer — so a page that autoplays on
     load never settles. Starting paused also happens to be the honest demo of 2.2.2: the visible
     Play button IS the story. */
  const [enabled, setEnabled] = React.useState(false);
  return (
    <div className={cn("flex flex-col gap-4", STAGE)}>
      <Carousel aria-label="Autoplay demo" items={heroItems} aspect="video" loop autoplay={enabled && { delay: 2500 }} indicator="dot" />
      <div className="flex items-center gap-3">
        <Button size="sm" variant="secondary" onClick={() => setEnabled((v) => !v)}>
          {enabled ? "Turn autoplay off" : "Turn autoplay on"}
        </Button>
        <span className="text-sm text-tertiary">
          The ⏸ control on the slide is the component&rsquo;s own. Hover or focus the carousel and it suspends; move away and it resumes.
        </span>
      </div>
    </div>
  );
}

const AUTOPLAY_CODE = `// Autoplay and everything it owns travel as ONE object, so nothing here can be
// set while autoplay is off. \`false\` stays spellable, which is what makes the toggle above work.
<Carousel
  aria-label="Featured stories"
  items={items}
  loop
  autoplay={enabled && { delay: 2500 }}
/>

// The defaults it applies, all overridable:
//   delay: 5000 · pauseOnHover: true · pauseOnFocus: true
//   stopOnInteraction: false · control: "button"
//
// \`control: "button"\` renders the visible pause toggle that discharges WCAG 2.2.2.
// Hover and focus pausing do NOT discharge it — they are not keyboard-operable and not persistent.
// Under \`prefers-reduced-motion\` autoplay never starts at all.`;

/** Reports its own first paint, from an EFFECT. Calling the parent's setter during render — which the
 *  first version of this story did, straight out of the lazy `content` thunk — is a React error, not
 *  a style point: `Cannot update a component while rendering a different component`. */
function TrackedTile({ index, label, onMount }: { index: number; label: string; onMount: (label: string) => void }) {
  React.useEffect(() => onMount(label), [label, onMount]);
  return <Tile index={index} label={label} />;
}

function LazyStory() {
  const [mounted, setMounted] = React.useState<string[]>([]);
  const track = React.useCallback((label: string) => {
    setMounted((m) => (m.includes(label) ? m : [...m, label]));
  }, []);

  return (
    <div className={cn("flex flex-col gap-4", STAGE)}>
      <Carousel
        aria-label="Lazy slides"
        aspect="video"
        items={STORY_SLIDES.map((s, i) => ({
          value: s.value,
          content: () => <TrackedTile index={i} label={s.label} onMount={track} />,
        }))}
      />
      <Card padding="sm">
        <p className="text-sm text-tertiary">
          Mounted so far: <span className="font-medium text-primary">{mounted.join(", ") || "none"}</span>
        </p>
      </Card>
    </div>
  );
}

const LAZY_CODE = `// A FUNCTION content is evaluated only once its slide has been near the viewport —
// the same category as \`TabItem.content\`. The slide ELEMENT always renders, so the engine's
// geometry is stable whether or not the thunk has run.
<Carousel
  aria-label="Dashboards"
  items={boards.map((board) => ({
    value: board.id,
    // Evaluated on first approach, not on mount — so four hidden charts cost nothing.
    content: () => <LineChart series={board.series} data={board.data} />,
  }))}
/>

// One slide of buffer either side is mounted ahead of time, so a drag never starts in an empty box.
// \`keepMounted\` (root or per item) opts out and mounts everything up front.`;

function AppendStory() {
  const [count, setCount] = React.useState(4);
  const items = React.useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        value: `slide-${i}`,
        content: <Tile index={i} label={`Slide ${i + 1}`} />,
      })),
    [count]
  );
  return (
    <div className={cn("flex flex-col gap-4", STAGE)}>
      <Carousel
        aria-label="Endless feed"
        items={items}
        aspect="video"
        slides={{ perView: 2, gap: "md" }}
        onReachEnd={() => setCount((c) => (c >= 12 ? c : c + 2))}
      />
      <p className="text-sm text-tertiary">
        {count} slides. Scroll to the end and two more appear, up to a cap of 12 — the cap is the page&rsquo;s, not the component&rsquo;s.
      </p>
    </div>
  );
}

const APPEND_CODE = `// \`onReachEnd\` reports intent; the caller owns the data. The carousel keeps no shadow
// copy of \`items\`, which is why appending is safe — and why slides are keyed by \`value\`
// rather than by index, since an index would silently point at a different slide after a splice.
<Carousel
  aria-label="Endless feed"
  items={items}
  slides={{ perView: 2, gap: "md" }}
  onReachEnd={() => loadMore()}
/>`;

const EDGE_CODE = `// One slide: the arrows and the indicator are suppressed — there is nowhere to go,
// and a disabled control that can never enable is furniture.
<Carousel
  aria-label="Just the one"
  items={[{ value: "only", content: <img src="/only.jpg" alt="The only slide" /> }]}
/>

// No slides: renders nothing at all, rather than an empty framed box.
<Carousel aria-label="Nothing yet" items={[]} />`;

const DRAG_CODE = `// snap — drag, then settle on a slide (the default)
<Carousel aria-label="Snap" items={items} drag="snap" />

// free — momentum, no snapping; the rail stops where the finger left it
<Carousel aria-label="Free" items={items} drag="free" />

// none — pointer dragging off entirely; the arrows and the indicator still work
<Carousel aria-label="No drag" items={items} drag="none" />`;

const LOOP_CODE = `// Bounded (the default): the arrows disable at each end. They are DISABLED, never hidden —
// a control that vanishes at the edge moves everything beside it.
<Carousel aria-label="Bounded" items={items} arrows="below" />

// Looping: neither arrow ever disables, and the last slide wraps to the first.
<Carousel aria-label="Looping" items={items} arrows="below" loop />`;

const AUTO_HEIGHT_CODE = `// aspect="auto" (the default): the viewport tracks the ACTIVE slide's height,
// measured with a ResizeObserver. Slides of unequal height no longer leave a hole.
<Carousel aria-label="Auto height" items={unevenItems} aspect="auto" />

// A pinned ratio instead, when the media is uniform and the reflow would be noise:
<Carousel aria-label="Fixed ratio" items={unevenItems} aspect="video" />`;

const KEYBOARD_CODE = `// The keys are handled ONLY when they originate on the viewport or on one of the
// carousel's own controls — never from inside slide content. So an <input>, a <select>
// or a contenteditable in a slide keeps its own arrow keys.
//
//   Tab            live region → prev · next · pause → the active slide → the indicator
//   ← / →          previous / next   (↑ / ↓ when orientation="vertical")
//   Home / End     first / last slide
//
// Slides that are out of view carry the native \`inert\` attribute, so Tab can never
// land on a link inside one — the classic carousel bug.
<Carousel aria-label="Featured stories" items={items} />`;

/* ── 4 · reference ────────────────────────────────────────────────────────────────────────────── */

function MiniCarousel(props: Partial<React.ComponentProps<typeof Carousel>> & { label: string }) {
  const { label, ...rest } = props;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium text-tertiary">{label}</p>
      <Carousel aria-label={label} items={heroItems.slice(0, 3)} aspect="video" {...rest} />
    </div>
  );
}

const LABELS_NOTE = (
  <>
    Carousel authors twelve strings the caller never passes in: the region&rsquo;s <code>aria-roledescription</code> (&ldquo;carousel&rdquo;) and each
    slide&rsquo;s (&ldquo;slide&rdquo;), the arrow names, the live region&rsquo;s <code>&ldquo;3 of 7&rdquo;</code>, each dot&rsquo;s{" "}
    <code>&ldquo;Go to slide 3 of 7&rdquo;</code> — or <code>&ldquo;Go to page 2 of 3&rdquo;</code> once one press moves several slides, which is a second key
    because the dots then count pages while the thumbnails still count slides — the indicator and thumbnail group names, and the pause toggle&rsquo;s
    Pause&nbsp;/&nbsp;Play plus its two announcements. Nearly all of them are invisible on this page — they are read out, not drawn.
  </>
);

const LABELS_CODE = `import { Carousel, JenosizeUIProvider } from "jenosize-ui";

{/* App-wide: every carousel in the app. */}
<JenosizeUIProvider
  labels={{
    carousel: {
      roleDescription: "แกลเลอรี",
      slideRoleDescription: "สไลด์",
      previous: "สไลด์ก่อนหน้า",
      next: "สไลด์ถัดไป",
      slideOf: ({ index, total }) => \`\${index} จาก \${total}\`,
      goToSlide: ({ index, total }) => \`ไปที่สไลด์ \${index} จาก \${total}\`,
      goToPage: ({ index, total }) => \`ไปที่หน้า \${index} จาก \${total}\`,
      slides: "สไลด์ทั้งหมด",
      thumbnails: "ภาพย่อ",
      pause: "หยุด",
      play: "เล่น",
    },
  }}
>
  {children}
</JenosizeUIProvider>

// …or for one instance, which wins over the provider:
<Carousel aria-label="Stories" items={items} labels={{ next: "Nächste Folie" }} />`;

/* ── the pages story ──────────────────────────────────────────────────────────────────────────── */

const PAGE_SLIDES = [
  { value: "alpha", label: "Alpha" },
  { value: "bravo", label: "Bravo" },
  { value: "charlie", label: "Charlie" },
  { value: "delta", label: "Delta" },
] as const;

type PageValue = (typeof PAGE_SLIDES)[number]["value"];

function buildPagesCode(state: { perView: number; step: number; value: PageValue }) {
  const slides = state.perView > 1 ? `\n  slides={{ perView: ${state.perView}, step: ${state.step} }}` : "";
  return `const [slide, setSlide] = React.useState("${state.value}");

// Setting \`slide\` never loses it: the track goes to the page that shows it and the value
// stays yours. A gesture that lands on another page answers with that page's leading slide,
// so every value the carousel reports is one you can hand straight back — a deep link, a
// saved position, a step in a flow.
<Carousel
  aria-label="Onboarding"
  aspect="video"
  value={slide}
  onValueChange={(next, reason) => {
    setSlide(next);
    if (reason === "drag") track("carousel_swipe", { slide: next });
  }}
  items={[
    { value: "alpha", content: <img src="/alpha.jpg" alt="Alpha" /> },
    { value: "bravo", content: <img src="/bravo.jpg" alt="Bravo" /> },
    { value: "charlie", content: <img src="/charlie.jpg" alt="Charlie" /> },
    { value: "delta", content: <img src="/delta.jpg" alt="Delta" /> },
  ]}${slides}
/>

<Button onClick={() => setSlide("delta")}>Jump to Delta</Button>`;
}

function PagesPlayground() {
  const [perView, setPerView] = React.useState(3);
  const [step, setStep] = React.useState(3);
  const [value, setValue] = React.useState<PageValue>("alpha");

  return (
    <StoryPlayground
      title="Pages, not slides"
      description="At more than one slide per view the indicator counts PAGES, not items: four slides three-at-a-time is two dots, because there are only two places the track can rest — 1·2·3, then 2·3·4. Drop perView back to 1 and the same four slides are four dots again. value follows the same rule: it names the slide its page leads with, which is what makes every value the carousel reports safe to hand straight back as a deep link. Lower step and the pages overlap, so the gap between slides can buy a third resting position — the count is the engine's measurement, never arithmetic over the item count."
      layout="stack"
      controlColumns={3}
      preview={
        <div className={cn("flex flex-col gap-4", STAGE)}>
          <Carousel
            aria-label="Onboarding"
            aspect="video"
            value={value}
            onValueChange={setValue}
            slides={perView > 1 ? { perView, step } : false}
            items={PAGE_SLIDES.map((slide, index) => ({
              value: slide.value,
              content: <Tile index={index} label={slide.label} />,
            }))}
          />
          <Card padding="sm">
            <p className="text-sm text-tertiary">
              The carousel reports <code className="text-primary">value = &quot;{value}&quot;</code>. Jump to any slide and the value you set is the value it
              keeps — Bravo stays Bravo, whether or not the track has to move for it. Press a dot instead and the answer is that page&rsquo;s leading slide,
              because nobody named one there.
            </p>
          </Card>
        </div>
      }
      controls={
        <>
          <Field label="slides.perView">
            <SegmentedControl value={String(perView)} onChange={(v) => setPerView(Number(v))} options={["1", "2", "3"]} />
          </Field>
          <Field label="slides.step">
            <SegmentedControl value={String(step)} onChange={(v) => setStep(Number(v))} options={["1", "2", "3"]} />
          </Field>
          <Field label="jump to a slide">
            <div className="flex flex-wrap gap-2">
              {PAGE_SLIDES.map((slide) => (
                <Button key={slide.value} size="sm" variant="secondary" onClick={() => setValue(slide.value)}>
                  {slide.label}
                </Button>
              ))}
            </div>
          </Field>
        </>
      }
      footer={<CodeBlock code={buildPagesCode({ perView, step, value })} />}
    />
  );
}

export function CarouselPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Carousel"
        description="A slide track with arrows, a dot or line indicator, thumbnails, autoplay with a real pause control, drag, multi-slide rails and a vertical axis — flat and data-first, over a contained Embla engine."
        importLine={'import { Carousel } from "jenosize-ui"'}
      />

      <Category title="Every prop, live" description="One control per prop. The generated code is the source that reproduces the preview." />
      <SinkPlayground />

      <Category
        title="Stories"
        description="The carousel doing its actual jobs — a hero, a gallery, a rail, a quote wall, a mixed-format strip, a vertical feed."
      />

      <ExampleBlock
        title="Hero banner"
        description="Full-bleed media, controls painted over it, and a cross-fade instead of a slide. The indicator sits in a translucent framed pill so it reads on any photograph — that pill is the one new theme role this component needed, bg-on-color."
        code={HERO_CODE}
        hero
      >
        <Carousel
          aria-label="Featured stories"
          items={heroItems}
          className={STAGE}
          effect="fade"
          aspect="wide"
          arrows="overlay"
          indicator="dot"
          indicatorPlacement="overlay"
          loop
        />
      </ExampleBlock>

      <ExampleBlock
        title="Product gallery"
        description="A synced thumbnail strip. It is a second engine instance, owned internally — the strip derives from the same items and the same active value, which is exactly why this component needs no useCarousel() hook."
        code={GALLERY_CODE}
      >
        <Carousel
          aria-label="Product photos"
          aspect="square"
          arrows="none"
          indicator="none"
          thumbnails={{ perView: 5 }}
          className="max-w-sm"
          items={PRODUCTS.map((p, i) => ({
            value: p.value,
            content: <Tile index={i} label={p.name} />,
            thumb: <div className={`size-full bg-linear-to-br ${GRADIENTS[i % GRADIENTS.length]}`} />,
          }))}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Card rail"
        description="Three cards at a time, advancing one at a time, with a sliver of the next so the overflow is self-evident. arrows='outside' parks the buttons in the gutters, and size='sm' is the tighter indicator step minted for exactly this."
        code={RAIL_CODE}
      >
        <Carousel
          aria-label="Related products"
          className={STAGE}
          arrows="outside"
          indicator="line"
          size="sm"
          aspect="auto"
          slides={{ perView: 3, step: 1, peek: true, gap: "md" }}
          items={PRODUCTS.map((p) => ({
            value: p.value,
            content: (
              <Card padding="md" className="h-full">
                <p className="font-medium text-primary">{p.name}</p>
                <p className="text-sm text-tertiary">{p.price}</p>
              </Card>
            ),
          }))}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Symmetric peek"
        description="align='center' splits the sliver across both edges, where the default 'start' spends the whole 12% on the right (the Card rail above). It only reads as symmetric at an interior snap — containScroll: 'trimSnaps' is pinned in the engine, so the first and last snap sit flush against their own edge and spend everything on the other one. Six slides at step: 1 give four snaps, two of them interior; defaultValue lands on one, so press the arrows to watch the left edge fill and then the right one close. Measured here: 28px of ink per edge at an interior snap, 64px on the one live edge at either end."
        code={SYMMETRIC_CODE}
      >
        <Carousel
          aria-label="Destinations"
          className={STAGE}
          align="center"
          defaultValue="hkt"
          arrows="outside"
          indicator="line"
          size="sm"
          aspect="square"
          slides={{ perView: 3, step: 1, peek: true, gap: "sm" }}
          items={DESTINATIONS.map((destination, index) => ({
            value: destination.value,
            content: <Tile index={index} label={destination.label} />,
          }))}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Testimonials"
        description="effect='scale' shrinks the off-centre slides — a depth cue written as one CSS custom property from the engine's scroll event, with no plugin behind it."
        code={SCALE_CODE}
      >
        <Carousel
          aria-label="What people say"
          className={STAGE}
          effect="scale"
          align="center"
          aspect="auto"
          arrows="below"
          indicator="none"
          slides={{ perView: 2, gap: "lg" }}
          items={QUOTES.map((q) => ({
            value: q.value,
            content: (
              <Card padding="lg" className="h-full">
                <p className="text-md text-primary">{q.text}</p>
                <div className="mt-4 flex items-center gap-3">
                  <Avatar size="sm" name={q.who} />
                  <div>
                    <p className="text-sm font-medium text-primary">{q.who}</p>
                    <p className="text-xs text-tertiary">{q.role}</p>
                  </div>
                </div>
              </Card>
            ),
          }))}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Variable widths"
        description="There is no variableWidths prop, and there does not need to be: a slide's width is layout, and layout is className's job. basis-auto releases the shared basis and each slide states its own."
        code={VARIABLE_CODE}
      >
        <Carousel
          aria-label="Mixed formats"
          className={STAGE}
          arrows="outside"
          indicator="none"
          aspect="auto"
          slides={{ gap: "md" }}
          items={[
            { value: "wide", className: "basis-auto w-96", content: <Tile index={0} label="16:9" /> },
            { value: "tall", className: "basis-auto w-40", content: <Tile index={1} label="Portrait" /> },
            { value: "square", className: "basis-auto w-64", content: <Tile index={2} label="Square" /> },
            { value: "narrow", className: "basis-auto w-32", content: <Tile index={3} label="Slim" /> },
          ]}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Vertical feed"
        description="The axis is a prop, and everything follows it: the arrow keys become Up and Down, the arrows stack, and touch-action flips to pan-x so a horizontal page scroll survives."
        code={VERTICAL_CODE}
      >
        <Carousel aria-label="Story feed" orientation="vertical" aspect="portrait" arrows="overlay" indicator="dot" className="max-w-xs" items={heroItems} />
      </ExampleBlock>

      <Category
        title="Behaviour"
        description="What a variant grid never shows — autoplay and its pause obligation, lazy content, an endless feed, the empty and single-slide cases, and the keyboard model."
      />

      <ExampleBlock
        title="Autoplay and the pause control"
        description="It ships paused so the page is still for the pixel gate — and because the visible Play button IS the story. WCAG 2.2.2 needs a keyboard-operable, persistent pause for anything that moves for more than five seconds; hover and focus pausing do not discharge it."
        code={AUTOPLAY_CODE}
      >
        <AutoplayStory />
      </ExampleBlock>

      <ExampleBlock
        title="Reduced motion"
        description="Under prefers-reduced-motion the carousel never starts autoplaying, its pause control reads Play, and a programmatic move becomes a jump cut rather than a slow crawl. Turn the OS setting on and reload to see it; it is a media query, not a prop."
        code={`// Nothing to configure. The component reads the media query itself:
//   · autoplay never starts, and the toggle reads "Play"
//   · the engine's scroll duration drops to 0 — a cut, not a crawl
//   · every other behaviour is unchanged
<Carousel aria-label="Stories" items={items} autoplay={{ delay: 4000 }} />`}
      >
        <Card padding="md">
          <p className="text-sm text-secondary">
            This is a decision, not a class — which is why it is a shared hook (<code>useReducedMotion</code>) rather than the <code>motion-reduce:</code>{" "}
            variant the Skeleton uses. A variant can restyle a thing that is already moving; only a decision can stop it starting.
          </p>
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="Lazy content"
        description="A function content is evaluated only once its slide has been near the viewport. The readout below records what has actually mounted — drag or press through and watch it grow."
        code={LAZY_CODE}
      >
        <LazyStory />
      </ExampleBlock>

      <ExampleBlock
        title="Endless feed"
        description="onReachEnd fires once when the last slide comes into view, and the caller appends. The carousel holds no shadow copy of items — which is also why slides are keyed by value, since an index would point at a different slide after every splice."
        code={APPEND_CODE}
      >
        <AppendStory />
      </ExampleBlock>

      <ExampleBlock
        title="One slide, and none"
        description="With a single slide the arrows and the indicator are suppressed: there is nowhere to go, and a control that can never enable is furniture. With no slides the component renders nothing rather than an empty framed box."
        code={EDGE_CODE}
      >
        <div className="flex flex-col gap-6">
          <Carousel aria-label="Just the one" aspect="video" className="max-w-sm" items={[{ value: "only", content: <Tile index={0} label="Only slide" /> }]} />
          <Card padding="sm">
            <p className="text-sm text-tertiary">
              Below this line is a <code>&lt;Carousel items=&#123;[]&#125;&gt;</code>. It renders nothing.
            </p>
            <Carousel aria-label="Nothing yet" items={[]} />
          </Card>
        </div>
      </ExampleBlock>

      <PagesPlayground />

      <ExampleBlock
        title="Drag modes"
        description="snap settles on a slide, free keeps the momentum and stops where the finger left it, none turns pointer dragging off while the arrows and indicator keep working."
        code={DRAG_CODE}
      >
        <div className="grid gap-6 lg:grid-cols-3">
          <MiniCarousel label="snap" drag="snap" slides={{ perView: 2, gap: "sm" }} size="sm" />
          <MiniCarousel label="free" drag="free" slides={{ perView: 2, gap: "sm" }} size="sm" />
          <MiniCarousel label="none" drag="none" slides={{ perView: 2, gap: "sm" }} size="sm" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Loop and bounds"
        description="Bounded is the default and the arrows disable at each end — disabled, never hidden, because a control that vanishes at the edge moves everything beside it."
        code={LOOP_CODE}
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <MiniCarousel label="bounded — Previous is disabled here" arrows="below" indicator="none" />
          <MiniCarousel label="loop — neither arrow ever disables" arrows="below" indicator="none" loop />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Auto height"
        description="aspect='auto' is the default: the viewport tracks the ACTIVE slide, measured with a ResizeObserver, so slides of unequal height no longer leave a hole under the short ones. Pin a ratio when the media is uniform and the reflow would just be noise."
        code={AUTO_HEIGHT_CODE}
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-tertiary">aspect=&quot;auto&quot;</p>
            <Carousel
              aria-label="Auto height"
              arrows="below"
              indicator="none"
              items={[
                { value: "s", content: <Card padding="md">A short slide.</Card> },
                {
                  value: "m",
                  content: (
                    <Card padding="md">
                      <p>A taller slide, with more to say.</p>
                      <p className="mt-3 text-sm text-tertiary">The viewport grows to meet it instead of leaving a hole under the short one.</p>
                    </Card>
                  ),
                },
              ]}
            />
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-tertiary">aspect=&quot;video&quot;</p>
            <Carousel
              aria-label="Fixed ratio"
              arrows="below"
              indicator="none"
              aspect="video"
              items={[
                { value: "s", content: <Card padding="md">A short slide.</Card> },
                {
                  value: "m",
                  content: (
                    <Card padding="md">
                      <p>A taller slide, with more to say.</p>
                      <p className="mt-3 text-sm text-tertiary">The box is pinned; the content sits inside it.</p>
                    </Card>
                  ),
                },
              ]}
            />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Keyboard and screen reader"
        description="Tab into this one and walk it. Focus order is the live region, then prev · next · pause, then the active slide, then the indicator — controls before content, which is APG's own arrangement and what keeps the reading order meaningful when the arrows are painted over the media."
        code={KEYBOARD_CODE}
      >
        <div className={cn("flex flex-col gap-4", STAGE)}>
          <Carousel
            aria-label="Keyboard demo"
            aspect="video"
            arrows="below"
            items={STORY_SLIDES.map((s) => ({
              value: s.value,
              content: (
                <div className="flex size-full flex-col items-center justify-center gap-3 bg-linear-to-br from-utility-neutral-100 to-utility-neutral-200 p-6">
                  <p className="text-lg font-semibold text-primary">{s.label}</p>
                  <Button size="sm" variant="secondary">
                    A focusable control inside the slide
                  </Button>
                </div>
              ),
            }))}
          />
          <Card padding="sm">
            <p className="text-sm text-tertiary">
              Tab past the last control and focus does <strong>not</strong> enter the buttons on off-screen slides — they carry the native <code>inert</code>{" "}
              attribute, not <code>aria-hidden</code>.
            </p>
          </Card>
        </div>
      </ExampleBlock>

      <Category title="Reference" description="Every axis, exhaustively. Read this page in both themes — each of these is owed in light and dark." />

      <ExampleBlock
        title="arrows"
        description="Where the prev/next controls sit, and whether they exist at all — and which of the two boxes they wear. overlay is the only placement over the caller’s media, so it takes the translucent on-media chip; outside and below sit on the page and keep the ringed house button, because a 90%-opaque chip on a page background is a smudge."
      >
        <div className="grid gap-8 lg:grid-cols-2">
          {ARROWS.map((a) => (
            <MiniCarousel key={a} label={a} arrows={a} />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="indicator × indicatorPlacement"
        description="Dot and line, below the media and framed over it. The framed line strip is bounded rather than full width — a full-bleed pill made the two placements render as the same horizontal band."
      >
        <div className="grid gap-8 lg:grid-cols-2">
          {INDICATORS.flatMap((i) =>
            i === "none" ? [] : PLACEMENTS.map((p) => <MiniCarousel key={`${i}-${p}`} label={`${i} · ${p}`} indicator={i} indicatorPlacement={p} />)
          )}
          <MiniCarousel label="none" indicator="none" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="size"
        description="The ladder drives the arrows, the indicator and the strip gap together. md and lg are Untitled UI's two steps renamed so the default is always called md; sm is ours, for a carousel inside a Card."
      >
        <div className="grid gap-8 lg:grid-cols-3">
          {SIZES.map((s) => (
            <MiniCarousel key={`dot-${s}`} label={`dot · ${s}`} size={s} arrows="below" />
          ))}
          {SIZES.map((s) => (
            <MiniCarousel key={`line-${s}`} label={`line · ${s}`} size={s} indicator="line" arrows="below" />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock title="aspect" description="What sets the viewport height. auto measures the active slide; the rest pin a ratio.">
        <div className="grid gap-8 lg:grid-cols-3">
          {ASPECTS.map((a) => (
            <MiniCarousel key={a} label={a} aspect={a} arrows="none" size="sm" />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock title="effect" description="none slides, fade cross-fades in place, scale shrinks the off-centre slides.">
        <div className="grid gap-8 lg:grid-cols-3">
          {EFFECTS.map((e) => (
            <MiniCarousel key={e} label={e} effect={e} arrows="below" />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock title="align" description="Where the active slide rests. Identical to center at one slide per view, so it is shown on a rail.">
        <div className="grid gap-8 lg:grid-cols-3">
          {ALIGNS.map((a) => (
            <MiniCarousel key={a} label={a} align={a} slides={{ perView: 2, peek: true, gap: "sm" }} size="sm" />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="orientation"
        description='Both axes, with the arrows, the arrow keys and the indicator all following. The strip mirrors the axis it reports on, so a vertical carousel&rsquo;s is a column: outside puts it beside the media (with arrows="below" stacking around it), overlay rails it down the right edge &mdash; bottom-centre being where that axis parks its next arrow.'
      >
        <div className="grid gap-8 lg:grid-cols-2">
          <MiniCarousel label="horizontal" />
          <MiniCarousel label="vertical" orientation="vertical" aspect="portrait" />
          <MiniCarousel
            label="vertical · railed indicator"
            orientation="vertical"
            aspect="portrait"
            arrows="overlay"
            indicator="dot"
            indicatorPlacement="overlay"
          />
          <MiniCarousel label="vertical · arrows outside" orientation="vertical" aspect="portrait" arrows="outside" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Fixed by design"
        description="Nine of Embla's own examples are deliberately not offered. A reader arriving from its docs should find the reason here rather than assume an omission."
      >
        <Card padding="lg">
          <ul className="flex flex-col gap-3 text-sm text-secondary">
            <li>
              <Badge size="sm">right to left</Badge> — there is not one <code>rtl:</code> variant or logical-property utility anywhere in this library. One RTL
              component is a promise every sibling breaks the moment it sits beside one; RTL is a library-wide pass.
            </li>
            <li>
              <Badge size="sm">auto scroll</Badge> — a continuous marquee has no snap, so there is no current slide to announce, no indicator state and no rest
              position. It fails 2.2.2 harder than autoplay, because it never rests.
            </li>
            <li>
              <Badge size="sm">wheel gestures</Badge> — hijacking the wheel over a page that also scrolls is scroll-jacking, and it breaks trackpad paging.
            </li>
            <li>
              <Badge size="sm">scroll bar</Badge> · <Badge size="sm">progress bar</Badge> — the <code>line</code> indicator already reports position, discretely
              and more precisely. Two position readouts on one carousel contradict each other.
            </li>
            <li>
              <Badge size="sm">class names</Badge> — it attaches arbitrary classes to internal slide elements by state, which is a per-internal{" "}
              <code>className</code> hook. Our own effects read the same information through a custom property we own.
            </li>
            <li>
              <Badge size="sm">parallax</Badge> — it needs a second element inside every slide that only the caller can author, which is structural freedom this
              API does not grant.
            </li>
            <li>
              <Badge size="sm">iOS-style picker</Badge> — that is a form control; it produces a value. It belongs with Select and DateInput.
            </li>
            <li>
              <Badge size="sm">breakpoints</Badge> — a media-query-to-options map is an arbitrary CSS grammar in a public type. Drive it from your own query
              instead; the engine re-initialises when options change: <code>slides=&#123;&#123; perView: isWide ? 3 : 1 &#125;&#125;</code>.
            </li>
          </ul>
        </Card>
      </ExampleBlock>

      <LabelsBlock note={LABELS_NOTE} code={LABELS_CODE} />
    </div>
  );
}

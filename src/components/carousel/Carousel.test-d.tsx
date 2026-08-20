/* TYPE-level test — see the header of `../select/Select.test-d.tsx` for how these work. Every
 * `@ts-expect-error` below MUST error under `pnpm typecheck`, so a guarantee that regresses fails
 * the build rather than quietly widening.
 *
 * Carousel is the second flat control whose data prop is `items` rather than `options` (AGENTS §11 —
 * its rows are panels, not a value selection), so the union is drawn from `items[].value`.
 */
import { Carousel } from "./Carousel";

const SLIDES = [
  { value: "launch", content: <p>Launch</p> },
  { value: "hiring", content: <p>Hiring</p> },
] as const;

export function Probe() {
  return (
    <>
      <Carousel aria-label="Stories" items={SLIDES} value="hiring" />
      <Carousel aria-label="Stories" items={SLIDES} defaultValue="launch" />
      {/* @ts-expect-error "report" is not one of the slides */}
      <Carousel aria-label="Stories" items={SLIDES} value="report" />
      {/* @ts-expect-error same for defaultValue */}
      <Carousel aria-label="Stories" items={SLIDES} defaultValue="report" />

      {/* A grouped switch is `false` or a NON-EMPTY object: `{}` is a second spelling of the default,
          which is exactly what `AtLeastOne` exists to reject. */}
      <Carousel aria-label="Stories" items={SLIDES} autoplay={{ delay: 4000 }} />
      <Carousel aria-label="Stories" items={SLIDES} autoplay={false} />
      {/* @ts-expect-error an empty autoplay object says nothing */}
      <Carousel aria-label="Stories" items={SLIDES} autoplay={{}} />
      {/* @ts-expect-error same for slides */}
      <Carousel aria-label="Stories" items={SLIDES} slides={{}} />
      {/* @ts-expect-error and for thumbnails */}
      <Carousel aria-label="Stories" items={SLIDES} thumbnails={{}} />

      {/* Variant axes are closed unions, never open strings. */}
      <Carousel aria-label="Stories" items={SLIDES} arrows="outside" indicator="line" effect="fade" />
      {/* @ts-expect-error "arrow" is not an `arrows` member */}
      <Carousel aria-label="Stories" items={SLIDES} arrows="arrow" />
      {/* @ts-expect-error "progress" was deliberately refused as an indicator */}
      <Carousel aria-label="Stories" items={SLIDES} indicator="progress" />
      {/* @ts-expect-error "parallax" was deliberately refused as an effect */}
      <Carousel aria-label="Stories" items={SLIDES} effect="parallax" />

      {/* The engine is contained: none of its vocabulary is reachable from a prop. */}
      {/* @ts-expect-error no `opts` passthrough */}
      <Carousel aria-label="Stories" items={SLIDES} opts={{ loop: true }} />
      {/* @ts-expect-error no `plugins` passthrough */}
      <Carousel aria-label="Stories" items={SLIDES} plugins={[]} />
      {/* @ts-expect-error no `setApi` escape hatch */}
      <Carousel aria-label="Stories" items={SLIDES} setApi={() => {}} />

      {/* Slides are keyed by value; there is no index channel. */}
      {/* @ts-expect-error no `index` prop */}
      <Carousel aria-label="Stories" items={SLIDES} index={1} />

      {/* The change handler carries the REASON, and the reason set is closed. */}
      <Carousel
        aria-label="Stories"
        items={SLIDES}
        onValueChange={(value, reason) => {
          const v: "launch" | "hiring" = value;
          const r: "drag" | "arrow" | "indicator" | "keyboard" | "autoplay" | "api" = reason;
          void v;
          void r;
        }}
      />
    </>
  );
}

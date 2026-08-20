/* TYPE-level test — no runtime assertions, no vitest run (its include glob is `*.test.tsx`, and this
 * file is `*.test-d.tsx`). It lives here so `pnpm typecheck` fails the moment the guarantee below
 * regresses: every `@ts-expect-error` MUST error, and every other line MUST compile.
 *
 * What it pins: **a controlled `fullscreen` cannot ship without its handler.**
 *
 * This one is not a typing nicety, it is an accessibility guarantee expressed in the type. Full
 * screen is an overlay covering the entire viewport; the toolbar tool and Escape both REQUEST the
 * change rather than performing it, so a caller who passes `fullscreen` and no `onFullscreenChange`
 * ships a mode with no exit — every request answered by a prop that keeps saying `true`, on a page
 * where every other control is now covered. A dev-warn cannot hold that line: it is a message in a
 * console nobody has open while a person is stuck in an overlay.
 *
 * The union in `RichTextEditor.tsx` is therefore the enforcement, and `fullscreen?: never` on its
 * second branch is the load-bearing half — without it, the object literal `{ fullscreen }` still
 * satisfies the uncontrolled branch and the pair falls apart silently.
 */
import { RichTextEditor } from "./RichTextEditor";

const noop = () => {};
const set = (_next: boolean) => {};

export function Probe() {
  return (
    <>
      {/* self-driving: the toolbar tool owns the state, and nothing has to be wired at all */}
      <RichTextEditor label="Body" />
      <RichTextEditor label="Body" toolbar={[["bold"], ["fullscreen"]]} />

      {/* observing a mode the editor drives itself — legal, because the exit still exists (the tool,
          and Escape); the handler is only being told about it */}
      <RichTextEditor label="Body" onFullscreenChange={set} />

      {/* controlled: both halves, which is the only spelling that guarantees an exit */}
      <RichTextEditor label="Body" fullscreen={false} onFullscreenChange={set} />
      <RichTextEditor label="Body" fullscreen onFullscreenChange={set} />

      {/* @ts-expect-error a controlled `fullscreen` with no handler is a mode nobody can leave */}
      <RichTextEditor label="Body" fullscreen />
      {/* @ts-expect-error same, spelled with an explicit value */}
      <RichTextEditor label="Body" fullscreen={true} onChange={noop} />

      {/* the measure is a plain number or the named uncapped state — never a CSS string */}
      <RichTextEditor label="Body" maxWidth={720} />
      <RichTextEditor label="Body" maxWidth={null} />
      {/* @ts-expect-error a length here is a px COUNT; `className` is where a CSS width goes */}
      <RichTextEditor label="Body" maxWidth="720px" />
    </>
  );
}

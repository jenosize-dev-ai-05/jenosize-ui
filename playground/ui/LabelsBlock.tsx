import * as React from "react";

import { Card } from "../../src";
import { Link } from "../router";

import { ExampleBlock } from "./ExampleBlock";

/**
 * The one place every component page documents its **`labels`** seam.
 *
 * Why it is a shared block rather than 23 hand-written stories: the mechanism is identical
 * everywhere (`instance prop → <JenosizeUIProvider labels> → the built-in English`), so 23 different
 * explanations of one cascade would be 23 chances to describe it differently. What genuinely differs
 * per component is only the KEY LIST and the sentence naming what that component says on its own —
 * so those are the two props, and nothing else is configurable.
 *
 * **It has no live preview, on purpose.** The override changes an accessible name, a `sr-only` string
 * or one word of visible text; a screenshot of the result is either identical to the default or a
 * single Thai word, and neither teaches the cascade. The `<Provider>` page carries the one place a
 * side-by-side render earns its space (the same table in English and Thai). Here the snippet IS the
 * content, which is the house pattern for a concept story — a real `ExampleBlock` with a placard
 * child and a hand-authored `code`.
 *
 * The snippet is **authored in the calling page**, not generated here, so `pnpm snippet:check`
 * reconstructs it from a `code={…}` attribute inside `playground/pages/*Page.tsx` and holds it to the
 * same self-contained standard as every other shown snippet.
 */
export interface LabelsBlockProps {
  /**
   * What this component says that the caller never passed in — one sentence, naming the concrete
   * strings. This is the part a reader cannot guess: half of these are `sr-only` or a live region, so
   * they are invisible on the page they are documented on.
   */
  note: React.ReactNode;
  /** The snippet. Keep it in the page file — see the note above about `snippet:check`. */
  code: string;
}

export function LabelsBlock({ note, code }: LabelsBlockProps) {
  return (
    <ExampleBlock
      title="Translating this component's copy"
      description="Every string this component authors itself is overridable — app-wide on <JenosizeUIProvider labels>, or per instance. Both are optional, every key inside them is optional, and anything you leave out stays English."
      code={code}
    >
      <Card variant="subtle" className="w-full">
        <p className="text-sm text-tertiary">{note}</p>
        <p className="mt-2 text-xs text-quaternary">
          Nothing to preview — an override changes an accessible name or one word, not a layout. The full key space is in{" "}
          <code className="rounded bg-tertiary px-1">docs/i18n-policy.md</code>; the cascade is demoed live on the{" "}
          <Link to="/components/provider" className="underline decoration-dotted underline-offset-2 hover:text-tertiary">
            Provider
          </Link>{" "}
          page. Flip to Code.
        </p>
      </Card>
    </ExampleBlock>
  );
}

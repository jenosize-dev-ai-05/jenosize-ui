import * as React from "react";
import reactElementToJSXString from "react-element-to-jsx-string";

/**
 * Best-effort serialization of an ExampleBlock's `children` into a JSX source
 * string — the fallback for blocks that don't pass a hand-authored `code` prop.
 *
 * Output is approximate: runtime helpers/values are already resolved by render
 * time (e.g. `src={photo(1)}` shows the resolved URL, `.map()` is flattened).
 * Prefer a hand-written `code` prop when the source matters.
 */
export function renderChildrenToCode(children: React.ReactNode): string {
  const nodes = React.Children.toArray(children);
  return (
    nodes
      .map((node) =>
        reactElementToJSXString(node, {
          showFunctions: false,
          sortProps: false,
          useBooleanShorthandSyntax: true,
          // Keep the sample clean: drop React `key`, internal visual-test hooks,
          // and props left `undefined` (they render as noisy `foo={undefined}`).
          filterProps: (value, key) => key !== "key" && key !== "data-fidelity" && value !== undefined,
        })
      )
      // Blank line between top-level siblings so a multi-element showcase reads as distinct
      // units, not one wall. (A single child / a wrapped grid is unaffected.)
      .join("\n\n")
  );
}

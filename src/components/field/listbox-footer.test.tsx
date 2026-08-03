import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ListboxFooter } from "./listbox-footer";

/* A pinned action's `icon` is a CALLER's node, so the slot must not hide it.
 *
 * AGENTS §4: "A slot NEVER `aria-hidden`s the caller's node" — it is a one-way door the caller
 * cannot undo, and it is exactly what dropped count chips out of accessible names before. The
 * carve-out is for a component's OWN fixed glyph (a chevron, a spinner, the ✕); an action's icon
 * is not that. This footer hand-rolled its own `aria-hidden` wrapper instead of using
 * `src/lib/slot.tsx`, and `slots:check` could not see it because that rule keys on the literal
 * prop names `leading`/`trailing`. */

describe("ListboxFooter — a caller's action icon keeps its semantics", () => {
  it("does not hide a named icon from the accessible name", () => {
    render(<ListboxFooter size="md" actions={[{ label: "Add team", onClick: () => {}, icon: <span role="img" aria-label="sparkles" /> }]} />);
    // The node the caller passed is still in the a11y tree…
    expect(screen.getByRole("img", { name: "sparkles" })).toBeInTheDocument();
    // …and therefore contributes to the row's name rather than being silently dropped. Asserted as
    // a substring, not an exact string: accname concatenates adjacent inline elements with no
    // separator (a CSS `gap` is not a text node), so the computed name is "sparklesAdd team".
    // Pinning that exact spelling would be testing the algorithm, not our contract.
    expect(screen.getByRole("button", { name: /sparkles/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Add team/ })).toBeInTheDocument();
  });

  it("still names the row from its label when the icon is decorative", () => {
    // A bare <svg> has no accessible name of its own, so it adds nothing — which is the correct
    // outcome for a decorative glyph, reached WITHOUT the component deciding for the caller.
    render(<ListboxFooter size="md" actions={[{ label: "Add team", onClick: () => {}, icon: <svg /> }]} />);
    expect(screen.getByRole("button")).toHaveAccessibleName("Add team");
  });
});

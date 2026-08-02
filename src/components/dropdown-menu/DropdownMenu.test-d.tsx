/* TYPE-level test — see the header of `../select/Select.test-d.tsx` for how these work.
 *
 * DropdownMenu is the WEAKEST of the seven on purpose, and this file records exactly how weak.
 * `items` is one heterogeneous recursive array, so TypeScript infers a single `V` across every radio
 * cluster in the menu; it cannot hand each cluster its own union without turning the rows into
 * factory calls, which AGENTS §11 rules out (`items` is plain data). So:
 *   · a `value` that matches NO radio option anywhere in the menu IS a compile error  ✅
 *   · a `value` that belongs to a DIFFERENT cluster in the same menu is NOT caught     ⚠️
 * The first case is the real-world typo; the second is documented below, not fixed.
 *
 * Placement note: for an object literal inside `items`, TypeScript anchors the mismatch at the
 * LITERAL, not at the offending property — so the directive goes above the opening `{`.
 */
import { DropdownMenu } from "./DropdownMenu";

export function Probe() {
  return (
    <>
      <DropdownMenu
        trigger={<button type="button">Open</button>}
        items={[
          { label: "Profile", onClick: () => {} },
          { separator: true },
          {
            type: "radio",
            label: "Sort",
            options: [
              { value: "newest", label: "Newest" },
              { value: "oldest", label: "Oldest" },
            ],
            value: "newest",
          },
        ]}
      />

      <DropdownMenu
        trigger={<button type="button">Open</button>}
        items={[
          // @ts-expect-error "random" is not an option in any radio cluster in this menu
          {
            type: "radio",
            label: "Sort",
            options: [
              { value: "newest", label: "Newest" },
              { value: "oldest", label: "Oldest" },
            ],
            value: "random",
          },
        ]}
      />

      {/* Recursive: a submenu's radio cluster is checked the same way. */}
      <DropdownMenu
        trigger={<button type="button">Open</button>}
        items={[
          {
            label: "View",
            items: [
              // @ts-expect-error "table" is in no cluster, nested or otherwise
              {
                type: "radio",
                options: [
                  { value: "grid", label: "Grid" },
                  { value: "list", label: "List" },
                ],
                value: "table",
              },
            ],
          },
        ]}
      />

      {/* THE DOCUMENTED GAP — this compiles, and should. `V` is the menu-wide union
          `"asc" | "desc" | "grid" | "list"`, so the Sort cluster happily accepts a View value. One
          `V` per array is all TypeScript can infer here. If a future TS (or a reshaped API) ever
          tightens this, the line below starts erroring and this comment is what explains why. */}
      <DropdownMenu
        trigger={<button type="button">Open</button>}
        items={[
          {
            type: "radio",
            label: "Sort",
            options: [
              { value: "asc", label: "Ascending" },
              { value: "desc", label: "Descending" },
            ],
            value: "grid", // belongs to the OTHER cluster — not caught, by design
          },
          {
            type: "radio",
            label: "View",
            options: [
              { value: "grid", label: "Grid" },
              { value: "list", label: "List" },
            ],
          },
        ]}
      />
    </>
  );
}

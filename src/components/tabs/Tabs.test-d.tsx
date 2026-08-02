/* TYPE-level test — see the header of `../select/Select.test-d.tsx` for how these work.
 * Tabs is the one flat control whose data prop is `items` rather than `options` (AGENTS §11), so the
 * union is drawn from `items[].value`.
 */
import { Tabs } from "./Tabs";

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "activity", label: "Activity" },
] as const;

export function Probe() {
  return (
    <>
      <Tabs aria-label="Sections" items={TABS} value="activity" />
      <Tabs aria-label="Sections" items={TABS} defaultValue="overview" />
      {/* @ts-expect-error "settings" is not one of the tabs */}
      <Tabs aria-label="Sections" items={TABS} value="settings" />

      {/* inline items, with panel content */}
      <Tabs
        aria-label="Sections"
        items={[
          { value: "a", label: "A", content: <p>A</p> },
          { value: "b", label: "B", content: () => <p>B</p> },
        ]}
        defaultValue="b"
      />
      <Tabs
        aria-label="Sections"
        items={[
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ]}
        // @ts-expect-error no tab has this value
        defaultValue="c"
      />

      <Tabs
        aria-label="Sections"
        items={TABS}
        onValueChange={(v) => {
          const ok: "overview" | "activity" = v;
          void ok;
        }}
      />
    </>
  );
}

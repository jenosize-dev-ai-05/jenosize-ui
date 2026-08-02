/* TYPE-level test — see the header of `../select/Select.test-d.tsx` for how these work.
 * CheckboxGroup carries a THIRD value-shaped prop: `allValues` (what the tri-state "select all"
 * parent controls). It is checked against `options` too — a stale entry there used to mean a parent
 * checkbox that could never reach "all ticked", silently.
 */
import { CheckboxGroup } from "./CheckboxGroup";

const TOOLS = [
  { value: "figma", label: "Figma" },
  { value: "linear", label: "Linear" },
] as const;

export function Probe() {
  return (
    <>
      <CheckboxGroup aria-label="Tools" options={TOOLS} value={["figma"]} />
      <CheckboxGroup aria-label="Tools" options={TOOLS} defaultValue={["figma", "linear"]} />
      {/* @ts-expect-error "notion" is not one of the options */}
      <CheckboxGroup aria-label="Tools" options={TOOLS} value={["figma", "notion"]} />

      {/* allValues must also name real options */}
      <CheckboxGroup aria-label="Tools" options={TOOLS} selectAllLabel="All tools" allValues={["figma", "linear"]} />
      {/* @ts-expect-error a stale allValues entry can never be ticked, so it is a type error now */}
      <CheckboxGroup aria-label="Tools" options={TOOLS} selectAllLabel="All tools" allValues={["figma", "slack"]} />

      <CheckboxGroup
        aria-label="Tools"
        options={TOOLS}
        onValueChange={(v) => {
          const ok: ("figma" | "linear")[] = v;
          void ok;
        }}
      />
    </>
  );
}

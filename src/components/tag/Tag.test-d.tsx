/* TYPE-level test — see the header of `../select/Select.test-d.tsx` for how these work. */
import { TagGroup } from "./Tag";

const FILTERS = [
  { value: "design", label: "Design" },
  { value: "research", label: "Research" },
] as const;

export function Probe() {
  return (
    <>
      <TagGroup aria-label="Filters" options={FILTERS} value={["design"]} />
      <TagGroup aria-label="Filters" options={FILTERS} defaultValue={["research"]} />
      {/* @ts-expect-error "product" is not one of the options */}
      <TagGroup aria-label="Filters" options={FILTERS} value={["product"]} />

      <TagGroup
        aria-label="Filters"
        options={FILTERS}
        onValueChange={(v) => {
          const ok: ("design" | "research")[] = v;
          void ok;
        }}
      />
    </>
  );
}

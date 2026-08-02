/* TYPE-level test — see the header of `../select/Select.test-d.tsx` for how these work. */
import { RadioGroup } from "./Radio";

const PLANS = [
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
] as const;

export function Probe() {
  return (
    <>
      <RadioGroup aria-label="Plan" options={PLANS} value="pro" />
      <RadioGroup aria-label="Plan" options={PLANS} defaultValue="free" />
      {/* @ts-expect-error "enterprise" is not one of the options */}
      <RadioGroup aria-label="Plan" options={PLANS} value="enterprise" />

      {/* titled clusters: the union spans every group (RadioGroup accepts nested groups) */}
      <RadioGroup
        aria-label="Plan"
        options={[
          { label: "Personal", options: [{ value: "free", label: "Free" }] },
          { label: "Business", options: [{ value: "team", label: "Team" }] },
        ]}
        value="team"
      />

      {/* onValueChange hands back the narrow union, not `string` */}
      <RadioGroup
        aria-label="Plan"
        options={PLANS}
        onValueChange={(v) => {
          const ok: "free" | "pro" = v;
          void ok;
        }}
      />
    </>
  );
}

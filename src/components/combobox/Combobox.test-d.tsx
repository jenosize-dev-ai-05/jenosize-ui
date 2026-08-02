/* TYPE-level test — see the header of `../select/Select.test-d.tsx` for how these work.
 * Pins the Combobox-specific twist: `creatable` deliberately REOPENS the value space, because
 * coining a value that isn't in `options` is the entire point of that mode.
 */
import { Combobox } from "./Combobox";

const OPTIONS = [
  { value: "olivia", label: "Olivia Rhye" },
  { value: "phoenix", label: "Phoenix Baker" },
] as const;

export function Probe() {
  return (
    <>
      {/* Not creatable: the value is checked against `options`, like Select. */}
      <Combobox options={OPTIONS} value="olivia" />
      {/* @ts-expect-error "lana" is not one of the options */}
      <Combobox options={OPTIONS} value="lana" />

      {/* multiple narrows the array members too */}
      <Combobox multiple options={OPTIONS} value={["olivia", "phoenix"]} />
      {/* @ts-expect-error one bad member is enough */}
      <Combobox multiple options={OPTIONS} value={["olivia", "nope"]} />

      {/* creatable: a coined value is BY DESIGN outside `options`, so any string is valid. If this
          line ever starts erroring, the type has begun contradicting the feature. */}
      <Combobox creatable options={OPTIONS} value="brand-new@acme.com" />
      <Combobox multiple creatable options={OPTIONS} value={["olivia", "brand-new@acme.com"]} />
    </>
  );
}

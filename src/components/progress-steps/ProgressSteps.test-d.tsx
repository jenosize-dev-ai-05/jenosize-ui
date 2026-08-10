/* TYPE-level test — see the header of `../select/Select.test-d.tsx` for how these work.
 *
 * Every `@ts-expect-error` below MUST error: that is the whole mechanism. A guarantee that silently
 * regresses turns the comment into a compile error of its own, so `pnpm typecheck` is the gate.
 *
 * ProgressSteps is a hook-driven pair (AGENTS §11 § one state owner), so there are two families of
 * probe here: the value↔items generic on `useSteps`, and the EXCLUSIVITY of the hook instance on the
 * two views — `state:check` only compares top-level names, so the "no second channel" guarantee is
 * really held here.
 */
import { ProgressSteps } from "./ProgressSteps";
import { StepPanel } from "./StepPanel";
import { useSteps } from "./use-steps";

import type { StepItem } from "./steps";

const STEPS = [
  { value: "details", label: "Your details" },
  { value: "company", label: "Company details" },
  { value: "invite", label: "Invite your team" },
] as const;

export function Probe() {
  const steps = useSteps({ items: STEPS });

  // The union is drawn from `items[].value` …
  const ok: "details" | "company" | "invite" = steps.current;
  void ok;

  useSteps({ items: STEPS, defaultValue: "company" });
  useSteps({ items: STEPS, value: "invite" });
  useSteps({ items: STEPS, defaultCompleted: ["details"] });
  useSteps({ items: STEPS, completed: new Set(["details"] as const) });
  useSteps({
    items: STEPS,
    onValueChange: (v) => {
      const narrow: "details" | "company" | "invite" = v;
      void narrow;
    },
  });

  // …and pointing at a step that does not exist is a compile error, via `NoInfer`.
  // @ts-expect-error "nope" is not one of the steps
  useSteps({ items: STEPS, defaultValue: "nope" });
  // @ts-expect-error "nope" is not one of the steps
  useSteps({ items: STEPS, completed: ["nope"] });
  // @ts-expect-error "nope" is not one of the steps
  useSteps({ items: STEPS, value: "nope" });

  // The rail is READ-ONLY, so the hook has no navigation mode to pick either: the step changes
  // from code (`next` / `back` / `goTo`), and there is nothing on screen a click could target.
  // @ts-expect-error `navigation` is not an option
  useSteps({ items: STEPS, navigation: "free" });

  // The item union is closed …
  useSteps({ items: [{ value: "a", label: "A", status: "skipped" }] as const });
  useSteps({
    items: [
      // @ts-expect-error the OVERRIDE is "error" | "skipped" — position derives the other three
      { value: "a", label: "A", status: "complete" },
    ] as const,
  });
  useSteps({
    items: [
      // @ts-expect-error `validate` returns the MESSAGE (or null), never a boolean
      { value: "a", label: "A", validate: () => true },
    ] as const,
  });

  return (
    <>
      <ProgressSteps steps={steps} />
      <ProgressSteps steps={steps} marker="featured" connector="none" orientation="vertical" size="lg" />
      {/* `bar` is a marker member, not a layout prop — it owns its own text placement. */}
      <ProgressSteps steps={steps} marker="bar" />
      <ProgressSteps steps={steps} labels={false} />
      {/* The library-wide texture vocabulary — the same three `<Separator>` and `dividers` take. */}
      <ProgressSteps steps={steps} connector="line" />
      <ProgressSteps steps={steps} connector="dot" />
      <ProgressSteps steps={steps} connector="dashed" />
      {/* @ts-expect-error a CSS border style is not a texture — see `src/lib/rule.ts` */}
      <ProgressSteps steps={steps} connector="dotted" />
      <StepPanel steps={steps} mount="all" />

      {/* @ts-expect-error the hook instance is REQUIRED — an optional engine means a second owner */}
      <ProgressSteps />
      {/* @ts-expect-error same rule on the panel */}
      <StepPanel />

      {/* @ts-expect-error there is no second data channel on the view — `items` lives on the hook */}
      <ProgressSteps steps={steps} items={STEPS} />
      {/* @ts-expect-error same */}
      <StepPanel steps={steps} items={STEPS} />
      {/* @ts-expect-error the rail is READ-ONLY — no navigation mode exists on either side */}
      <ProgressSteps steps={steps} navigation="free" />
      {/* @ts-expect-error `value` is the hook's */}
      <ProgressSteps steps={steps} value="details" />

      {/* union typos */}
      {/* @ts-expect-error casing */}
      <ProgressSteps steps={steps} marker="Icon" />
      {/* @ts-expect-error `align` is GONE — where the label sits is derived from marker+orientation */}
      <ProgressSteps steps={steps} align="center" />
      {/* @ts-expect-error …and so is its other member */}
      <ProgressSteps steps={steps} align="leading" />
      {/* @ts-expect-error `lazy` is not a mount mode — the three are visited | all | current */}
      <StepPanel steps={steps} mount="lazy" />
    </>
  );
}

/* A WIDENED annotation degrades the guarantee to `string`, exactly like every other list control.
 * This is a POSITIVE probe, not an oversight: the union comes from what you DECLARED, so annotating
 * the array as `StepItem[]` throws that away and `defaultValue` accepts anything. Documented here so
 * the degradation is visible rather than discovered. */
export function Widened() {
  const items: StepItem[] = [
    { value: "details", label: "Your details" },
    { value: "company", label: "Company details" },
  ];
  const steps = useSteps({ items, defaultValue: "anything at all" });
  return <ProgressSteps steps={steps} />;
}

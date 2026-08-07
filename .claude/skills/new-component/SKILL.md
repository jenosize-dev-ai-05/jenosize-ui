---
name: new-component
description: >-
  Use when adding, scaffolding, creating, or porting a jenosize-ui component
  (button, input, badge, switch, tabs, …) — or building/finishing its playground
  page. Runs the spec → implement → match the house style → playground page →
  register → export → verify recipe, plus the opt-in port-an-external-reference
  workflow (read source → map to semantic token → apply on Base UI).
---

# Authoring a jenosize-ui component

Always-on house rules live in `/AGENTS.md` (read it first if unsure). This skill is
the **procedure**. Deep references load on demand:
`references/primitive-map.md` (archetype → Base UI primitive → exemplar),
`references/eval-rubric.md` (the visual-review rubric + playground completeness checklist),
and — **only when the task names an external reference** —
`references/reference-workflow.md` (read-source → map-to-token porting workflow + cheat-sheet)
plus `references/untitled-ui-signatures.md` (Untitled UI's design DNA + token crosswalk, kept as
the historical record of where our values came from).

## Definition of Done (write the contract first)

A component is done only when ALL pass:

1. `pnpm typecheck` clean.
2. `pnpm check:component <name>` green (files exist, exported, spec sections, registry `ready`, **an
   axe assertion in the component's tests**, no raw ramps). `gen:component` does not scaffold the test
   file — write `src/components/<slug>/<Name>.test.tsx` with at minimum
   `expect(await axe(container)).toHaveNoViolations()`; the gate requires both the `vitest-axe` import
   and the assertion, and it accepts them in any `*.test.tsx` in the folder.
3. `pnpm lint && pnpm format:check` clean.
4. The **visual-review rubric** (`references/eval-rubric.md`) passes by eye in **light AND dark** — height, padding, radius, shadow, typography, color, and every interaction state are consistent with the closest shipped sibling (or with the named reference, if the task gave one).
5. The **playground page is COMPLETE** (see step 4): every variant, size, applicable state, slot, and public prop is shown, grouped into clearly-titled categories, in light AND dark. A token sample is NOT enough.
6. The **`seamless` decision is recorded** (the seamless sub-step under Spec, step 1). Either the component declares `seamless?:` and is in the `SEAMLESS_CAPABLE` allowlist, or its spec's "Fixed by design" states the one-line reason it is not seamless. Most components are **not** seamless — that is the common, correct answer, but it must be a decision, not an omission.

## Steps

0. **Scaffold.** `pnpm gen:component <name> --primitive "<primitive>" [--archetype pure|render]`.
   Non-destructive: for the 16 existing components it only emits the playground page and flips the
   registry `todo → ready` (source/spec/export already exist); for a new component it emits everything.
   Pick the archetype/primitive from `references/primitive-map.md`.
1. **Spec.** Fill `docs/components/<name>.md` (scaffolded from `docs/components/_TEMPLATE.md`):
   anatomy, the fixed public API, variants (concrete unions, default in bold), states, the exact
   `@theme` tokens, a11y, and "Fixed by design". The spec is the contract — write it before the pixels.
   - **Seamless decision (required, one line — part of the Definition of Done).** Ask: is this an
     interactive control WITH its own box that would realistically sit flush inside an `<Input>` add-on
     slot (a Copy button, a currency picker)? See `docs/seamless-policy.md` → "The decision rule". If
     **yes**, add `seamless?:` + the mechanism + the `SEAMLESS_CAPABLE` allowlist entry. If **no** (the
     usual answer — display-only like Indicator/Badge, inline-in-padding like a clear ✕, or a field
     host), write the one-line reason in "Fixed by design" (e.g. "not seamless: a decorative dot has no
     box to strip and is not interactive"). Never leave it unanswered.
2. **Implement.** `src/components/<name>/<Name>.tsx` on the right Base UI primitive, using the
   `BASE` / `VARIANT` / `SIZE` const-map + `cn()` pattern. Exemplars: `Button.tsx` (render),
   `Input.tsx` (Field validity), `Badge.tsx` (pure), `Avatar.tsx` + `shared.ts` (compound).
3. **Visuals — house style first.** There is **no standing 1:1 contract with any other library**
   (AGENTS §8). Derive the look from the closest shipped sibling: bar geometry from
   `src/components/field/control-size.ts`, color from the semantic roles in `theme.css`, focus/radius/
   shadow from a component of the same archetype. Cover hover / focus-visible / active / disabled /
   open / selected, in light AND dark.
   - **Only if the task names an external reference** (a screenshot, a Figma frame, "match Untitled
     UI's tabs"): follow `references/reference-workflow.md` — read the source for **values**, map every
     raw class to our semantic `@theme` roles (never paste raw ramp stops or another library's class
     strings; add a token to `theme.css` only if one is genuinely missing), then apply onto our Base UI
     structure. For an Untitled UI reference, `references/untitled-ui-signatures.md` already holds the
     crosswalk (map by ramp STOP NUMBER, not a sampled v8 hex). Do NOT open a reference unprompted.
4. **Playground page — must be COMPLETE, not a token sample.** Build `playground/pages/<Name>Page.tsx`
   (a live `Playground` with controls + code-gen, then `ExampleBlock`s, under a `PageHeader`). The page
   IS the visual spec, so it must exhaustively cover the component, grouped into clearly-titled
   categories. Required coverage:
   - **Every `variant`** value and **every `size`** value (a block each, all values shown together).
   - **Every applicable state:** default, hover, focus-visible, disabled, loading, error/invalid,
     read-only, and open / selected / checked / indeterminate.
   - **Every slot / feature / public prop** demonstrated at least once — icons (leading/trailing),
     prefix/suffix, dot / badge / indicator, fallbacks, `fullWidth`, etc.
   - **Edge cases:** empty, very long text (overflow / truncation), and the fallback / no-value path.
   - Renders correctly in **light AND dark**.

   The bar is `playground/pages/AvatarPage.tsx` (categories: Photo / Initials / Placeholder icon /
   Company badge / Verified / Online / Offline / Contrast ring / Group / Label group / Profile). A
   `ready` page that omits a variant, size, state, or public prop is NOT done.

5. **Register + export.** The generator flips the registry `todo → ready` and adds the page import;
   `src/index.ts` already re-exports the 16 existing components (a new one gets appended).
6. **Verify.** Run the Definition of Done, then eyeball the page in **both themes** via the
   `?theme=light|dark` URL override (AGENTS §9). `pnpm test:visual` locks the page in as a pixel
   baseline once you're happy with it.

## Guardrails (don't fight them)

- **No raw ramp stops** (`bg-gray-600`, `text-brand-500`) in `src/components/**`. Map to a semantic
  role (`bg-bg-*`, `text-fg-*`, `border-border-*`, `ring-ring`). eslint + `check:component` + the
  edit-time hook all enforce this; a genuine exception is annotated `/* raw-ramp-ok: reason */`.
- **No `as` prop.** Use Base UI's `render` prop via `useRender`.
- **`className` is layout/spacing only**, merged via `cn()` — never restyle internals.
- **Consistency with the shipped library is the default.** When a value is up for grabs, copy the
  closest sibling rather than inventing one — and never "fix" a shipped component toward an external
  library nobody asked about. If a genuine scope call comes up (do we even want this variant?), ask;
  don't silently "hold" a decision with a rationale.

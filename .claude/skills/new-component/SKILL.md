---
name: new-component
description: >-
  Use when adding, scaffolding, creating, or porting a jenosizeui component
  (button, input, badge, switch, tabs, …) — or building/finishing its playground
  page. Runs the spec → implement → Untitled UI 1:1 → playground page → register →
  export → verify recipe, including the read-MIT-source → map-to-semantic-token →
  apply-on-Base-UI visual workflow.
---

# Authoring a jenosizeui component

Always-on house rules live in `/AGENTS.md` (read it first if unsure). This skill is
the **procedure**. Deep references load on demand:
**`references/untitled-ui-signatures.md` — Untitled UI's design DNA + the full token
crosswalk + LOCKED decisions. Read this BEFORE porting any visuals.**
`references/reference-workflow.md` (the read-source → map-to-token porting workflow + cheat-sheet),
`references/primitive-map.md` (archetype → Base UI primitive → exemplar),
`references/eval-rubric.md` (the fidelity rubric + playground completeness checklist).

## Definition of Done (write the contract first)

A component is done only when ALL pass:

1. `pnpm typecheck` clean.
2. `pnpm check:component <name>` green (files exist, exported, spec sections, registry `ready`, no raw ramps).
3. `pnpm lint && pnpm format:check` clean.
4. The **Untitled UI 1:1 fidelity rubric** (`references/eval-rubric.md`) passes by eye in **light AND dark** — height, padding, radius, shadow, typography, color, and every interaction state match the reference.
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
3. **Untitled UI 1:1.** FIRST read `references/untitled-ui-signatures.md` — it already maps UUI's
   colors/shadows/focus/radius/typography + per-component signatures to our tokens and records the
   LOCKED decisions, so you port from understanding, not guesswork (key rule: map by ramp STOP NUMBER,
   not a sampled v8 hex — we track the classic pre-v8 ramps). Then follow `references/reference-workflow.md`:
   read the MIT source for this component, map its raw classes to our semantic `@theme` roles (never
   paste raw ramp stops; add a token to `theme.css` only if one is genuinely missing), and apply them
   onto our Base UI structure. Cover hover / focus-visible / active / disabled / open / selected.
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
   Company badge / Verified / Online / Offline / Contrast ring / Group / Label group / Profile). Mark
   the canonical example with `data-fidelity="<state>"` for the eval to crop. A `ready` page that omits
   a variant, size, state, or public prop is NOT done.

5. **Register + export.** The generator flips the registry `todo → ready` and adds the page import;
   `src/index.ts` already re-exports the 16 existing components (a new one gets appended).
6. **Verify.** Run the Definition of Done. Capture an Untitled UI reference crop into
   `tests/visual/reference/<name>/<state>.png` (free-tier only) if you want the LM-judge to gate it.

## Guardrails (don't fight them)

- **No raw ramp stops** (`bg-gray-600`, `text-brand-500`) in `src/components/**`. Map to a semantic
  role (`bg-bg-*`, `text-fg-*`, `border-border-*`, `ring-ring`). eslint + `check:component` + the
  edit-time hook all enforce this; a genuine exception is annotated `/* raw-ramp-ok: reason */`.
- **No `as` prop.** Use Base UI's `render` prop via `useRender`.
- **`className` is layout/spacing only**, merged via `cn()` — never restyle internals.
- **UUI 1:1 is the default — never ask "match UUI vs keep ours".** Always apply the UUI-faithful fix,
  even if it means adding a new `@theme` token or overriding a past house deviation. Don't silently
  "hold" with a rationale. The ONLY things to ask about are non-fidelity calls (genuine scope — do we
  want a feature/color-set UUI has? — or something UUI leaves undefined).

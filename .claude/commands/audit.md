---
description: Run the Untitled UI 1:1 fidelity audit loop on a built component (fetch reference → score → fix → re-verify)
argument-hint: <component-name> (defaults to the component in context)
---

Run the **Untitled UI 1:1 fidelity verification loop** on **`$ARGUMENTS`** as a **workflow**
(fan out one audit agent per component if several are named). If `$ARGUMENTS` is empty, infer the
target from what we were just working on; if unclear, ask which component.

For each target:

0. **Know UUI first.** Read `.claude/skills/new-component/references/untitled-ui-signatures.md` — the
   component's signature section + its entries in the **"Open gaps backlog"** (those are pre-found
   deltas; treat them as candidate fixes, applying/asking per the policy in step 3). Key rule: map by
   ramp STOP NUMBER (we track classic pre-v8 ramps), never a sampled v8 hex.
1. **Reference** — read the Untitled UI React **free-tier (MIT)** source from the **local checkout**
   at `.refs/untitledui-react/components/base/<folder>/` (folder names are UUI's, often plural — e.g.
   `buttons`, `badges`, `radio-buttons`). Classic pre-v8 ramp values live in
   `.refs/untitledui-react/.storybook/colors.css`; tokens in `.refs/untitledui-react/styles/theme.css`.
   If `.refs/` is missing, run `pnpm ref:uui` first. **Never** `components/application/` (PRO examples).
   WebSearch/WebFetch of `github.com/untitleduico/react` is a fallback only if the local checkout lacks
   what you need.
2. **Audit** — read **every file** in `src/components/<name>/` (a compound family — e.g. avatar =
   Avatar + AvatarGroup + AvatarLabelGroup + AvatarProfilePhoto + indicators + shared — is audited as a
   whole) + its playground page; score the 6-axis fidelity rubric in
   `.claude/skills/new-component/references/eval-rubric.md` (spacing / color / radius / shadow /
   typography / states), AND run the **"Playground completeness"** checklist there: every variant,
   size, applicable state, slot & public prop, and edge case must be shown and categorized, in light
   AND dark. List concrete deltas (fidelity) + any missing cases (completeness), each with a fix.
3. **Fix (feedback loop) — UUI 1:1 is the default; do NOT ask "match UUI vs keep ours".**
   Every fidelity delta gets the **UUI-faithful** fix, full stop — even if it means **adding a new
   `@theme` token** (add it) or **overriding a past house deviation** (override it). "Be exactly like
   Untitled UI vs keep our version" is NEVER a question — always pick UUI. Add the missing playground
   cases too. The ONLY things you ask about are decisions that are **not about UUI fidelity** — e.g.
   genuine SCOPE (do we even want a feature/color-set UUI has?) or something UUI leaves undefined.
   Don't silently hold; don't ask the obvious. (raw ramp stops / `as` props stay auto-rejected.)
4. **Verify** — re-run `pnpm check:component <name>`, `pnpm lint`, `pnpm typecheck`, `pnpm test:run`,
   and `pnpm build`. Update any contract test whose asserted class legitimately changed.
5. **Report + keep the doc living** — before/after fidelity scores + completeness gaps closed + what
   was applied vs asked. **Update `untitled-ui-signatures.md`**: tick/remove the backlog items you
   closed and append any new gap you found (so the next audit starts from current truth).

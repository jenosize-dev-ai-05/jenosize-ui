#!/usr/bin/env node
// jenosize-ui one-state-owner gate.
//
//   pnpm state:check   — fail when a component can be given its state two ways (CI / pre-commit)
//   pnpm state:audit   — survey mode: print offenders, exit 0
//
// WHY: flat-only, applied to STATE instead of structure. A component that accepts a hook instance
// (`useTable()`, `useForm()`) must accept ONLY that. `src/form/index.ts` has said so from the start
// — "ONE shape: `const [form, Form] = useForm({…})` … there is no `<Form defaultValues onSubmit>`
// mode". A second channel costs the same two things every time: props that are SILENTLY DEAD
// (whichever half is not driving reads them and nothing happens) and duplicates that can DISAGREE
// (two `getRowId`s ⇒ React keys drift from the identity driving selection).
//
// NOTE the blind spot: these rules compare TOP-LEVEL prop names, so a state prop nested inside a
// config object (`<Table pagination={{ pageSize }}>`) is invisible here. `Table.test-d.tsx` holds
// that line.
//
// A dev-warn is the wrong fix: it polices a state the type invented (AGENTS §4). So the rules here
// are type-shaped, and both are mechanical:
//
//   1. a prop typed `Use*Result<…>` must be REQUIRED — an optional instance means there is a
//      fallback mode, which means a second owner;
//   2. an interface holding a `Use*Result<…>` prop must declare NO prop that also appears in the
//      matching `Use*Options` — that set is exactly the duplication.
//
// Full policy: docs/api-policy.md § one state owner.
//
// SUBSTRATE: the committed `api-snapshot.md`, same as `props:check` — it lists the public surface
// with declared types and is kept fresh by `api:check`, so an internal helper can never trip this.
import process from "node:process";

import { parseSnapshotInterfaces } from "./snapshot-lib.mjs";

/* ------------------------------------------------------------------ allowlist */

/**
 * Props that name a hook instance but are NOT a state channel. Empty today, and it should stay that
 * way — an entry here needs a written reason, same shape as `OPEN_BY_DESIGN` in `props:check`.
 */
const NOT_A_STATE_CHANNEL = {
  // "SomeProps.someField": "why this instance is not the component's state",
};

/* ------------------------------------------------------------------- the read */

/* Self-test, run every time. This gate compared ONE prop name out of eight for months and reported a
 * clean tree the whole way, because snapshot bodies print an interface's OWN members and rule 2 read
 * `.props`. A gate whose reader has silently narrowed is indistinguishable from a healthy one — so the
 * reader is checked rather than trusted, the same way `check-post-spread.mjs` checks its matchers.
 *
 * The shape here is the real one: `UseMapViewOptions extends UseMapViewBaseOptions { layers }`, where
 * `time` lives on the parent and `<DataMap>` used to declare a `time` of its own. */
{
  const fixture = [
    "- `interface` **UseFakeOptions** — extends UseFakeBaseOptions { readonly layers: readonly string[]; }",
    "- `interface` **UseFakeBaseOptions** — { readonly time?: false | number; }",
  ].join("\n");
  const seen = parseSnapshotInterfaces(fixture).interfaces.get("UseFakeOptions");
  const names = new Set((seen?.allProps ?? []).map((p) => p.name));
  if (!names.has("time") || !names.has("layers")) {
    console.error("✖ this gate cannot follow an `extends` clause — it would compare only an interface's OWN members.");
    console.error("  That is how a prop shadowing a hook option went unseen. Fix `parseSnapshotInterfaces`; do not narrow the rule.");
    process.exit(1);
  }
}

const { interfaces, unreadable } = parseSnapshotInterfaces();

/** `UseTableResult<Row, K>` → `UseTable`; anything not shaped like a hook result → null. */
function hookOf(type) {
  const m = type.match(/^(Use[A-Z]\w*)Result(<.*>)?$/);
  return m ? m[1] : null;
}

const optionalInstance = []; // rule 1
const duplicated = []; // rule 2
const missingOptions = []; // a `Use*Result` prop whose `Use*Options` is not public — unreadable input

for (const [iface, { props }] of interfaces) {
  for (const { name, optional, type } of props) {
    const hook = hookOf(type);
    if (!hook) continue;
    if (`${iface}.${name}` in NOT_A_STATE_CHANNEL) continue;

    // Rule 1 — the instance is the component's state, so it cannot be optional.
    if (optional) optionalInstance.push({ iface, name, type });

    // Rule 2 — nothing that would build a SECOND instance may sit beside it.
    const options = interfaces.get(`${hook}Options`);
    if (!options) {
      missingOptions.push({ iface, name, expected: `${hook}Options` });
      continue;
    }
    /* `allProps`, not `props` — INHERITED members count. `UseMapViewOptions extends
     * UseMapViewBaseOptions` declares only `layers`, so reading `.props` compared one name out of
     * eight and the `<DataMap time>` / `useMapView({ time })` collision this rule exists to catch went
     * straight through it. See `parseSnapshotInterfaces`. */
    const owned = new Set((options.allProps ?? options.props).map((p) => p.name));
    const overlap = props.filter((p) => p.name !== name && owned.has(p.name)).map((p) => p.name);
    if (overlap.length > 0) duplicated.push({ iface, name, hook, overlap });
  }
}

/* ---------------------------------------------------------------------- report */

const check = process.argv.includes("--check");
const total = optionalInstance.length + duplicated.length + unreadable.length + missingOptions.length;

// A gate that cannot read its input must FAIL, not report success.
if (unreadable.length > 0) {
  console.error("✖ member(s) this gate could not parse — it must not report success on a partial read:\n");
  for (const u of unreadable) console.error(`  ${u.iface} — ${u.text.slice(0, 120)}`);
  console.error("");
}

if (missingOptions.length > 0) {
  console.error("✖ a hook-instance prop whose options type is not public — rule 2 cannot be checked:\n");
  for (const m of missingOptions) console.error(`  ${m.iface}.${m.name} — expected an exported \`${m.expected}\``);
  console.error("");
}

if (optionalInstance.length > 0) {
  console.error("✖ optional hook instance — an optional engine means a fallback mode, i.e. a SECOND state owner:\n");
  for (const o of optionalInstance) console.error(`  ${o.iface}.${o.name}?: ${o.type}   → make it required`);
  console.error("");
}

if (duplicated.length > 0) {
  console.error("✖ two ways to give the same component its state — these props also live on the hook's options:\n");
  for (const d of duplicated) {
    console.error(`  ${d.iface} takes \`${d.name}\` AND ${d.overlap.map((p) => `\`${p}\``).join(", ")}`);
    console.error(`    → move them to ${d.hook}(), and expose whatever the view needs on ${d.hook}Result`);
  }
  console.error("");
}

if (total > 0) {
  console.error("  Full policy: docs/api-policy.md § one state owner (AGENTS.md §11).");
  if (check) process.exit(1);
} else {
  const owners = [...interfaces].flatMap(([iface, { props }]) => props.filter((p) => hookOf(p.type)).map((p) => `${iface}.${p.name}`));
  console.log(`✓ one state owner — ${owners.length} hook-instance prop(s), each required and exclusive${owners.length ? `: ${owners.join(", ")}` : ""}`);
}
